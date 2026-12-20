import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const tsxBin = join(root, "node_modules", ".bin", "tsx");
const result = spawnSync(tsxBin, [join(root, "scripts/ddf-sync.ts"), ...process.argv.slice(2)], {
  stdio: "inherit",
  cwd: root,
  env: process.env,
});

if (result.error) {
  console.error(result.error);
  process.exit(1);
}

process.exit(result.status ?? 1);
