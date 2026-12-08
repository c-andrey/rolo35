import { redirect } from "next/navigation";
import { currentUser } from "@/server/auth";
import { DuelArena } from "./arena";

export const dynamic = "force-dynamic";
export const metadata = { title: "Duelos" };

export default async function Duelos() {
  const user = await currentUser();
  if (!user) redirect("/entrar?next=/duelos");
  return (
    <div className="mx-auto max-w-3xl text-center">
      <p className="label text-amber">Duelos</p>
      <h1 className="font-display mt-2 text-4xl sm:text-5xl">Qual você prefere?</h1>
      <p className="mx-auto mt-3 max-w-lg text-mute">Escolha entre dois filmes que você já viu. A cada escolha seu ranking pessoal fica mais preciso — sem precisar decidir se algo é 3½ ou 4 estrelas.</p>
      <DuelArena handle={user.handle} />
    </div>
  );
}
