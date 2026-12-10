# Correções após a revisão do painel

> Documento **não rastreado** (a pasta `docs/` não está no git). Nada foi commitado: todas as mudanças estão no working tree para você revisar, commitar e fazer push.
>
> - Análise que originou este trabalho: `project-reviews/2026-11-10-1716-white-label-utility-list/report.md`. As notas individuais de cada avaliador estão em `panel-notes.md`, na mesma pasta.
> - Data: 2026-11-10.
> - Contexto da análise: vaga de Desenvolvedor Pleno Fullstack Next.js.

---

## 1. Resumo em uma página

O painel (tech lead, team lead e PO) deu **6 / 4 / 6**. Os problemas não estavam na interface, que estava consistente. Estavam nos bastidores:

| # | Problema apontado | Quem apontou | Situação |
|---|---|---|---|
| A | Rotação do refresh token com *race condition* (duas abas deslogavam o usuário) | Tech lead, team lead | ✅ Corrigido e coberto por teste de concorrência |
| B | Proxy e client como dois "donos" do mesmo par de tokens | Tech lead | ✅ Corrigido (servidor é o único dono) |
| C | Tokens em cookie legível por JavaScript (sem `httpOnly`) | Tech lead, team lead | ✅ Corrigido |
| D | Deploy de homolog/produção não passava as variáveis de ambiente ao app | Team lead | ✅ Corrigido e verificado com build real |
| E | Migração manual e fora do fluxo de deploy; sem rollback | Team lead | ✅ Corrigido |
| F | Observabilidade zero (sem health check, sem `error.tsx`, access log desligado) | Team lead | ✅ Corrigido (exceto Sentry, ver §6) |
| G | Nenhum teste no servidor e nenhuma CI | Os três | ✅ 42 testes de integração + CI completa |
| H | Export e `per_page` sem limite (um usuário comum derrubava o container) | Os três | ✅ Corrigido |
| I | Validação do servidor só olhava "obrigatório" | Tech lead | ✅ Corrigido |
| J | Filtro de select por substring ("Ativo" trazia "Inativo") | Tech lead, PO | ✅ Corrigido |
| K | Integridade referencial: colunas órfãs, 500 ao excluir lista, sem UNIQUE | Tech lead, PO | ✅ Corrigido |
| L | Reorder e partes de objeto como N requisições paralelas, sem transação | Tech lead | ✅ Corrigido |
| M | Tabelas de token crescendo sem limite e sem índices | Tech lead, team lead | ✅ Corrigido |
| N | Admin conseguia rejeitar a si mesmo; rejeitado via mensagem errada | PO, tech lead | ✅ Corrigido |
| O | Nada de LGPD (sem consentimento, sem exclusão de conta) | PO | ✅ Mínimo implementado |
| P | `.claude/rules` descrevia outro projeto (`src/`, `cursusClient`, MSW) | Team lead | ✅ Corrigido |
| Q | Código morto e dependências (`jose`, `js-cookie`, `ErrorBoundary`, `types.d.ts`) | Tech lead, team lead | ✅ Removido |
| R | Rebrand incompleto (fallback de marca, manifest vazio, `lang` fixo, nome do export) | PO | ✅ Corrigido |
| S | Login sem rate limit e com diferença de tempo que entregava quais e-mails existem | Tech lead | ✅ Corrigido |
| T | Bug de closure no `useValidatedFormState` e lint quebrado no `useNotFirstEffect` | Tech lead | ✅ Corrigido |
| — | Screenshots/demo, licença, promover admin, Sentry, histórico de commits | PO, team lead | ⏸️ **Não feito.** Depende de decisão sua (§6) |

**Verificação final**, toda executada nesta sessão:

| Verificação | Resultado |
|---|---|
| `npm run lint` | 0 erros (7 avisos que já existiam antes) |
| `npm run typecheck` | `next typegen` + `tsc` limpos |
| Testes unitários | **189/189** |
| Testes de integração (Postgres real) | **42/42** |
| Testes E2E (Playwright, browser real) | **31/31** |
| Build de produção do `Dockerfile.deploy` | OK; a imagem sobe `healthy` e o estágio `migrator` aplica as migrações |

---

## 2. Como as correções se relacionam (o mapa)

As correções não são independentes. São quatro "eixos", e cada um só fica de pé com todas as suas peças.

```
EIXO 1: SESSÃO
  C (cookies httpOnly) ──► B (um único dono dos tokens) ──► A (rotação atômica + janela de tolerância)
        │                         │                                  │
        │                         ├─► proxy repassa os cookies novos à requisição
        │                         └─► appClient: 409 = "repita", blob passa pelo refresh
        └─► CSRF coberto por SameSite=Strict ──► rotas de API autenticam pelo cookie
  M (limpeza + índices) existe porque A cria uma linha nova a cada 2 min
  S (rate limit) protege o ponto de entrada da sessão

EIXO 2: DADOS
  I (validação por tipo) ──► normalização de vazios no formato do front (bug achado pelo E2E)
  J (select por igualdade) ──► exige rótulo único na lista ──► K (renomear item propaga aos registros)
  K (UNIQUE em object_fields) ──► obrigou L (sync transacional que remove antes de criar)
  L (reorder em lote) ──► mesma infraestrutura transacional (applyPositionChanges, ApiRouteError)

EIXO 3: OPERAÇÃO
  D (env_file) ──► validação de env no boot ──► guarda de fase de build (next build sem banco)
       └─► F (health check) ──► nginx só sobe com o app saudável
  E (container migrate) ──► app só sobe após migrar ──► tags por commit ──► rollback

EIXO 4: CONFIANÇA (o que impede regressão)
  G (testes de integração) ──► G (CI) ──► gate para tudo acima
  P (regras corretas + seção "lado servidor" no AGENTS.md) ──► quem vier depois mantém o padrão
```

