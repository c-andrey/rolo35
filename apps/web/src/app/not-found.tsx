import Link from "next/link";

export default function NotFound() {
  return (
    <div className="py-24 text-center">
      <p className="font-display text-7xl text-amber">404</p>
      <p className="mt-3 text-mute">Essa cena foi cortada na edição.</p>
      <Link href="/" className="btn btn-primary mt-6">Voltar ao início</Link>
    </div>
  );
}
