import { spawnSync } from "node:child_process";

const npmCommand = process.platform === "win32" ? "npm run build" : "npm run build";
const result = spawnSync(npmCommand, [], {
  env: { ...process.env, ANALYZE: "true" },
  stdio: "inherit",
  shell: process.platform === "win32",
});

if (result.error) {
  console.error(result.error);
  process.exit(1);
}

process.exit(result.status ?? 1);
