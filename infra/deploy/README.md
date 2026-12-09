# Doca 本地部署手册

本手册适用于当前 `local` 环境。使用已有 Docker、PostgreSQL 与外部 Nginx 服务，启动 Doca 应用容器。各字段及当前值见[部署变量清单](VARIABLES.md)。

## 端口与访问路径

| 入口或环节 | 当前地址 | 调整位置 |
| --- | --- | --- |
| Doca 容器监听 | `0.0.0.0:39120` | [doca.local.env](../env/local/doca.local.env) 的 `PORT` |
| 宿主机回环上游 | `127.0.0.1:39121` | [doca.local.env](../env/local/doca.local.env) 的 `DOCKER_PORT` |
| 局域网 HTTP 直连 | `http://192.168.10.93:39120` | 外部 Nginx [app_local-doca.conf](../nginx/conf.d/app_local-doca.conf) |
| 站点 HTTPS | `https://doca.cyds.com` | [doca.local.env](../env/local/doca.local.env) 的 `DOCA_ORIGIN` 与外部 Nginx |
| PostgreSQL | `host.docker.internal:5432` | `infra/env/local/password.local.env` |

## 目录结构

```text
infra/
  deploy/                  部署手册、变量清单与 Compose 启动脚本（compose.mjs）
  env/
    .env.example           DEPLOY_ENV=local 选择模板
    local/
      doca.local.env             应用端口、DATA_DIR、站点来源与存储标识
      password.local.env.example 数据库、主密钥与腾讯云 COS 凭据模板
  nginx/
    conf.d/
      app_local-doca.conf  提供给外部 Nginx 容器的静态站点配置
```

## 首次配置

1. 从 [环境选择模板](../env/.env.example) 初始化 `infra/env/.env`（`DEPLOY_ENV=local`）。
2. 核对 [doca.local.env](../env/local/doca.local.env) 中的端口、`DATA_DIR`（宿主机挂载到 `/data` 的目录）、`DOCA_ORIGIN` 与 `DOCA_FILE_STORE_ID`。
3. 从 [凭据模板](../env/local/password.local.env.example) 初始化 `infra/env/local/password.local.env`（权限 `0600`），填入 PostgreSQL 账号密码、主密钥 `DOCA_CREDENTIAL_MASTER_KEY` 及腾讯云 COS 凭据（`OBJECT_STORAGE_*`）。

## 校验、构建与启动

```sh
make validate
make config
make build DOCA_NPM_REGISTRY=https://registry.npmmirror.com
make restart
make status
```

## 外部 Nginx 部署

Nginx 由外部 `nginx` Docker 服务统一管理，本仓库仅提供 [app_local-doca.conf](../nginx/conf.d/app_local-doca.conf)：

```sh
cp infra/nginx/conf.d/app_local-doca.conf ~/data/docker/nginx/conf.d/app_local-doca.conf
docker exec nginx nginx -t && docker exec nginx nginx -s reload
```

## 公司生产环境

Linux 服务器部署公司版请使用[生产部署手册](PRODUCTION.md)。生产配置就绪后，在仓库根目录执行 `make build` 和 `make restart`。
