# Sessão e autenticação

Tokens opacos só em cookies `httpOnly` + `SameSite=Lax`, lidos e gravados **apenas pelo servidor**. O client nunca lê cookie, não guarda token e não envia `Authorization`. Não existe store de sessão no client.

## Quem faz o quê

| Parte | Papel |
|---|---|
| `app/api/auth/{login,register,logout}` | Login grava os cookies (`setAuthCookies`); logout revoga (`revokeSessionRepository`) e apaga. Respondem só o `user`. |
| `POST /api/auth/token/refresh` | Sem corpo. `200` par novo; `409` outra réplica acabou de rotacionar (cookies **não** são limpos, o client repete); `401` sessão morta (cookies apagados). |
| `utils/appClient.ts` | No 401 (fora de login/cadastro/logout/refresh) chama o refresh **uma vez por aba** (`refreshInFlight`) e repete; se falhar, vai para `/auth/login`. |
| `proxy.ts` | Renova na **navegação**: sem cookie de access e com refresh → rotaciona antes da página renderizar. Não toca em `/api/`. |
| `libs/auth/session.ts` | Pages/layouts: `verifySession()` / `requireAdmin()` (redirecionam). Rotas: `requireApiUser` / `requireApiAdmin`. |
| Layouts server (`(protected)`, `admin`, `auth`) | Decidem acesso e passam o usuário por props (`<AppShell user={user}>`). |

## Regras

- Usuário num componente client: sempre por props vindas do layout/page server (`user`, `currentUserId`). Nunca decida acesso com `useEffect`.
- Toda chamada à API pelo `appClient` (é ele que renova).
- Rotação sempre via `refreshSessionOnce` → `rotateSessionRepository` (atômica). Nunca duas renovações em paralelo: reapresentar um refresh já rotacionado fora da janela de 10 s revoga a família inteira.
- Login: `onSuccess` só navega (`router.push('/list')` + `router.refresh()`). Logout: `onSettled` navega para o login.
