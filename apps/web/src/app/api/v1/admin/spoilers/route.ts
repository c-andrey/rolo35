import { adminOnly } from "@/server/http";
import { spoilerQueue } from "@/server/spoilers";

const STATUSES = ["spoiler", "error", "pending", "clean"] as const;

export const GET = adminOnly(async ({ req }) => {
  const s = new URL(req.url).searchParams.get("s");
  return spoilerQueue(STATUSES.find((x) => x === s) ?? "spoiler");
});