Os detalhes de cada eixo estão a seguir.

---

## 3. Eixo 1: Sessão e autenticação

### 3.1 Rotação atômica do refresh token (problema A)

**O que estava errado.** `rotateSession` em `libs/auth/refreshToken.ts` fazia:

1. `SELECT` do token;
2. checava `is_revoked` em JavaScript;
3. `UPDATE` para revogar;
4. emitia um par novo.

Tudo isso sem transação. Com duas requisições ao mesmo tempo usando o mesmo refresh token, podia acontecer uma de duas coisas:

- as duas passavam pela checagem e emitiam **dois pares válidos** na mesma família;
- a segunda via o token já revogado, concluía **"reuso, possível roubo"** e revogava a família inteira, o que deslogava um usuário legítimo.

Com access token de 2 minutos, isso acontecia o tempo todo com duas abas abertas.

**O que foi feito.**
- O token passa a ser **reivindicado** com um único `UPDATE … SET is_revoked = true, revoked_at = now() WHERE token_hash = $1 AND is_revoked = false RETURNING *`, dentro de `db.transaction`. O Postgres garante que só uma transação altera a linha. A outra recebe zero linhas, porque o `UPDATE` concorrente espera o lock e reavalia o `WHERE`.
- Nova coluna `refresh_tokens.revoked_at`. Quem perde a corrida olha esse campo:
  - **rotacionado há menos de 10 s** (`REFRESH_ROTATION_GRACE_MS`): devolve `concurrent`, sem punir ninguém;
  - **mais antigo que isso**: é reuso de verdade e a família inteira é revogada, como antes.
- A emissão do par novo (`issueTokenPair`) acontece na mesma transação. Ou sai tudo, ou nada.

**Por quê.** Detectar reuso é uma boa ideia de segurança, mas só funciona se requisições concorrentes legítimas forem distinguíveis de roubo. A janela de 10 s é essa distinção.

**Arquivos:** `libs/auth/refreshToken.ts`, `libs/auth/tokens.ts`, `libs/auth/accessToken.ts` (aceita executor de transação), `db/schema/refresh-tokens.ts`.

**Testes:** `tests/integration/auth.test.ts`. O teste *"two simultaneous rotations… exactly one wins"* dispara duas rotações com `Promise.all` contra o Postgres real e confere que exatamente uma vence e que a família sobrevive. Há também testes de reuso fora da janela, de token expirado e de token inexistente.

### 3.2 Cookies `httpOnly` e um único dono dos tokens (problemas B e C)

**O que estava errado.**
- O client lia e escrevia os tokens via `document.cookie` (`useAuthStore.ts`) e enviava `Authorization: Bearer`.
- O `proxy.ts` também rotacionava e gravava os mesmos cookies via `Set-Cookie`.

Isso causava dois problemas:
1. Depois de uma rotação pelo proxy, o store do client continuava com o refresh antigo em memória. O próximo 401 mandava um token já revogado, o servidor via reuso e deslogava o usuário.
2. O refresh de 30 dias ficava acessível a qualquer XSS.

**O que foi feito.**
- **Servidor como único dono.** Novo `libs/auth/cookies.ts` com `setAuthCookies`, `clearAuthCookies` e `getRequestCookie`. Todos os pontos que emitem token usam esse módulo: login, refresh e proxy.
- Os cookies são `httpOnly`, `SameSite=Strict` e `path=/`. O `Secure` é decidido **por requisição** (`X-Forwarded-Proto: https`, que o nginx já envia) e não por `NODE_ENV`. Assim o login continua funcionando em homolog servido por HTTP puro, coisa que o README anterior dizia que quebrava.
- **Login e refresh não devolvem mais tokens no corpo**, só `{ user }`.
- **A rota de refresh lê o refresh token do cookie**, não do body.
- As **rotas de API autenticam pelo cookie** (`requireApiUser`). O header `Bearer` deixou de ser aceito, e há teste garantindo isso.
- **CSRF:** como a API agora autentica por cookie, `SameSite=Strict` passa a ser a proteção, porque o browser não envia o cookie em requisições originadas de outro site.
- **Client:**
  - `useAuthStore` guarda só `user` e `sessionExpired`.
  - `appClient` não envia token. Em caso de 401, chama `POST /api/auth/token/refresh` sem corpo, compartilha uma única Promise de refresh entre as requisições concorrentes e repete a requisição.
  - Um 409 (`concurrent`) também leva a repetir, não a deslogar.
  - Sumiram `setTokens`, `resyncTokens` e o `AuthHydrator.resyncTokens`.
- **Rota morta removida:** `GET /api/auth/token` e `getAuthTokenService` só eram usadas em teste.

**Relação com 3.1.** O browser passou a ser a única fonte da verdade. Os dois caminhos que rotacionam (proxy na navegação e client na API) leem o mesmo cookie e chamam o mesmo `rotateSession` atômico. Uma corrida entre eles vira `concurrent`, e a requisição que perdeu é repetida e já sai com os cookies novos.

### 3.3 Correção no `proxy.ts`: repassar os cookies novos para a requisição atual

**O que estava errado (achado durante a correção, consultando `node_modules/next/dist/docs`).** O `Set-Cookie` só vale para as **próximas** requisições do browser. A requisição que disparou a rotação seguia para o layout com o cookie antigo, já expirado, e o `verifySession` mandava o usuário para o login.

