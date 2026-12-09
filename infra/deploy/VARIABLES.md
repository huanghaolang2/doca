# Doca 本地部署变量清单

本清单对应[本地部署手册](README.md)中的 `local` 环境。启动入口优先使用 `--env local`，其次是 `DEPLOY_ENV`，最后读取 `infra/env/.env`。真实 `infra/env/.env` 与 `password.<env>.env` 由 Git 忽略。

## 环境选择 `.env`

| 变量 | 当前值 | 职责 |
| --- | --- | --- |
| `DEPLOY_ENV` | `local` | 选择 `infra/env/local/`，该文件只允许这一项。 |

## 应用配置 `doca.local.env`

| 变量 | 当前值 | 职责 |
| --- | --- | --- |
| `PORT` | `39120` | Doca 容器内监听端口，同时用于 Compose 映射、健康检查与 `make status`。 |
| `DOCKER_PORT` | `39121` | 宿主机回环发布端口（`127.0.0.1`），供外部 Nginx 反代使用。 |
| `DATA_DIR` | `.local/data` | 宿主机挂载到容器 `/data` 的目录（相对路径基于仓库根目录解析；留空则回退到命名卷 `doca_pg_data`）。 |
| `DOCA_ORIGIN` | `https://doca.cyds.com` | 浏览器访问的站点来源，需与外部 Nginx 配置及 OIDC 回调一致。 |
| `DOCA_SESSION_TTL_SECONDS` | `86400` | Web 会话有效期（秒）。 |
| `DOCA_MOBILE_SESSION_TTL_SECONDS` | `15552000` | 移动端会话有效期（秒）。 |
| `DOCA_AI_IMAGE_MAX_ATTEMPTS_PER_PAGE` | `5` | 每来源页的付费生图次数上限。 |
| `DOCA_PLUGINS_DIR` | 留空，默认 `/data/plugins` | 插件安装与缓存目录。 |
| `DOCA_FILE_STORE_ID` | `cos` | 当前启用的文件存储 ID（可选 `cos` 或 `local`）。 |
| `DOCA_FILE_STORES_JSON` | 本地 `local` 基准配置 | 基础存储配置；启用腾讯云 COS 时由 `compose.mjs` 自动注入 `cos` 条目。 |
| `DOCA_BOOK_BATCH_CHECKPOINTS` | `on` | 启用知识册批次检查点。 |

## 外部连接与密钥 `password.local.env`

| 变量 | 当前设置 | 职责 |
| --- | --- | --- |
| `POSTGRES_HOST` | `host.docker.internal` | PostgreSQL 地址。 |
| `POSTGRES_PORT` | `5432` | PostgreSQL 端口。 |
| `POSTGRES_DB` | `doc` | Doca 主库。 |
| `POSTGRES_USER` | `doc` | 数据库账号。 |
| `POSTGRES_PASSWORD` | 本机私密文件 | 数据库密码。 |
| `POSTGRES_WEBHOOK_DB` | `doc_webhooks` | 独立的 Webhook 库。 |
| `DOCA_CREDENTIAL_MASTER_KEY` | 本机私密文件 | Doca 持久凭据主密钥。 |
| `OBJECT_STORAGE_REGION` | 本机私密文件 | 腾讯云 COS 地域（如 `ap-guangzhou`）。 |
| `OBJECT_STORAGE_BUCKET` | 本机私密文件 | 腾讯云 COS 存储桶名称。 |
| `OBJECT_STORAGE_ACCESS_KEY_ID` | 本机私密文件 | 腾讯云 COS SecretId。 |
| `OBJECT_STORAGE_ACCESS_KEY_SECRET` | 本机私密文件 | 腾讯云 COS SecretKey。 |
