/** Central place for every internal URL, so links never get hard-coded. */
export const routes = {
  auth: {
    login: "/login",
    forgotPassword: "#",
  },
  admin: {
    home: "/admin",
    live: "/admin/live",
    orders: "/admin/orders",
    vendors: "/admin/vendors",
    products: "/admin/products",
    customers: "/admin/customers",
    payouts: "/admin/payouts",
    analytics: "/admin/analytics",
    settings: "/admin/settings",
    help: "/admin/help",
  },
  customer: {
    home: "/customer",
    orders: "/customer/orders",
    wishlist: "/customer/wishlist",
    addresses: "/customer/addresses",
    profile: "/customer/profile",
    settings: "/customer/settings",
  },
  vendor: {
    home: "/vendor",
    products: "/vendor/products",
    orders: "/vendor/orders",
    live: "/vendor/live",
    payouts: "/vendor/payouts",
    analytics: "/vendor/analytics",
    settings: "/vendor/settings",
  },
} as const;
