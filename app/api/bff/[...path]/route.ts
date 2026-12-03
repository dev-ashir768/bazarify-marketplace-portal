import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";

import {
  ACCESS_COOKIE,
  API_URL,
  clearSessionCookies,
  errorBody,
  forwardHeaders,
  PERSIST_COOKIE,
  REFRESH_COOKIE,
  refreshTokens,
  setSessionCookies,
  type TokenPair,
} from "@/lib/server/session";

/**
 * /api/bff/<path> -> <API_URL>/<path> with the session's access token.
 * On 401 the token is refreshed once (rotating the refresh cookie) and the call retried.
 */

// Token-issuing endpoints must never answer the browser directly (tokens would leak to JS);
// they have their own route handlers under /api/auth.
const PUBLIC_AUTH = new Set(["auth/forgot-password", "auth/reset-password", "auth/logout-all"]);
const PASS_REQUEST = ["content-type", "if-none-match", "idempotency-key"];
const PASS_RESPONSE = [
  "content-type",
  "content-disposition",
  "content-length",
  "cache-control",
  "etag",
  "retry-after",
  "x-request-id",
];

type Ctx = { params: Promise<{ path: string[] }> };

async function handle(req: NextRequest, ctx: Ctx) {
  const path = (await ctx.params).path.map(encodeURIComponent).join("/");
  if ((path.startsWith("auth/") && !PUBLIC_AUTH.has(path)) || path === "users/password") {
    return NextResponse.json(errorBody("not_found", "Not found"), { status: 404 });
  }
  const url = `${API_URL}/${path}${req.nextUrl.search}`;
  const jar = await cookies();
  let access = jar.get(ACCESS_COOKIE)?.value;
  const refresh = jar.get(REFRESH_COOKIE)?.value;
  const persist = jar.get(PERSIST_COOKIE)?.value === "1";
  const body = req.method === "GET" || req.method === "HEAD" ? undefined : await req.arrayBuffer();

  const headers: Record<string, string> = forwardHeaders(req);
  for (const h of PASS_REQUEST) {
    const v = req.headers.get(h);
    if (v) headers[h] = v;
  }

  const call = (token: string | undefined) =>
    fetch(url, {
      method: req.method,
      headers: token ? { ...headers, Authorization: `Bearer ${token}` } : headers,
      body,
      cache: "no-store",
      redirect: "manual",
    });

  let rotated: TokenPair | null = null;
  if (!access && refresh) {
    rotated = await refreshTokens(refresh);
    access = rotated?.access_token;
  }
  let upstream = await call(access);
  if (upstream.status === 401 && refresh && !rotated) {
    rotated = await refreshTokens(refresh);
    if (rotated) upstream = await call(rotated.access_token);
  }

  const out = new Headers();
  for (const h of PASS_RESPONSE) {
    const v = upstream.headers.get(h);
    if (v) out.set(h, v);
  }
  const location = upstream.headers.get("location");
  if (location) out.set("location", location); // e.g. backup download redirects
  const res = new NextResponse(upstream.body, { status: upstream.status, headers: out });
  if (rotated) setSessionCookies(res, rotated, persist);
  else if (upstream.status === 401 && (access || refresh)) clearSessionCookies(res); // session is over
  return res;
}

export const GET = handle;
export const POST = handle;
export const PUT = handle;
export const PATCH = handle;
export const DELETE = handle;