**O que foi feito.**
- Depois de rotacionar, o proxy atualiza `request.cookies` e repassa o header `cookie` via `NextResponse.next({ request: { headers } })`. É o padrão documentado em *"Setting Headers"* no guia do proxy.
- No caso `concurrent` em GET, o proxy redireciona para a mesma URL. O browser repete a navegação já com os cookies novos.

**Teste E2E** `auth.spec.ts` › *"sem access token válido, a navegação renova a sessão pelo refresh e segue logada"*: remove o access cookie, mantém o refresh, navega e confere que a página segue logada.

### 3.4 Limpeza e índices nas tabelas de token (problema M)

**O que estava errado.** Cada usuário ativo gera uma linha nova a cada 2 minutos, e nada era apagado. As revogações por `family_id` e `user_id` não tinham índice, então faziam seq scan.

**O que foi feito.**
- Índices em `refresh_tokens(user_id)`, `(family_id)`, `(access_token_id)`, `access_tokens(user_id)` e `list_records(created_at)`. Estão na migração `0005`.
- `libs/auth/cleanup.ts` apaga refresh tokens revogados há mais de 7 dias (retenção útil para investigar incidentes) e depois os access tokens que ninguém mais referencia. A ordem importa por causa do `ON DELETE CASCADE`.
- Script `db/cleanup-tokens.ts`, disponível como `npm run db:cleanup-tokens` e `make db-cleanup-tokens`. No deploy, roda no container `migrate`. O README orienta agendar diariamente via cron.
- `validateAccessToken` não faz mais `UPDATE` no caminho de leitura. Antes, revogava o token expirado a cada leitura; agora só o trata como inválido e deixa a remoção para a limpeza. Isso tirou uma escrita de toda requisição autenticada.

### 3.5 Rate limit e timing do login (problema S)

- `libs/rate-limit.ts`: janela fixa em memória.
  - **Login:** 10 tentativas a cada 15 min por IP+e-mail e 50 por IP.
  - **Cadastro:** 10 por hora por IP.
  - Responde **429** com `Retry-After`.
  - Login bem-sucedido zera o contador da conta.
- **Bcrypt "de mentira"** (`verifyPasswordAgainstDummy`) quando o e-mail não existe. Antes, um e-mail inexistente respondia muito mais rápido, e isso permitia enumerar contas.
- **Achado pelo E2E:** sem nginx na frente (dev, testes), não existe `X-Real-IP`, e todos os clientes caíam na mesma chave `login:unknown`. O próprio E2E começou a tomar 429. Agora o limite por IP só vale quando o IP é conhecido. O limite por conta vale sempre.
- **Limitação conhecida (documentada no código):** o contador é por processo. Funciona para o desenho atual, com um container. Com várias réplicas, ele precisaria ir para Redis ou Postgres, ou para o `limit_req` do nginx.

---

## 4. Eixo 2: Dados e integridade

### 4.1 Validação por tipo no servidor (problema I)

**O que estava errado.** `validateListRecordValues` só checava obrigatoriedade. Qualquer usuário aprovado conseguia gravar texto em campo numérico, datas inválidas, opções inexistentes, arrays ou chaves arbitrárias no `jsonb`.

**O que foi feito** (`libs/list-records-validation.ts`). A função agora devolve os valores **normalizados** que devem ser gravados:

| Tipo de campo | Regra |
|---|---|
| Número | Número finito. String numérica vira número. |
| Data | `YYYY-MM-DD` válida (rejeita 30/02, por exemplo). |
| Select | A opção precisa existir na lista. Também aceita o valor que o registro já tinha: um item removido da lista não impede editar os outros campos. |
| Texto | 1.000 caracteres no máximo. |
| Texto longo | 10.000 caracteres no máximo. |
| Registro inteiro | 64 KB no máximo. |

Além disso:
- Chaves desconhecidas são descartadas.
- Os obrigatórios condicionais de objetos (exigidos só quando o objeto é obrigatório ou foi parcialmente preenchido) continuam como antes.
- Na edição, **dados de campos já excluídos são preservados** a partir do registro existente. A tela de excluir campo promete que os dados não são apagados, e agora isso é verdade também depois de editar o registro.

**Bug achado pelo E2E e corrigido.** Na primeira versão, data vazia era gravada como `null`. O formulário do front usa `yup.string()` (sem nullable) para datas e passou a reprovar o próprio valor carregado, então editar um registro sem data falhava. Hoje a regra segue a representação do front (`dynamicSchema.ts`): número vazio vira `null` e os demais viram `''`. Um teste de integração fixa esse contrato.

### 4.2 Filtro de select por igualdade e escape do LIKE (problema J)

