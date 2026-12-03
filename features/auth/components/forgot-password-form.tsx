"use client";

import { useState } from "react";
import Link from "next/link";
import { LoaderCircle, MailCheck } from "lucide-react";

import { OutlinedInput } from "@/components/shared/outlined-field";
import { Button } from "@/components/ui/button";
import { routes } from "@/config/routes";
import { toApiError } from "@/lib/api-error";
import { forgotPassword } from "@/services/auth.service";

export function ForgotPasswordForm() {
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await forgotPassword(String(new FormData(event.currentTarget).get("email") ?? ""));
      setSent(true);
    } catch (err) {
      const e = toApiError(err);
      setError(e.status === 429 ? "Too many requests. Try again later." : e.status === 422 ? "Enter a valid email." : e.display);
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <div className="animate-auth-rise space-y-4">
        <MailCheck className="size-10 text-brand" />
        <h2 className="text-2xl font-semibold tracking-tight text-ink">Check your email</h2>
        <p className="text-sm leading-6 text-ink-muted">
          If an account exists for that address, we&apos;ve sent a link to reset the password. It works
          once and expires in 30 minutes.
        </p>
        <Link href={routes.auth.login} className="text-sm font-medium text-brand hover:text-brand-accent">
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="animate-auth-rise space-y-6">
      <div className="space-y-2">
        <h2 className="text-2xl font-semibold tracking-tight text-ink">Forgot password</h2>
        <p className="text-sm leading-6 text-ink-muted">Enter your email and we&apos;ll send you a reset link.</p>
      </div>
      <OutlinedInput label="Email" name="email" type="email" autoComplete="email" required />
      {error && (
        <p role="alert" className="rounded-md border border-sale/30 bg-sale-soft px-3 py-2.5 text-sm text-sale">
          {error}
        </p>
      )}
      <Button type="submit" size="lg" disabled={busy} className="h-12.5 w-full rounded-md text-sm font-semibold">
        {busy ? <LoaderCircle className="size-4 animate-spin" /> : "Send reset link"}
      </Button>
      <Link href={routes.auth.login} className="block text-center text-sm font-medium text-brand hover:text-brand-accent">
        Back to sign in
      </Link>
    </form>
  );
}
