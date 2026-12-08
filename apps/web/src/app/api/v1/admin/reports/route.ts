import { adminOnly, query } from "@/server/http";
import { listReports } from "@/server/admin";

export const GET = adminOnly(async ({ req }) => {
  const s = query(req).get("status");
  return { reports: await listReports(s === "resolved" || s === "dismissed" ? s : "open") };
});
