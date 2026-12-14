"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { PanelLeftClose } from "lucide-react";

import { Logo } from "@/components/layout/logo";
import { useSidebar } from "@/components/layout/sidebar-context";
import { IconButton } from "@/components/shared/icon-button";
import { MenuIcon } from "@/components/shared/menu-icon";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { portalHref, routes } from "@/config/routes";
import { siteConfig } from "@/config/site";
import { useSession } from "@/features/auth/hooks/use-session";
import { cn } from "@/lib/utils";
import type { MenuNode } from "@/services/auth.service";

function NavLink({
  node,
  active,
  nested,
  collapsed,
  onNavigate,
}: {
  node: MenuNode;
  active: boolean;
  nested?: boolean;
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  const showIcon = collapsed || !nested;
  const className = cn(
    "flex items-center rounded-xl text-sm font-medium transition-colors",
    collapsed ? "justify-center px-0 py-2.5" : "gap-3 px-3 py-2",
    nested && !collapsed && "py-1.5 pl-9 text-[13px]",
    active
      ? "bg-sidebar-accent text-sidebar-accent-foreground shadow-sm"
      : "text-ink-muted hover:bg-sidebar-accent/50 hover:text-ink",
  );

  const content = (
    <>
      {showIcon && <MenuIcon name={node.icon} className="size-4 shrink-0" />}
      {!collapsed && <span className="truncate">{node.title}</span>}
    </>
  );

  if (collapsed) {
    return (
      <Tooltip>
        <TooltipTrigger
          render={
            <Link
              href={portalHref(node.path!)}
              className={className}
              aria-label={node.title}
              aria-current={active ? "page" : undefined}
              onClick={onNavigate}
            />
          }
        >
          {content}
        </TooltipTrigger>
        <TooltipContent side="right" sideOffset={8}>
          {node.title}
        </TooltipContent>
      </Tooltip>
    );
  }

  return (
    <Link
      href={portalHref(node.path!)}
      className={className}
      aria-current={active ? "page" : undefined}
      onClick={onNavigate}
    >
      {content}
    </Link>
  );
}

/** Shared nav body — used by the desktop rail and the mobile sheet. */
export function AdminSidebarNav({
  collapsed = false,
  onNavigate,
}: {
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const { data: me, isLoading } = useSession();

  // Only the most specific matching item is active (/admin/providers vs /admin/providers/sources).
  const matches = (href: string) =>
    href === routes.admin.home ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
  const allPaths = (me?.menus ?? []).flatMap((n) => [n, ...(n.children ?? [])]).flatMap((n) => (n.path ? [portalHref(n.path)] : []));
  const activeHref = allPaths.filter(matches).sort((a, b) => b.length - a.length)[0];
  const isActive = (path: string) => portalHref(path) === activeHref;

  return (
    <>
      <nav
        className={cn("flex flex-1 flex-col gap-1 overflow-y-auto pb-4", collapsed ? "px-2" : "px-3")}
        aria-label="Main"
      >
        {isLoading &&
          Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className={cn("rounded-xl", collapsed ? "mx-auto size-9" : "h-9 w-full")} />
          ))}
        {me?.menus.map((node) =>
          node.path ? (
            <NavLink
              key={node.id}
              node={node}
              active={isActive(node.path)}
              collapsed={collapsed}
              onNavigate={onNavigate}
            />
          ) : (
            <div key={node.id} className={cn(collapsed ? "pt-2" : "pt-3")}>
              {!collapsed && (
                <p className="flex items-center gap-3 px-3 pb-1 text-[11px] font-semibold tracking-[0.08em] text-ink-muted uppercase">
                  {node.title}
                </p>
              )}
              {collapsed && <div className="mx-auto mb-1 h-px w-6 bg-sidebar-border" aria-hidden />}
              {(node.children ?? []).map((child) =>
                child.path ? (
                  <NavLink
                    key={child.id}
                    node={child}
                    active={isActive(child.path)}
                    nested
                    collapsed={collapsed}
                    onNavigate={onNavigate}
                  />
                ) : null,
              )}
            </div>
          ),
        )}
      </nav>

      {me && !collapsed && (
        <div className="border-t border-sidebar-border px-5 py-3">
          <p className="truncate text-xs text-ink-muted">
            {me.is_super_admin ? "Super admin" : me.roles.filter((r) => r !== "customer").join(", ")}
          </p>
        </div>
      )}
    </>
  );
}

function SidebarBrand({ collapsed }: { collapsed: boolean }) {
  const { toggleCollapsed } = useSidebar();

  if (collapsed) {
    return (
      <div className="flex h-16 shrink-0 flex-col items-center justify-center gap-0 border-b border-sidebar-border">
        <Link href={routes.admin.home} aria-label={`${siteConfig.name} home`} className="flex size-9 items-center justify-center">
          <Image src="/images/brand/favicon.png" alt="" width={28} height={28} priority />
        </Link>
      </div>
    );
  }

  return (
    <div className="flex h-16 shrink-0 items-center justify-between gap-2 border-b border-sidebar-border px-3">
      <Logo href={routes.admin.home} className="min-w-0 [&_img]:h-8 [&_img]:w-auto" />
      <IconButton
        type="button"
        variant="ghost"
        size="icon-sm"
        label="Collapse sidebar"
        side="bottom"
        className="shrink-0 text-ink-muted"
        onClick={toggleCollapsed}
      >
        <PanelLeftClose className="size-4" />
      </IconButton>
    </div>
  );
}

/** Desktop sidebar rail — collapses to icons; hidden below md (mobile uses the sheet). */
export function AdminSidebar() {
  const { collapsed } = useSidebar();

  return (
    <aside
      className={cn(
        "sticky top-0 z-30 hidden h-screen shrink-0 flex-col border-r border-sidebar-border bg-sidebar transition-[width] duration-200 ease-out md:flex",
        collapsed ? "w-16" : "w-64",
      )}
    >
      <SidebarBrand collapsed={collapsed} />
      <AdminSidebarNav collapsed={collapsed} />
    </aside>
  );
}
