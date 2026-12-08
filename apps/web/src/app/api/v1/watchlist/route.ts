import { authed, query } from "@/server/http";
import { getWatchlist } from "@/server/collections";

export const GET = authed(async ({ req, user }) => ({
  items: await getWatchlist(user.id, { onlyMyProviders: query(req).get("mine") === "1" ? user.providers : undefined }),
}));
