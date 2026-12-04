"use client";

import { useQuery, type UseQueryResult } from "@tanstack/react-query";

import { useHydrated } from "@/hooks/use-hydrated";

import { queryKeys } from "@/lib/query-keys";
import { getMe, type PortalMe } from "@/services/auth.service";

/**
 * The signed-in staff user: roles, permissions and their menu tree (GET /admin/me).
 * Reports "loading" until hydration is done: the server never has the session, so rendering
 * permission-dependent UI from a client cache during hydration would mismatch the HTML.
 */
export function useSession(): Pick<UseQueryResult<PortalMe>, "data" | "isLoading" | "error"> {
  const q = useQuery({
    queryKey: queryKeys.auth.session(),
    queryFn: getMe,
    staleTime: 5 * 60 * 1000,
  });
  const hydrated = useHydrated();
  if (!hydrated) return { data: undefined, isLoading: true, error: null };
  return { data: q.data, isLoading: q.isLoading, error: q.error };
}

/** Permission check for showing/hiding UI. The API enforces permissions itself. */
export function hasPermission(me: PortalMe | undefined, code: string): boolean {
  return !!me && (me.is_super_admin || me.permissions.includes(code));
}

export function useCan(code: string): boolean {
  return hasPermission(useSession().data, code);
}
