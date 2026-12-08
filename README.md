# Escurinho 🎬

Diário de cinema brasileiro — web, app (iOS/Android) e painel administrativo.
Registre filmes, avalie, escreva resenhas, monte listas e siga pessoas — e use o que só tem aqui:

| Feature | O que faz |
|---|---|
| ⚔️ **Duelos** | Ranking pessoal por comparação “A ou B?” (Elo), em vez de só estrelas |
| 🧬 **Notas por aspecto + DNA cinéfilo** | Roteiro, atuação, direção, fotografia, trilha e ritmo (1–5) → radar comparado à comunidade, arquétipo, gêneros, décadas, diretores, “contra a maré” |
| 🌙 **Humor + Pra hoje** | Como você chegou/saiu de cada filme; recomendação por humor, tempo disponível, companhia e streamings que você assina |
| ⏱️ **Momentos** | Notas presas a um minuto do filme, com **escudo de spoiler** (só aparece o que você já viu) e curva de reações |
| 🎟️ **Cineclubes** | Grupos com convite, votação por aprovação, sessão marcada e sugestões vindas das watchlists de todos |
| 🌍 **Passaporte + Desafios** | Carimbos por país/continente de produção e 12 desafios com progresso |
| 🤝 **Compatibilidade** | % de gosto em comum entre duas pessoas + “almas gêmeas cinéfilas” |
| ↻ **Reassistidas** | Como sua nota para o mesmo filme mudou ao longo dos anos |
| 📅 **Retrospectiva** | Resumo anual grátis para todos |

Detalhes do produto e do posicionamento em [docs/PRODUTO.md](docs/PRODUTO.md).

## Stack

- `apps/web` — **Next.js 16** (App Router): site, **API REST `/api/v1`** (a mesma que o app usa) e **painel `/admin`**
- `apps/mobile` — **Expo SDK 58** (React Native + Expo Router), login por token Bearer no SecureStore
- `packages/shared` — tipos e constantes comuns (humores, aspectos, desafios, gêneros, streamings)
- **PostgreSQL 17** + **Drizzle ORM** (migrations SQL versionadas em `apps/web/drizzle`)
- Dados de filmes: **TMDB** (com cache em Postgres; sem chave → modo demonstração)
- Deploy: Docker Compose na VPS via **GitHub Actions** (`.github/workflows/deploy.yml`), backup diário do banco

## Rodando local

```bash
docker run -d --name claquete-pg -e POSTGRES_USER=claquete -e POSTGRES_PASSWORD=claquete -e POSTGRES_DB=claquete -p 127.0.0.1:5433:5432 postgres:17-alpine
npm install
npm run db:migrate
npm run db:seed        # opcional: 6 usuários de exemplo (ana, bruno…; senha claquete123), ana = admin
npm run dev            # http://localhost:3200
```

Com Docker Compose (web + banco, como em produção): `docker compose up -d --build` → http://127.0.0.1:3200

App:
```bash
cd apps/mobile && npm install
EXPO_PUBLIC_API_URL=http://SEU-IP-NA-REDE:3200 npx expo start
```

O **primeiro usuário cadastrado** numa base nova vira admin.

## Testes

```bash
npm run typecheck && npm run lint -w @claquete/web && npm test   # unitários
BASE=http://localhost:3200 scripts/smoke.sh                       # API ponta a ponta (cria um usuário de teste)
node scripts/shots.mjs http://localhost:3200 /tmp/shots ana:claquete123 / /duelos /admin   # screenshots desktop+mobile
```

## Deploy

Veja [docs/DEPLOY.md](docs/DEPLOY.md) — checklist do que criar no GitHub, na VPS e no TMDB.

---
Este produto usa a API do TMDB, mas não é endossado nem certificado pelo TMDB.
