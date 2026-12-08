export const metadata = { title: "Sobre" };

export default function Sobre() {
  return (
    <article className="mx-auto max-w-2xl space-y-4 leading-relaxed text-cream/90">
      <h1 className="font-display text-4xl text-cream">Sobre o Escurinho</h1>
      <p>O Escurinho é um diário de cinema brasileiro. Além de registrar e avaliar, ele tenta responder perguntas que as estrelas sozinhas não respondem: <em>do que eu gosto de verdade? o que vejo hoje? o que a turma quer ver?</em></p>
      <ul className="list-disc space-y-1 pl-5 text-mute">
        <li><b className="text-cream">Duelos</b> montam seu ranking por comparação direta.</li>
        <li><b className="text-cream">Notas por aspecto</b> e <b className="text-cream">humor</b> viram o seu DNA cinéfilo.</li>
        <li><b className="text-cream">Momentos</b> marcam cenas no minuto exato, com escudo de spoiler.</li>
        <li><b className="text-cream">Cineclubes</b> decidem o filme da noite por votação.</li>
        <li><b className="text-cream">Passaporte e desafios</b> para explorar o cinema do mundo.</li>
      </ul>
      <p className="text-sm text-mute">Dados de filmes, pôsteres e disponibilidade em streamings: <a className="text-teal" href="https://www.themoviedb.org">The Movie Database (TMDB)</a> e JustWatch. Este produto usa a API do TMDB, mas não é endossado nem certificado pelo TMDB.</p>
    </article>
  );
}
