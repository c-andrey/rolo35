import { route, intParam, query } from "@/server/http";
import { filmReviews } from "@/server/diary";

export const GET = route<{ id: string }>(async ({ req, params, user }) => ({
  reviews: await filmReviews(intParam(params.id), user?.id ?? null, query(req).get("sort") === "recent" ? "recent" : "popular"),
}));
