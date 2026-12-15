"use client";

import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/lib/query-keys";
import { getCheckoutCities } from "@/services/orders.service";

const EMPTY: string[] = [];

/** Delivery cities from GET /checkout/cities (cached ~1h). */
export function useCities() {
  const query = useQuery({
    queryKey: queryKeys.checkout.cities(),
    queryFn: getCheckoutCities,
    staleTime: 60 * 60_000,
    gcTime: 6 * 60 * 60_000,
  });
  return {
    cities: query.data?.cities ?? EMPTY,
    isLoading: query.isLoading,
    isError: query.isError,
  };
}
