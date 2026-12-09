# 公司 OIDC 公共客户端与 UserInfo 权限接入

**Level**: full
**Status**: verified
**Created**: 2026-12-08
**Decision**: 按公司 OIDC 接入规范支持无 `client_secret` 的公共客户端（PKCE `S256` + `none`），并增加公司 UserInfo 契约校验与 `resource_codes` 平台准入/管理员映射。

## Scope

本变更覆盖身份源配置、OIDC 登录适配器、登录完成处理及管理端配置界面：
- OIDC 身份源支持无 `credential_ref`（`""`）的公共客户端，Token 端点采用 `none` 认证 + PKCE `S256`；有凭据的身份源保持原 `client_secret` 行为不变。
- OIDC `protocol_config` 支持配置公司平台契约校验（`requirePlatformAccess`）与管理员映射（`syncAdmin`）。启用后强制拉取 UserInfo，校验 `sub`、`user_id`、`name`、`platform_code`、`resource_codes` 五项必返字段及绑定关系，并检查 `resource_codes` 非空准入；若启用 `syncAdmin`，按 `platform_admin` 同步 `users.admin`。
- 不修改数据库表结构，不引入新的迁移脚本；继续复用 `auth_providers.credential_ref` 与 `auth_providers.protocol_config`。
- 令牌持久刷新、全局注销（`end_session_endpoint`）及第 8.2 节 1800s 恢复上下文不在本次范围内。

## Acceptance

- **AC-001**: 管理端及 `POST/PUT /api/v1/admin/auth/providers` 允许 OIDC 身份源留空 `credential_ref`；非 OIDC 类型仍强制要求非空 `credential_ref`。留空的 OIDC 身份源视为已就绪（`ready: true` / `available: true`），可在 `/api/v1/auth/providers` 暴露并参与可用登录方式检查。
- **AC-002**: 留空 `credential_ref` 的 OIDC 身份源使用 `oidc.None()` 发起 Discovery 与授权码换取，不发送 `client_secret` 或 HTTP Basic 认证头，并正确校验 PKCE `S256`、state、nonce 与 RS256 ID Token 签名。已配置 `credential_ref` 的 OIDC 身份源保持原有行为。
- **AC-003**: 启用平台权限契约校验（`requirePlatformAccess: true`）时，OIDC 回调强制调用 `userinfo_endpoint`，校验 `user_id === sub`、非空非空白 `name`、`platform_code === client_id` 与字符串数组 `resource_codes`，并在格式或绑定不符时拒绝登录。
- **AC-004**: 启用 `requirePlatformAccess` 后，登录完成时校验 `resource_codes` 至少包含一项有效权限码，否则返回 `403` 拒绝登录；启用 `syncAdmin` 时，按 `resource_codes` 是否包含 `platform_admin` 更新用户的 `admin` 状态。

## Compatibility decision

保持 `auth_providers`、`auth_identities`、`auth_flows` 表结构与现有已配置 `credential_ref` 的 OIDC/OAuth2/社交身份源行为完全不变。仅当 `type === "oidc"` 且 `credential_ref === ""` 时启用 `none` 认证；仅当 `protocol_config` 显式启用 `requirePlatformAccess` 时强制执行公司 UserInfo 契约与 `resource_codes` 准入检查。
