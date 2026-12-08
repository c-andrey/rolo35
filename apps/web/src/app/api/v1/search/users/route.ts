import { route, query } from "@/server/http";
import { searchUsers } from "@/server/users";

export const GET = route(async ({ req }) => ({ users: await searchUsers(query(req).get("q") ?? "") }));
