# 本地 PostgreSQL 试用站实施记录

**Spec**: [spec.md](spec.md)
**Date**: 2026-12-05

## Decisions and boundaries

- [Compose 覆盖](../../compose.local.yaml)使用现有 PostgreSQL 实例和新 Docker 文件卷。Doca 账号仅使用各自指定的主库和 Webhook 库；连接参数从本地凭据文件读取。
- 现有 Nginx 配置把可信局域网 HTTP 和域名 HTTPS 转发至同一个回环上游。只在明确的 IP 入口映射同源请求及调整该入口的会话 cookie，以保留现有域名入口的 HTTPS 行为。见[本地端口配置记录](../043-local-deploy-ports/spec.md)。
- 本地配置和存储归部署环境所有。试用站停机时保全 PostgreSQL、附件卷和主密钥；旧 SQLite 卷可保留作离线存档。

## Acceptance mapping

| Acceptance | Verification |
| --- | --- |
| AC-001 | 核对容器驱动、卷、PostgreSQL 中的管理员与 Webhook 表。 |
| AC-002 | 核对直连、域名健康状态、登录会话及局域网来源限制。 |
| AC-003 | 检查凭据缺失、Git 忽略规则、Compose 和 Nginx 配置。 |
