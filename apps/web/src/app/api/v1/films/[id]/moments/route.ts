import { route, intParam, query } from "@/server/http";
import { filmMoments } from "@/server/collections";

export const GET = route<{ id: string }>(async ({ req, params }) => {
  const up = query(req).get("upTo");
  return filmMoments(intParam(params.id), up === null || up === "" ? null : Math.max(0, Number(up) || 0));
});
