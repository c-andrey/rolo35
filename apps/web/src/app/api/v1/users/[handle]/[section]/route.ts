import { route, query, notFound } from "@/server/http";
import { userByHandle, followList } from "@/server/users";
import { userDiary, rewatchEvolution } from "@/server/diary";
import { listsOf } from "@/server/collections";
import { dna, passport, challenges, compatibility, yearInReview } from "@/server/insights";
import { ranking } from "@/server/duels";
import { HttpError } from "@/server/http";

// Seções públicas do perfil: /users/:handle/{diary,lists,followers,following,dna,passport,challenges,ranking,rewatches,year,compat}
export const GET = route<{ handle: string; section: string }>(async ({ req, params, user }) => {
  const u = await userByHandle(params.handle);
  const q = query(req);
  const viewer = user?.id ?? null;
  switch (params.section) {
    case "diary":
      return { items: await userDiary(u.id, viewer, Number(q.get("page") ?? 1) || 1) };
    case "lists":
      return { lists: await listsOf(u.id, viewer) };
    case "followers":
    case "following":
      return { users: await followList(params.handle, params.section) };
    case "dna":
      return dna(u.id);
    case "passport":
      return passport(u.id);
    case "challenges":
      return { challenges: await challenges(u.id) };
    case "ranking":
      return { ranking: await ranking(u.id) };
    case "rewatches":
      return { items: await rewatchEvolution(u.id) };
    case "year":
      return yearInReview(u.id, Number(q.get("year") ?? new Date().getFullYear()));
    case "compat":
      if (!user) throw new HttpError(401, "Faça login para ver a compatibilidade");
      return compatibility(user.id, u.id);
    default:
      throw notFound();
  }
});
