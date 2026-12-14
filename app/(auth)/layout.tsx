import { Logo } from "@/components/layout/logo";
import { AuthBrandPanel } from "@/features/auth/components/auth-brand-panel";
import { routes } from "@/config/routes";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen bg-surface lg:grid-cols-[1.05fr_0.95fr]">
      {/* Marketing panel is desktop-only; mobile shows just the auth form. */}
      <div className="hidden lg:block">
        <AuthBrandPanel />
      </div>
      <div className="flex items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-[420px]">
          <Logo href={routes.auth.login} className="mb-8 inline-flex lg:hidden [&_img]:h-8 [&_img]:w-auto" />
          {children}
        </div>
      </div>
    </div>
  );
}
