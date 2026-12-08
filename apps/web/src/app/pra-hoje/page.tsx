import { redirect } from "next/navigation";
import { currentUser } from "@/server/auth";
import { TonightPicker } from "./picker";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pra hoje" };

export default async function PraHoje() {
  const user = await currentUser();
  if (!user) redirect("/entrar?next=/pra-hoje");
  return (
    <div>
      <p className="label text-amber">Pra hoje</p>
      <h1 className="font-display mt-2 text-4xl sm:text-5xl">O que assistir agora?</h1>
      <p className="mt-3 max-w-xl text-mute">Conte como você está e quanto tempo tem. A gente olha primeiro a sua watchlist e depois sugere bons filmes que você ainda não viu.</p>
      <TonightPicker hasProviders={user.providers.length > 0} />
    </div>
  );
}
