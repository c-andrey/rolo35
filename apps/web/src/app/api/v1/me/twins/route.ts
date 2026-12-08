import { authed } from "@/server/http";
import { tasteTwins } from "@/server/insights";

export const GET = authed(async ({ user }) => ({ twins: await tasteTwins(user.id) }));
