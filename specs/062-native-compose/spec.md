# 原生 Compose 公司部署

**Level**: full
**Status**: implemented
**Created**: 2026-12-09
**Decision**: 用户同意一次性改用原生连接串和存储 JSON，移除部署脚本。

## Scope

本地与生产部署入口及配置格式。保留现有主密钥、数据、存储标识及前缀。

## Acceptance

- **AC-001**: Make 直接启动 Compose，无额外配置解析容器或脚本。
- **AC-002**: 原生必填变量缺失时在启动前拒绝；完整配置传到服务。
- **AC-003**: 提供配置转换、验证与回退说明。
