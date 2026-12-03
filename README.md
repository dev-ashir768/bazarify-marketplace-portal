# Bazarify Portal

Admin portal for the Bazarify marketplace (staff only: super admin, admin, PM, ... roles from the
backend). Built with Next.js 16 (App Router, Cache Components), React 19, Tailwind CSS v4,
shadcn/ui (Base UI), TanStack Query, React Hook Form and Zod. Customer accounts live on the website.

```bash
pnpm install
cp .env.example .env.local   # API_URL of marketplace-apis
pnpm dev                     # http://localhost:3000 -> /login
pnpm gen:api                 # regenerate types/api.d.ts from ../marketplace-apis/docs/openapi.json
pnpm typecheck && pnpm lint && pnpm build
```

## How it talks to the API (BFF)

```
browser --(cookies)--> /api/auth/login|logout|password   (route handlers: set/clear httpOnly cookies)
browser --(cookies)--> /api/bff/<path> --(Bearer)--> API_URL/<path>   (refreshes on 401, rotates cookies)
```

- Tokens never reach browser JS: `bz_at` (access, 15 min) and `bz_rt` (refresh) are httpOnly
  cookies. "Keep me signed in" makes the refresh cookie last 30 days, otherwise it ends with the
  browser session. Token-issuing backend endpoints are not reachable through `/api/bff`.
- `proxy.ts` sends visitors without a session to `/login?next=...`.
- Login checks `GET /admin/me`; accounts without portal permissions (customers) get 403.
- Services call `apiClient` (`lib/api-client.ts`) with backend paths, e.g. `apiClient.get("/admin/orders")`.
  Errors are always `ApiError` (`code`, `message`, `requestId`, `fields` for forms); a 401 sends
  the user back to login.
- Types: `Schema<"AdminOrderOut">` etc. from the generated `types/api.d.ts`.

## Navigation & permissions

The sidebar is the backend's menu tree for the signed-in user (`GET /admin/me` -> `menus`),
editable by the super admin. A backend menu path like `/catalog/products` is the portal route
`/admin/catalog/products` (`portalHref` in `config/routes.ts`). Sections without a screen yet show
a placeholder (`app/(admin)/admin/[...slug]`). Hide buttons with `useCan("orders:manage")`; the API
enforces permissions anyway.

## Folder structure

```
app/
  (auth)/login, forgot-password, reset-password
  (admin)/admin/          shell (sidebar/header from /admin/me) + pages
  api/auth/*, api/bff/*   session route handlers + API proxy
components/  ui/ layout/ shared/ data-table/
features/<area>/          components + hooks per section
services/                 API calls (one file per domain)
lib/                      api-client, api-error, query-client, query-keys, server/session
types/                    api.d.ts (generated), shared types
```

## TanStack Query

Already wired in the root layout via `providers/app-providers.tsx`.

| File | Role |
| --- | --- |
| `lib/query-client.ts` | SSR-safe `QueryClient` factory |
| `providers/query-provider.tsx` | `QueryClientProvider` + Devtools (dev only) |
| `lib/query-keys.ts` | Shared query key factory |
| `lib/api-client.ts` | Axios instance -> `/api/bff` |

Usage pattern:

```ts
// features/<domain>/hooks/use-*.ts
import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import { getOrders } from "@/services/order.service";

export function useOrders(filters = {}) {
  return useQuery({
    queryKey: queryKeys.orders.list(filters),
    queryFn: () => getOrders(filters),
  });
}
```

## Conventions

- **File names:** kebab-case. **Components:** PascalCase named exports. Default exports only for page/layout.
- **Links:** from `config/routes.ts` (`routes.admin.home`, `portalHref(menu.path)`).
- **Styling:** design tokens (`bg-brand`, `text-ink-muted`, `bg-surface`, …), not raw hex. No `shadow` / `box-shadow` on auth surfaces.
- **Server by default.** `"use client"` only on interactive leaves.
- **Server/client data:** services + TanStack Query hooks. Keys only from `lib/query-keys.ts`.
