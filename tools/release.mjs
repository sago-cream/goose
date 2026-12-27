import { readFileSync, statSync, writeFileSync } from "node:fs";
const read = (file) => readFileSync(file, "utf8").trim();
const { version } = JSON.parse(read("src-tauri/tauri.conf.json"));
const tag = "v" + version;
if (
  !/^\d+\.\d+\.\d+$/.test(version) ||
  version !== JSON.parse(read("package.json")).version ||
  (process.env.GITHUB_REF_TYPE === "tag" && process.env.GITHUB_REF_NAME !== tag)
)
  throw Error(
    "Expected a stable tag matching package.json and tauri.conf.json",
  );
function asset(name) {
  const signature = read("out/" + name + ".sig");
  if (!signature || !statSync("out/" + name).size)
    throw Error("Incomplete update: " + name);
  return {
    signature,
    url: `https://github.com/${process.env.GITHUB_REPOSITORY}/releases/download/${tag}/${name}`,
  };
}
const mac = asset("Goose.app.tar.gz");
const manifest = {
  version,
  pub_date: new Date().toISOString(),
  platforms: {
    "darwin-aarch64": mac,
    "darwin-x86_64": mac,
    "windows-x86_64": asset("Goose-x64-setup.exe"),
  },
};
writeFileSync("out/latest.json", JSON.stringify(manifest, null, 2) + "\n");
