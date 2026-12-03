import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import {
  ACCESS_COOKIE,
  API_URL,
  errorBody,
  forwardHeaders,
  PERSIST_COOKIE,
  setSessionCookies,
  type TokenPair,
} from "@/lib/server/session";

/**
 * Change password. The backend signs out every other device and returns new tokens for this
 * one, which go straight into the cookies (never to the browser).
 */
export async function POST(req: Request) {
  const jar = await cookies();
  const access = jar.get(ACCESS_COOKIE)?.value;
  if (!access) {
    return NextResponse.json(errorBody("unauthorized", "Your session expired. Sign in again."), { status: 401 });
  }
  const upstream = await fetch(`${API_URL}/users/password`, {
    method: "POST",
    headers: { ...forwardHeaders(req), "Content-Type": "application/json", Authorization: `Bearer ${access}` },
    body: await req.text(),
    cache: "no-store",
  });
  if (!upstream.ok) {
    return new NextResponse(await upstream.text(), {
      status: upstream.status,
      headers: { "Content-Type": "application/json" },
    });
  }
  const res = new NextResponse(null, { status: 204 });
  setSessionCookies(res, (await upstream.json()) as TokenPair, jar.get(PERSIST_COOKIE)?.value === "1");
  return res;
}
