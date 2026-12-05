COMPOSE := node infra/local/compose.mjs
LOCAL_IMAGE := doca-local:$(shell git rev-parse --short HEAD)

.PHONY: build restart trial status config

build:
	DOCA_LOCAL_IMAGE=$(LOCAL_IMAGE) $(COMPOSE) build doca

restart:
	DOCA_LOCAL_IMAGE=$(LOCAL_IMAGE) $(COMPOSE) up -d --no-build --pull never --wait doca

trial:
	$(COMPOSE) up -d --no-build --wait doca

status:
	$(COMPOSE) ps
	$(COMPOSE) exec -T doca node -e 'require("node:http").get("http://127.0.0.1:39120/health", { headers: { host: new URL(process.env.DOCA_ORIGIN).host } }, res => { if (res.statusCode !== 200) process.exitCode = 1; res.pipe(process.stdout); });'

config:
	$(COMPOSE) config --quiet
