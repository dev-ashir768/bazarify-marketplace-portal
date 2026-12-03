/** Shared TypeScript types. API types are generated from the backend's openapi.json:
 *  `pnpm gen:api` (re-run after the backend's docs/openapi.json changes). */
import type { components } from "./api";

export type Schemas = components["schemas"];
export type Schema<K extends keyof Schemas> = Schemas[K];

/** Paginated list shape used by every list endpoint. */
export type Page<T> = { items: T[]; total: number; limit: number; offset: number };
