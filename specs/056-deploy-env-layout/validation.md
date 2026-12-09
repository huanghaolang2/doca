# 本地分层验证

**Spec**: [spec.md](spec.md)
**Result**: passed

| Acceptance | Result |
| --- | --- |
| AC-001 | `make config DEPLOY_ENV=local` 成功。新旧入口以同一镜像解析的完整 Compose 模型摘要相同。旧模型在修改前已与运行容器的环境映射核对。 |
| AC-002 | 合成配置验证脚本 `--env`、进程值和选择文件的顺序，验证缺少选定文件的原主密钥、选择文件混入其他键或环境未配置时均拒绝。实际凭据文件保持 `0600`，被 Git 忽略。 |
| AC-003 | `make status` 报告原容器健康。分层前后容器标识及启动时间相同。本机访问局域网地址和 HTTPS 健康端点均返回 `200`。 |

范围为本机 `local`，镜像 `doca-local:b60ffee`。本次命令验证未重启服务，也未部署生产环境。
