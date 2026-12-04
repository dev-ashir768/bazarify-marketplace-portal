/**
 * Image URLs from the API are absolute in production (PUBLIC_API_URL). Locally they are
 * relative ("/api/v1/media/..."), which would hit the portal itself: route those via /api/bff.
 */
export function mediaSrc(url: string | null | undefined): string | undefined {
  if (!url) return undefined;
  const m = url.match(/^\/api\/v\d+\/(.*)$/);
  return m ? `/api/bff/${m[1]}` : url;
}
