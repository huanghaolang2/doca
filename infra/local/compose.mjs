import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseEnv } from "node:util";

const root = new URL("../../", import.meta.url);

function readEnv(path) {
  return parseEnv(readFileSync(new URL(path, root), "utf8"));
}

function selectEnvironment(args) {
  let selected;
  if (args[0] === "--env") {
    [, selected] = args.splice(0, 2);
    if (!selected) throw new Error("--env requires an environment name");
  } else if (args[0]?.startsWith("--env=")) {
    selected = args.shift().slice("--env=".length);
  }
  selected ??= process.env.DEPLOY_ENV;
  if (selected === undefined) {
    const selectorPath = "infra/env/.env";
    const selector = readEnv(selectorPath);
    if (Object.keys(selector).length !== 1 || !("DEPLOY_ENV" in selector)) {
      throw new Error(`${selectorPath} must contain only DEPLOY_ENV`);
    }
    selected = selector.DEPLOY_ENV;
  }
  if (selected !== "local") throw new Error("Doca only has a local deployment environment configured");
  return selected;
}

function composeEnv(credentialsPath) {
  const config = readEnv(credentialsPath);
  for (const key of [
    "POSTGRES_HOST", "POSTGRES_PORT", "POSTGRES_DB", "POSTGRES_USER",
    "POSTGRES_PASSWORD", "POSTGRES_WEBHOOK_DB", "DOCA_CREDENTIAL_MASTER_KEY",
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
    DOCA_CREDENTIAL_MASTER_KEY: config.DOCA_CREDENTIAL_MASTER_KEY,
    DOCA_DATABASE_URL: fromDatabase(config.POSTGRES_DB),
    DOCA_WEBHOOK_DATABASE_URL: fromDatabase(config.POSTGRES_WEBHOOK_DB),
  };
}

try {
  const args = process.argv.slice(2);
  const directory = `infra/env/${selectEnvironment(args)}`;
  const result = spawnSync("docker", [
    "compose", "--env-file", `${directory}/common.env`, "-f", "compose.yaml", "-f", "compose.local.yaml",
    ...args,
  ], { cwd: fileURLToPath(root), env: composeEnv(`${directory}/password.env`), stdio: "inherit" });
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
