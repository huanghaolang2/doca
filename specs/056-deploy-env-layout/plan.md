# 本地配置分层方案

**Spec**: [spec.md](spec.md)

- 环境选择文件仅允许 `DEPLOY_ENV`，入口发布 env 目录的公开样例，并验证目前支持的环境。
- 由 Compose 读取 `common.env`，入口从 `password.env` 读取凭据并把原主密钥和编码后的 PostgreSQL 连接串交给 Compose。应用收到的变量、镜像和挂载保持一致。
- 以实际 Compose 模型校验前后配置，核对容器启动时间及两个入口。用合成配置检查缺失与无效条件。出现差异时保留原部署，先查明原因。

| Acceptance | Verification |
| --- | --- |
| AC-001 | 比较规范化 Compose 模型的摘要，包括完整环境映射。 |
| AC-002 | 检查来源优先级、缺少密钥、Git 忽略和权限。 |
| AC-003 | 运行状态、容器标识和两个入口健康检查。 |
