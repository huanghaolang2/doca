# Validation

**Spec**: [spec.md](spec.md)
**Result**: passed

- AC-001 独立 prod 项目用相同 Makefile 和 Compose 配置、最小健康服务镜像实际执行 build、restart、status，容器 healthy。
- AC-002 仅提供旧字段时 restart 被拒绝；本机 local 配置在转换前后比较两个连接串、主密钥和完整存储 JSON 相等，make config 通过。
- AC-003 已核对凭据模板、既有附件前缀及回退说明；未连接 Ubuntu 生产实例，未进行生产业务验收。
