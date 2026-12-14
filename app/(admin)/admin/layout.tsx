import { Suspense } from "react";

import { AdminHeader } from "@/components/layout/admin-header";
import { AdminSidebar } from "@/components/layout/admin-sidebar";
import { SidebarProvider } from "@/components/layout/sidebar-context";

// Sidebar/header read the URL (usePathname), which is request-time data under Cache Components:
// they stream in inside Suspense while the shell is prerendered.
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <SidebarProvider>
      <div className="flex min-h-screen bg-surface">
        <Suspense fallback={<div className="hidden h-screen w-64 shrink-0 border-r border-sidebar-border bg-sidebar md:block" />}>
          <AdminSidebar />
        </Suspense>
        <div className="flex min-w-0 flex-1 flex-col">
          <Suspense fallback={<div className="h-16 border-b border-border bg-background" />}>
            <AdminHeader />
          </Suspense>
          <main className="flex-1 overflow-y-auto p-4 md:p-6">{children}</main>
        </div>
      </div>
    </SidebarProvider>
  );
}
