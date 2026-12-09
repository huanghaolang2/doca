# 本地部署目录挂载与腾讯云 COS 任务清单

**Spec**: [spec.md](spec.md)

- [x] T001 更新 `compose.local.yaml` 与 `infra/local/compose.mjs` 支持 `DATA_DIR` 宿主机目录挂载与 `OBJECT_STORAGE_*` 腾讯云 COS 注入校验。AC-001、AC-002。
- [x] T002 更新 `infra/env/local/password.env.example`、`infra/env/local/doca.env`、`infra/env/local/common.env` 与 `Makefile` 对齐 `agents/Makefile` 常用运维命令。AC-001、AC-002、AC-003。
- [x] T003 配置本地 `password.env` 与 `storage_profiles`，运行 `make validate`、`make config`、`make restart` 及真实腾讯云 COS 上传读取验证。AC-003。
