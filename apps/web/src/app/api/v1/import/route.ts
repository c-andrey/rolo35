import { authed, body, rateLimit } from "@/server/http";
import { importInput, importRows } from "@/server/importer";

// Lotes de até 50 linhas (o cliente fatia o arquivo e mostra o progresso).
export const POST = authed(async ({ req, user }) => {
  rateLimit("import:" + user.id, 200, 3600_000); // até ~10 mil linhas por hora
  return importRows(user.id, await body(req, importInput));
});
