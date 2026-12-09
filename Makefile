SHELL := /bin/bash
.DEFAULT_GOAL := help

COMPOSE := node infra/deploy/compose.mjs
ifeq ($(wildcard infra/env/.env),)
DEPLOY_ENV ?= local
endif
ifneq ($(strip $(DEPLOY_ENV)),)
COMPOSE += --env $(DEPLOY_ENV)
endif
LOCAL_IMAGE ?= doca-local:$(shell git rev-parse --short HEAD)
DOCA_NPM_REGISTRY ?=

.PHONY: help validate config build start restart stop down ps logs status

help:
	@echo "Doca 部署命令："
	@echo "  make validate                  校验环境配置、目录挂载与对象存储凭据"
	@echo "  make config                    静态校验 Compose 配置"
	@echo "  make build                     构建本地镜像（支持 DOCA_NPM_REGISTRY=...）"
	@echo "  make start / make restart      启动或重建本地 Doca 容器"
	@echo "  make stop / make down          停止或移除本地 Doca 容器"
	@echo "  make ps / make logs            查看容器状态与日志"
	@echo "  make status                    检查容器健康端点"

validate:
	@$(COMPOSE) validate

config: validate
	@$(COMPOSE) config --quiet

build: validate
	DOCA_LOCAL_IMAGE=$(LOCAL_IMAGE) DOCA_BUILD_REV=$(shell git rev-parse --short HEAD) $(COMPOSE) build $(if $(DOCA_NPM_REGISTRY),--build-arg DOCA_NPM_REGISTRY=$(DOCA_NPM_REGISTRY)) doca

start: config
	DOCA_LOCAL_IMAGE=$(LOCAL_IMAGE) DOCA_BUILD_REV=$(shell git rev-parse --short HEAD) $(COMPOSE) up -d --no-build --pull never --wait doca

restart: config
	DOCA_LOCAL_IMAGE=$(LOCAL_IMAGE) DOCA_BUILD_REV=$(shell git rev-parse --short HEAD) $(COMPOSE) up -d --no-build --pull never --force-recreate --wait doca

stop:
	@$(COMPOSE) stop doca

down:
	@$(COMPOSE) down --remove-orphans

ps:
	@$(COMPOSE) ps

logs:
	@$(COMPOSE) logs --tail 200 -f doca

status:
	@$(COMPOSE) ps
	@$(COMPOSE) exec -T doca node -e 'require("node:http").get({host:"127.0.0.1",port:Number(process.env.DOCA_PORT),path:"/health",headers:{host:new URL(process.env.DOCA_ORIGIN).host}}, res => { if (res.statusCode !== 200) process.exitCode = 1; res.pipe(process.stdout); });'
