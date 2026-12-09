# Doca 本地部署配置分层

**Level**: full
**Status**: verified
**Created**: 2026-12-05
**Decision**: 按用户要求参考 Agents 的 `infra/env` 分层，适配 Doca 已运行的本地 PostgreSQL 试用部署。

## Scope

本地 Make 入口按 `--env`、进程或 Make 的 `DEPLOY_ENV`、`infra/env/.env` 的顺序选环境。`common.env` 保存普通部署参数，`password.env` 保存数据库连接参数和凭据主密钥。当前仅配置 `local`。范围涉及部署和密钥来源，因此使用 full。

## Acceptance

- **AC-001**: 本地入口读到同一份普通参数和数据库连接，解析得到的 Compose 配置与调整前一致。
- **AC-002**: 密钥保留原值并留在被 Git 忽略的凭据文件中，缺少密钥或无效环境时在调用 Docker 前报错。
- **AC-003**: 本地状态检查通过。运行容器和数据卷保持原状态，两个访问入口继续可用。

## Compatibility decision

本地部署入口使用新目录布局，根 `.env` 保留原样供原来的基础 Compose 用途。本次只把原密钥放入新的本地凭据文件，不做回退读取、不改变量的运行含义，也不转换数据库或附件数据。
