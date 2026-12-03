"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  ShoppingBag,
  Heart,
  MapPin,
  UserRound,
  Settings,
} from "lucide-react";

import { Logo } from "@/components/layout/logo";
import { routes } from "@/config/routes";
import { cn } from "@/lib/utils";

const accountNav = [
  { label: "Overview", href: routes.customer.home, icon: LayoutDashboard },
  { label: "Orders", href: routes.customer.orders, icon: ShoppingBag },
  { label: "Wishlist", href: routes.customer.wishlist, icon: Heart },
  { label: "Addresses", href: routes.customer.addresses, icon: MapPin },
  { label: "Profile", href: routes.customer.profile, icon: UserRound },
  { label: "Settings", href: routes.customer.settings, icon: Settings },
] as const;

export function CustomerSidebar() {
  const pathname = usePathname();

  const isActive = (href: string) =>
    href === routes.customer.home ? pathname === href : pathname.startsWith(href);

  return (
    <aside className="sticky top-0 flex h-screen w-64 shrink-0 flex-col border-r border-sidebar-border bg-sidebar">
      <div className="flex h-16 items-center px-5">
        <Logo href={routes.customer.home} className="[&_img]:h-8 [&_img]:w-auto" />
      </div>

      <nav className="flex flex-1 flex-col gap-1 overflow-y-auto px-3 pb-4">
        <p className="px-3 pb-1 text-[11px] font-semibold tracking-[0.08em] text-ink-muted uppercase">
          Account
        </p>
        {accountNav.map(({ label, href, icon: Icon }) => {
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
      </nav>
    </aside>
  );
}
