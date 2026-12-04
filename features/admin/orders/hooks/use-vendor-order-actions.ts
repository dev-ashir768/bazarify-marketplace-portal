"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { toast } from "@/components/ui/toast";
import { toApiError } from "@/lib/api-error";
import { queryKeys } from "@/lib/query-keys";
import type { AdminOrder } from "@/services/orders.service";

/** Runs a vendor-order action; the API answers with the whole updated order. */
export function useVendorOrderAction<V>(orderId: string, fn: (vars: V) => Promise<AdminOrder>, success: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (order) => {
      qc.setQueryData(queryKeys.orders.detail(orderId), order);
      qc.invalidateQueries({ queryKey: ["orders", "list"] });
      qc.invalidateQueries({ queryKey: queryKeys.analytics.all });
      toast.add({ title: success, type: "success" });
    },
    onError: (err) => toast.add({ title: "Action failed", description: toApiError(err).display, type: "error" }),
  });
}
