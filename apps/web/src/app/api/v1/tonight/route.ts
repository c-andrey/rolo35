import { authed, query } from "@/server/http";
import { tonight } from "@/server/tonight";

export const GET = authed(async ({ req, user }) => {
  const q = query(req);
  const company = q.get("company");
  return tonight(user.id, user.providers, {
    mood: q.get("mood") ?? undefined,
    maxMinutes: Number(q.get("max")) || undefined,
    onlyMyProviders: q.get("mine") === "1",
    company: company === "casal" || company === "amigos" || company === "familia" || company === "sozinho" ? company : undefined,
  });
});
