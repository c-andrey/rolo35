import { notFound, redirect } from "next/navigation";
import { currentUser } from "@/server/auth";
import { getClub } from "@/server/clubs";
import { HttpError } from "@/server/http";
import { ClubView } from "./view";

export const dynamic = "force-dynamic";

export default async function ClubPage(props: PageProps<"/cineclubes/[id]">) {
  const { id } = await props.params;
  const user = await currentUser();
  if (!user) redirect(`/entrar?next=/cineclubes/${id}`);
  let club;
  try {
    club = await getClub(user.id, Number(id));
  } catch (e) {
    if (e instanceof HttpError) notFound();
    throw e;
  }
  return <ClubView club={club} />;
}
