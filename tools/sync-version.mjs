import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

const { version } = JSON.parse(readFileSync("package.json", "utf8"));
if (!/^\d+\.\d+\.\d+$/.test(version))
  throw Error("Expected a stable release version");
const configPath = "src-tauri/tauri.conf.json";
const config = JSON.parse(readFileSync(configPath, "utf8"));
config.version = version;
writeFileSync(configPath, JSON.stringify(config, null, 2) + "\n");
const cargo = "src-tauri/Cargo.toml";
writeFileSync(
  cargo,
  readFileSync(cargo, "utf8").replace(
    /^version = ".*"$/m,
    `version = "${version}"`,
  ),
);
execFileSync("cargo", ["check", "--manifest-path", cargo], {
  stdio: "inherit",
});
