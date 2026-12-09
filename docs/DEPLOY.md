# Deploy — checklist

O pipeline segue o mesmo padrão dos outros projetos da VPS (Gamedle, Cumpriu): push na `main` → testes → rsync para
`/srv/claquete` → `docker compose up` → health check. Código na VPS só muda por deploy.

## 1. GitHub (quando criar o repositório)

```bash
cd /root/claquete
git remote add origin git@github.com:<usuario>/claquete.git
git push -u origin main
```

Em **Settings → Environments → production → secrets**:

| Secret | Valor |
|---|---|
| `VPS_HOST` | IP da VPS |
| `VPS_USER` | `root` (como nos outros projetos) |
| `VPS_SSH_KEY` | a mesma chave privada usada no Gamedle (par `~/.ssh/vps_deploy_actions`) |
| `VPS_PORT` | opcional |
| `TMDB_API_KEY` | chave do TMDB (sem ela produção roda em **modo demo**) |
| `GROQ_API_KEY`, `NVIDIA_API_KEY`, `MISTRAL_API_KEY`, `CLOUDFLARE_ACCOUNT_ID` + `CLOUDFLARE_API_TOKEN`, `GEMINI_API_KEY`, `OPENROUTER_API_KEY` | opcionais, planos grátis: cadeia da análise de spoiler por IA (qualquer uma liga a análise; são as mesmas do Cumpriu, mas secrets são por repositório) |
| `ANTHROPIC_API_KEY` | opcional e pago: Claude, último da cadeia de spoiler |
| `BACKUP_PASSPHRASE` | opcional: senha para a cópia cifrada do banco ir como artifact |

**Variables** (opcional): `SITE_URL` (padrão `http://187.77.254.161:8082` até ter domínio).

## 2. TMDB

Crie conta em themoviedb.org → Settings → API → solicite a chave (tipo “Developer”). Pode usar a *API Key (v3)* ou o
*Read Access Token (v4)*. Atenção à licença comercial (ver docs/PRODUTO.md).

## 3. Proxy de borda (repo edge-proxy)

A web entra na rede Docker `edge` com o alias `claquete` (porta interna 3200). No repo `edge-proxy`:

1. copie `deploy/claquete.caddy` deste repo para `conf/sites/claquete.caddy`;
2. enquanto for por IP, exponha `"8082:8082"` no `compose.yaml` do edge-proxy;
3. com domínio: troque o bloco por `seudominio.com.br { reverse_proxy claquete:3200 }`, aponte o DNS (A → IP da VPS),
   ajuste a Variable `SITE_URL` para `https://…` (o deploy passa a usar cookie Secure sozinho).

## 4. Primeiro acesso

O primeiro cadastro em produção vira **admin** (painel em `/admin`). Faça o seu cadastro logo após o primeiro deploy.

## 5. App (EAS)

```bash
cd apps/mobile
npx eas-cli@latest login
npx eas-cli@latest init            # cria o projeto no Expo e grava o projectId no app.json
# edite eas.json: EXPO_PUBLIC_API_URL dos perfis preview/production → https://seu-dominio
npx eas-cli@latest build --profile preview --platform android   # APK para testar
npx eas-cli@latest build --profile production --platform all     # lojas
```

> iOS e Android bloqueiam HTTP puro em builds de produção: o app de loja **precisa** do domínio com HTTPS.
> O perfil `development` aponta para o IP só para testes.

Contas necessárias: Apple Developer (US$ 99/ano) e Google Play Console (US$ 25 uma vez).

## 6. Backup

`.github/workflows/backup.yml` roda todo dia: `pg_dump` em `/srv/claquete/backups` (14 dias). Com `BACKUP_PASSPHRASE`, uma
cópia cifrada também fica 30 dias como artifact do GitHub. Restauração descrita no topo do workflow.

## Portas na VPS

`127.0.0.1:3230` (web, porta do host; 3200 dentro do contêiner, só localhost; público via edge-proxy). O Postgres não expõe porta.
