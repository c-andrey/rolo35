# Rolo 35 — contexto para IA

Diário de cinema (categoria Letterboxd, identidade e features próprias), PT-BR. Monorepo:
`apps/web` (Next.js 16: site + API `/api/v1` + admin), `apps/mobile` (Expo SDK 58), `packages/shared` (tipos/constantes).
Produto e diferenciais: `docs/PRODUTO.md`. Deploy: `docs/DEPLOY.md`.

**Nome:** a marca é **Rolo 35** (tudo que o usuário vê). `claquete` é só o codinome interno: repo, `/srv/claquete`,
contêineres, banco, `@claquete/*`, cookie `cq_session`. Não renomeie o interno (quebra deploy, volume e backups).
Código com licença proprietária (`LICENSE`).

## Comandos
```bash
npm run dev                      # web em :3200 (precisa do Postgres em 127.0.0.1:5433, ver README)
npm run db:generate              # nova migration a partir de apps/web/src/server/db/schema.ts
npm run db:migrate               # aplica migrations (também roda no start do contêiner)
npm run db:seed                  # dados de exemplo (bloqueado em produção)
npm run typecheck && npm run lint -w @claquete/web && npm test
BASE=http://localhost:3200 scripts/smoke.sh
node scripts/shots.mjs http://localhost:3200 /tmp/shots ana:claquete123 /rota …   # screenshots 1440 e 390 px
cd apps/mobile && npx tsc --noEmit && CI=1 npx expo export --platform android     # checa o bundle do app
```

## Regras
- **Next 16 é diferente**: leia `node_modules/next/dist/docs/` antes de usar APIs novas. `params`/`searchParams`/`cookies()` são async; middleware chama-se `src/proxy.ts`.
- **Expo SDK 58**: leia https://docs.expo.dev/llms.txt antes de mexer em APIs Expo; instale libs com `npx expo install`.
- **Uma API só**: toda regra de negócio fica em `apps/web/src/server/*`. Páginas (Server Components) chamam os serviços direto; componentes cliente e o app chamam `/api/v1`. Nada de lógica duplicada no app.
- Rotas da API usam `route`/`authed`/`adminOnly` (`src/server/http.ts`): erros viram JSON, zod valida corpo, CSRF para sessão por cookie (exige JSON + Origin igual).
- Auth: cookie httpOnly `cq_session` (web) ou `Authorization: Bearer` (app, header `x-client: mobile` no login). Sessões guardam só sha256 do token.
- **Todo acesso ao TMDB passa por `tmdbGet()`** (`src/server/tmdb.ts`, cache em `tmdb_cache`). Filme referenciado por FK → `ensureFilm(id)` antes.
- Sem `TMDB_API_KEY` = modo demo (`demo-catalog.ts`). Nunca rodar produção sem a chave.
- Schema mudou → `npm run db:generate` e commitar o SQL de `apps/web/drizzle/`. Nunca editar migration já aplicada.
- Notas são inteiros 1–10 (meia estrela). Aspectos 1–5. Humores/aspectos/desafios/streamings vêm de `packages/shared`.
- O app mobile **não** está nos workspaces npm (lockfile próprio; o shared entra via `metro.config.js` + `paths`). Não adicione `apps/mobile` aos workspaces: quebra o `npm ci` do Dockerfile.
- Datas de "dia" (DAU, séries) no fuso `APP_TZ` (America/Sao_Paulo), também na conexão do Postgres.
- Atribuição do TMDB obrigatória no rodapé e no app.
- Na VPS, código só muda por deploy (push na main). Nunca `docker compose down -v` em produção (volume `pgdata`).

## Onde mexer para…
| Tarefa | Arquivos |
|---|---|
| Nova feature de diário | `src/server/diary.ts` (+ `logInput`), `components/log-dialog.tsx`, `apps/mobile/app/registrar/[id].tsx` |
| Duelos/ranking | `src/server/duels.ts` (+ `duels.test.ts`), `app/duelos/arena.tsx` |
| DNA/passaporte/desafios/compat | `src/server/insights.ts`, `packages/shared` (CHALLENGES, CONTINENTS), `app/u/[handle]/*` |
| Pra hoje | `src/server/tonight.ts`, `app/pra-hoje/picker.tsx` |
| Cineclubes | `src/server/clubs.ts`, `app/cineclubes/*`, `apps/mobile/app/cineclube*` |
| Gamificação (XP, níveis, sequência, missões, liga) | regras em `packages/shared/src/game.ts` (+ teste), cálculo em `src/server/game.ts`, `app/progresso/*`, `components/xp-toast.tsx`, card no perfil do app |
| Identidade visual ("revista de cinema", temas claro/escuro) | `app/globals.css` (variáveis `--c-*` por tema + @theme inline), `components/logo.tsx`, `ThemeToggle` em `components/header-client.tsx`, `app/icon.png`, `apps/mobile/src/ui.tsx` (LIGHT/DARK, segue o sistema), `apps/mobile/assets/*` |
| Spoiler por IA | `src/server/spoilers.ts` (cadeia de provedores `ALL`: grátis primeiro, Claude por último; fila em `logs.spoiler_ai`, worker iniciado em `src/instrumentation.ts`), `components/interactive.tsx` (`Spoiler`, `SpoilerAppeal`), `app/admin/spoilers/*`, `ReviewText` no app |
| Minijogos (Fotograma, Filmografia, Elenco) | `src/server/games.ts` (alvo secreto em `game_plays.target`, desafio do dia em `game_daily`), TMDB em `gamePool`/`movieStills`/`movieCredits`/`directedFilms` (`tmdb.ts`), `app/jogos/*`, `apps/mobile/app/jogos.tsx` e `jogo/[game].tsx` |
| Admin | `src/server/admin.ts`, `app/admin/*` |
| Deploy | `Dockerfile`, `docker/entrypoint.sh`, `compose*.yaml`, `.github/workflows/*`, `deploy/claquete.caddy` |
