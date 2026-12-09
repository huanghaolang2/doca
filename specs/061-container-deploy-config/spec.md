# 容器内解析部署配置

**Level**: standard
**Status**: implemented
**Created**: 2026-12-09
**Decision**: 在 Docker 中复用现有配置解析，宿主机执行 Compose。

## Scope

部署入口与运维文档；应用、数据库及凭据格式沿用现有契约。

## Acceptance

- **AC-001**: 无宿主机 Node 的 Make 命令使用原环境选择、卷和镜像。
- **AC-002**: 配置异常会终止部署，凭据不写入中间文件。

## Design

只读挂载 infra，使用 NUL 分隔传递配置，解析成功后宿主机启动 Compose。

## Tasks

- [x] T001 AC-001 更新 Make 与管理员入口。
- [x] T002 AC-002 验证配置错误阻断路径。

## Validation

**Result**: passed

AC-001 在仅含 Git、Make、Bash、Docker 和基础命令的 PATH 下，用独立 prod 配置和最小健康服务镜像执行 make build、restart、status，容器 healthy。现有 local 配置通过 make config。

AC-002 不存在的环境被拒绝，未执行 Compose；配置值通过匿名管道传递。未连接生产数据库或 COS。
