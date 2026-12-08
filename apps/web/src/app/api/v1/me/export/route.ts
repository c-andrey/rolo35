import { authed } from "@/server/http";
import { exportData } from "@/server/account";

export const GET = authed(async ({ user }) => {
  const data = await exportData(user.id);
  return new Response(JSON.stringify(data, null, 2), {
    headers: { "content-type": "application/json", "content-disposition": `attachment; filename="escurinho-${user.handle}.json"` },
  });
});
