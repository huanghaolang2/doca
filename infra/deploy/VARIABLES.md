# Doca 本地部署变量清单

本清单对应[本地部署手册](README.md)中的 `local` 环境。启动入口优先使用脚本前置参数 `--env local`，其次是 Make 或进程的 `DEPLOY_ENV`，最后读取 `infra/env/.env`。当前只配置 `local`。真实选择文件和各环境的 `password.env` 由 Git 忽略，模板和普通配置入库。

## 环境选择 `.env`

| 变量 | 当前值 | 职责 |
| --- | --- | --- |
| `DEPLOY_ENV` | `local` | 选择 `infra/env/local/`，该文件只允许这一项。 |

## 公共配置 `common.env`

| 变量 | 当前值 | 职责 |
| --- | --- | --- |
| `DOCA_ORIGIN` | `https://doca.cyds.com` | 浏览器站点来源。Nginx 生成器由此读取域名及 HTTPS 端口，省略端口时用 `443`。绝对地址、代理转发及登录来源需一致。 |
| `DOCA_SESSION_TTL_SECONDS` | `86400` | Web 会话有效期，单位为秒。 |
| `DOCA_MOBILE_SESSION_TTL_SECONDS` | `15552000` | 移动端会话有效期，单位为秒。 |
| `DOCA_AI_IMAGE_MAX_ATTEMPTS_PER_PAGE` | `5` | 每来源页的已提交付费生图次数上限。 |
| `DOCA_PLUGINS_DIR` | 留空，使用 `/data/plugins` | 插件安装与缓存位置。 |
| `DOCA_FILE_STORE_ID` | `local` | 使用的存储配置标识。 |
| `DOCA_FILE_STORES_JSON` | 本地存储，根目录 `/data/storage` | 描述存储后端和位置。切换路径不会移动旧附件。 |
| `DOCA_BOOK_BATCH_CHECKPOINTS` | `on` | 启用知识册批次检查点。 |

## 应用端口 `doca.env`

| 变量 | 当前值 | 职责 |
| --- | --- | --- |
| `PORT` | `39120` | Doca 在容器内监听的端口。入口把它传为 `DOCA_PORT`，同时用于 Compose 映射、Docker 健康检查和 `make status`。 |
| `DOCKER_PORT` | `39121` | 宿主机发布端口，固定绑定 `127.0.0.1`。Nginx 生成配置用它作为上游端口。 |

## Nginx 配置 `nginx.env`

| 变量 | 当前值 | 职责 |
| --- | --- | --- |
| `NGINX_LAN_IP` | `192.168.10.93` | 局域网直接访问的宿主机地址。地址变化时更新此项。 |
| `NGINX_LAN_CIDR` | `192.168.10.0/23` | 允许访问 HTTP 直连的局域网网段。局域网 IP 必须落在该网段。 |
| `NGINX_LAN_PORT` | `39120` | 浏览器用 IP 直连的 Nginx HTTP 端口。 |
| `NGINX_HTTP_PORT` | `80` | HTTP 跳转入口。用 IP 进入时跳到局域网端口，用域名进入时跳到 HTTPS。 |
| `NGINX_TLS_CERTIFICATE` | `/etc/nginx/ssl/app_local-doca/doca.cyds.com_bundle.crt` | Nginx 容器内的证书链路径。 |
| `NGINX_TLS_CERTIFICATE_KEY` | `/etc/nginx/ssl/app_local-doca/doca.cyds.com.key` | Nginx 容器内的私钥路径。这里只配置路径，私钥文件留在部署环境。 |

Nginx 的三个宿主机监听端口和 `DOCKER_PORT` 要互不相同；容器内的 `PORT` 可以与其中一个同号。生成器保留已有的 WebSocket 转发、500 MB 请求体上限和 300 秒代理读取超时。

## 外部连接与密钥 `password.env`

| 变量 | 当前设置 | 职责 |
| --- | --- | --- |
| `POSTGRES_HOST` | `host.docker.internal` | 容器可访问的 PostgreSQL 地址。 |
| `POSTGRES_PORT` | `5432` | PostgreSQL 的连接端口。 |
| `POSTGRES_DB` | `doc` | Doca 主库。 |
| `POSTGRES_USER` | `doc` | 应用连接账号。 |
| `POSTGRES_PASSWORD` | 本机私密文件 | 数据库密码，填写原值，连接串编码由脚本完成。 |
| `POSTGRES_WEBHOOK_DB` | `doc_webhooks` | 独立的 Webhook 库。 |
| `DOCA_CREDENTIAL_MASTER_KEY` | 本机私密文件 | Doca 持久凭据主密钥。现有站点必须保留原值。 |

本地 Compose 固定使用 PostgreSQL，不需要为此启动另一个数据库或 Redis 容器。上游独立部署选项见 [Doca 配置说明](../../docs/configuration.zh-CN.md)。
