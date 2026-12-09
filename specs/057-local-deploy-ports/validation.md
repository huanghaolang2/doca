# 本地端口与文档验证

**Spec**: [spec.md](spec.md)
**Result**: passed

| Acceptance | Result |
| --- | --- |
| AC-001 | 隔离配置使用另一组端口，Compose 模型、容器监听参数和回环映射一致。用临时 HTTP 服务执行生成的健康检查，确认读取运行端口并发送期望的 Host。 |
| AC-002 | `make nginx-config` 输出与已运行配置逐字节一致，现有 `nginx -t` 通过。另一组 Nginx 端口生成的配置在隔离容器中通过 `nginx -t`，冲突与超范围端口在生成前拒绝。 |
| AC-003 | 手册、变量清单、文档链接及 SDD 检查通过。`make config`、`make status` 通过；本机访问局域网地址无需跳转，HTTPS 健康端点返回 `200`。 |

本次未重启 Doca 或重载 Nginx。替代端口仅用于配置和健康检查验证，未用于线上试用站。
