# Bazarify Portal

Multi-role portal for the Bazarify marketplace: admin control, vendor store management, and customer account area. Built with Next.js 16 (App Router), React 19, Tailwind CSS v4, shadcn/ui (Base UI), TanStack Query (+ Devtools), React Hook Form and Zod.

Shares brand tokens, fonts, and logo with `marketplace-website`.

```bash
pnpm install
pnpm dev     # http://localhost:3000 → redirects to /login
pnpm lint
pnpm build
```

## Roles & URLs

| Area | Base URL | Who |
| --- | --- | --- |
| Auth | `/login` | Public |
| Admin | `/admin` | Internal PM / ops |
| Vendor | `/vendor` | Sellers |
| Customer | `/customer` | Buyers |

## Folder structure

```
app/
  (auth)/login            Public auth
  (admin)/admin/          Admin shell + pages (/admin/...)
  (customer)/customer/    Buyer account shell (/customer/...)
  (vendor)/vendor/        Seller store shell (/vendor/...)
  page.tsx                Redirect → /login
  layout.tsx              Root: fonts, metadata, providers
  globals.css             Design tokens
components/
  ui/                     shadcn primitives
  layout/                 admin-*, customer-*, vendor-* shells + logo
  shared/                 OutlinedInput, OutlinedSelect (react-select), helpers
  data-table/             TanStack Table v9 grid (sort, filter, pin, resize, export)
features/
  auth/
  admin/dashboard/        Admin overview widgets
  customer/
  vendor/
services/  schemas/  types/
config/                   site.ts + nested routes map
lib/  hooks/  providers/
public/images/brand/
```

## TanStack Query

Already wired in the root layout via `providers/app-providers.tsx`.

| File | Role |
| --- | --- |
| `lib/query-client.ts` | SSR-safe `QueryClient` factory |
| `providers/query-provider.tsx` | `QueryClientProvider` + Devtools (dev only) |
| `lib/query-keys.ts` | Shared query key factory |
| `lib/api-client.ts` | Axios instance (`NEXT_PUBLIC_API_URL`) |

Copy `.env.example` → `.env.local` and set the API URL when the backend is ready.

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
- **Links:** always from `config/routes.ts` (`routes.admin.orders`, `routes.customer.wishlist`, …).
- **Styling:** design tokens (`bg-brand`, `text-ink-muted`, `bg-surface`, …), not raw hex. No `shadow` / `box-shadow` on auth surfaces.
- **Server by default.** `"use client"` only on interactive leaves.
- **Server/client data:** services + TanStack Query hooks. Keys only from `lib/query-keys.ts`.
