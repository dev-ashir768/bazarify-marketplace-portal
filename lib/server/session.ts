import type { NextResponse } from "next/server";

/**
 * Backend-for-frontend session.
 *
 * The browser never sees API tokens: they live in httpOnly cookies set by our own route
 * handlers (/api/auth/*). Every portal API call goes through /api/bff/*, which attaches the
 * access token server-side and refreshes it when it expires.
 */
export const API_URL = (process.env.API_URL ?? "http://localhost:8000/api/v1").replace(/\/$/, "");

export const ACCESS_COOKIE = "bz_at";
export const REFRESH_COOKIE = "bz_rt";
/** Set when "keep me signed in" was ticked: refresh cookie survives browser restarts. */
export const PERSIST_COOKIE = "bz_persist";

const ACCESS_MAX_AGE = 15 * 60; // backend access tokens last 15 min
const REFRESH_MAX_AGE = 30 * 24 * 3600; // backend refresh tokens last 30 days

export type TokenPair = { access_token: string; refresh_token: string };

const base = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

export function setSessionCookies(res: NextResponse, tokens: TokenPair, persist: boolean) {
  res.cookies.set(ACCESS_COOKIE, tokens.access_token, { ...base, maxAge: ACCESS_MAX_AGE });
  // Without "keep me signed in" the refresh token is a session cookie (gone when the browser closes).
  res.cookies.set(REFRESH_COOKIE, tokens.refresh_token, persist ? { ...base, maxAge: REFRESH_MAX_AGE } : base);
  if (persist) res.cookies.set(PERSIST_COOKIE, "1", { ...base, maxAge: REFRESH_MAX_AGE });
}

export function clearSessionCookies(res: NextResponse) {
  for (const name of [ACCESS_COOKIE, REFRESH_COOKIE, PERSIST_COOKIE]) {
    res.cookies.set(name, "", { ...base, maxAge: 0 });
  }
}

/** Forward the caller's request id (or none) and client IP for the backend's logs/rate limits. */
export function forwardHeaders(req: Request): Record<string, string> {
  const out: Record<string, string> = { Accept: "application/json" };
  const rid = req.headers.get("x-request-id");
  if (rid) out["X-Request-ID"] = rid;
  const ua = req.headers.get("user-agent");
  if (ua) out["User-Agent"] = ua;
  return out;
}

async function doRefresh(refreshToken: string): Promise<TokenPair | null> {
  const r = await fetch(`${API_URL}/auth/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ refresh_token: refreshToken }),
    cache: "no-store",
  });
  if (!r.ok) return null;
  return (await r.json()) as TokenPair;
}

/**
 * Refresh tokens are single-use (rotated). A page fires several API calls at once; when the
 * access token has expired they would all refresh with the same refresh token, and the backend
 * treats the 2nd use as theft. So one refresh per token runs, and its result is shared with
 * every request that arrives with that token for a short while.
 */
const inflight = new Map<string, Promise<TokenPair | null>>();
const SHARE_MS = 30_000;

export function refreshTokens(refreshToken: string): Promise<TokenPair | null> {
  const existing = inflight.get(refreshToken);
  if (existing) return existing;
  const p = doRefresh(refreshToken).catch(() => null);
  inflight.set(refreshToken, p);
  setTimeout(() => inflight.delete(refreshToken), SHARE_MS);
  return p;
}

/** Same JSON error shape the backend uses, for errors produced by the BFF itself. */
export function errorBody(code: string, message: string) {
  return { error: { code, message, request_id: null } };
}
