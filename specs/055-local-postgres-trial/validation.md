# 本地试用配置验证

**Spec**: [spec.md](spec.md)
**Result**: passed

## Scope

12 月 4 日和 12 月 5 日在本机 Docker Desktop 验证。运行镜像 `doca-local:b60ffee`，PostgreSQL `18.4`。以下记录仅适用于本机试用部署。

| Acceptance | Result |
| --- | --- |
| AC-001 | 容器报告 `DOCA_DATABASE=postgres`；新卷内无 SQLite 数据库，旧卷仍存在。首次初始化后 `doc` 有管理员且无迁入资源，`doc_webhooks` 有投递表。 |
| AC-002 | 本机经局域网 IP 取得登录页 `200`，无需跳转。IP 和 HTTPS 入口的管理员登录、会话及退出通过。局域网来源不匹配时返回 `403`。归档 Nginx 配置与生效文件一致。 |
| AC-003 | 合成密码验证了连接串的特殊字符编码，空密码阻止 Compose 启动。真实配置和私钥在 Git 忽略范围内，实际 Compose 与 Nginx 配置检查通过。 |

未从第二台设备或公网做访问验收，未新建生产站点。浏览器已接受本机试用证书，严格要求 Authority Key Identifier 的 TLS 客户端可能拒绝该证书。真实协作编辑测试使用此前的独立试用库，未写入现有业务文档。
