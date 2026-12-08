import { notFound } from "next/navigation";
import { userByHandle } from "@/server/users";
import { HttpError } from "@/server/http";

export async function loadProfile(handle: string) {
  try {
    return await userByHandle(decodeURIComponent(handle));
  } catch (e) {
    if (e instanceof HttpError) notFound();
    throw e;
  }
}
