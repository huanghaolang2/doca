# 公司版单机生产部署

**Level**: full
**Status**: implemented
**Created**: 2026-12-09
**Decision**: 增加生产部署边界，复用公司版镜像构建、OIDC、PostgreSQL 与 COS 契约。

## Scope

仅扩展部署入口与运维文档。

## Acceptance

- **AC-001**: 服务器通过环境选择文件运行 make build 和 make restart，使用生产项目与源码镜像。
- **AC-002**: 生产模板提供 HTTPS、持久化目录、数据库和 COS 配置，凭据排除在 Git 和构建上下文外。
- **AC-003**: 手册覆盖首次部署、已有数据、OIDC 回调及验证与恢复。
