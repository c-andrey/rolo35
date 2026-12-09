export const metadata = { title: "Privacidade" };

export default function Privacidade() {
  return (
    <article className="mx-auto max-w-2xl space-y-4 leading-relaxed text-cream/90">
      <h1 className="font-display text-4xl text-cream">Privacidade</h1>
      <p>Guardamos só o necessário para o Rolo 35 funcionar: nome, nome de usuário, e-mail, senha (cifrada com scrypt) e o que você registra (filmes, notas, resenhas, listas, momentos, duelos e votos).</p>
      <p>Seu diário, resenhas, listas públicas e momentos são visíveis para outras pessoas. Listas privadas e sua watchlist não aparecem para ninguém além de você (cineclubes usam a watchlist dos membros só para sugerir filmes ao grupo).</p>
      <p>Para esconder spoilers, o texto das resenhas (junto com o título e a sinopse do filme, sem seu nome ou e-mail) é enviado para análise automática a provedores de IA (Groq, NVIDIA, Mistral, Cloudflare, Google Gemini, OpenRouter ou Anthropic Claude, o primeiro que estiver disponível). Nos planos gratuitos, alguns desses provedores podem usar o texto para melhorar seus modelos. O resultado só decide se a resenha aparece com o aviso “toque para ler”; você pode pedir revisão humana.</p>
      <p>Registramos o dia em que você usa o app (web ou celular) para estatísticas agregadas de uso. Não vendemos dados e não usamos rastreadores de publicidade.</p>
      <p>Pela LGPD você pode, em Configurações, <b>exportar todos os seus dados</b> em JSON e <b>excluir sua conta</b> definitivamente a qualquer momento.</p>
    </article>
  );
}
