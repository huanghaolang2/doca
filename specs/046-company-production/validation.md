# Validation

**Spec**: [spec.md](spec.md)
**Result**: partial

- AC-001 隔离目录中选择 prod，make config 通过；Compose JSON 确认项目名、镜像标签、回环端口和持久卷，make -n build restart 确认命令序列。未在生产服务器执行。
- AC-002 样例连接串、PostgreSQL 后端和 COS 前缀解析通过，缺失 COS 密钥时校验拒绝。
- AC-003 手册核对认证回调、代理、持久化及恢复路径。实际公司账号与生产存储须在目标环境验收。
