import { route, body, rateLimit, clientIp } from "@/server/http";
import { login, loginInput } from "@/server/account";
import { finishLogin } from "@/server/session-response";

export const POST = route(async ({ req }) => {
  rateLimit("login:" + clientIp(req), 20, 15 * 60_000);
  const userId = await login(await body(req, loginInput));
  return finishLogin(req, userId, 200);
});
