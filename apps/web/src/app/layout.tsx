import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Inter } from "next/font/google";
import Link from "next/link";
import { currentUser } from "@/server/auth";
import { Avatar } from "@/components/ui";
import { Logo } from "@/components/logo";
import { HeaderSearch, LogoutButton } from "@/components/header-client";
import { XpToaster } from "@/components/xp-toast";
import { TabBar } from "@/components/tab-bar";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const bricolage = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin"], axes: ["opsz", "wdth"] });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL ?? "http://localhost:3200"),
  title: { default: "Escurinho — seu diário de cinema", template: "%s · Escurinho" },
  description:
    "Registre os filmes que você vê, descubra seu DNA cinéfilo, monte seu ranking por duelos e escolha o filme da noite com seu cineclube.",
  openGraph: { siteName: "Escurinho", locale: "pt_BR", type: "website" },
};

export const viewport: Viewport = { themeColor: "#0a0a12", width: "device-width", initialScale: 1 };

const NAV = [
  { href: "/", label: "Início" },
  { href: "/pra-hoje", label: "Pra hoje" },
  { href: "/duelos", label: "Duelos" },
  { href: "/cineclubes", label: "Cineclubes" },
  { href: "/listas", label: "Listas" },
];

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const user = await currentUser();
  return (
    <html lang="pt-BR" className={`${inter.variable} ${bricolage.variable}`}>
      <body className="flex min-h-screen flex-col">
        <header className="sticky top-0 z-30 border-b border-line/80 bg-ink/85 backdrop-blur">
          <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3">
            <Link href="/" aria-label="Escurinho — início" className="shrink-0">
              <Logo />
            </Link>
            <nav className="hidden items-center gap-1 md:flex">
              {NAV.map((n) => (
                <Link key={n.href} href={n.href} className="rounded-full px-3 py-1.5 text-sm font-medium text-mute hover:bg-ink-3 hover:text-cream">
                  {n.label}
                </Link>
              ))}
            </nav>
            <div className="ml-auto flex items-center gap-2">
              <HeaderSearch />
              {user ? (
                <details className="relative">
                  <summary className="flex cursor-pointer list-none items-center gap-2 rounded-full p-1 hover:bg-ink-3">
                    <Avatar user={user} size={30} />
                  </summary>
                  <div className="card absolute right-0 mt-2 w-52 overflow-hidden py-1 text-sm shadow-2xl">
                    <div className="border-b border-line px-4 py-2 text-xs text-mute">@{user.handle}</div>
                    <MenuLink href={`/u/${user.handle}`}>Meu perfil</MenuLink>
                    <MenuLink href="/progresso">Progresso e missões</MenuLink>
                    <MenuLink href={`/u/${user.handle}/dna`}>Meu DNA cinéfilo</MenuLink>
                    <MenuLink href="/watchlist">Watchlist</MenuLink>
                    <MenuLink href="/cineclubes">Cineclubes</MenuLink>
                    <MenuLink href="/listas">Listas</MenuLink>
                    <MenuLink href="/config">Configurações</MenuLink>
                    {user.role === "admin" && <MenuLink href="/admin">Painel admin</MenuLink>}
                    <LogoutButton />
                  </div>
                </details>
              ) : (
                <>
                  <Link href="/entrar" className="btn btn-ghost hidden sm:inline-flex">
                    Entrar
                  </Link>
                  <Link href="/cadastro" className="btn btn-primary">
                    Criar conta
                  </Link>
                </>
              )}
            </div>
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-28 sm:py-8 md:pb-8">{children}</main>
        <footer className="border-t border-line py-8 pb-24 text-center text-xs text-dim md:pb-8">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-6 gap-y-2 px-4">
            <span>© {new Date().getFullYear()} Escurinho</span>
            <Link href="/sobre" className="hover:text-mute">
              Sobre
            </Link>
            <Link href="/privacidade" className="hover:text-mute">
              Privacidade
            </Link>
            <span className="inline-flex items-center gap-2">
              Dados de filmes por
              <a href="https://www.themoviedb.org" target="_blank" rel="noreferrer" className="font-semibold text-teal hover:underline">
                TMDB
              </a>
            </span>
          </div>
          <p className="mx-auto mt-3 max-w-xl px-4 text-[10px] leading-relaxed text-dim/80">
            Este produto usa a API do TMDB, mas não é endossado nem certificado pelo TMDB.
          </p>
        </footer>
        <TabBar handle={user?.handle ?? null} />
        {user && <XpToaster />}
      </body>
    </html>
  );
}

function MenuLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="block px-4 py-2 text-cream/90 hover:bg-ink-3 hover:text-amber-2">
      {children}
    </Link>
  );
}
