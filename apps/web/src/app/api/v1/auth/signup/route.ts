import { route, body, rateLimit, clientIp } from "@/server/http";
import { signup, signupInput } from "@/server/account";
import { finishLogin } from "@/server/session-response";

export const POST = route(async ({ req }) => {
  rateLimit("signup:" + clientIp(req), 10, 3600_000);
  const userId = await signup(await body(req, signupInput));
  return finishLogin(req, userId, 201);
});
