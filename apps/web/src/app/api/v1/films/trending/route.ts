import { route } from "@/server/http";
import { trending, nowPlaying } from "@/server/tmdb";

export const GET = route(async () => ({ trending: await trending(), nowPlaying: await nowPlaying() }));
