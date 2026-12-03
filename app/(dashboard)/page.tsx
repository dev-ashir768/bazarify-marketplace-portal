import { Logo } from "@/components/layout/logo";
import { siteConfig } from "@/config/site";

export default function DashboardPage() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col items-start gap-6 rounded-2xl border border-border bg-background p-8 shadow-sm">
      <Logo />
      <div className="space-y-2">
        <h2 className="text-2xl font-semibold tracking-tight text-ink">
          Portal structure ready
        </h2>
        <p className="max-w-xl text-sm leading-6 text-ink-muted">
          {siteConfig.name} portal scaffolding is in place with shared brand tokens,
          fonts, logo, and production folder layout. Feature pages and API wiring
          can be added next.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <span className="rounded-lg bg-brand px-3 py-1.5 text-xs font-medium text-primary-foreground">
          Brand #532093
        </span>
        <span className="rounded-lg bg-brand-accent px-3 py-1.5 text-xs font-medium text-white">
          Accent #A70CF2
        </span>
        <span className="rounded-lg bg-surface px-3 py-1.5 text-xs font-medium text-ink-muted">
          Surface #F3F6F9
        </span>
      </div>
    </div>
  );
}
