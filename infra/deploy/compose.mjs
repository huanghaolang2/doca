import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { resolve as resolvePath } from "node:path";
import { fileURLToPath } from "node:url";
import { parseEnv } from "node:util";

const root = new URL("../../", import.meta.url);

function readEnv(path) {
  return parseEnv(readFileSync(new URL(path, root), "utf8"));
}

function readPort(value, name) {
  const port = Number(value);
  if (!/^\d+$/.test(value ?? "") || port < 1 || port > 65535) {
    throw new Error(`Set ${name} to a port between 1 and 65535`);
  }
  return String(port);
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
  if (
    !/^[a-z0-9_-]+$/i.test(selected ?? "") ||
    !existsSync(new URL(`infra/env/${selected}/doca.${selected}.env`, root))
  ) {
    throw new Error(`Unknown deployment environment: ${selected ?? ""}`);
  }
  return selected;
}

function composeEnv(directory, envName, appEnv) {
  const credentialsPath = `${directory}/password.${envName}.env`;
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

  const cosKeys = [
    "OBJECT_STORAGE_REGION",
    "OBJECT_STORAGE_BUCKET",
    "OBJECT_STORAGE_ACCESS_KEY_ID",
    "OBJECT_STORAGE_ACCESS_KEY_SECRET",
  ];
  const cosSet = cosKeys.filter((k) => !!config[k]);
  if (cosSet.length > 0 && cosSet.length < cosKeys.length) {
    throw new Error(`Set all ${cosKeys.join(", ")} in ${credentialsPath}`);
  }

  if (envName === "prod") {
    const origin = new URL(process.env.DOCA_ORIGIN ?? appEnv.DOCA_ORIGIN);
    if (origin.protocol !== "https:" || origin.username || origin.password ||
        origin.pathname !== "/" || origin.search || origin.hash) {
      throw new Error("Set DOCA_ORIGIN to the public HTTPS origin");
    }
    if (!/^[0-9a-f]{64}$/i.test(config.DOCA_CREDENTIAL_MASTER_KEY)) {
      throw new Error("Set a persistent 64-character hexadecimal master key");
    }
    if (cosSet.length !== cosKeys.length || (process.env.DOCA_FILE_STORE_ID ?? appEnv.DOCA_FILE_STORE_ID) !== "cos") {
      throw new Error("Production requires COS credentials and DOCA_FILE_STORE_ID=cos");
    }
    if (!(process.env.DATA_DIR ?? appEnv.DATA_DIR)?.startsWith("/")) {
      throw new Error("Set DATA_DIR to an absolute persistent directory");
    }
    if (!/^[a-zA-Z0-9_-]+$/.test(appEnv.COS_KEY_PREFIX ?? "")) {
      throw new Error("Set COS_KEY_PREFIX to the production or existing object prefix");
    }
  }

  const fileStores = JSON.parse(
    appEnv.DOCA_FILE_STORES_JSON ||
      '{"version":1,"stores":{"local":{"provider":"local","root":"/data/storage"}}}',
  );
  if (cosSet.length === cosKeys.length) {
    const region = config.OBJECT_STORAGE_REGION.trim();
    const bucket = config.OBJECT_STORAGE_BUCKET.trim();
    if (!/^[a-zA-Z0-9-]{1,64}$/.test(region)) {
      throw new Error(`Set a valid OBJECT_STORAGE_REGION in ${credentialsPath}`);
    }
    if (!/^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/.test(bucket)) {
      throw new Error(`Set a valid OBJECT_STORAGE_BUCKET in ${credentialsPath}`);
    }
    fileStores.stores.cos = {
      provider: "s3",
      bucket,
      region,
      endpoint: `https://cos.${region}.myqcloud.com`,
      forcePathStyle: false,
      keyPrefix: envName === "prod" ? appEnv.COS_KEY_PREFIX : envName,
      credentials: {
        accessKeyId: config.OBJECT_STORAGE_ACCESS_KEY_ID.trim(),
        secretAccessKey: config.OBJECT_STORAGE_ACCESS_KEY_SECRET.trim(),
      },
    };
  }

  const storeId = process.env.DOCA_FILE_STORE_ID ?? appEnv.DOCA_FILE_STORE_ID;
  if (!storeId || !Object.hasOwn(fileStores.stores, storeId)) {
    throw new Error(`DOCA_FILE_STORE_ID "${storeId ?? ""}" is not configured in stores`);
  }

  const rawDataDir = (process.env.DATA_DIR ?? appEnv.DATA_DIR ?? "").trim();
  const dataVolume = rawDataDir
    ? resolvePath(fileURLToPath(root), rawDataDir)
    : "";
  if (dataVolume) {
    mkdirSync(dataVolume, { recursive: true });
  }

  const fromDatabase = (name) =>
    `postgresql://${encodeURIComponent(config.POSTGRES_USER)}:${encodeURIComponent(config.POSTGRES_PASSWORD)}@${host}:${port}/${encodeURIComponent(name)}`;
  return {
    ...process.env,
    ...(envName === "prod" && config.DOCA_PLUGIN_DATABASE_URL ? { DOCA_PLUGIN_DATABASE_URL: config.DOCA_PLUGIN_DATABASE_URL } : {}),
    DOCA_CREDENTIAL_MASTER_KEY: config.DOCA_CREDENTIAL_MASTER_KEY,
    DOCA_DATABASE_URL: fromDatabase(config.POSTGRES_DB),
    DOCA_WEBHOOK_DATABASE_URL: fromDatabase(config.POSTGRES_WEBHOOK_DB),
    DOCA_FILE_STORE_ID: storeId,
    DOCA_FILE_STORES_JSON: JSON.stringify(fileStores),
    ...(dataVolume ? { DOCA_DATA_VOLUME: dataVolume } : {}),
  };
}

try {
  const args = process.argv.slice(2);
  const envName = selectEnvironment(args);
  const directory = `infra/env/${envName}`;
  const appEnv = readEnv(`${directory}/doca.${envName}.env`);
  const servicePort = readPort(appEnv.PORT, "PORT");
  const dockerPort = readPort(appEnv.DOCKER_PORT, "DOCKER_PORT");
  if (args[0] === "validate") {
    composeEnv(directory, envName, appEnv);
    process.stdout.write("Configuration valid\n");
  } else {
    const overrideFile = `compose.${envName}.yaml`;
    const composeFiles = [
      "-f",
      "compose.yaml",
      ...(existsSync(new URL(overrideFile, root)) ? ["-f", overrideFile] : []),
    ];
    const result = spawnSync("docker", [
      "compose", "--env-file", `${directory}/doca.${envName}.env`, ...composeFiles,
      ...args,
    ], {
      cwd: fileURLToPath(root),
      env: { ...composeEnv(directory, envName, appEnv), DOCA_PORT: servicePort, DOCA_DOCKER_PORT: dockerPort },
      stdio: "inherit",
    });
    if (result.error) throw result.error;
    process.exitCode = result.status ?? 1;
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
