import { Suspense } from "react";
import type { Metadata } from "next";

import { CustomersList } from "@/features/admin/customers/components/customers-list";

export const metadata: Metadata = { title: "Customers" };

export default function CustomersPage() {
  return (
    <Suspense>
      <CustomersList />
    </Suspense>
  );
}
