"use client";

import { useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";

import {
  FieldShell,
  OutlinedInput,
  outlinedControlClass,
} from "@/components/shared/outlined-field";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { routes } from "@/config/routes";
import { cn } from "@/lib/utils";

export function LoginForm() {
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);

    // Auth API will resolve the role and redirect automatically.
    await new Promise((resolve) => setTimeout(resolve, 450));
    setIsSubmitting(false);
  }

  return (
    <form onSubmit={handleSubmit} className="animate-auth-rise space-y-6 [animation-delay:80ms]">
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
          required
        />

        <div className="space-y-2">
          <FieldShell label="Password" name="password">
            <div className="relative">
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                placeholder=" "
                className={cn(outlinedControlClass, "pr-11")}
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                className="absolute top-1/2 right-3 -translate-y-1/2 text-ink-muted transition-colors hover:text-ink"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </FieldShell>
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
