"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, PanelLeft, PanelLeftClose } from "lucide-react";

import { AdminSidebarNav } from "@/components/layout/admin-sidebar";
import { Logo } from "@/components/layout/logo";
import { useSidebar } from "@/components/layout/sidebar-context";
import { UserMenu } from "@/components/layout/user-menu";
import { IconButton } from "@/components/shared/icon-button";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { portalHref, routes } from "@/config/routes";
import { siteConfig } from "@/config/site";
import { useSession } from "@/features/auth/hooks/use-session";
import type { MenuNode } from "@/services/auth.service";

/** Breadcrumb for the most specific menu item matching the URL (e.g. /providers/sync-jobs). */
function findTitle(nodes: MenuNode[], pathname: string): { group?: string; page?: string } {
  const matches = (path: string) => {
    const href = portalHref(path);
    return pathname === href || (href !== routes.admin.home && pathname.startsWith(`${href}/`));
  };
  let best: { group?: string; page?: string; len: number } = { len: -1 };
  for (const n of nodes) {
    const items = n.path ? [{ node: n, group: undefined }] : (n.children ?? []).map((c) => ({ node: c, group: n.title }));
    for (const { node, group } of items) {
      if (node.path && matches(node.path) && node.path.length > best.len) {
        best = { group, page: node.title, len: node.path.length };
      }
    }
  }
  return { group: best.group, page: best.page };
}

export function AdminHeader() {
  const pathname = usePathname();
  const { data: me } = useSession();
  const { collapsed, toggleCollapsed, mobileOpen, setMobileOpen } = useSidebar();
  const found = findTitle(me?.menus ?? [], pathname);
  const { group, page } = pathname === routes.admin.profile ? { group: undefined, page: "Profile" } : found;

  return (
    <>
      <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center gap-3 border-b border-border bg-background px-3 sm:px-4 md:px-6">
        {/* Mobile: open nav sheet */}
        <IconButton
          type="button"
          variant="outline"
          size="icon-sm"
          label="Open navigation"
          className="md:hidden"
          onClick={() => setMobileOpen(true)}
        >
          <Menu className="size-4" />
        </IconButton>

        {/* Desktop: collapse / expand rail */}
        <IconButton
          type="button"
          variant="outline"
          size="icon-sm"
          label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="hidden md:inline-flex"
          onClick={toggleCollapsed}
        >
          {collapsed ? <PanelLeft className="size-4" /> : <PanelLeftClose className="size-4" />}
        </IconButton>

        <div className="hidden h-6 w-px shrink-0 bg-border sm:block" aria-hidden />

        <Breadcrumb className="min-w-0 flex-1">
          <BreadcrumbList className="flex-nowrap">
            <BreadcrumbItem className="hidden sm:inline-flex">
              <BreadcrumbLink render={<Link href={routes.admin.home} />}>
                {group ?? siteConfig.name}
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator className="hidden sm:block" />
            <BreadcrumbItem className="min-w-0">
              <BreadcrumbPage className="truncate">{page ?? "Dashboard"}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <div className="ml-auto flex shrink-0 items-center gap-1">
          <UserMenu
            name={me?.full_name || me?.email || ""}
            email={me?.email ?? ""}
            role={
              me
                ? me.is_super_admin
                  ? "Super admin"
                  : me.roles.filter((r) => r !== "customer").join(", ") || "Staff"
                : ""
            }
          />
        </div>
      </header>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-[min(100%,18rem)] gap-0 bg-sidebar p-0 sm:max-w-xs">
          <SheetHeader className="h-16 flex-row items-center justify-start border-b border-sidebar-border px-4 pr-12">
            <SheetTitle className="sr-only">Navigation</SheetTitle>
            <Logo href={routes.admin.home} className="[&_img]:h-8 [&_img]:w-auto" />
          </SheetHeader>
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
            <AdminSidebarNav onNavigate={() => setMobileOpen(false)} />
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
