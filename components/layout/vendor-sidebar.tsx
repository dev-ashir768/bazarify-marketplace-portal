"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  Radio,
  Wallet,
  ChartColumn,
  Settings,
  ChevronsUpDown,
} from "lucide-react";

import { Logo } from "@/components/layout/logo";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { routes } from "@/config/routes";
import { cn } from "@/lib/utils";

const storeNav = [
  { label: "Overview", href: routes.vendor.home, icon: LayoutDashboard },
  { label: "Products", href: routes.vendor.products, icon: Package },
  { label: "Orders", href: routes.vendor.orders, icon: ShoppingBag },
  { label: "Live Commerce", href: routes.vendor.live, icon: Radio },
  { label: "Payouts", href: routes.vendor.payouts, icon: Wallet },
  { label: "Analytics", href: routes.vendor.analytics, icon: ChartColumn },
] as const;

const bottomNav = [
  { label: "Settings", href: routes.vendor.settings, icon: Settings },
] as const;

export function VendorSidebar() {
  const pathname = usePathname();

  const isActive = (href: string) =>
    href === routes.vendor.home ? pathname === href : pathname.startsWith(href);

  return (
    <aside className="sticky top-0 flex h-screen w-64 shrink-0 flex-col border-r border-sidebar-border bg-sidebar">
      <div className="flex h-16 items-center px-5">
        <Logo href={routes.vendor.home} className="[&_img]:h-8 [&_img]:w-auto" />
      </div>

      <div className="px-3 pb-3">
        <button
          type="button"
          className="flex w-full items-center gap-3 rounded-xl border border-sidebar-border bg-surface/70 px-3 py-2.5 text-left transition-colors hover:bg-sidebar-accent/40"
        >
          <Avatar size="sm" className="bg-brand text-primary-foreground">
            <AvatarFallback className="bg-brand text-[10px] font-semibold text-primary-foreground">
              VS
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-ink">My Store</p>
            <p className="truncate text-xs text-ink-muted">Vendor workspace</p>
          </div>
          <ChevronsUpDown className="size-4 shrink-0 text-ink-muted" />
        </button>
      </div>

      <nav className="flex flex-1 flex-col gap-6 overflow-y-auto px-3 pb-4">
        <div className="space-y-1">
          <p className="px-3 pb-1 text-[11px] font-semibold tracking-[0.08em] text-ink-muted uppercase">
            Store
          </p>
          {storeNav.map(({ label, href, icon: Icon }) => {
            const active = isActive(href);

            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-sidebar-accent text-sidebar-accent-foreground shadow-sm"
                    : "text-ink-muted hover:bg-sidebar-accent/50 hover:text-ink",
                )}
              >
                <Icon className="size-4 shrink-0" />
                {label}
              </Link>
            );
          })}
        </div>
      </nav>

      <div className="space-y-1 px-3 pb-4">
        <Separator className="mb-3" />
        {bottomNav.map(({ label, href, icon: Icon }) => {
          const active = isActive(href);

          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                active
                  ? "bg-sidebar-accent text-sidebar-accent-foreground shadow-sm"
                  : "text-ink-muted hover:bg-sidebar-accent/50 hover:text-ink",
              )}
            >
              <Icon className="size-4 shrink-0" />
              {label}
            </Link>
          );
        })}
      </div>
    </aside>
  );
}
