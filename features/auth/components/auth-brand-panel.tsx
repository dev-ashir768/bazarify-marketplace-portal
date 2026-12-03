import { Logo } from "@/components/layout/logo";
import { routes } from "@/config/routes";
import { siteConfig } from "@/config/site";

const highlights = [
  "One portal for admin, vendors, and customers",
  "Live commerce controls with clear ops visibility",
  "Built for Pakistan's multi-vendor marketplace",
] as const;

export function AuthBrandPanel() {
  return (
    <section className="relative isolate flex min-h-[280px] flex-col justify-between overflow-hidden bg-footer px-8 py-10 text-white md:min-h-screen md:px-12 md:py-12 lg:px-16">
      <div
        aria-hidden
        className="animate-auth-grid absolute inset-0 opacity-[0.14]"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(255,255,255,0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.18) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />
      <div
        aria-hidden
        className="absolute inset-0 bg-[radial-gradient(circle_at_18%_20%,rgba(167,12,242,0.45),transparent_42%),radial-gradient(circle_at_88%_78%,rgba(83,32,147,0.55),transparent_48%),linear-gradient(160deg,#1a0a2e_0%,#08030F_55%,#14082a_100%)]"
      />
      <div
        aria-hidden
        className="animate-auth-float absolute top-24 right-10 size-40 rounded-full bg-brand-accent/25 blur-3xl"
      />
      <div
        aria-hidden
        className="animate-auth-float absolute bottom-28 left-8 size-52 rounded-full bg-brand/40 blur-3xl [animation-delay:1.6s]"
      />

      <div className="relative z-10">
        <Logo
          variant="white"
          href={routes.auth.login}
          className="[&_img]:h-9 [&_img]:w-auto"
        />
      </div>

      <div className="relative z-10 max-w-lg space-y-6 animate-auth-rise">
        <p className="text-sm font-medium tracking-[0.14em] text-white/65 uppercase">
          {siteConfig.name} Portal
        </p>
        <h1 className="text-3xl leading-tight font-semibold tracking-tight text-white md:text-4xl lg:text-[2.75rem]">
          Command your marketplace from one calm screen.
        </h1>
        <p className="max-w-md text-base leading-7 text-white/70">
          Sign in to manage commerce, stores, and customer accounts with the same
          brand system that powers Bazarify.
        </p>
        <ul className="space-y-3 pt-2">
          {highlights.map((item) => (
            <li key={item} className="flex items-start gap-3 text-sm text-white/80">
              <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-brand-accent" />
              {item}
            </li>
          ))}
        </ul>
      </div>

      <p className="relative z-10 text-xs text-white/45">
        © {siteConfig.copyrightYear} {siteConfig.name}. All rights reserved.
      </p>
    </section>
  );
}
