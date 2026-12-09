import { route } from "@/server/http";
import { gamesHub } from "@/server/games";

/** Os 3 minijogos com o resultado de hoje de quem está logado. */
export const GET = route(async ({ user }) => gamesHub(user?.id ?? null));
