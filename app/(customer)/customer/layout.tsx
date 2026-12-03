import { CustomerHeader } from "@/components/layout/customer-header";
import { CustomerSidebar } from "@/components/layout/customer-sidebar";

export default function CustomerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen bg-surface">
      <CustomerSidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <CustomerHeader />
        <main className="flex-1 overflow-y-auto p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
