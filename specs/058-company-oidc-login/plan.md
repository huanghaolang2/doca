# 公司 OIDC 接入实施方案

**Spec**: [spec.md](spec.md)

## 设计与受影响模块

1. **OIDC 协议配置与适配器**（[identity-providers.ts](file:///Users/hhl/work/prod/doca/apps/server/src/adapters/identity-providers.ts)）
   - 解析 OIDC `protocol_config`（`oidcProfile(raw)`）：`requirePlatformAccess`（boolean，默认 `false`）、`syncAdmin`（boolean，默认 `false`）。
   - `configuration(p)`：当 `p.type === "oidc" && !p.credential_ref` 时，调用 `oidc.discovery(new URL(issuer), p.client_id, undefined, oidc.None(), ...)`；否则保持 `secret(p)`。
   - `validate(p)`：当 `p.type === "oidc" && !p.credential_ref` 时不校验 `secret(p)`；校验 `oidcProfile(p.protocol_config)` 格式。
   - `exchange(...)`：当 `requirePlatformAccess` 为 `true` 时，强制要求 `userinfo_endpoint` 并调用 `oidc.fetchUserInfo`，校验 `user_id === claims.sub`、`name` 非空非空白、`platform_code === p.client_id`、`resource_codes` 为字符串数组，并将 `resourceCodes` 附带到返回的 `Identity` 中。

2. **路由与账号策略**（[identity.ts](file:///Users/hhl/work/prod/doca/apps/server/src/routes/identity.ts)、[accounts.ts](file:///Users/hhl/work/prod/doca/apps/server/src/routes/accounts.ts)、[packages/core/src/modules/identity/accounts.ts](file:///Users/hhl/work/prod/doca/packages/core/src/modules/identity/accounts.ts)）
   - `providerSchema` 允许 `credential_ref` 为空字符串，并在 `save()` 中对非 `oidc` 类型强制要求非空 `credential_ref`。
   - `providerReady(credentialRef, type)` 在 `(type === "oidc" && !credentialRef) || hasSecret(credentialRef)` 时返回 `true`，同步更新 `/auth/providers`、`/me/identities`、`/admin/auth/providers`、解除绑定检查与 `availableLoginMethods` 中的就绪判断。
   - `POST /api/v1/auth/complete` 在 `login` 流程中，若 `requirePlatformAccess` 为 `true`，校验 `identity.resourceCodes` 非空（否则 `403`）；若 `syncAdmin` 为 `true`，按 `resourceCodes.includes("platform_admin")` 同步 `users.admin`。

3. **管理端界面与权威文档**（[authentication.tsx](file:///Users/hhl/work/prod/doca/apps/web/src/features/auth/authentication.tsx)、[i18n catalogs](file:///Users/hhl/work/prod/doca/packages/i18n/src/catalogs)、[docs/authentication.md](file:///Users/hhl/work/prod/doca/docs/authentication.md)）
   - 当 `draft.type === "oidc"` 时，`credential_ref` 设为选填，并增加「校验平台权限码 (`resource_codes`)」与「同步 `platform_admin` 为管理员」开关（写入 `protocol_config`）。
   - 更新 `docs/authentication.md` 记录 OIDC 公共客户端（`none` + PKCE）及平台权限码校验行为。
