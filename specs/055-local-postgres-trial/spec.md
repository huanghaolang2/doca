# 本地 PostgreSQL 试用站

**Level**: full
**Status**: verified
**Created**: 2026-12-05
**Decision**: 记录 12 月 4 日已确认的本地试用设置。使用已有 PostgreSQL，独立创建 Webhook 库，旧 SQLite 数据不迁移，提供局域网 IP 直连和域名 HTTPS。

## Scope

基线是 Doca `0.3.8` 本机镜像。范围为 Compose、凭据模板、现有 Nginx 的试用站配置和运行说明。风险来自数据库部署和浏览器入口的边界变化。核心应用、数据库 DDL 和持久格式沿用现有版本。

## Acceptance

- **AC-001**: 主库 `doc` 和独立的 `doc_webhooks` 使用 PostgreSQL。新文件卷与旧 SQLite 卷分开，启动及账号初始化不迁移旧数据。
- **AC-002**: 带端口的局域网地址直接返回登录页，域名 HTTPS 使用同一个应用实例。局域网代理仅转发与配置匹配的浏览器来源。
- **AC-003**: 缺少本地 PostgreSQL 凭据时拒绝启动。仓库提供凭据模板和 Nginx 配置，真实凭据、证书私钥及数据留在部署环境。

## Architecture and contracts

沿用现有 [PostgreSQL 和 Webhook 配置约定](../../docs/configuration.zh-CN.md)。生效方式见[本机试用说明](../../docs/local-trial.zh-CN.md)。

## Compatibility decision

用户确认旧试用数据无需迁移。旧卷保留离线，新实例初始化空的 PostgreSQL 和独立文件卷；不改变上游数据结构、协议或文件格式。
