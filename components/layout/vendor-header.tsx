"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Search } from "lucide-react";

import { UserMenu } from "@/components/layout/user-menu";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { routes } from "@/config/routes";

const pageLabels: Record<string, string> = {
  [routes.vendor.home]: "Overview",
  [routes.vendor.products]: "Products",
  [routes.vendor.orders]: "Orders",
  [routes.vendor.live]: "Live Commerce",
  [routes.vendor.payouts]: "Payouts",
  [routes.vendor.analytics]: "Analytics",
  [routes.vendor.settings]: "Settings",
};

export function VendorHeader() {
  const pathname = usePathname();
  const page = pageLabels[pathname] ?? "Overview";

  return (
    <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center gap-4 border-b border-border/80 bg-background/90 px-6 backdrop-blur-md">
      <Breadcrumb className="hidden min-w-0 shrink-0 md:block">
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink render={<Link href={routes.vendor.home} />}>
              Store
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>{page}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div className="relative mx-auto w-full max-w-md">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted" />
        <Input
          placeholder="Search products, orders..."
          className="h-10 rounded-md border-border bg-surface pl-9 pr-16 text-sm"
        />
        <kbd className="pointer-events-none absolute top-1/2 right-2.5 hidden -translate-y-1/2 items-center rounded-md border border-border bg-background px-1.5 py-0.5 text-[10px] font-medium text-ink-muted sm:inline-flex">
          ⌘ K
        </kbd>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <Button
          variant="ghost"
          size="icon"
          className="relative size-10 rounded-md text-ink-muted hover:text-ink"
          aria-label="Notifications"
        >
          <Bell className="size-4" />
          <span className="absolute top-2.5 right-2.5 size-1.5 rounded-full bg-sale" />
        </Button>
        <UserMenu
          name="Vendor Store"
          email="vendor@bazarify.com"
          initials="VN"
          settingsHref={routes.vendor.settings}
          profileHref={routes.vendor.settings}
        />
      </div>
    </header>
  );
}
