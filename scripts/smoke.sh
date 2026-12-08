#!/usr/bin/env bash
# Smoke test da API: cria usuário, registra filmes e chama cada feature. Uso: BASE=http://localhost:3200 scripts/smoke.sh
set -euo pipefail
BASE=${BASE:-http://localhost:3200}
U="smoke$RANDOM$RANDOM"
req() { # método caminho [json]
  local m=$1 p=$2 d=${3:-}
  local args=(-sS -o /tmp/smoke.out -w '%{http_code}' -X "$m" -H 'content-type: application/json' -H 'x-client: mobile')
  [ -n "${TOKEN:-}" ] && args+=(-H "authorization: Bearer $TOKEN")
  [ -n "$d" ] && args+=(-d "$d")
  local code; code=$(curl "${args[@]}" "$BASE$p")
  if [[ "$code" != 2* ]]; then echo "FALHOU $m $p → $code: $(cat /tmp/smoke.out)"; exit 1; fi
  echo "ok $code $m $p"
}
curl -fsS "$BASE/api/health"; echo
req POST /api/v1/auth/signup "{\"handle\":\"$U\",\"displayName\":\"Smoke\",\"email\":\"$U@example.com\",\"password\":\"senha-segura-1\"}"
TOKEN=$(node -pe 'JSON.parse(require("fs").readFileSync("/tmp/smoke.out")).token')
req GET /api/v1/me
req GET /api/v1/me/progress
req GET /api/v1/me/league
req GET "/api/v1/films/search?q=cidade"
req GET /api/v1/films/trending
req GET /api/v1/films/598
for f in 598 27205 157336 496243 129 238 680; do
  req POST /api/v1/logs "{\"filmId\":$f,\"watchedOn\":\"2026-11-2$((RANDOM%9))\",\"rating\":$((RANDOM%10+1)),\"dims\":{\"roteiro\":$((RANDOM%5+1)),\"visual\":$((RANDOM%5+1))},\"moodBefore\":\"cansado\",\"moodAfter\":\"emocionado\",\"venue\":\"cinema\",\"review\":\"Resenha de teste\"}"
done
LOG=$(node -pe 'JSON.parse(require("fs").readFileSync("/tmp/smoke.out")).id')
req PATCH /api/v1/logs/$LOG '{"rating":9}'
req POST /api/v1/logs/$LOG/like '{"on":true}'
req POST /api/v1/logs/$LOG/comments '{"body":"Concordo!"}'
req GET /api/v1/logs/$LOG/comments
req PUT /api/v1/watchlist/346 '{"on":true}'
req GET /api/v1/watchlist
req POST /api/v1/lists '{"title":"Favoritos","ranked":true}'
L=$(node -pe 'JSON.parse(require("fs").readFileSync("/tmp/smoke.out")).id')
req POST /api/v1/lists/$L/items '{"filmId":598}'
req POST /api/v1/lists/$L/items '{"filmId":129}'
req PUT /api/v1/lists/$L/items '{"filmIds":[129,598]}'
req GET /api/v1/lists/$L
req POST /api/v1/moments '{"filmId":598,"minute":12,"kind":"cena","body":"A galinha!"}'
req GET "/api/v1/films/598/moments?upTo=20"
req GET /api/v1/duels/next
P=$(node -pe 'const p=JSON.parse(require("fs").readFileSync("/tmp/smoke.out")).pair; p.a.id+" "+p.b.id')
req POST /api/v1/duels "{\"winnerId\":${P% *},\"loserId\":${P#* }}"
req GET /api/v1/duels/ranking
for s in diary lists dna passport challenges ranking rewatches year followers following; do req GET /api/v1/users/$U/$s; done
req GET "/api/v1/tonight?mood=animado&max=150"
req GET /api/v1/feed
req GET /api/v1/reviews/recent
req POST /api/v1/clubs '{"name":"Cineclube Teste"}'
C=$(node -pe 'JSON.parse(require("fs").readFileSync("/tmp/smoke.out")).id')
req POST /api/v1/clubs/$C/sessions '{"title":"Sexta","filmIds":[346,603]}'
S=$(node -pe 'JSON.parse(require("fs").readFileSync("/tmp/smoke.out")).id')
req POST /api/v1/club-sessions/$S/vote '{"filmId":346,"on":true}'
req GET /api/v1/clubs/$C
req POST /api/v1/club-sessions/$S/close
req GET /api/v1/clubs
req POST /api/v1/reports "{\"targetType\":\"log\",\"targetId\":\"$LOG\",\"reason\":\"teste de denúncia\"}"
req GET /api/v1/me/twins
req GET /api/v1/me/export
req POST /api/v1/auth/logout
echo "SMOKE OK"
