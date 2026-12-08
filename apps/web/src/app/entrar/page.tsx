import { redirect } from "next/navigation";
import { currentUser } from "@/server/auth";
import { AuthForm } from "@/components/auth-form";

export const metadata = { title: "Entrar" };

export default async function Page(props: PageProps<"/entrar">) {
  const { next } = await props.searchParams;
  if (await currentUser()) redirect("/");
  return <div className="py-10"><AuthForm mode="login" next={typeof next === "string" ? next : undefined} /></div>;
}
