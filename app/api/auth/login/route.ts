import { NextResponse } from "next/server";

import {
  API_URL,
  clearSessionCookies,
  errorBody,
  forwardHeaders,
  setSessionCookies,
  type TokenPair,
} from "@/lib/server/session";

/**
 * Signs in against the backend, then checks portal access (GET /admin/me) before keeping the
 * session: customer accounts get 403 here and are signed out again immediately.
 */
export async function POST(req: Request) {
  let body: { email?: string; password?: string; remember?: boolean };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(errorBody("bad_request", "Invalid request"), { status: 400 });
  }

  const login = await fetch(`${API_URL}/auth/login`, {
    method: "POST",
    headers: { ...forwardHeaders(req), "Content-Type": "application/json" },
    body: JSON.stringify({ email: body.email, password: body.password }),
    cache: "no-store",
  });
  if (!login.ok) {
    const headers = new Headers();
    const retry = login.headers.get("retry-after");
    if (retry) headers.set("Retry-After", retry);
    return new NextResponse(await login.text(), {
      status: login.status,
      headers: { "Content-Type": "application/json", ...Object.fromEntries(headers) },
    });
  }
  const tokens = (await login.json()) as TokenPair;

  const me = await fetch(`${API_URL}/admin/me`, {
    headers: { ...forwardHeaders(req), Authorization: `Bearer ${tokens.access_token}` },
    cache: "no-store",
  });
  if (!me.ok) {
    // Not a portal user: end the session we just created on the backend.
    await fetch(`${API_URL}/auth/logout`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: tokens.refresh_token }),
      cache: "no-store",
    }).catch(() => undefined);
    const res = NextResponse.json(
      errorBody("forbidden", "This account doesn't have access to the portal."),
      { status: 403 },
    );
    clearSessionCookies(res);
    return res;
  }

  const res = NextResponse.json(await me.json());
  setSessionCookies(res, tokens, body.remember !== false);
  return res;
}
