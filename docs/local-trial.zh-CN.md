# 本机试用

本地试用站使用已有 PostgreSQL 和 Nginx。局域网入口是 `http://192.168.10.93:39120`，域名入口是 `https://doca.cyds.com`。两者访问同一套账号、数据库和附件。

- [本地部署手册](../infra/deploy/README.md)说明首次配置、全部端口、构建与启动、Nginx 更新和验收步骤。
- [部署变量清单](../infra/deploy/VARIABLES.md)列出每个配置文件、当前值、端口关系和修改位置。

在仓库根目录执行 `make status` 查看运行状态，`make validate` 与 `make config` 做静态检查；外部 Nginx 使用 [app_local-doca.conf](../infra/nginx/conf.d/app_local-doca.conf)。只重启当前试用镜像时可用 `make restart LOCAL_IMAGE=doca-local:b60ffee`。修改源码后先执行 `make build`。

个人 MCP 位于「个人设置 → MCP」，可用仅授予 `document_read` 的令牌读取已授权文档。Dify 联调时，从 Dify 容器确认域名可达且证书受信任。
