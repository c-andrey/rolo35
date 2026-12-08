import { adminOnly, query } from "@/server/http";
import { overview, retention, timeseries, topContent } from "@/server/admin";

export const GET = adminOnly(async ({ req }) => {
  const days = Math.min(Math.max(Number(query(req).get("days")) || 30, 7), 365);
  const [kpis, series, cohorts, top] = await Promise.all([overview(), timeseries(days), retention(8), topContent()]);
  return { kpis, series, cohorts, top };
});
