import { redirect } from "next/navigation";
import { currentUser } from "@/server/auth";
import { Settings } from "./settings";

export const dynamic = "force-dynamic";
export const metadata = { title: "Configurações" };

export default async function Config() {
  const user = await currentUser();
  if (!user) redirect("/entrar?next=/config");
  return <Settings user={{ displayName: user.displayName, bio: user.bio, avatarColor: user.avatarColor, providers: user.providers, handle: user.handle }} />;
}