- **Select:** passou a comparar com `lower(valor) = lower(filtro)`. Antes era `ILIKE %valor%`, e "Ativo" trazia "Inativo".
- **Texto, número e data:** continuam com busca parcial, mas `%`, `_` e `\` digitados pelo usuário são escapados. Antes `_` funcionava como curinga.
- **Entrada:** no máximo 20 filtros e 200 caracteres por valor. `column_id` aceita número ou string numérica.

**Arquivo:** `libs/list-records-filter.ts`.

**Por que não troquei o select para gravar o id do item**, como o tech lead sugeriu. Isso exigiria migrar os dados existentes dentro do `jsonb` e mudar formulário, filtro, export e badges. Escolhi um caminho com o mesmo efeito para o usuário e sem migração de dados:
1. filtro por igualdade;
2. rótulo **único** por lista (`ensureItemLabelAvailable`, que responde 409);
3. **renomear um item atualiza os registros** que usam o rótulo antigo (`renameItemInRecords`), tanto em campos de topo quanto em subcampos de objeto, na mesma transação da renomeação.

Se no futuro surgir a necessidade de duas opções com o mesmo rótulo, aí vale migrar para o id.

### 4.3 Integridade referencial (problema K)

| Antes | Agora |
|---|---|
| Excluir um campo deixava as colunas que apontavam para ele órfãs, vazias na tabela e no export. | `removeOrphanColumns` roda na mesma transação ao excluir campo, mudar tipo ou objeto de um campo, ou remover parte de objeto. |
| `POST /settings/columns` aceitava qualquer `field_key`/`sub_path`. | Valida que o campo existe e, quando há `sub_path`, que o campo é do tipo objeto e o subcampo existe. |
| Excluir uma lista usada por uma **parte de objeto** batia na FK `NO ACTION` e devolvia 500 genérico. | Checa `object_fields` também e responde 409 com mensagem clara. |
| `object_fields` não tinha `UNIQUE(object_id, key)`. | Constraint criada na migração `0005`. |
| Check-then-insert: duas requisições simultâneas faziam o segundo `INSERT` estourar a constraint e virar 500. | `isUniqueViolation` (código `23505`, inclusive dentro de `cause`) vira 409 em cadastro, campos, listas e objetos. |
| `internal_list_id`/`object_id` eram gravados sem checagem. | `validateFieldReferences`: select exige lista existente e objeto exige objeto existente. |
| `PUT` com corpo vazio chamava `.set({})`, que dava 500. | Responde 422 (`NOTHING_TO_UPDATE`). |
| `Number('abc')` virava `NaN` e chegava ao banco. | `parseRouteId` responde 404. |
| Chaves (`key`) sem validação no servidor. | Exigem `/^[a-z0-9_]+$/`, o mesmo padrão do front. Cores de item validadas contra o enum `EInternalListItemColor`. |
| `VALID_TYPES` copiado em 4 rotas. | Fonte única: `LIST_FIELD_TYPES` e `OBJECT_SUB_FIELD_TYPES` em `libs/settings.ts`, derivados de `EListFieldType`. |

### 4.4 Operações em lote numa transação (problema L)

- **Reorder** de campos, colunas e itens de lista: eram N `PUT` em `Promise.all`. Se um falhasse, o rollback acontecia só no cache do client e o banco ficava com posições parciais. Agora há `PATCH /api/settings/{fields,columns}/reorder` e `PATCH /api/settings/lists/[id]/items/reorder`, com corpo `{ changes: [{ id, position }] }`, aplicados por `applyPositionChanges` numa transação. Se algum id não existir, ou não pertencer à lista, nada é gravado e a resposta é 404. A atualização **otimista** no client continua igual (regra do `components-utils-table.md`); só o `mutationFn` virou uma chamada única.
- **Partes de objeto:**
  - `POST /api/settings/objects` agora aceita `fields` e cria o objeto e as partes numa transação. Antes, o objeto era criado e depois N partes em paralelo; uma falha deixava o objeto pela metade.
  - `PUT /api/settings/objects/[id]/fields` recebe a lista completa (`id: null` cria; ids ausentes são removidos; a ordem do array define a posição) e sincroniza numa transação.
  - As rotas e os serviços individuais de parte (`createObjectField`, `updateObjectField`, `deleteObjectField`) foram removidos.

**Relação com 4.3.** A constraint `UNIQUE(object_id, key)` teria **quebrado** o fluxo antigo. Se o usuário removesse a parte `nome` e criasse outra `nome`, o `POST` paralelo podia chegar antes do `DELETE` e bater na constraint. O sync faz **remover → atualizar → criar**, nessa ordem, e há um teste de integração exatamente para esse caso.

**Infraestrutura compartilhada.** `ApiRouteError` (em `libs/api.ts`) é lançado dentro da transação para forçar o rollback e vira a resposta com o status certo (404, 409 ou 422). Ele é usado em settings e em usuários.

### 4.5 Teto de paginação e de export (problema H)

- `per_page` agora tem máximo de **100**, o mesmo maior valor que a UI oferece.
- **Export:**
  - conta as linhas antes de carregar;
  - acima de **50.000**, responde 413 com mensagem clara;
  - o `export-estimate` passou a devolver `max_rows` e `exceeds_limit`, e a UI mostra o aviso e desabilita o botão de download.
- **Por que limite e não streaming:** o limite resolve o risco imediato (um usuário derrubar o container) com mudança pequena. Para volumes maiores, o caminho documentado no código é `ExcelJS.stream.xlsx.WorkbookWriter` ou um job assíncrono.
- **De bônus:**
  - o nome da aba e do arquivo agora segue o idioma do usuário, via parâmetro `locale` (era "Lista" fixo);
  - números são exportados como células numéricas (antes, texto).

---

## 5. Eixo 3: Operação e deploy

### 5.1 Variáveis de ambiente no deploy (problema D)

**O que estava errado.** O team lead suspeitou e eu confirmei na leitura de `docker-compose.production.yml`:
- o serviço `front` não tinha `env_file` nem `environment`;
- o `.env` está no `.dockerignore`;
- o `libs/db.ts` lê `POSTGRES_*` de `process.env`.

Resultado: o `pg` tentava `localhost:NaN`. No ambiente local funcionava só porque a pasta inteira é montada no container. O `NEXT_PUBLIC_APP_NAME` também nunca chegava ao build.

**O que foi feito.**
- `env_file: .env` (âncora YAML `x-app-env`) nos serviços do app em homolog e produção. O `.env` continua **fora** da imagem.
- `NEXT_PUBLIC_APP_NAME` entra como `build-arg`, porque variáveis `NEXT_PUBLIC_*` são embutidas no bundle em tempo de build.
- `libs/env.ts` valida as variáveis do banco e falha com uma mensagem que diz **qual** variável falta (verificado: rodando a imagem sem env, aparece `Variáveis de ambiente do banco ausentes: POSTGRES_HOST, …`).
- **Guarda de fase de build:** o `next build` avalia os módulos de rota sem banco e sem `.env`. O `libs/db.ts` não valida quando `NEXT_PHASE === 'phase-production-build'`, e o `Pool` só conecta na primeira query. Sem essa guarda, a validação nova teria quebrado o build. Verificado: o build da imagem passou sem nenhuma variável.

### 5.2 Migração automática, tags e rollback (problema E)

- `Dockerfile.deploy` agora tem os estágios `deps → migrator | builder → runner`:
  - **`migrator`:** tem as devDependencies e o código necessário (`db/`, `libs/`, `drizzle.config.ts`). O `CMD` é `npm run db:migrate`.
  - **`runner`:** só o output standalone, com `HOSTNAME=0.0.0.0`. Sem isso, o `server.js` escutava no hostname do container e o health check em `127.0.0.1` falhava.
- **Serviço `white-label-utility-list-migrate`** no compose: roda e termina. O app tem `depends_on: condition: service_completed_successfully`, então **código novo nunca roda contra o schema antigo**.
- **`make update-build`:** builda as imagens com tag do commit (`IMAGE_TAG=$(git rev-parse --short HEAD)`), migra e troca o container do app.
- **`make rollback tag=<commit>`:** volta para uma imagem já existente, sem rebuild (`--no-build`). Aviso no Makefile e no README: migrações não são revertidas; só faça rollback para uma versão compatível com o schema (as migrações deste projeto são aditivas).
- O `docker run … -v "$PWD":/app npm ci` manual do README, que instalava devDependencies e criava `node_modules` dentro do repositório no servidor, foi removido.
- **Imagens base fixadas:** `node:24-alpine` (Dockerfiles local e deploy) e `nginx:1.28-alpine`. Antes eram `node:lts-alpine` e `nginx:alpine`, que mudavam de major sozinhas a cada rebuild.
- **Makefile:**
  - `-include .env` e `check-env` com mensagem útil (antes o `make` quebrava sem o `.env`);
  - `db-migrate`, `db-seed` e `db-cleanup-tokens` usam o container `migrate` em homolog e produção, porque a imagem standalone não tem `drizzle-kit`;
  - contador do `install` corrigido (estava "1/5…4/5, 5/6, 6/6");
  - novos alvos `typecheck`, `test` e `health`.

**Verificado:** build real das imagens `runner` e `migrator`. A `runner` ficou `healthy` contra um Postgres de teste. O `migrator` aplicou as migrações (exit 0) e o cleanup rodou dentro dele.

### 5.3 Observabilidade mínima (problema F)

- **`GET /api/health`:** `select 1` no banco. Responde 200 `{status:"ok"}` ou 503 e não expõe detalhes.
- **`HEALTHCHECK`** no Dockerfile e `healthcheck` no compose. O nginx usa `depends_on: condition: service_healthy`.
- **`app/error.tsx`** (fronteira de erro das rotas, com botão "tentar novamente" e o `digest` no log para cruzar com o servidor), **`app/global-error.tsx`** (erro no layout raiz, em HTML puro) e **`app/not-found.tsx`**. Segui a convenção do Next 16, que usa `unstable_retry` conforme `node_modules/next/dist/docs`.
- O `components/utils/ErrorBoundary.tsx` foi **removido**, junto com o teste dele. Nunca foi usado, e a convenção `error.tsx` do App Router faz o mesmo papel.
- **Access log do nginx ligado** (`route.conf` tinha `access_log off`).
- Os `console.error` das rotas agora têm prefixo (`[auth/login]`, `[list-records:export]`…) para facilitar a busca em `make logs`.
- O README ganhou a seção *Operations*: health, logs, cron da limpeza de tokens e um comando de **backup** com `pg_dump`.

---

## 6. Eixo 4: Confiança (testes, CI, regras)

### 6.1 Testes de integração do servidor (problema G)

**O que estava errado.** Nada em `tests/` importava `libs/` ou `app/api`, e a cobertura do Vitest excluía essas pastas. Justamente a parte mais delicada não tinha teste.

**O que foi feito.**
- Nova suíte em `tests/integration/` com config própria (`vitest.integration.config.mts`, ambiente Node). Ela chama os **Route Handlers de verdade** com `Request`s, contra um **Postgres real**.
- **Setup:**
  - o `global-setup.ts` aplica as migrações com o mesmo migrator do deploy;
  - o `setup.ts` trunca as tabelas antes de cada teste;
  - o alias de `server-only` aponta para um stub.
- **Trava de segurança:** a suíte se recusa a rodar se `POSTGRES_DB` não contiver `test`. Ela trunca as tabelas, e isso impede que alguém aponte para o banco de desenvolvimento por engano.
- **Cobertura, em 42 testes:**
  - auth: rotação, concorrência, reuso, expiração, flags dos cookies, `Secure` atrás de HTTPS, 401 idêntico para senha errada e e-mail inexistente, mensagens de pendente e rejeitado, 429, consentimento no cadastro, 409 do refresh concorrente, Bearer ignorado, logout, limpeza de tokens;
  - registros: validação por tipo, contrato dos vazios, preservação de campos excluídos, filtro de select, escape do `%`, teto do `per_page`;
  - settings: colunas órfãs, reorder tudo-ou-nada, 409 ao excluir lista usada por objeto, renomear item propagando, objeto + partes transacionais, troca de parte com mesma chave;
  - usuários: auto-rejeição e auto-exclusão bloqueadas, exclusão com `created_by` virando NULL, 403 para não-admin.

### 6.2 CI (problema G)

`.github/workflows/ci.yml` tem três jobs, em cada push na `main` e em cada PR:
1. **quality:** `npm ci`, lint, typecheck, testes unitários e `next build`;
2. **integration:** com serviço Postgres 16;
3. **e2e:** Postgres, migração, seed, Playwright com Chromium, e os resultados anexados quando falhar.

Os comandos são os mesmos que rodei localmente. O arquivo não pôde ser executado no GitHub daqui: a primeira execução acontece quando você der push.

**Bug que a CI teria pegado:** `utils/hooks.ts` tinha um **erro** de lint que já existia (`setState` dentro de effect). Ninguém tinha visto porque não havia CI. Ver 6.4.

### 6.3 E2E atualizados e mais significativos

- `helpers/api.ts`: sem Bearer. O contexto de request do Playwright guarda os cookies `httpOnly` e renova a sessão em caso de 401.
- `helpers/auth.ts`: sem as credenciais fixas de fallback. O teste "usa o admin seedado" passava **sempre**; agora falha com mensagem clara se as variáveis não estiverem definidas.
- `fillRegisterForm` inclui o aceite de privacidade.
- **Testes novos:**
  - cookies `httpOnly`/`Strict` e `document.cookie` sem tokens;
  - renovação de sessão via proxy.
- **Testes atualizados:**
  - mensagem distinta para conta rejeitada;
  - não-admin chamando `/api/admin/users` agora recebe **403**. Antes recebia 401 só porque o `fetch` não levava o Bearer; com cookie, o usuário é reconhecido e negado por permissão, que é a semântica correta.
- **Execução:** rodei a suíte inteira (31 testes) num browser real contra um dev server ligado a um Postgres descartável.

### 6.4 Hooks (problema T)

- **`useNotFirstEffect`** usava `useState` + `setState` dentro do effect, o que gerava um render extra e era o erro de lint citado em 6.2. Agora compara as deps com as da execução anterior, guardadas em ref. Comparar as deps (e não só um booleano) preserva o comportamento no StrictMode, que monta, desmonta e remonta em dev. Há teste com `reactStrictMode: true`.
- **`useValidatedFormState.onValidate`** validava o `state` capturado no closure. Funcionava "por acaso", porque os inputs chamavam `onValidate` num effect depois do re-render. Agora lê o estado mais recente de uma ref sincronizada em `useLayoutEffect`, que roda antes dos effects passivos dos filhos. Há teste com uma referência antiga de `field()`; o código anterior falharia nele.

### 6.5 Regras do projeto e AGENTS.md (problema P)

- `.claude/rules`:
  - caminhos `src/resources/...` viraram `resources/...`. Os imports `@/src/...` continuam válidos, porque o alias aponta para a raiz;
  - `cursusClient` virou `appClient`;
  - o import `form/Date` virou `form/DatePicker`;
  - o exemplo do DELETE foi corrigido (o `appClient.delete` não recebe corpo);
  - `res.message` passou a ser usado com `resolveApiMessage(res.message, i18n.language)`, já que a mensagem é um objeto i18n e o código real já fazia assim;
  - o `paginated-list.md` deixou de usar o `LayoutInternal`, que não existe, e passou a usar o sufixo `Service`.
- `resources-mocks.md` (MSW) foi **removido**. O projeto não tem `msw`, e a referência saiu do `AGENTS.md` e do `file-organization.md`.
- **`AGENTS.md`:**
  - nota sobre o alias `@/src`;
  - nova seção **"Lado servidor"**, que documenta as decisões deste trabalho para que agentes e pessoas não as desfaçam: cookies `httpOnly` e nada de Bearer, `rotateSession` atômico, transações com `ApiRouteError`, tipos de `libs/settings.ts`, `parseRouteId`, e mudança em `libs/` ou `app/api` acompanhada de teste de integração.
- **Comentários removidos:** os que citavam "eventure-api" e `docs/auth/reference-backend-analysis.md` (inexistente) saíram de `libs/auth/*`, que foi reescrito.

---

## 7. Produto, LGPD e usuários (problemas N, O, R)

### 7.1 Gestão de usuários

- **`libs/admin-users.ts` → `checkAdminCanRemoveAccess`:** bloqueia rejeitar ou excluir **a própria conta** e o **último admin aprovado**. O seed cria só um admin; antes, ele podia se trancar fora e o sistema ficava sem ninguém para aprovar contas.
- **Reject:** mudar o status e revogar as sessões agora acontecem **na mesma transação**. Antes, se a revogação falhasse, a conta ficava "rejeitada" com sessões válidas.
- **Na UI:** a linha do próprio admin não mostra os botões de rejeitar e excluir.
- **Login de rejeitado:** mostra "Seu cadastro foi recusado…" em vez de "ainda não foi aprovada". O status só é revelado para quem acerta a senha.
- **Enums `EUserRole` e `EUserStatus`** (regra `resources-enums.md`) substituem as strings soltas no servidor.

### 7.2 LGPD (mínimo viável)

- **Consentimento no cadastro:**
  - `FormSwitch` "Li e aceito o aviso de privacidade", com uma descrição curta do uso dos dados;
  - é obrigatório no Yup e **também no servidor** (422 sem ele);
  - o aceite fica registrado em `users.privacy_accepted_at`.
- **Exclusão definitiva de conta pelo admin:**
  - `DELETE /api/admin/users/[id]` e o logic `DeleteUser`, com modal de confirmação;
  - os tokens saem por cascade;
  - os registros que a pessoa criou permanecem, com `created_by` virando NULL (a migração `0005` muda a FK para `ON DELETE SET NULL`).
- **Limites do que foi feito:**
  - o texto do aviso é genérico e **não substitui uma política de privacidade escrita por você ou por quem fizer o deploy**;
  - não há fluxo de autoatendimento: o titular pede a exclusão a um admin, como o próprio aviso diz.

### 7.3 Rebrand e i18n

- **Fallback da marca:** `ListFlow`, como o README sempre disse (antes era "White Label Utility List").
- **Manifest:** o `public/site.webmanifest` (com `name` vazio e sem link em nenhuma página) virou `app/manifest.ts`, gerado a partir da marca.
- **`NEXT_PUBLIC_APP_DESCRIPTION`:** nova variável opcional, usada na metadata e no manifest. A description antes era fixa em português.
- **`<html lang>`:** acompanha o idioma escolhido, via listener em `libs/i18n.ts`.
- **Nome da aba e do arquivo exportado:** segue o idioma (ver 4.5).

### 7.4 Pequenos

- **Ações da tabela de registros:** `variant: 'outline'`, como manda a regra do projeto.
- **`@iconify/react`:** movido para `dependencies`, porque é usado em runtime.
- **`jose`:** removido (não era usado).
- **`types.d.ts`:** removido. Ele declarava `ofetch` e `js-cookie`, que nem estavam instalados, e com isso **escondia do `tsc`** que `utils/cookies.ts` (também removido, sem uso) importava um pacote inexistente.
- **`.eslintignore`:** ignorado pelo ESLint 9. Os ignores foram para dentro do `eslint.config.mjs`.

---

## 8. Mudanças de comportamento que você precisa saber

1. **Clientes de API externos (se houver) quebram.** `Authorization: Bearer` não é mais aceito, `GET /api/auth/token` foi removido, e login e refresh não devolvem tokens no corpo. A autenticação é só por cookie.
2. **Sessões existentes continuam válidas no deploy.** Os cookies antigos (escritos pelo JS) têm o mesmo nome e path. O servidor ainda os lê e, na primeira rotação, regrava como `httpOnly`. Ninguém deveria ser deslogado em massa. Ainda assim, vale observar o primeiro deploy.
3. **A migração `0005` cria `UNIQUE(object_id, key)` em `object_fields`.** Se o banco de homolog ou produção já tiver duas partes com a mesma chave no mesmo objeto, a migração **falha** e o app não sobe, porque depende do `migrate`. Antes do deploy, rode:
   ```sql
   SELECT object_id, key, count(*) FROM object_fields GROUP BY 1, 2 HAVING count(*) > 1;
   ```
4. **Itens de lista agora têm rótulo único por lista** (case-insensitive). Dados antigos com rótulos repetidos continuam lá, mas não é possível criar novas duplicatas.
5. **A rota de partes de objeto mudou.** O `POST` e o `PUT/DELETE` individuais saíram; há só o `PUT` em lote. O front já foi ajustado.
6. **O export mudou em três pontos:** limite de 50.000 linhas, números como células numéricas e nome do arquivo `lista-AAAA-MM-DD-<timestamp>.xlsx` (ou `list-…` em inglês).
7. **O `docs/database.dbml` (seu, não rastreado) ficou desatualizado.** Ele não reflete `revoked_at`, `privacy_accepted_at`, os índices, o `UNIQUE` nem a FK `SET NULL`. Não mexi nele.

---

## 9. O que **não** foi feito, e por quê

| Item | Por que ficou de fora | Sugestão |
|---|---|---|
| Screenshots/GIF/demo no README (o item de maior impacto para o PO) | Exige escolher o que mostrar e publicar mídia. O vídeo `recordings/fluxo-completo.mp4` é seu e está no `.gitignore`. | Extraia 3–4 frames ou um GIF curto do vídeo para `docs/` ou `public/` e referencie no topo do README. |
| Licença (cláusula de rodapé versus o caso de uso white-label) | Decisão jurídica e de negócio sua. | Opções: MIT/Apache com atribuição como cortesia; ou assumir "source-available" e oferecer licença comercial sem rodapé. Se a cláusula ficar, reconsidere a palavra "open" no README. |
| Promover e rebaixar admin | Decisão de produto. Implementei a proteção que evita ficar **sem** admin, que era o risco. | Endpoint `PATCH /api/admin/users/[id]/role` com a mesma checagem de último admin. |
| Error reporting (Sentry etc.) | Exige criar conta e configurar DSN num serviço externo. | `@sentry/nextjs` mais a variável `SENTRY_DSN`. O `app/error.tsx` já loga o `digest`. |
| Export em streaming | O teto resolve o risco atual com mudança pequena. | `ExcelJS.stream.xlsx.WorkbookWriter` ou um job assíncrono. |
| Select gravando o id do item | Exige migrar os dados do `jsonb`. Os efeitos para o usuário foram resolvidos por outro caminho (§4.2). | Só se surgir a necessidade de rótulos repetidos. |
| Dono de registro (só o autor edita) | É regra de produto, não bug. O comportamento atual (lista compartilhada) ficou documentado no código. | A checagem entra em `app/api/list-records/[id]/route.ts`. |
| Backup automatizado | Depende da infraestrutura (onde guardar, retenção). | O README tem o comando; agende via cron no host. |
| Prettier e pre-commit | A CI virou o gate obrigatório. Formatação automática mexeria no projeto inteiro e geraria um diff enorme. | Adicionar num commit separado, só de formatação. |
| TanStack Query v5 | O team lead recomendou fazer **depois** de CI e testes, que agora existem. O código já usa `isPending`. | Agora é seguro fazer. |
| Histórico de commits ("att") | Commitar é com você (regra global do seu CLAUDE.md). | Sugestão de commits atômicos para este trabalho na §11. |
| Os 7 avisos de lint que já existiam | Não são erros e estão fora do escopo do que foi apontado. | `exhaustive-deps` em `settings/page.tsx` e `users/page.tsx`, `no-redeclare` em `utils/chain.ts`. |

---

## 10. Efeitos colaterais desta sessão no seu ambiente

- **`.next/`:** o cache do Turbopack tinha sido gerado dentro do container Docker (caminho `/app`) e fazia o `next dev` local entrar em pânico ("Next.js package not found"). Para rodar o E2E, **renomeei** temporariamente o `.next`, rodei com um cache limpo e depois **restaurei o original**. O `npm run typecheck` regenerou os tipos de rota dentro dele, o mesmo que o dev server faria.
- **`test-results/`:** apaguei a pasta (artefatos ignorados pelo git) antes de rodar o E2E. Os resultados antigos que estavam lá se perderam; ela agora contém só a última execução, que passou.
- **`node_modules`/`package-lock.json`:** foram alterados por `npm uninstall jose` e `npm install --save-prod @iconify/react` (o lock resolveu `^6.0.4`, que era a versão já instalada).
- **Docker:** usei um Postgres temporário (`wlul-integration-test-pg`, porta 55432) e imagens de verificação. Tudo foi removido no fim. Seus containers e o volume `white-label-utility-list-postgres-data` não foram tocados.
- **`project-reviews/`:** pasta não rastreada com a análise do painel. Se não quiser versionar, adicione-a ao `.gitignore`.

---

## 11. Como revisar e commitar (sugestão)

Para não repetir o "att" com 132 arquivos que o painel criticou, uma divisão possível em commits atômicos:

1. `fix(auth): rotação atômica do refresh token com janela de concorrência`: `libs/auth/refreshToken.ts`, `tokens.ts`, `accessToken.ts`, schema e migração `0005`.
2. `feat(auth): sessão em cookies httpOnly com o servidor como único dono`: `libs/auth/cookies.ts`, `dal.ts`, rotas de auth, `proxy.ts`, `utils/appClient.ts`, store, logics e testes unitários de auth.
3. `feat(auth): rate limit e timing constante no login; limpeza de tokens`.
4. `fix(api): validação por tipo, filtro de select, tetos de paginação e export`.
5. `fix(settings): integridade referencial e operações em lote transacionais`.
6. `feat(users): proteção do último admin, exclusão de conta e consentimento (LGPD)`.
7. `chore(deploy): env_file, container de migração, health check, tags e rollback`.
8. `feat(app): error.tsx, global-error, not-found, manifest e lang dinâmicos`.
9. `test: suíte de integração do servidor e CI`.
10. `chore: remove código morto, corrige regras do projeto e atualiza README`.

**Para reproduzir a verificação:**

```bash
npm run lint && npm run typecheck && npm test

docker run -d --rm --name wlul-test-pg -p 55432:5432 \
  -e POSTGRES_USER=test -e POSTGRES_PASSWORD=test -e POSTGRES_DB=wlul_test postgres:16-alpine
POSTGRES_HOST=localhost POSTGRES_PORT=55432 POSTGRES_USER=test \
POSTGRES_PASSWORD=test POSTGRES_DB=wlul_test npm run test:integration
docker stop wlul-test-pg
```

---

## 12. Índice de arquivos

**Novos:**
- `libs/`: `env.ts`, `rate-limit.ts`, `settings.ts`, `admin-users.ts`, `list-records-export.ts`, `auth/cookies.ts`, `auth/cleanup.ts`
- `app/`: `error.tsx`, `global-error.tsx`, `not-found.tsx`, `manifest.ts`, `api/health/route.ts`, `api/admin/users/[id]/route.ts`, `api/settings/{fields,columns}/reorder/route.ts`, `api/settings/lists/[id]/items/reorder/route.ts`
- `resources/`: `user/enums/{UserRole,UserStatus}.ts`, `user/logics/DeleteUser.tsx`, `user/services/deleteUser.ts`, `object/services/syncObjectFields.ts`, `list-field/services/reorderListFields.ts`, `list-column/services/reorderListColumns.ts`, `internal-list/services/reorderInternalListItems.ts`
- Banco: `db/cleanup-tokens.ts`, `db/migrations/0005_auth_hardening_and_integrity.sql` (e o snapshot)
- Testes e CI: `tests/integration/*`, `vitest.integration.config.mts`, `.github/workflows/ci.yml`

**Removidos:**
- `app/api/auth/token/route.ts`, `app/api/settings/objects/[id]/fields/[fieldId]/route.ts`
- `resources/auth/services/getAuthToken.ts`, `resources/object/services/{create,update,delete}ObjectField.ts`
- `components/utils/ErrorBoundary.tsx` (e o teste), `utils/cookies.ts`, `types.d.ts`
- `public/site.webmanifest`, `.eslintignore`, `.claude/rules/resources-mocks.md`

**Alterados:** o restante, com 117 arquivos rastreados no diff. Use `git diff --stat` para a lista completa.
