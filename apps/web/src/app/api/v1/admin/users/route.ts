import { adminOnly, query } from "@/server/http";
import { listUsers } from "@/server/admin";

export const GET = adminOnly(async ({ req }) => {
  const q = query(req);
  return { users: await listUsers(q.get("q") ?? "", Number(q.get("page")) || 1) };
});
