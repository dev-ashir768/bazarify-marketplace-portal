/**
 * Query key factory — every TanStack Query key comes from here so invalidation stays
 * consistent. Add a domain when its screens are wired.
 */
export const queryKeys = {
  auth: {
    all: ["auth"] as const,
    session: () => ["auth", "session"] as const,
  },
} as const;
