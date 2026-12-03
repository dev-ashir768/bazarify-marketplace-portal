"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { UserMenu } from "@/components/layout/user-menu";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { portalHref, routes } from "@/config/routes";
import { useSession } from "@/features/auth/hooks/use-session";
import type { MenuNode } from "@/services/auth.service";

function findTitle(nodes: MenuNode[], pathname: string): { group?: string; page?: string } {
  for (const n of nodes) {
    if (n.path && portalHref(n.path) === pathname) return { page: n.title };
    for (const c of n.children ?? []) {
      if (c.path && (pathname === portalHref(c.path) || pathname.startsWith(`${portalHref(c.path)}/`)))
        return { group: n.title, page: c.title };
    }
  }
  return {};
}

export function AdminHeader() {
  const pathname = usePathname();
  const { data: me } = useSession();
  const found = findTitle(me?.menus ?? [], pathname);
  const { group, page } = pathname === routes.admin.profile ? { group: undefined, page: "Profile" } : found;

  return (
    <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center gap-4 border-b border-border/80 bg-background/90 px-6 backdrop-blur-md">
      <Breadcrumb className="hidden min-w-0 shrink-0 md:block">
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink render={<Link href={routes.admin.home} />}>
              {group ?? "Bazarify"}
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>{page ?? "Dashboard"}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div className="ml-auto flex shrink-0 items-center gap-1">
        <UserMenu name={me?.full_name || me?.email || ""} email={me?.email ?? ""} />
      </div>
    </header>
  );
}
