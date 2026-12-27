import { execFileSync, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import {
  createReadStream,
  readFileSync,
  writeFileSync,
  copyFileSync,
  statSync,
  existsSync,
  realpathSync,
  readdirSync,
  mkdirSync,
} from "node:fs";
import { createServer } from "node:http";
import { once } from "node:events";
import { dirname, join, resolve } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import assert from "node:assert/strict";

const mac = process.platform === "darwin";
const { RUNNER_TEMP: temp, GITHUB_ACTIONS, GOOSE_RUNNER } = process.env;
assert(
  GITHUB_ACTIONS === "true" && GOOSE_RUNNER === "github-hosted" && temp,
  "Only run on disposable GitHub-hosted machines",
);
const run = (cmd, ...args) => execFileSync(cmd, args, { stdio: "inherit" });
const ps = (script) =>
  execFileSync(
    "pwsh",
    ["-NoProfile", "-Command", "$ErrorActionPreference='Stop';" + script],
    { encoding: "utf8" },
  ).trim();
const read = (path) => readFileSync(path, "utf8").trim();
const hash = (path) =>
  createHash("sha256").update(readFileSync(path)).digest("hex");
const { version, productName } = JSON.parse(read("src-tauri/tauri.conf.json"));
const asset = resolve(mac ? "out/Goose.app.tar.gz" : "out/Goose-x64-setup.exe");
const key = join(temp, "test.key");
execFileSync(
  "bun",
  ["run", "tauri", "signer", "generate", "--ci", "-p", "", "-w", key],
  { stdio: "ignore" },
);
execFileSync("bun", ["run", "tauri", "signer", "sign", asset], {
  env: {
    ...process.env,
    TAURI_SIGNING_PRIVATE_KEY_PATH: key,
    TAURI_SIGNING_PRIVATE_KEY_PASSWORD: "",
  },
});
const signature = read(asset + ".sig");
const server = createServer((req, res) => {
  console.log("Test feed", req.url);
  if (req.url === "/latest.json") {
    res.setHeader("Content-Type", "application/json");
    return res.end(
      JSON.stringify({
        version,
        platforms: { [platform]: { url: base + "/payload", signature } },
      }),
    );
  }
  if (req.url !== "/payload") {
    res.writeHead(404);
    return res.end();
  }
  res.setHeader("Content-Length", statSync(asset).size);
  createReadStream(asset).pipe(res);
});
server.listen(0, "127.0.0.1");
await once(server, "listening");
const base = "http://127.0.0.1:" + server.address().port;
const arch = process.arch === "arm64" ? "aarch64" : "x86_64";
const platform = mac ? "darwin-" + arch : "windows-x86_64";
const target = mac ? [arch + "-apple-darwin"] : [];
const oldBundle = join("src-tauri", "target", ...target, "release", "bundle");
const app = productName + ".app";
const exe = join("Contents", "MacOS", "tauri-app");
const dest = mac
  ? join(temp, app, exe)
  : join(process.env.LOCALAPPDATA, productName, "tauri-app.exe");
function silentInstall(file) {
  process.env.GOOSE_INSTALLER = file;
  ps(
    'exit (Start-Process -FilePath $env:GOOSE_INSTALLER -ArgumentList "/S" -PassThru -Wait).ExitCode',
  );
}
let expected;
if (mac) {
  const mount = join(temp, "dmg");
  mkdirSync(mount);
  run(
    "hdiutil",
    "attach",
    "-nobrowse",
    "-mountpoint",
    mount,
    "out/Goose-universal.dmg",
  );
  try {
    run("ditto", join(mount, app), join(temp, "candidate.app"));
    run(
      "codesign",
      "--verify",
      "--deep",
      "--strict",
      join(temp, "candidate.app"),
    );
    run(
      "lipo",
      join(temp, "candidate.app", exe),
      "-verify_arch",
      "arm64",
      "x86_64",
    );
    expected = hash(join(temp, "candidate.app", exe));
  } finally {
    run("hdiutil", "detach", mount);
  }
} else {
  // The Tauri bundler patches the packaged exe with its NSIS bundle type,
  // then restores the original in target/release. Compare two real installs.
  silentInstall(asset);
  expected = hash(dest);
  console.log("Verified clean install", expected);
  silentInstall(join(dirname(dest), "uninstall.exe"));
  for (let i = 0; i < 30 && existsSync(dest); i++) await sleep(500);
  assert(!existsSync(dest), "Clean uninstall failed");
}
// The release outputs are already staged in out/. Only change the runner's
// test build, never the distributable or the production updater settings.
const config = join(temp, "probe.json");
writeFileSync(
  config,
  JSON.stringify({
    version: "0.0.1",
    build: { beforeBuildCommand: "" },
    plugins: {
      updater: {
        pubkey: read(key + ".pub"),
        endpoints: [base + "/latest.json"],
        dangerousInsecureTransportProtocol: true,
      },
    },
    ...(mac ? { bundle: { macOS: { signingIdentity: "-" } } } : {}),
  }),
);
const main = "src-tauri/src/main.rs";
const original = readFileSync(main);
try {
  copyFileSync("tools/ci/upgrade-probe.rs", main);
  run(
    "bun",
    "run",
    "tauri",
    "build",
    "--ci",
    "--config",
    config,
    ...(mac ? ["--target", ...target] : []),
    "--bundles",
    mac ? "app" : "nsis",
    "--",
    "--locked",
  );
} finally {
  writeFileSync(main, original);
}
if (mac) {
  run("ditto", join(oldBundle, "macos", app), join(temp, app));
} else {
  const dir = join(oldBundle, "nsis");
  const installer = readdirSync(dir).find(
    (n) => n.includes("0.0.1") && n.endsWith(".exe"),
  );
  silentInstall(resolve(dir, installer));
}
console.log("Baseline executable", hash(dest));
assert.notEqual(hash(dest), expected);
console.log("Installed 0.0.1, starting upgrade");
const child = spawn(dest, [], { stdio: "inherit" });
child.unref();
for (let i = 0; i < 120; i++) {
  await sleep(1000);
  if (child.exitCode) throw Error("Old app exited " + child.exitCode);
  try {
    if (hash(dest) === expected) break;
  } catch {}
}
assert.equal(hash(dest), expected, "Installed binary must match candidate");
await sleep(10_000);
if (mac) {
  const list = execFileSync("ps", ["-axo", "pid=,command="], {
    encoding: "utf8",
  });
  const line = list
    .split("\n")
    .find((line) => line.includes(realpathSync(dest)) || line.includes(dest));
  assert(line, "Goose did not restart");
  const pid = Number(line.trim().split(/\s+/)[0]);
  run("ps", "-p", String(pid), "-o", "pid,%cpu,rss,etime");
  process.kill(pid);
} else {
  process.env.GOOSE_APP = dest;
  console.log(
    ps(`$p = Get-Process -Name tauri-app | Where-Object Path -eq $env:GOOSE_APP
    if (!$p) { throw 'Goose did not restart' }
    $p | Select-Object Id,CPU,WorkingSet64,Responding | Format-List
    $p | Stop-Process -Force`),
  );
  const { checkWindows } = await import("./webview.mjs");
  await checkWindows(dest);
}
server.close();
console.log(
  "Verified installer, signed upgrade and restart",
  platform,
  version,
);
