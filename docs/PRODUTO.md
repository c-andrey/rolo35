# Produto — Rolo 35

## Posicionamento

O Rolo 35 é um diário social de cinema (mesma *categoria* do Letterboxd, Filmow, Trakt, Serializd), feito para o público brasileiro.
Registrar filmes, dar nota e escrever resenha são convenções da categoria — não pertencem a ninguém. O que **não** copiamos:
nome, marca, identidade visual, textos, layout de páginas, a escala de cores verde/laranja/azul, termos característicos e
recursos exclusivos de outros produtos. A identidade do Rolo 35 é própria: "revista de cinema" (dez/2026, substituiu a "sala de projeção", que
parecia genérica/feita por IA). Papel #f7f4ec, tinta #141414 e um vermelho de capa #c4271a; tema escuro "papel preto"
(#121110 / #efeadf / #f0503f), que segue o sistema ou o botão do cabeçalho. Títulos em Bodoni Moda, texto de resenha em
Newsreader, interface em Archivo estreita em caixa alta. Sem emojis, sem cantos arredondados e sem degradês: a separação
é feita por filetes (fino, grosso e duplo), como numa revista impressa. A marca é **"Rolo" em Bodoni com o "35" num
quadrado vermelho**, como o número de uma edição. Desenho em `apps/web/src/components/logo.tsx` (`Logo`, `Mark`),
`app/icon.png` e `apps/mobile/assets/*.png`.

O diferencial está no que vem **depois** do registro: entender o próprio gosto e decidir o que ver — sozinho ou em grupo.

## Features próprias (núcleo da diferenciação)

1. **Duelos (ranking por Elo)** — `src/server/duels.ts`. Par escolhido entre o filme com menos duelos e um adversário de Elo
   próximo (par mais informativo), evitando pares recentes. Nota em estrelas só define o Elo inicial (`seedElo`).
2. **Notas por aspecto** (6 dimensões, 1–5) → **DNA cinéfilo** (`src/server/insights.ts#dna`): radar você × comunidade,
   “mais exigente com X / mais generoso com Y”, afinidade de gênero (nota relativa à sua média), décadas, diretores,
   dias da semana, humor e “contra a maré”. Arquétipo determinístico (sem IA).
3. **Humor antes/depois** em cada registro → página do filme mostra “como o filme deixa as pessoas”.
4. **Pra hoje** (`src/server/tonight.ts`): humor + tempo + companhia + streamings que você assina. Watchlist primeiro,
   descoberta TMDB depois, sempre com o “porquê”.
5. **Momentos** (`moments`): nota em um minuto do filme; **escudo de spoiler** por minuto (quem não registrou o filme começa
   com tudo escondido); curva de densidade de momentos por faixa de 5 min.
6. **Cineclubes** (`src/server/clubs.ts`): convite por código, sessões com data, votação por aprovação, encerramento com
   desempate por sorteio, sugestões = filmes que mais membros querem ver e ninguém do grupo viu.
7. **Passaporte** (países/continentes de produção) e **Desafios** (12, calculados on-the-fly).
8. **Compatibilidade** (concordância de notas nos filmes em comum + cosseno do perfil de gêneros) e **almas gêmeas**.
9. **Reassistidas** (evolução da nota) e **Retrospectiva** anual gratuita.

## Paridade básica da categoria

Diário com data, nota ½–5★, “amei”, reassistido, resenha com aviso de spoiler, curtidas e comentários, watchlist, listas
(numeradas/privadas, reordenáveis), seguir pessoas, feed, perfil, busca, onde assistir no Brasil (TMDB/JustWatch).

## Admin (`/admin`)

KPIs (usuários, DAU/WAU/MAU, stickiness, app × web, registros, resenhas…), séries diárias (7/30/90/365 d),
retenção por coorte semanal, adoção de cada feature própria, gêneros, humores, locais de sessão, filmes mais registrados,
gestão de usuários (suspender, admin) e fila de denúncias (ocultar conteúdo / arquivar).
Atividade vem de `activity_days` (1 linha por usuário/dia/plataforma, gravada no primeiro request autenticado do dia).

## Riscos e pendências de negócio (decisão do dono)

- **Licença do TMDB**: a API é gratuita para uso **não comercial**. Se o Rolo 35 tiver anúncios, assinatura ou qualquer
  receita, é preciso um acordo comercial com o TMDB (https://www.themoviedb.org/api-terms-of-use). Atribuição já está no rodapé
  e no app.
- **Marca “Rolo 35”**: escolhida em 08/12/2026 (“Claquete” já existia: claquete.com; “Escurinho” foi descartado por
  poder ser lido como termo racista). Em 08/12/2026, pelo RDAP, rolo35.com, rolo35.com.br e rolo35.app estavam livres:
  registrar logo. Consultar o INPI antes do lançamento
  (classes 9, 38, 41, 42). O nome interno do código continua `claquete` (repo, pastas, contêineres, banco).
- **Licença do código**: `LICENSE` = código visível, todos os direitos reservados (repo público só para transparência).
- **LGPD**: exportação e exclusão de conta já existem em Configurações; falta publicar termos de uso e definir o
  encarregado (DPO) e e-mail de contato.
- **Recuperação de senha**: precisa de um provedor de e-mail (não configurado). Ver backlog.

## Backlog sugerido

- Recuperação de senha e verificação de e-mail (Resend/SES)
- Notificações push no app (Expo Notifications) para cineclube: “votação aberta”, “filme escolhido”
- Importação de histórico (CSV do Letterboxd/Filmow) — aumenta muito a conversão
- Página de pessoa (diretor/ator) e filtro do diário por gênero/década
- Upload de avatar (hoje é cor + iniciais)
- Moderação automática básica (lista de palavras) antes da fila manual
- Cache/ISR de páginas públicas de filme quando o tráfego crescer

## Importação de histórico
Em Configurações → "Importar histórico": aceita os CSVs exportados pelo Letterboxd (diary, watched, ratings, watchlist), Filmow e planilhas com título/ano/nota/data. Casa por título + ano no TMDB, não duplica (mesmo filme + data) e lista o que não foi encontrado. Reduz o custo de troca de quem já usa outro app.

## Spoiler por IA

Leitores também podem avisar “tem spoiler?”: com 3 avisos de pessoas diferentes (`FLAGS_TO_HIDE`) a resenha
fica escondida (`spoiler_ai_by = community`) até a moderação decidir; “não é spoiler” do admin vale mais que os avisos.

Toda resenha nova ou editada (com 20+ caracteres e sem a marcação “contém spoilers” do autor) entra numa fila
(`logs.spoiler_ai = pending`). Um worker no próprio servidor manda título, ano, sinopse e o texto para uma cadeia de
IAs (planos grátis primeiro: Groq, NVIDIA, Mistral, Cloudflare, Gemini, OpenRouter; o Claude, pago, por último), que
responde `{spoiler, reason}` em JSON validado. Limite/sobrecarga tira o provedor da vez e passa ao próximo; se todos
estiverem fora, a resenha espera na fila sem gastar tentativa. Enquanto está pendente, quem não é o autor vê a resenha atrás do
“toque para ler”; se a IA achar spoiler, continua assim com o motivo (“Conta quem morre.”, sem revelar nada).
O autor vê o aviso e pode pedir revisão (vira denúncia “Contestação de spoiler”); o admin corrige em `/admin/spoilers`.
Falhou 5 vezes = “error” (não esconde). Sem nenhuma chave de IA, nada é analisado. Ordem: `SPOILER_PROVIDERS`;
modelo do Claude: `SPOILER_MODEL` (padrão `claude-haiku-5-5`, esforço baixo). A página de privacidade avisa do envio do texto ao provedor.

## Minijogos (`/jogos`)
Três jogos com **desafio do dia** (igual para todo mundo, sorteado na primeira visita do dia, sem repetir alvo em 1 ano)
e **treino livre** (não vale XP). Vencer o do dia vale 10 XP (fonte `game`).
- **Fotograma**: 6 fotos de cena do TMDB (sem texto), da menos para a mais famosa; as primeiras aparecem ampliadas.
- **Filmografia**: um diretor e 2 minutos para escrever filmes dele (aceita título em PT, original, sem subtítulo e
  erro leve de digitação). No fim, a filmografia com ano e nota média do TMDB. Vence com 3 acertos.
- **Elenco**: do 6º nome do elenco ao protagonista; depois do 4º erro aparece o ano.
O alvo fica só no servidor até o fim da partida. Nota é a do TMDB (a do IMDb não tem licença para uso comercial).
Resultado compartilhável em texto ("Rolo 35 · Fotograma nº 3 · 2/6 ✕ ✓").

## Gamificação
Tudo derivado do que a pessoa já faz (sem contador que dê para inflar): XP por ação com **limites diários**
(10 filmes, 10 Momentos, 40 duelos por dia — importação de CSV não vira atalho de nível), 10 níveis com nomes de
cinema (Figurante → Lenda da tela, depois estrelas), **sequência semanal** (semanas seguidas com filme; diária
seria punitiva para cinema), **3 missões da semana** iguais para todos (sorteio determinístico pela semana ISO, resgate
com botão = 50 XP), **liga da semana** entre você e quem você segue, "+XP" e "subiu de nível!" com o rolo girando.
Regras: `packages/shared/src/game.ts`. Página: `/progresso`. API: `/api/v1/me/progress`, `/me/league`, `POST /me/missions/:key`.

## UX/responsivo
Celular: barra de navegação inferior (Início, Buscar, Pra hoje, Duelos, Você), busca vira ícone no topo, na página do
filme as ações vêm antes da sinopse, card de progresso no topo da home, feed paginado (30 por página).

