/** Central place for every internal URL, so links never get hard-coded. */
export const routes = {
  home: "/",
  login: "/login",
  dashboard: "/",
  live: "/live",
  orders: "/orders",
  vendors: "/vendors",
  products: "/products",
  customers: "/customers",
  payouts: "/payouts",
  analytics: "/analytics",
  settings: "/settings",
  help: "/help",
} as const;
