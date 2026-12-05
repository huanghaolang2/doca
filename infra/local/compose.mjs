import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { BlockList, isIPv4 } from "node:net";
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
  if (selected !== "local") throw new Error("Doca only has a local deployment environment configured");
  return selected;
}

function renderNginx(directory, dockerPort) {
  const config = readEnv(`${directory}/nginx.env`);
  const common = readEnv(`${directory}/common.env`);
  const origin = new URL(process.env.DOCA_ORIGIN ?? common.DOCA_ORIGIN);
  if (origin.protocol !== "https:" || !/^[a-z0-9.-]+$/i.test(origin.hostname) ||
      origin.pathname !== "/" || origin.search || origin.hash || origin.username || origin.password) {
    throw new Error("Set DOCA_ORIGIN to an HTTPS origin for this Nginx configuration");
  }
  const lanIp = config.NGINX_LAN_IP;
  const lanCidr = config.NGINX_LAN_CIDR ?? "";
  const [network, prefix = "", extra] = lanCidr.split("/");
  if (!isIPv4(lanIp) || !isIPv4(network) || !/^\d{1,2}$/.test(prefix) || Number(prefix) > 32 || extra !== undefined) {
    throw new Error("Set NGINX_LAN_IP and NGINX_LAN_CIDR to an IPv4 address and subnet");
  }
  const subnet = new BlockList();
  subnet.addSubnet(network, Number(prefix));
  if (!subnet.check(lanIp)) throw new Error("NGINX_LAN_IP must be inside NGINX_LAN_CIDR");

  const lanPort = readPort(config.NGINX_LAN_PORT, "NGINX_LAN_PORT");
  const httpPort = readPort(config.NGINX_HTTP_PORT, "NGINX_HTTP_PORT");
  const httpsPort = readPort(origin.port || "443", "DOCA_ORIGIN HTTPS port");
  if (new Set([dockerPort, lanPort, httpPort, httpsPort]).size !== 4) {
    throw new Error("Doca Docker and Nginx host ports must be distinct");
  }
  for (const key of ["NGINX_TLS_CERTIFICATE", "NGINX_TLS_CERTIFICATE_KEY"]) {
    if (!/^\/[\w./-]+$/.test(config[key] ?? "")) throw new Error(`Set ${key} to an absolute path without spaces`);
  }

  const replacements = {
    DOMAIN: origin.hostname, ORIGIN: origin.origin, AUTHORITY: origin.host,
    HTTPS_HOST: origin.port ? "$http_host" : "$host",
    DOCKER_PORT: dockerPort, LAN_IP: lanIp, LAN_CIDR: lanCidr,
    LAN_PORT: lanPort, HTTP_PORT: httpPort, HTTPS_PORT: httpsPort,
    TLS_CERTIFICATE: config.NGINX_TLS_CERTIFICATE, TLS_CERTIFICATE_KEY: config.NGINX_TLS_CERTIFICATE_KEY,
  };
  const template = readFileSync(new URL("infra/local/nginx/app_local-doca.conf.template", root), "utf8");
  return template.replace(/\{\{([A-Z_]+)\}\}/g, (_, key) => {
    if (!Object.hasOwn(replacements, key)) throw new Error(`Unknown Nginx placeholder: ${key}`);
    return replacements[key];
  });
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
  const ports = readEnv(`${directory}/doca.env`);
  const servicePort = readPort(ports.PORT, "PORT");
  const dockerPort = readPort(ports.DOCKER_PORT, "DOCKER_PORT");
  if (args[0] === "render-nginx") {
    process.stdout.write(renderNginx(directory, dockerPort));
  } else {
    const result = spawnSync("docker", [
      "compose", "--env-file", `${directory}/common.env`, "-f", "compose.yaml", "-f", "compose.local.yaml",
      ...args,
    ], {
      cwd: fileURLToPath(root),
      env: { ...composeEnv(`${directory}/password.env`), DOCA_PORT: servicePort, DOCA_DOCKER_PORT: dockerPort },
      stdio: "inherit",
    });
    if (result.error) throw result.error;
    process.exitCode = result.status ?? 1;
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
