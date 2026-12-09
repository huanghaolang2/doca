# 本地部署目录挂载与腾讯云 COS 对象存储

**Level**: full
**Status**: verified
**Created**: 2026-12-08
**Decision**: 支持通过本地部署配置指定宿主机 `/data` 目录挂载地址，并参考 `agents` 的 `password.env` 与 `Makefile` 接入腾讯云 COS（S3 兼容）作为 `DOCA_FILE_STORES_JSON` 中的 `cos` 存储后端。

## Scope

本变更覆盖本地部署配置与脚本：
- `compose.local.yaml` 与 `infra/local/compose.mjs`：支持从 `infra/env/local/doca.env` 读取可选 `DATA_DIR`（解析为绝对路径并创建目录）作为 `/data` 宿主机挂载源；未设置时保留原命名卷 `doca_pg_data`。
- `infra/env/local/password.local.env.example` 与 `infra/deploy/compose.mjs`：支持 `OBJECT_STORAGE_REGION`、`OBJECT_STORAGE_BUCKET`、`OBJECT_STORAGE_ACCESS_KEY_ID`、`OBJECT_STORAGE_ACCESS_KEY_SECRET`，在运行期注入 `DOCA_FILE_STORES_JSON` 的 `cos`（`provider: "s3"`, `endpoint: https://cos.<region>.myqcloud.com`, `forcePathStyle: false`, `keyPrefix: <env>`）配置，并校验 `DOCA_FILE_STORE_ID` 存在性，避免密钥落入 `doca.<env>.env`。
- `apps/server/src/services/file-store-config.ts`、`apps/server/src/adapters/storage.ts`、`apps/server/src/services/host-file-store.ts`：支持 S3 `keyPrefix`（第一层目录为环境名，如 `local/`、`prod/`）。

## Acceptance

- **AC-001**: 在 `infra/env/local/doca.env` 配置 `DATA_DIR` 后，`compose.local.yaml` 将该宿主机目录挂载到容器 `/data`；未配置时仍回退到命名卷 `doca_pg_data`。
- **AC-002**: 在 `password.<env>.env` 配置 `OBJECT_STORAGE_*` 后，`infra/deploy/compose.mjs` 生成包含 `local` 与 `cos`（腾讯云 COS endpoint、`forcePathStyle: false` 与 `keyPrefix: <env>`）的 `DOCA_FILE_STORES_JSON`；凭据不写入 `doca.<env>.env` 或版本控制文件；部分配置或 `DOCA_FILE_STORE_ID` 缺失时在启动前报错。
- **AC-003**: `make validate`、`make config` 与 `make status` 通过，且本地容器在 `DOCA_FILE_STORE_ID=cos` 下正常启动并通过文件上传/读取验证，COS 对象物理路径以环境名（如 `local/`）作为第一层目录。

## Compatibility decision

保持 `compose.yaml` 与现有 `DOCA_FILE_STORE_ID` / `DOCA_FILE_STORES_JSON` 契约不变。`local` 存储条目始终保留在 `DOCA_FILE_STORES_JSON` 中以兼容已引用的本地对象；未配置 `DATA_DIR` 时保留原有 `doca_pg_data` 卷名。
