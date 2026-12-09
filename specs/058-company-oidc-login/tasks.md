# 公司 OIDC 接入任务清单

**Spec**: [spec.md](spec.md)

- [x] T001 扩展 `identity-providers.ts` 支持无 `credential_ref` 的 OIDC `oidc.None()` 发现与换码，以及 `oidcProfile` / UserInfo 契约校验。AC-002、AC-003。
- [x] T002 更新 `identity.ts`、`accounts.ts` 与 `packages/core/src/modules/identity/accounts.ts` 支持无密钥 OIDC 就绪判断、`resource_codes` 准入与 `platform_admin` 同步。AC-001、AC-004。
- [x] T003 更新管理端 `authentication.tsx` 及多语言字典，使 OIDC 凭据名称可选并支持配置 `requirePlatformAccess` / `syncAdmin`。AC-001、AC-003、AC-004。
- [x] T004 在 `tests/identity.test.ts` 补充无密钥 OIDC、UserInfo 契约校验、`resource_codes` 拒绝与 `platform_admin` 同步测试，并更新 `docs/authentication.md` 与执行检查。AC-001、AC-002、AC-003、AC-004。
