import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseEnv } from "node:util";

const root = new URL("../../", import.meta.url);
const credentialsPath = "infra/env/local/password.env";

function composeEnv() {
  const config = parseEnv(readFileSync(new URL(credentialsPath, root), "utf8"));
  for (const key of [
    "POSTGRES_HOST", "POSTGRES_PORT", "POSTGRES_DB", "POSTGRES_USER",
    "POSTGRES_PASSWORD", "POSTGRES_WEBHOOK_DB",
  ]) {
    if (!config[key]) throw new Error(`Set ${key} in ${credentialsPath}`);
  }

  const port = Number(config.POSTGRES_PORT);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`Set a valid POSTGRES_PORT in ${credentialsPath}`);
  }
  const host = config.POSTGRES_HOST;
  if (!/^(?:[\w.-]+|\[[\da-f:]+\])$/i.test(host)) {
    throw new Error(`Set a valid POSTGRES_HOST in ${credentialsPath}`);
  }
  if (config.POSTGRES_DB === config.POSTGRES_WEBHOOK_DB) {
    throw new Error("POSTGRES_WEBHOOK_DB must be separate from POSTGRES_DB");
  }

  const fromDatabase = (name) =>
    `postgresql://${encodeURIComponent(config.POSTGRES_USER)}:${encodeURIComponent(config.POSTGRES_PASSWORD)}@${host}:${port}/${encodeURIComponent(name)}`;
  return {
    ...process.env,
    DOCA_DATABASE_URL: fromDatabase(config.POSTGRES_DB),
    DOCA_WEBHOOK_DATABASE_URL: fromDatabase(config.POSTGRES_WEBHOOK_DB),
  };
}

try {
  const result = spawnSync("docker", [
    "compose", "--env-file", ".env", "-f", "compose.yaml", "-f", "compose.local.yaml",
    ...process.argv.slice(2),
  ], { cwd: fileURLToPath(root), env: composeEnv(), stdio: "inherit" });
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
