# 本机试用

从仓库根目录操作。试用站必须连接已有 PostgreSQL 实例，附件使用新数据卷 `doca_doca_pg_data`。现有 Nginx 提供局域网 HTTP 和域名 HTTPS，两者使用同一个 Doca 容器与存储。容器上游仅绑定本机的 `127.0.0.1:39121`，Doca 的 `DOCA_ORIGIN` 为 `https://doca.cyds.com`。

| 配置文件 | 用途 |
| --- | --- |
| `infra/env/.env` | 只填写 `DEPLOY_ENV=local`。首次配置从同目录的 `.env.example` 复制。 |
| [common.env](../infra/env/local/common.env) | 站点域名、会话时长、应用参数及卷内文件存储位置。 |
| `infra/env/local/password.env` | 数据库连接参数及 `DOCA_CREDENTIAL_MASTER_KEY`。从同目录的 `password.env.example` 复制，权限设为 `0600`。旧站沿用原密钥，新站可用 `openssl rand -hex 32` 生成。 |

环境选择优先级依次是 `node infra/local/compose.mjs --env local …`、`make … DEPLOY_ENV=local` 或进程变量、`infra/env/.env`。当前仅提供 `local`。这个入口使用上面的配置，根目录 `.env` 属于单独运行基础 Compose 的配置。

本地入口把 PostgreSQL 用户名和原始密码编码后交给 Compose。主库是 `doc`，Webhook 库是 `doc_webhooks`，需在同一 PostgreSQL 实例上准备，并授予 Doca 账号两个库的初始化权限。旧 SQLite 试用数据卷保留为离线存档，新站首次启动使用空的 PostgreSQL 主库和新文件卷。

| 入口 | 行为 |
| --- | --- |
| `http://192.168.10.93:39120` | 在同一局域网内直接打开，无需配置 DNS、`hosts` 或证书 |
| `http://192.168.10.93` | 跳转到带端口的局域网地址 |
| `https://doca.cyds.com` | 域名入口，要求设备能解析域名并信任站点证书 |
| `http://127.0.0.1:39120` | 本机旧地址跳转到 HTTPS 域名 |

现有 Nginx 使用仓库里的[试用站配置](../infra/local/nginx/app_local-doca.conf)，本机安装位置是 `~/data/docker/nginx/conf.d/app_local-doca.conf`。复现时先准备配置指定路径下的证书和私钥，再安装配置并通过 `docker exec nginx nginx -t` 检查后重载。IP 入口使用未加密 HTTP，仅供可信局域网试用。使用域名的设备需将域名解析到 `192.168.10.93` 并信任站点证书。宿主机局域网地址变化时，更新 Nginx 中的 IP、网段及域名解析。

| 命令 | 用途 |
| --- | --- |
| `make trial` | 使用当前版本的官方发行镜像启动试用 |
| `make build` | 从当前 checkout 运行仓库 Dockerfile，构建以 Git 短提交号标记的镜像 |
| `make restart` | 运行上一步构建的本机镜像 |
| `make status` | 查看应用容器和 HTTP 健康状态 |
| `make config` | 静态检查 Compose 和配置文件，不重启服务 |

只更新部署配置后，可用 `make restart LOCAL_IMAGE=doca-local:b60ffee` 重用已构建的试用镜像。需要运行新提交的源码时，先执行 `make build`。

官方和本地镜像入口共用同一 Compose 项目和数据卷，适用于相同应用版本；跨版本更新另按发行说明执行。备份需同时保留 PostgreSQL 数据库、附件卷和主密钥。

首次管理员初始化入口为 `node infra/local/compose.mjs exec doca bash docker/admin.sh bootstrap`。个人 MCP 位于「个人设置 → MCP」，只读集成可选择仅授予 `document_read`，并按账号授权分享文档。Dify 联调时，从 Dify 容器确认域名可达且 HTTPS 证书受信任。
