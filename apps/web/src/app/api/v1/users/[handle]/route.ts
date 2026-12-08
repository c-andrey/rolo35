import { route } from "@/server/http";
import { profileStats, userByHandle } from "@/server/users";

export const GET = route<{ handle: string }>(async ({ params, user }) => {
  const u = await userByHandle(params.handle);
  return { user: u, stats: await profileStats(u.id, user?.id ?? null) };
});
