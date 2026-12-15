"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { LoaderCircle } from "lucide-react";

import { OutlinedInput, OutlinedPasswordInput } from "@/components/shared/outlined-field";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { routes } from "@/config/routes";
import { fieldErrors, firstZodMessage, loginSchema } from "@/features/auth/schemas";
import { toApiError } from "@/lib/api-error";
import { queryKeys } from "@/lib/query-keys";
import { login } from "@/services/auth.service";

/** Only same-site portal paths are allowed as a post-login destination. */
function safeNext(next: string | null): string {
  return next && next.startsWith(routes.admin.home) && !next.startsWith("//") ? next : routes.admin.home;
}

export function LoginForm() {
  const [remember, setRemember] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const parsed = loginSchema.safeParse({
      email: String(form.get("email") ?? "").trim(),
      password: String(form.get("password") ?? ""),
    });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      setError(firstZodMessage(parsed.error));
      return;
    }
    setErrors({});
    setError(null);
    setIsSubmitting(true);
    try {
      const me = await login({ ...parsed.data, remember });
      queryClient.setQueryData(queryKeys.auth.session(), me);
      // Full navigation so the proxy sees the new session cookies.
      window.location.assign(safeNext(searchParams.get("next")));
    } catch (err) {
      const e = toApiError(err);
      setError(
        e.status === 401
          ? "Wrong email or password."
          : e.status === 429
            ? `Too many attempts. Try again in ${Math.ceil((e.retryAfter ?? 60) / 60)} min.`
            : e.status === 422
              ? "Enter a valid email and password."
              : e.display,
      );
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="animate-auth-rise space-y-6 [animation-delay:80ms]" noValidate>
      <div className="space-y-2">
        <h2 className="text-2xl font-semibold tracking-tight text-ink md:text-[1.75rem]">
          Welcome back
        </h2>
        <p className="text-sm leading-6 text-ink-muted">
          Sign in with your email and password to continue.
        </p>
      </div>

      <div className="grid gap-5">
        <OutlinedInput
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          error={errors.email}
        />

        <div className="space-y-2">
          <OutlinedPasswordInput
            label="Password"
            name="password"
            autoComplete="current-password"
            error={errors.password}
          />
          <div className="flex justify-end">
            <Link
              href={routes.auth.forgotPassword}
              className="text-xs font-medium text-brand hover:text-brand-accent"
            >
              Forgot password?
            </Link>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Checkbox
            id="remember"
            checked={remember}
            onCheckedChange={(checked) => setRemember(checked === true)}
          />
          <Label htmlFor="remember" className="text-sm font-normal text-ink-muted">
            Keep me signed in on this device
          </Label>
        </div>
      </div>

      {error && (
        <p role="alert" className="rounded-md border border-sale/30 bg-sale-soft px-3 py-2.5 text-sm text-sale">
          {error}
        </p>
      )}

      <Button
        type="submit"
        size="lg"
        disabled={isSubmitting}
        className="h-12.5 w-full rounded-md text-sm font-semibold"
      >
        {isSubmitting ? (
          <>
            <LoaderCircle className="size-4 animate-spin" data-icon="inline-start" />
            Signing in…
          </>
        ) : (
          "Sign in"
        )}
      </Button>
    </form>
  );
}
