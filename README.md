# White Label Utility List

White Label Utility List is an open, white-label application for managing a **configurable list of records**, built with [Next.js](https://nextjs.org). Administrators define the shape of the data (fields, reusable option lists, composite objects, and table columns) at runtime, without code changes or migrations. Users then create, filter, edit, and export records through forms that are generated automatically.

The default brand is **ListFlow**, but the name, colors, logo, and copy are all meant to be replaced. You can fork, rebrand, and deploy your own list-based system (inventory, contacts, assets, requests, anything tabular) on top of it.

## Concept

The goal of this project is to provide a solid, ready-to-use foundation for list management that is free to use and adapt. "White label" means you are welcome to customize the branding, theme, copy, and business rules to fit your own product or your client's product.

The project is open source under the [MIT License](#license). Every screen ships with a footer crediting the original author with a "Created by..." line linking to:

[Vinícius Nolêto de Araújo — LinkedIn](https://www.linkedin.com/in/vin%C3%ADcius-nol%C3%AAto-de-ara%C3%BAjo/)

You don't have to keep it, but if you reuse, fork, or white-label this project, I'd be grateful if you did (see [License](#license)). It is rendered by `components/layout/AttributionFooter.tsx`.

## When to use it (and when not)

Use it when you need **one** configurable, access-controlled list (inventory, contacts, assets, requests) under **your own brand**, self-hosted, with an approval flow for who gets in, and a codebase small enough to change: a single Next.js app plus PostgreSQL.

If you need many bases and tables, relations between them, views like kanban or calendar, automations, or a public API, general-purpose tools such as NocoDB, Baserow or Airtable already do that and more. This project trades breadth for a small, brandable, easy-to-own codebase.

## Features

### Records list (`/list`) — all approved users

- Paginated table of records with selectable page size (10, 15, 25, 50, 100).
- **Create, edit, and delete** records through forms generated from the configured fields, with validation (required fields, types).
- **Filters** by any column (case-insensitive partial match), including sub-fields of objects. Several filters can be combined, and filters, page, and page size are kept in the URL so a view can be shared or bookmarked.
- **Excel export (`.xlsx`)** of all records or only the filtered ones. Before downloading, the app shows the row count and estimated file size.
- Values are formatted for display: dates as `DD/MM/YYYY`, and option-list values as plain text or colored badges.

### Settings (`/admin/settings`) — admins only

The data model is configured in four sections:

| Section | What it does |
|---|---|
| **Fields** | Fields that make up a record. Each field has a key, label, type, a required flag, and a position. Types: `text`, `long_text`, `number`, `date`, `select` (backed by an internal list), and `object` (backed by an object). |
| **Internal lists** | Reusable option sets for `select` fields. Each list has items with a label, position, and optional color, and is displayed as plain text or as colored badges. |
| **Objects** | Composite types: a named group of sub-fields (same types as fields, except `object`). A field of type `object` renders all of its sub-fields together. |
| **Columns** | Which values appear in the table and the export, and in what order. A column points to a field, or to a sub-field of an object field. |

Fields, list items, object fields, and columns can be reordered by **drag and drop**.

### Users and access (`/admin/users`) — admins only

- Two tabs: **Users** (approved accounts with name, email, role and sign-up date) and **Pending requests**.
- Anyone can sign up at `/auth/register`, after accepting a privacy notice (the acceptance time is stored). New accounts start as **pending** and cannot log in until an admin **approves** them. **Rejecting** a request simply deletes it — there is no "rejected" status; the person can sign up again.
- Admins can **permanently delete** an account (e.g. a personal-data deletion request). Its sessions end immediately; records the person created stay in the list without an author.
- An admin cannot delete their own account, nor the last approved admin, so the system is never left without someone to approve access.
- Two roles: `user` (records list) and `admin` (records list plus settings and user management).
- The first admin account is created by the database seed (see below).

### Authentication

- Opaque access token + refresh token pair, stored **only in `httpOnly`, `SameSite=Lax` cookies read and written by the server** (`libs/auth/cookies.ts`). Page JavaScript never reads, checks or sends a cookie or token, so an XSS cannot steal the 30-day refresh token; `SameSite=Lax` blocks cross-site API calls (CSRF) while still letting a link from another site open the app logged in. Cookies get `Secure` whenever the request arrived over HTTPS (`X-Forwarded-Proto` from Nginx Proxy Manager).
- The access token is short-lived (2 minutes) and the refresh token lasts 30 days. Tokens are stored hashed (SHA-256) in the database.
- Sessions are renewed transparently: on **navigation** by `proxy.ts` (the access cookie expires 15 s before the token, so a missing cookie is the signal — no database hit otherwise), and on **API calls** (including file downloads) by the HTTP client: a `401` makes it call `POST /api/auth/token/refresh` (no body — the refresh token travels in the cookie) **once**, shared by every request that failed at the same time, and then retry. If renewal fails, the user is sent to the login page.
- Refresh tokens are rotated on use and grouped by token family. Rotation is **atomic** (a single conditional `UPDATE … RETURNING` inside a transaction), and concurrent refreshes with the same token in one process share a single rotation. Across app replicas, the loser gets `409` and simply retries, instead of being treated as theft. A token reused **after** a 10-second grace window revokes its whole family.
- **Rate limiting** on every API route (`libs/rateLimiter.ts`): counters in Redis (`REDIS_URL`, shared by every replica), or in memory when `REDIS_URL` is not set. Writes: 60/min, reads: 300/min per IP and route; login: 10 attempts per account+IP and 50 per IP every 15 minutes; sign-up: 10/hour per IP. Over the limit → `429` with `Retry-After`. Failed logins take the same time whether or not the email exists.
- Dead token rows are cleaned up by `make db-cleanup-tokens` (schedule it daily, see *Operations*).

### Interface

- **Light and dark mode**, toggled from the header. The choice is saved across reloads.
- **Three languages**: Portuguese (pt-BR), Spanish (es-MX), and English (en-US), switchable at runtime. API messages are returned in all three locales.
- Responsive layout with a collapsible sidebar.

### Data integrity

- Every write is validated on the server by field type (number, `YYYY-MM-DD` date, existing option, text length, record size), not only by the form.
- Select filters match the exact option ("Active" no longer matches "Inactive"); text filters treat `%` and `_` literally.
- Renaming an option-list item updates the records that use it. Deleting a field (or an object part) also removes the columns that pointed to it. A list used by a field or by an object part cannot be deleted.
- Reordering (fields, columns, list items) and saving an object's parts are single transactional requests: all or nothing.
- Page size is capped at 100 and an export at 50,000 rows (the estimate warns before downloading).

## Tech Stack

- [Next.js](https://nextjs.org) 16 (App Router, Route Handlers, standalone output) + [React](https://react.dev) 19
- [Mantine](https://mantine.dev) (UI components) + [Tailwind CSS](https://tailwindcss.com) 4
- [TanStack Query](https://tanstack.com/query) (data fetching/caching) + [Zustand](https://zustand.docs.pmnd.rs) (auth store)
- [Drizzle ORM](https://orm.drizzle.team) + PostgreSQL 16
- [Yup](https://github.com/jquense/yup) (schema validation)
- [i18next](https://www.i18next.com) (internationalization)
- [dnd-kit](https://dndkit.com) (drag-and-drop reordering)
- [ExcelJS](https://github.com/exceljs/exceljs) (spreadsheet export)
- [Vitest](https://vitest.dev) + Testing Library (unit) and [Playwright](https://playwright.dev) (end-to-end)

## Installation

### Prerequisites

- **With Docker:** Docker with Docker Compose v2, and `make`.

### 1. Configure the environment

```bash
cp .env.example .env
```

| Variable | Description |
|---|---|
| `APP_ENV` | Selects the compose file used by the Makefile: `local`, `homolog`, or `production` (`docker-compose.${APP_ENV}.yml`). |
| `APP_PORT` | **Local only.** Host port for the app. Homolog and production publish no ports: traffic comes through Nginx Proxy Manager. |
| `PROXY_NETWORK` | **Homolog/production.** External Docker network shared with Nginx Proxy Manager (default `proxy`). |
| `NEXT_PUBLIC_APP_NAME` | Brand name shown in the UI. Defaults to `ListFlow`. Read at build time. |
| `NEXT_PUBLIC_APP_DESCRIPTION` | Optional. Description used in the page metadata and the web manifest. |
| `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD` | Database credentials. The Postgres container is created with these values. |
| `POSTGRES_PORT` | Port Postgres listens on, and the port the app connects to. It is also published on the host in `local`. |
| `POSTGRES_HOST` | Database host in `local`: keep `white-label-utility-list-postgres` with Docker, or use `localhost` without it. Homolog/production set it in the compose file. |
| `SEED_ADMIN_NAME`, `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` | First admin account, created by the seed. If any of them is empty, the seed skips admin creation. |
| `REDIS_URL` | Rate limiter storage. Set by the compose files; leave it empty outside Docker to use in-memory counters (one process only). |

> Fill in the `SEED_ADMIN_*` variables **before** installing. Otherwise no admin account will exist, and new sign-ups can only be approved by an admin.

### 2a. Local development with Docker

```bash
make install
```

This single command builds the image, installs dependencies, starts the app and Postgres containers, runs the migrations, and runs the seed. When it finishes, open `http://localhost:${APP_PORT}` and log in with the `SEED_ADMIN_*` credentials.

The project folder is mounted into the container and the app runs with `npm run dev`, so code changes are picked up live.

Useful commands:

| Command | Description |
|---|---|
| `make up` / `make down` / `make restart` | Start (detached), stop, or restart the containers. |
| `make watch` | Start the containers attached, streaming their output. |
| `make logs` | Show the app container logs. |
| `make db-migrate` | Apply pending migrations. |
| `make db-seed` | Run the seed again (it is idempotent: an existing admin is skipped). |
| `make install-deps` | Run `npm install` inside the container. |
| `make test` / `make typecheck` | Run the unit tests / the TypeScript check in the app container. |
| `make db-cleanup-tokens` | Delete dead session tokens (revoked or expired for more than 7 days). |
| `make exec c="<command>"` | Run any command in the app container, e.g. `make exec c="npm test"`. |
| `make in-front` | Open a shell in the app container. |
| `make lint` | Run ESLint. |

### 3. Deploying (homolog / production)

Homolog and production run behind **[Nginx Proxy Manager](https://nginxproxymanager.com/)** (NPM), which handles domains, HTTPS certificates and the public ports 80/443. The app containers publish no ports on the host: NPM reaches the app through an external Docker network shared by both.

Each environment has its own container, network and volume names (`white-label-utility-list-production-*`, `white-label-utility-list-homolog-*`), so homolog and production can run on the same host, behind the same NPM, from two separate checkouts with their own `.env`.

Set `APP_ENV=homolog` or `APP_ENV=production` in `.env`, with strong database credentials, and then run:

```bash
make build
make up        # creates the PROXY_NETWORK network if it does not exist
make db-seed   # first deploy only: creates the admin from SEED_ADMIN_*
```

The app containers receive the variables from `.env` through `env_file` (the file itself never goes into an image), and the `NEXT_PUBLIC_*` variables are passed as build arguments because they are embedded in the client bundle at build time. If a database variable is missing, the app logs exactly which one.

These environments run four containers (`<env>` is `homolog` or `production`):

| Container | Role |
|---|---|
| `white-label-utility-list-<env>-migrate` | One-off container (`migrator` stage of `Dockerfile.deploy`) that applies pending migrations and exits. The app only starts after it exits successfully, so new code never runs against an old schema. It is also used for `make db-seed` and `make db-cleanup-tokens`. |
| `white-label-utility-list-<env>-front` | The app (`runner` stage of `Dockerfile.deploy`): the Next.js standalone output (`node server.js`) on port 3000. It has a Docker health check on `GET /api/health` (app + database). It joins the internal network and `PROXY_NETWORK`. Images are tagged with the git commit. |
| `white-label-utility-list-<env>-postgres` | PostgreSQL. Not published on the host. |
| `white-label-utility-list-<env>-redis` | Rate limiter counters. Not published on the host. |

#### Nginx Proxy Manager

1. Connect NPM to the shared network once (use the name of your NPM container):

   ```bash
   docker network create proxy            # or let `make up` create it
   docker network connect proxy <npm-container>
   ```

   Or add the network to NPM's own compose file as an external network.
2. In NPM, add a **Proxy Host** per environment:
   - **Domain**: the environment's domain.
   - **Scheme / Forward Hostname / Port**: `http` / `white-label-utility-list-<env>-front` / `3000`.
   - **SSL**: request a Let's Encrypt certificate, enable **Force SSL** and **HTTP/2**.
3. NPM sends `X-Forwarded-Proto` (auth cookies get `Secure` over HTTPS) and `X-Real-IP` (used by the rate limiter; only the proxy-appended entry of `X-Forwarded-For` is trusted). Do not publish the app port on the host: a client that reaches the app directly could set these headers itself.

#### Shipping a new version and rolling back

```bash
git pull
make update-build          # builds images tagged with the commit, migrates, swaps the app container
make health                # healthy | starting | unhealthy
make rollback tag=<commit> # back to a previous image, no rebuild
```

Every `update-build` keeps the previous image on the machine (`docker image ls white-label-utility-list-<env>-front`), which is what makes `rollback` instant. Migrations are not reverted automatically: roll back only to a version compatible with the current schema. Additive migrations, like the ones in this project, are compatible.

#### Operations

- **Health**: `GET /api/health` returns `200 {"status":"ok"}` when the app reaches the database and `503` otherwise. Point an uptime monitor at it.
- **Logs**: `make logs` (app; server errors are logged with a `[route]` prefix). Access logs are in Nginx Proxy Manager.
- **Token cleanup**: schedule `make db-cleanup-tokens` daily (cron on the host).
- **Backups**: the database lives in the `white-label-utility-list-<env>-postgres-data` volume. Back it up regularly, for example with a daily `docker exec white-label-utility-list-production-postgres pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB" | gzip > backup-$(date +%F).sql.gz`, and copy the files off the server.

## Database

The schema lives in `db/schema/` and the generated SQL migrations live in `db/migrations/`.

| Script | Description |
|---|---|
| `npm run db:generate` | Generate a new migration after changing the schema. |
| `npm run db:migrate` | Apply pending migrations. |
| `npm run db:push` | Push the schema directly, without a migration (prototyping only). |
| `npm run db:seed` | Create the first admin account from `SEED_ADMIN_*`. |
| `npm run db:studio` | Open Drizzle Studio to browse the data. |

Records are stored as JSONB (`list_records.values`) keyed by field key. That is why fields can be added or changed from the settings screen without migrations.

## Tests

```bash
npm test                  # unit tests (Vitest, jsdom): components, logics, client utils
npm run test:watch        # unit tests in watch mode
npm run test:coverage     # unit tests with coverage
npm run test:integration  # server tests (libs/ and app/api) against a real PostgreSQL
npm run test:e2e          # end-to-end tests (Playwright)
npm run test:e2e:ui       # end-to-end tests with the Playwright UI
npm run lint              # ESLint
npm run typecheck         # Next route types + tsc
```

**Integration tests** run the Route Handlers and `libs/` (token rotation and concurrency, session renewal in the proxy, cookies, rate limit, validation, filters, settings integrity, user management) against a real database. They **truncate the tables**, so they refuse to run unless `POSTGRES_DB` contains `test`. A disposable database is enough:

```bash
docker run -d --rm --name wlul-test-pg -p 55432:5432 \
  -e POSTGRES_USER=test -e POSTGRES_PASSWORD=test -e POSTGRES_DB=wlul_test postgres:16-alpine

POSTGRES_HOST=localhost POSTGRES_PORT=55432 POSTGRES_USER=test \
POSTGRES_PASSWORD=test POSTGRES_DB=wlul_test npm run test:integration
```

**CI** (`.github/workflows/ci.yml`) runs lint, typecheck, unit tests and the production build, the integration tests with a PostgreSQL service, and the end-to-end suite against a migrated and seeded database, on every push to `main` and every pull request.

The end-to-end tests need a migrated and seeded database: they log in with `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`. By default, they start (or reuse) `npm run dev` on `http://localhost:3000`. Set `E2E_BASE_URL` to run them against an app that is already running, such as the Docker container. Run `npx playwright install chromium` once before the first run.

## White-labeling

| What | Where |
|---|---|
| App name | `NEXT_PUBLIC_APP_NAME` in `.env` (fallback in `shared/constants/brand.ts`) |
| Brand colors (primary / secondary / tertiary) | `shared/constants/colors.js`. Full shade palettes are generated from each base color and used by both Mantine and Tailwind. |
| App description (metadata, manifest) | `NEXT_PUBLIC_APP_DESCRIPTION` in `.env` (fallback in `shared/constants/brand.ts`) |
| Logo and favicons | `public/` (`logo.png`, `favicon.ico`, `apple-touch-icon.png`, `android-chrome-*.png`). The web manifest is generated from the brand by `app/manifest.ts`. |
| UI copy and translations | `locales/pt-br.ts`, `locales/es-mx.ts`, `locales/en-us.ts` |
| Mantine theme (fonts, radius, etc.) | `libs/matine/mantine-theme.ts` |


## Project structure

```
app/                  Routes (App Router)
  (protected)/list/   Records list
  admin/              Settings and user management
  auth/               Login and registration
  api/                Route Handlers (auth, list-records, list-config, settings, admin)
components/           Global components (form wrappers, table, layout, utils)
resources/{module}/   One module per resource: models, enums, services, logics, schemas, and
                      repositories (the only server code that talks to the database)
db/                   Database client, Drizzle schema, migrations, and seed
libs/                 Server-side helpers (session, rate limiter, Redis, API envelope, filters, validation)
locales/              Translations
configs/docker/       Dockerfiles (app: local and deploy)
tests/                Unit (Vitest), integration (Vitest + PostgreSQL) and end-to-end (Playwright) tests
.github/workflows/    CI
proxy.ts              Session renewal on page navigation (SSR)
```

Coding conventions for contributors (and AI agents) are documented in `AGENTS.md` and `.agents/rules/`.

## License

Released under the [MIT License](./LICENSE.md): free to use, modify, white-label and sell, as long as the copyright and license notice are kept in copies of the code.

### A personal request

Keeping the attribution footer is **not** a license requirement, and you are free to remove it. Still, if this project saved you time or helps your business, I would be grateful if you kept the "Created by..." link to my [LinkedIn](https://www.linkedin.com/in/vin%C3%ADcius-nol%C3%AAto-de-ara%C3%BAjo/) in your version, or credited the work in some other way. It is a small gesture that means a lot to me. Thank you!
