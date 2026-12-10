# `-include`: sem .env o make não quebra antes de mostrar o erro útil (ver `check-env`).
-include .env

MAKEFLAGS += --no-print-directory

DOCKERFILE := docker-compose.${APP_ENV}.yml
APP_NAME := white-label-utility-list-front
SERVER_NAME := white-label-utility-list-server
MIGRATE_NAME := white-label-utility-list-migrate

# Em homolog/produção a imagem do app é só o output standalone (sem drizzle-kit/tsx):
# migração, seed e limpeza rodam no container de uso único `migrate`.
IS_DEPLOY := $(filter homolog production,$(APP_ENV))
IMAGE_TAG ?= $(shell git rev-parse --short HEAD 2>/dev/null || echo latest)

check-env:
	@test -f .env || (echo "Arquivo .env não encontrado. Rode: cp .env.example .env" && exit 1)
	@test -n "$(APP_ENV)" || (echo "APP_ENV não definido no .env (local, homolog ou production)." && exit 1)

f :=
art:
	@cat configs/scripts/arts/${f}.txt
	@echo

echo-system:
	@make art f=system

echo-buda:
	@make art f=buda

build:
	@docker compose -f $(DOCKERFILE) build --no-cache

build-cache:
	@docker compose -f $(DOCKERFILE) build

install-deps:
	@docker compose -f $(DOCKERFILE) run --rm $(APP_NAME) npm install

ifeq ($(IS_DEPLOY),)
db-migrate:
	@docker compose -f $(DOCKERFILE) exec $(APP_NAME) npm run db:migrate

db-seed:
	@docker compose -f $(DOCKERFILE) exec $(APP_NAME) npm run db:seed

db-cleanup-tokens:
	@docker compose -f $(DOCKERFILE) exec $(APP_NAME) npm run db:cleanup-tokens
else
db-migrate:
	@docker compose -f $(DOCKERFILE) run --rm $(MIGRATE_NAME) npm run db:migrate

db-seed:
	@docker compose -f $(DOCKERFILE) run --rm $(MIGRATE_NAME) npm run db:seed

db-cleanup-tokens:
	@docker compose -f $(DOCKERFILE) run --rm $(MIGRATE_NAME) npm run db:cleanup-tokens
endif

logs:
	@docker logs $(APP_NAME)

watch:
	@docker compose -f $(DOCKERFILE) up

clear-up:
	@docker compose -f $(DOCKERFILE) up -d

up:
	@make clear-up
	@make echo-system

down:
	@docker compose -f $(DOCKERFILE) down

restart:
	@make down
	@make up

# Nova versão do app: builda imagens tagueadas pelo commit, migra o banco e só então troca o container.
# A tag anterior continua na máquina — é o que permite o `make rollback`.
update-build:
	@IMAGE_TAG=$(IMAGE_TAG) docker compose -f $(DOCKERFILE) build $(MIGRATE_NAME) $(APP_NAME)
	@IMAGE_TAG=$(IMAGE_TAG) docker compose -f $(DOCKERFILE) run --rm $(MIGRATE_NAME)
	@IMAGE_TAG=$(IMAGE_TAG) docker compose -f $(DOCKERFILE) up -d --no-deps $(APP_NAME)
	@echo "App rodando com a imagem $(APP_NAME):$(IMAGE_TAG)"

# Volta o app para uma imagem já buildada, sem rebuild: make rollback tag=<commit curto>
# Atenção: migrações não são revertidas automaticamente — só faça rollback para uma
# versão compatível com o schema atual (migrações aditivas, como as deste projeto, são).
tag :=
rollback:
	@test -n "$(tag)" || (echo "Uso: make rollback tag=<commit>   (tags disponíveis: docker image ls $(APP_NAME))" && exit 1)
	@IMAGE_TAG=$(tag) docker compose -f $(DOCKERFILE) up -d --no-deps --no-build $(APP_NAME)
	@echo "App voltou para a imagem $(APP_NAME):$(tag)"

health:
	@docker inspect --format '{{.State.Health.Status}}' $(APP_NAME)

c :=
exec:
	@docker compose -f $(DOCKERFILE) exec $(APP_NAME) $(c)

in-front:
	@docker compose -f $(DOCKERFILE) exec -it white-label-utility-list-front /bin/sh

lint:
	@make exec c="npm run lint"

typecheck:
	@make exec c="npm run typecheck"

test:
	@make exec c="npm test"

logs-server:
	@docker logs $(SERVER_NAME)

d :=
certbot:
	@docker compose -f $(DOCKERFILE) exec $(SERVER_NAME) certbot --nginx -d $(d)

certbot-renew:
	@docker compose -f $(DOCKERFILE) exec $(SERVER_NAME) certbot renew --nginx

nginx-reload:
	@docker compose -f $(DOCKERFILE) exec $(SERVER_NAME) nginx -s reload

s :=
t :=
m :=
step:
	@echo
	@echo "█▓▒░ \033[38;2;255;196;12m[$(s)/$(t)]\033[0m $(m)"
	@echo

last-step:
	@echo
	@echo "░▒▓█ \033[38;2;22;198;12mWhite Label Utility List\033[0m working!!!"
	@echo
	@make echo-buda
	@echo "\033[38;2;170;0;255m🞮\033[0m Vinícius Nolêto"
	@echo "\033[38;2;170;0;255m🞉\033[0m GitHub: \033[38;2;88;166;255mhttps://github.com/viniciusNoleto\033[0m"
	@echo "\033[38;2;170;0;255m🞉\033[0m LinkedIn: \033[38;2;88;166;255mhttps://www.linkedin.com/in/vin%C3%ADcius-nol%C3%AAto-de-ara%C3%BAjo\033[0m"
	@echo

install: check-env
	@make echo-system
	@make step s=1 t=6 m="Building the Docker image..."
	@make build
	@make step s=2 t=6 m="Installing dependencies (npm install)..."
	@make install-deps
	@make step s=3 t=6 m="Starting the containers..."
	@make clear-up
	@make step s=4 t=6 m="Running database migrations..."
	@make db-migrate
	@make step s=5 t=6 m="Running database seeds..."
	@make db-seed
	@make step s=6 t=6 m="Finishing installation..."
	@make last-step
