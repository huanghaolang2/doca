# 本地部署目录挂载与腾讯云 COS 实施方案

**Spec**: [spec.md](spec.md)

1. `compose.local.yaml` 将卷声明改为 `${DOCA_DATA_VOLUME:-doca_pg_data}:/data`。
2. `infra/local/compose.mjs`：
   - 读取 `doca.env` 的 `DATA_DIR`，若非空则解析为绝对路径、确保目录存在并作为 `DOCA_DATA_VOLUME` 传入 Compose。
   - 读取 `password.env` 的 `OBJECT_STORAGE_REGION`、`OBJECT_STORAGE_BUCKET`、`OBJECT_STORAGE_ACCESS_KEY_ID`、`OBJECT_STORAGE_ACCESS_KEY_SECRET`；若配置则注入 `cos` S3 存储到 `DOCA_FILE_STORES_JSON`，并校验 `DOCA_FILE_STORE_ID` 存在于 `stores`。
3. `infra/env/local/password.env.example` 与 `Makefile` 补充变量说明与 `validate` / `start` / `stop` / `down` / `logs` / `help` 目标。
4. 若本地库尚未产生业务文件，将 `storage_profiles` 切换激活为 `cos` 并实测 COS 上传与读取。
