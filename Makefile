COMPOSE := node infra/local/compose.mjs
LOCAL_IMAGE := doca-local:$(shell git rev-parse --short HEAD)

.PHONY: build restart trial status config nginx-config

build:
	DOCA_LOCAL_IMAGE=$(LOCAL_IMAGE) $(COMPOSE) build doca

restart: config
	DOCA_LOCAL_IMAGE=$(LOCAL_IMAGE) $(COMPOSE) up -d --no-build --pull never --wait doca

trial: config
	$(COMPOSE) up -d --no-build --wait doca

status:
	$(COMPOSE) ps
	$(COMPOSE) exec -T doca node -e 'require("node:http").get({host:"127.0.0.1",port:Number(process.env.DOCA_PORT),path:"/health",headers:{host:new URL(process.env.DOCA_ORIGIN).host}}, res => { if (res.statusCode !== 200) process.exitCode = 1; res.pipe(process.stdout); });'

config:
	$(COMPOSE) render-nginx > /dev/null
	$(COMPOSE) config --quiet

nginx-config:
	@mkdir -p artifacts/local-deploy
	@set -e; output=$$(mktemp artifacts/local-deploy/doca.XXXXXX); \
		trap 'rm -f "$$output"' EXIT; \
		$(COMPOSE) render-nginx > "$$output"; \
		mv "$$output" artifacts/local-deploy/app_local-doca.conf
	@printf '%s\n' artifacts/local-deploy/app_local-doca.conf
