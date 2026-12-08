import { redirect } from "next/navigation";
import { currentUser } from "@/server/auth";
import { NewListForm } from "./form";

export const metadata = { title: "Nova lista" };

export default async function NovaLista() {
  if (!(await currentUser())) redirect("/entrar?next=/lista/nova");
  return <NewListForm />;
}
