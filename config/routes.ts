/** Central place for every internal URL, so links never get hard-coded. */
export const routes = {
  auth: {
    login: "/login",
    forgotPassword: "/forgot-password",
    resetPassword: "/reset-password",
  },
  admin: {
    home: "/admin",
    profile: "/admin/profile",
  },
} as const;

/**
 * Backend menu paths (e.g. "/catalog/products") live under /admin in the portal.
 * "/dashboard" is the portal home.
 */
export function portalHref(menuPath: string): string {
  if (menuPath === "/dashboard") return routes.admin.home;
  return `${routes.admin.home}${menuPath}`;
}
