# 公司 OIDC 接入验证记录

**Spec**: [spec.md](spec.md)
**Result**: passed

| Acceptance | Result |
| --- | --- |
| AC-001 | `tests/identity.test.ts` 验证 OIDC 身份源留空 `credential_ref` 可创建并标记 `ready: true` 且出现在 `/auth/providers`，非 OIDC 类型留空返回 `400`。 |
| AC-002 | `tests/identity.test.ts` 验证无密钥 OIDC 换码不发送 `client_secret` 和 `Authorization` 头，完成 PKCE `S256`、state、nonce 与 RS256 签名校验并建立会话；原有带密钥 OIDC 测试全部保持通过。 |
| AC-003 | `tests/identity.test.ts` 验证 `requirePlatformAccess: true` 时强制调用 UserInfo，并在 `user_id` 与 `sub` 不符或 `platform_code` 与 `client_id` 不符时在回调阶段拒绝。 |
| AC-004 | `tests/identity.test.ts` 验证 `resource_codes` 为空时 `/auth/complete` 返回 `403`；`syncAdmin: true` 时按 `platform_admin` 同步 `users.admin` 为 `true` / `false`。 |

已通过本地隔离测试：`vitest run tests/identity.test.ts tests/i18n.test.ts`（49/49 通过）、`vitest run tests/service-credentials.test.ts`（6/6 通过）及 `node scripts/sdd-check.mjs`。全仓 `tsc --noEmit` 仅因未安装 `apps/desktop`、`apps/mobile` 与 `@smartdoca/web-plugin-registry` 工作区依赖而报缺失模块，本次修改文件无类型错误。真实公司 OIDC 服务联调需在配置好平台 `client_id`、回调地址与 SSO 允许来源后验收。
