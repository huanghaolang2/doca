# 本地部署目录挂载与腾讯云 COS 验证记录

**Spec**: [spec.md](spec.md)
**Result**: passed

| Acceptance | Result |
| --- | --- |
| AC-001 | `infra/env/local/doca.env` 配置 `DATA_DIR=.local/data` 后，`docker inspect doca-doca-1` 确认宿主机 `/Users/hhl/work/prod/doca/.local/data` 已绑定挂载到容器 `/data`。 |
| AC-002 | `infra/deploy/compose.mjs` 从 `password.local.env` 读取 `OBJECT_STORAGE_*` 并生成包含 `local` 与 `cos`（`https://cos.<region>.myqcloud.com`, `forcePathStyle: false`, `keyPrefix: "local"`）的 `DOCA_FILE_STORES_JSON`；密钥未写入 `doca.local.env`。 |
| AC-003 | `make validate`、`make config`、`make build`、`make restart` 与 `make status` 通过（`doca-doca-1` 状态 `healthy`）；`vitest run tests/file-store-config.test.ts tests/storage.test.ts`（26/26 通过）；容器内实测腾讯云 COS 上传到 `local/host/objects/...`、`HeadObject` 校验、读取与清理通过（`match: true`）。 |
