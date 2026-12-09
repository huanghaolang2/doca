# 公司版单机生产部署

在包含本次公司版源码及部署文件的 Git checkout 根目录执行。宿主机需有 Git、Make、Docker Engine、BuildKit 与 Docker Compose v2.24.4 或更新版本。Makefile 直接执行 docker compose，读取站点与凭据文件。服务器无需安装 Node.js 或 pnpm。构建时需能访问 Dockerfile 指定的镜像和包仓库。准备正式域名、TLS 证书及宿主机反向代理。

## 一次性配置

以下复制命令用于新服务器。已有配置请直接编辑，保留原密钥。

```sh
umask 077
printf 'DEPLOY_ENV=prod\n' > infra/env/.env
cp -n infra/env/prod/doca.prod.env.example infra/env/prod/doca.prod.env
cp -n infra/env/prod/password.prod.env.example infra/env/prod/password.prod.env
chmod 600 infra/env/prod/password.prod.env
```

- 在 `doca.prod.env` 填写实际 `DOCA_ORIGIN=https://域名`。创建 `DATA_DIR`，确保镜像内 node 用户可写。默认路径首次创建可执行 `sudo install -d -m 0750 -o 1000 -g 1000 /srv/doca/data`。上游默认绑定宿主机 127.0.0.1:39121。清除 shell 中覆盖模板的同名环境变量及 DEPLOY_ENV、COMPOSE_PROJECT_NAME。
- 在 `password.prod.env` 填 DOCA_DATABASE_URL 和 DOCA_WEBHOOK_DATABASE_URL，分别指向两个已创建的独立库。账号需能连接并在相应 schema 建表。宿主机数据库可用 host.docker.internal，确认监听地址、pg_hba 和防火墙允许容器连接。使用 SQL 业务插件时另填 DOCA_PLUGIN_DATABASE_URL，授权参见[插件数据库说明](../../docs/plugin-database-isolation.md)。
- 新站用 `openssl rand -hex 32` 生成持久主密钥。接已有公司站时使用原主库、Webhook 库、插件库（若有）、原主密钥和原 /data 内容，保留数据库里的 OIDC 配置、凭据与账号关联。上线切换前停止旧实例写入并备份各库、/data、配置及 COS 对象。
- 按凭据模板的完整 JSON 填写 DOCA_FILE_STORES_JSON。新站的 cos.keyPrefix 使用 prod；复用已有数据须沿用原前缀，如 local。核对原存储 ID 和文件位置，避免已有附件无法读取。

## 从旧公司版配置切换

先在服务器上备份原来的两份环境文件到仅部署账号可读的位置。继续使用原环境名、数据挂载目录、端口、数据库及主密钥。

1. 将原 POSTGRES_USER、POSTGRES_PASSWORD、POSTGRES_HOST、POSTGRES_PORT 和 POSTGRES_DB 组成 `postgresql://用户:密码@主机:端口/库名`。用户名、密码分别按 URL 编码，例如密码中的 @ 写作 %40。Webhook URL 用 POSTGRES_WEBHOOK_DB 替换库名。
2. 在私密文件填写存储 JSON，使用单引号包住整行 JSON 值，保留所有原 stores。cos 的 region、bucket、credentials.accessKeyId 和 credentials.secretAccessKey 分别来自原 OBJECT_STORAGE_REGION、OBJECT_STORAGE_BUCKET、OBJECT_STORAGE_ACCESS_KEY_ID 和 OBJECT_STORAGE_ACCESS_KEY_SECRET；endpoint 使用原地域。keyPrefix 沿用原 COS_KEY_PREFIX（旧 local 入口使用 local）。保留站点文件中的 DOCA_FILE_STORE_ID，把完整 DOCA_FILE_STORES_JSON 单独放入私密文件。
3. 运行 `make config` 静默检查必填值和 Compose 结构。上线前核对数据库名、HTTPS 来源、挂载路径和 COS 前缀；启动后用旧附件及新上传验证实际读写权限。回退部署配置时同时恢复上一版代码和备份的旧配置。

## HTTPS 入口

将正式域名指向服务器。宿主机 Nginx 的 HTTPS server 使用该域名及其证书，在 http 块定义以下 map，在该 server 中配置 location。80 端口重定向至正式 HTTPS 域名。若 Nginx 在容器内，需使用能访问宿主机回环的网络方式（例如 Linux host 网络）。

```nginx
map $http_upgrade $doca_prod_connection {
    default upgrade;
    '' close;
}
```

```nginx
location / {
    proxy_pass http://127.0.0.1:39121;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header X-Forwarded-For $remote_addr;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection $doca_prod_connection;
    proxy_read_timeout 300s;
    proxy_buffering off;
    proxy_request_buffering off;
    client_max_body_size 500m;
}
```

执行 nginx -t 成功后重载。调整 DOCKER_PORT 时同步修改 proxy_pass。

## 构建和上线

```sh
make build
make restart
make status
```

restart 只使用本次 Git 修订对应的本地公司镜像，等待健康检查。通过正式域名访问 /health。新库先用 `make bootstrap-admin` 初始化管理员，再按[认证说明](../../docs/authentication.md)配置公司 OIDC 的 issuer、client ID、凭据、允许来源及平台权限。已有库核对现有提供方，在公司身份平台登记管理界面显示的完整正式回调地址（含原提供方 UUID）。

使用测试账号从正式入口完成 OIDC 登录、文档保存与双人协作、附件上传下载；接旧库时另抽查一份历史附件。重启后复核同一文档。失败用 make logs 定位，妥善保管日志和凭据。

## 恢复

记录上一版 Git 修订、生产配置和备份时间。如果数据库及存储状态仍可供上一版使用，在上一版完整公司 checkout 和同一配置下运行 make build、make restart。若启动已改变持久状态，先停止新实例，保留故障现场，在隔离环境验证同一恢复点的数据库、/data、COS 和原主密钥后再切换流量。恢复备份会影响备份之后的写入，先确认恢复点。
