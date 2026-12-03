import { Logo } from "@/components/layout/logo";
import { siteConfig } from "@/config/site";

export default function LoginPage() {
  return (
    <div className="w-full max-w-md space-y-6 rounded-2xl border border-border bg-background p-8 shadow-sm">
      <Logo className="mx-auto" />
      <div className="space-y-1 text-center">
        <h1 className="text-xl font-semibold text-ink">Sign in</h1>
        <p className="text-sm text-ink-muted">{siteConfig.tagline}</p>
      </div>
      <p className="rounded-lg bg-surface px-4 py-3 text-center text-sm text-ink-muted">
        Auth form will be wired here.
      </p>
    </div>
  );
}
