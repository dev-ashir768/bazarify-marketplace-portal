import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { API_URL, clearSessionCookies, REFRESH_COOKIE } from "@/lib/server/session";

/** Ends this device's session on the backend and clears the cookies. Always succeeds. */
export async function POST() {
  const refresh = (await cookies()).get(REFRESH_COOKIE)?.value;
  if (refresh) {
    await fetch(`${API_URL}/auth/logout`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: refresh }),
      cache: "no-store",
    }).catch(() => undefined);
  }
  const res = new NextResponse(null, { status: 204 });
  clearSessionCookies(res);
  return res;
}
