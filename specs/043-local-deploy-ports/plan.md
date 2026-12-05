# 本地端口与运维文档实施方案

**Spec**: [spec.md](spec.md)

- 本地 Compose 启动入口从服务文件读取端口并注入应用与健康检查。
- Nginx 生成命令读取本地部署文件，生成配置到 `artifacts/local-deploy/`。现有端口和代理规则由模板重现。
- 文档区分应用的构建和重启、Nginx 的生成和重载、PostgreSQL 的准备和文件卷保管。
