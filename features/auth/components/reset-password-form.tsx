"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CircleCheck, LoaderCircle } from "lucide-react";

import { OutlinedPasswordInput } from "@/components/shared/outlined-field";
import { Button } from "@/components/ui/button";
import { routes } from "@/config/routes";
import { fieldErrors, firstZodMessage, resetPasswordSchema } from "@/features/auth/schemas";
import { toApiError } from "@/lib/api-error";
import { resetPassword } from "@/services/auth.service";

export function ResetPasswordForm() {
  const token = useSearchParams().get("token") ?? "";
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const parsed = resetPasswordSchema.safeParse({
      password: String(form.get("password") ?? ""),
      confirm: String(form.get("confirm") ?? ""),
    });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      setError(firstZodMessage(parsed.error));
      return;
    }
    setErrors({});
    setError(null);
    setBusy(true);
    try {
      await resetPassword(token, parsed.data.password);
      setDone(true);
    } catch (err) {
      const e = toApiError(err);
      setError(
        e.status === 401
          ? "This link has expired or was already used. Request a new one."
          : e.fields[0]?.message ?? e.display,
      );
    } finally {
      setBusy(false);
    }
  }

  if (!token) {
    return (
      <p className="text-sm text-ink-muted">
        This reset link is incomplete.{" "}
        <Link href={routes.auth.forgotPassword} className="font-medium text-brand">Request a new one</Link>.
      </p>
    );
  }
  if (done) {
    return (
      <div className="animate-auth-rise space-y-4">
        <CircleCheck className="size-10 text-brand" />
        <h2 className="text-2xl font-semibold tracking-tight text-ink">Password changed</h2>
        <p className="text-sm text-ink-muted">You&apos;ve been signed out everywhere. Sign in with your new password.</p>
        <Link href={routes.auth.login} className="text-sm font-medium text-brand hover:text-brand-accent">Sign in</Link>
      </div>
    );
  }
  return (
    <form onSubmit={onSubmit} className="animate-auth-rise space-y-6" noValidate>
      <div className="space-y-2">
        <h2 className="text-2xl font-semibold tracking-tight text-ink">Choose a new password</h2>
        <p className="text-sm text-ink-muted">At least 8 characters (max 128).</p>
      </div>
      <div className="grid gap-5">
        <OutlinedPasswordInput
          label="New password"
          name="password"
          autoComplete="new-password"
          error={errors.password}
        />
        <OutlinedPasswordInput
          label="Confirm password"
          name="confirm"
          autoComplete="new-password"
          error={errors.confirm}
        />
      </div>
      {error && (
        <p role="alert" className="rounded-md border border-sale/30 bg-sale-soft px-3 py-2.5 text-sm text-sale">{error}</p>
      )}
      <Button type="submit" size="lg" disabled={busy} className="h-12.5 w-full rounded-md text-sm font-semibold">
        {busy ? <LoaderCircle className="size-4 animate-spin" /> : "Change password"}
      </Button>
    </form>
  );
}
