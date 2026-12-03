import { siteConfig } from "@/config/site";

type PortalHeaderProps = {
  title?: string;
};

export function PortalHeader({ title = "Dashboard" }: PortalHeaderProps) {
  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-border bg-background px-6">
      <div>
        <h1 className="text-lg font-semibold tracking-tight text-ink">{title}</h1>
        <p className="text-xs text-ink-muted">{siteConfig.tagline}</p>
      </div>
    </header>
  );
}
