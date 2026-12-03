import axios from "axios";

import { toApiError } from "@/lib/api-error";
import { routes } from "@/config/routes";

/**
 * Shared Axios instance for portal API calls. Requests go to our own /api/bff proxy, which adds
 * the session's access token (httpOnly cookie) and refreshes it; the browser never holds tokens.
 * Paths are the backend's paths without /api/v1, e.g. apiClient.get("/admin/orders").
 * Errors are always rejected as ApiError (see lib/api-error.ts).
 */
export const apiClient = axios.create({
  baseURL: "/api/bff",
  headers: { Accept: "application/json" },
  timeout: 30_000,
});

let redirecting = false;

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const apiError = toApiError(error);
    // Session ended (expired, revoked, signed out elsewhere): back to login, once.
    if (apiError.status === 401 && typeof window !== "undefined" && !redirecting) {
      redirecting = true;
      const next = window.location.pathname + window.location.search;
      // Full page load on purpose: drops all cached data of the ended session.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign(`${routes.auth.login}?next=${encodeURIComponent(next)}`);
    }
    return Promise.reject(apiError);
  },
);
