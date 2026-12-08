import { redirect } from "next/navigation";
import { currentUser } from "@/server/auth";
import { AuthForm } from "@/components/auth-form";

export const metadata = { title: "Criar conta" };

export default async function Page() {
  if (await currentUser()) redirect("/");
  return <div className="py-10"><AuthForm mode="signup" /></div>;
}
