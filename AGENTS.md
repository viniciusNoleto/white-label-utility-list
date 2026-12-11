<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Manual das rules (`.agents/rules/`)

As rules descrevem convenções e APIs próprias do projeto (os wrappers divergem do Mantine/React puro). **Não leia todas**: ache abaixo o que a tarefa toca e leia só as rules indicadas, antes de escrever ou revisar o código.

## Sempre

- `comments.md` — antes de escrever qualquer comentário (regra: quase nunca).
- Não existe `src/`: `@/src/*` e `@/*` apontam para a raiz.

## Quando ler cada rule

| Se a tarefa... | Leia |
|---|---|
| cria ou edita qualquer `.tsx`, ou adiciona texto de interface (labels, placeholders, mensagens) | `tsx-patterns.md` |
| cria arquivo/pasta novo ou não sabe onde algo deve ficar | `file-organization.md` |
| usa inputs, selects, datas, switch, botões ou `<Form>`, ou monta layout de campos | `components-form.md` |
| usa renderização condicional, itera array no JSX, painel branco (card) ou aba montada uma vez | `components-utils.md` |
| exibe uma tabela, ações por linha ou reordenação por arrastar | `components-utils-table.md` |
| cria uma ação do usuário (criar, editar, excluir, aprovar...) ou um formulário com validação | `resources-logic.md` |
| chama um endpoint do client, cria ou altera model, interface (principalmente com campo array) ou enum | `resources-services.md` |
| cria uma rota/página do front | `page-view-hydration.md` |
| mexe na lista paginada com filtros | `paginated-list.md` |
| cria ou edita Route Handler (`app/api/**`) ou schema Drizzle | `api-routes.md` + `resources-repositories.md` |
| lê ou grava no banco, cria arquivo de servidor, script ou migração | `resources-repositories.md` |
| envolve login, logout, cadastro, cookies, renovação de sessão ou "quem está logado" | `session.md` |

Combinações comuns:

- **Nova tela de CRUD**: `page-view-hydration.md`, `resources-services.md`, `resources-logic.md`, `components-form.md`, `components-utils-table.md`, `tsx-patterns.md`.
- **Novo endpoint**: `api-routes.md`, `resources-repositories.md` (+ `resources-services.md` para o service do client).
