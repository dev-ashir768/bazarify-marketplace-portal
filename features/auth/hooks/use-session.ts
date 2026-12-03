"use client";

import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/lib/query-keys";
import { getMe, type PortalMe } from "@/services/auth.service";

/** The signed-in staff user: roles, permissions and their menu tree (GET /admin/me). */
export function useSession() {
  return useQuery({
    queryKey: queryKeys.auth.session(),
    queryFn: getMe,
    staleTime: 5 * 60 * 1000,
  });
}

/** Permission check for showing/hiding UI. The API enforces permissions itself. */
export function hasPermission(me: PortalMe | undefined, code: string): boolean {
  return !!me && (me.is_super_admin || me.permissions.includes(code));
}

export function useCan(code: string): boolean {
  return hasPermission(useSession().data, code);
}
