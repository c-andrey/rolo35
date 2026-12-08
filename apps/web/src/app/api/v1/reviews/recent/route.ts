import { route } from "@/server/http";
import { recentReviews } from "@/server/diary";

export const GET = route(async ({ user }) => ({ items: await recentReviews(user?.id ?? null, 30) }));
