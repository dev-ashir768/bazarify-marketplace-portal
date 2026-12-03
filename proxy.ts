import { NextResponse, type NextRequest } from "next/server";

/**
 * Cheap session gate (cookie presence only). Real checks happen in the backend on every API
 * call: an expired/revoked session makes /api/bff answer 401 and the app sends the user to login.
 */
const SESSION_COOKIES = ["bz_at", "bz_rt"];

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const signedIn = SESSION_COOKIES.some((c) => request.cookies.has(c));

  if (pathname.startsWith("/admin") && !signedIn) {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", pathname + search);
    return NextResponse.redirect(url);
  }
  if (pathname === "/login" && signedIn) {
    return NextResponse.redirect(new URL("/admin", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/login"],
};
