# Doca 本地部署手册

本手册适用于当前 `local` 环境。使用已有 Docker、PostgreSQL 和 Nginx，启动一个 Doca 应用容器。各字段及当前值见[部署变量清单](VARIABLES.md)。

## 端口与访问路径

| 入口或环节 | 当前地址 | 调整位置 |
| --- | --- | --- |
| Doca 容器监听 | `0.0.0.0:39120` | [doca.env](../env/local/doca.env) 的 `PORT` |
| 宿主机回环上游 | `127.0.0.1:39121` | [doca.env](../env/local/doca.env) 的 `DOCKER_PORT` |
| 局域网 HTTP 直连 | `http://192.168.10.93:39120` | [nginx.env](../env/local/nginx.env) 的 `NGINX_LAN_IP`、`NGINX_LAN_PORT`、`NGINX_LAN_CIDR` |
| Nginx HTTP 跳转 | `80` | [nginx.env](../env/local/nginx.env) 的 `NGINX_HTTP_PORT` |
| 站点 HTTPS | `https://doca.cyds.com`（`443`） | [common.env](../env/local/common.env) 的 `DOCA_ORIGIN`，HTTPS 证书路径在 `nginx.env` |
| PostgreSQL | `host.docker.internal:5432` | 本机 `infra/env/local/password.env` 的 `POSTGRES_HOST`、`POSTGRES_PORT` |

两种浏览器入口都经 Nginx 转发到宿主机回环端口。容器监听端口和局域网入口恰好同为 `39120`，分属不同环节。内网 IP 可以直接打开登录页；域名入口需要正确的 DNS 或 `hosts` 解析和受信任的 HTTPS 证书。IP 入口使用普通 HTTP，只适用于可信局域网。

## 首次配置

1. 在仓库根目录，从 [环境选择模板](../env/.env.example) 初始化 `infra/env/.env`，内容为 `DEPLOY_ENV=local`。现有文件可直接保留。
2. 核对 `common.env`、`doca.env`、`nginx.env`。站点地址、LAN IP 和证书路径按实际环境填写。
3. 从 [凭据模板](../env/local/password.env.example) 初始化 `infra/env/local/password.env`，权限设为 `0600`。填入 PostgreSQL 账号密码和 Doca 主密钥。已有站点使用原密钥，新站可用 `openssl rand -hex 32` 生成。
4. 确认主库 `doc` 和独立的 Webhook 库 `doc_webhooks` 已在同一个 PostgreSQL 实例创建，Doca 账号拥有初始化权限。首次启动会初始化目标库的应用表。附件使用 Docker 卷 `/data/storage`，当前卷名为 `doca_doca_pg_data`。

## 校验、构建与启动

下列命令从仓库根目录执行。重复部署前可先记录当前镜像名和 Nginx 配置，换端口时在同一窗口调整应用与代理。

```sh
make config DEPLOY_ENV=local
make nginx-config DEPLOY_ENV=local
make build DEPLOY_ENV=local
make restart DEPLOY_ENV=local
make status DEPLOY_ENV=local
```

- `make config` 校验配置能否展开，不检查数据库密码能否登录，也不重启容器。
- `make nginx-config` 输出 `artifacts/local-deploy/app_local-doca.conf`。它只生成文件，不安装或重载 Nginx。
- `make build` 构建当前 Git 提交的本机镜像。只变更部署配置时也可直接重用现有镜像，例如 `make restart LOCAL_IMAGE=doca-local:b60ffee`。`make trial` 使用 Compose 中指定的发行镜像。
- 在新的空站上，可以使用 `node infra/local/compose.mjs exec doca bash docker/admin.sh bootstrap` 设置首个管理员。

## 安装或更新 Nginx 配置

本机已有 `nginx` 容器，宿主机目录是 `~/data/docker/nginx`。先准备 `nginx.env` 指向的容器内证书和私钥，再将生成文件安装为 `conf.d/app_local-doca.conf`。更新已有文件时保留一份旧配置。运行 `docker exec nginx nginx -t` 通过后，再运行 `docker exec nginx nginx -s reload`。

调整 `PORT` 后重建 Doca 容器即可；调整 `DOCKER_PORT` 后还要重新生成、校验并重载 Nginx。调整 Nginx 入口或证书只需更新代理；若改了 `DOCA_ORIGIN`，还需重建 Doca 并更新客户端解析或证书。回滚时恢复同一组端口、域名和旧配置，再分别验证代理和应用。

## 验收、日志与备份

```sh
make status
node infra/local/compose.mjs logs --tail 100 doca
curl --noproxy '*' -I http://192.168.10.93:39120/
```

确认局域网地址直接打开登录页，域名能通过 HTTPS 登录。代理支持 WebSocket，业务验收时用试用文档检查实时协作。备份包括两个 PostgreSQL 库、附件卷和原主密钥。日常重建沿用原卷；过去的 SQLite 试用卷仅保留为离线存档。
