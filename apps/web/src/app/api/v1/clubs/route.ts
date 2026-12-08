import { authed, body } from "@/server/http";
import { clubInput, createClub, myClubs } from "@/server/clubs";

export const GET = authed(async ({ user }) => ({ clubs: await myClubs(user.id) }));
export const POST = authed(async ({ req, user }) => createClub(user.id, await body(req, clubInput)));
