import { PortalHeader } from "@/components/layout/portal-header";
import { PortalSidebar } from "@/components/layout/portal-sidebar";
import { routes } from "@/config/routes";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen bg-surface">
      <PortalSidebar activeHref={routes.dashboard} />
      <div className="flex min-w-0 flex-1 flex-col">
        <PortalHeader />
        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
