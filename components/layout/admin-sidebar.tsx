"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { DynamicIcon, type IconName } from "lucide-react/dynamic";

import { Logo } from "@/components/layout/logo";
import { Skeleton } from "@/components/ui/skeleton";
import { portalHref, routes } from "@/config/routes";
import { useSession } from "@/features/auth/hooks/use-session";
import { cn } from "@/lib/utils";
import type { MenuNode } from "@/services/auth.service";

function MenuIcon({ name }: { name: string | null | undefined }) {
  return (
    <DynamicIcon
      name={(name || "circle") as IconName}
      className="size-4 shrink-0"
      fallback={() => <span className="size-4 shrink-0" />}
    />
  );
}

function NavLink({ node, active, nested }: { node: MenuNode; active: boolean; nested?: boolean }) {
  return (
    <Link
      href={portalHref(node.path!)}
      className={cn(
        "flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
        nested && "py-1.5 pl-9 text-[13px]",
        active
          ? "bg-sidebar-accent text-sidebar-accent-foreground shadow-sm"
          : "text-ink-muted hover:bg-sidebar-accent/50 hover:text-ink",
      )}
    >
      {!nested && <MenuIcon name={node.icon} />}
      <span className="truncate">{node.title}</span>
    </Link>
  );
}

/** Sidebar drawn from the backend (GET /admin/me -> menus): only what this user may use. */
export function AdminSidebar() {
  const pathname = usePathname();
  const { data: me, isLoading } = useSession();

  // Only the most specific matching item is active (/admin/providers vs /admin/providers/sources).
  const matches = (href: string) =>
    href === routes.admin.home ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
  const allPaths = (me?.menus ?? []).flatMap((n) => [n, ...(n.children ?? [])]).flatMap((n) => (n.path ? [portalHref(n.path)] : []));
  const activeHref = allPaths.filter(matches).sort((a, b) => b.length - a.length)[0];
  const isActive = (path: string) => portalHref(path) === activeHref;

  return (
    <aside className="sticky top-0 flex h-screen w-64 shrink-0 flex-col border-r border-sidebar-border bg-sidebar">
      <div className="flex h-16 items-center px-5">
        <Logo href={routes.admin.home} className="[&_img]:h-8 [&_img]:w-auto" />
      </div>

      <nav className="flex flex-1 flex-col gap-1 overflow-y-auto px-3 pb-4" aria-label="Main">
        {isLoading &&
          Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-9 w-full rounded-xl" />)}
        {me?.menus.map((node) =>
          node.path ? (
            <NavLink key={node.id} node={node} active={isActive(node.path)} />
          ) : (
            <div key={node.id} className="pt-3">
              <p className="flex items-center gap-3 px-3 pb-1 text-[11px] font-semibold tracking-[0.08em] text-ink-muted uppercase">
                {node.title}
              </p>
              {(node.children ?? []).map((child) =>
                child.path ? (
                  <NavLink key={child.id} node={child} active={isActive(child.path)} />
                ) : null,
              )}
            </div>
          ),
        )}
      </nav>

      {me && (
        <div className="border-t border-sidebar-border px-5 py-3">
          <p className="truncate text-xs text-ink-muted">
            {me.is_super_admin ? "Super admin" : me.roles.filter((r) => r !== "customer").join(", ")}
          </p>
        </div>
      )}
    </aside>
  );
}
