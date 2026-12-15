"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { LoaderCircle } from "lucide-react";

import { OutlinedInput, OutlinedPasswordInput } from "@/components/shared/outlined-field";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "@/components/ui/toast";
import { useSession } from "@/features/auth/hooks/use-session";
import { changePasswordSchema, fieldErrors, firstZodMessage } from "@/features/auth/schemas";
import { toApiError } from "@/lib/api-error";
import { queryKeys } from "@/lib/query-keys";
import { changePassword, updateProfile } from "@/services/auth.service";

function Alert({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="rounded-md border border-sale/30 bg-sale-soft px-3 py-2.5 text-sm text-sale">
      {children}
    </p>
  );
}

export function ProfileView() {
  const { data: me } = useSession();
  const queryClient = useQueryClient();
  const [savingName, setSavingName] = useState(false);
  const [savingPw, setSavingPw] = useState(false);
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwErrors, setPwErrors] = useState<Record<string, string>>({});

  async function onName(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSavingName(true);
    try {
      await updateProfile(String(new FormData(event.currentTarget).get("full_name") ?? "").trim());
      await queryClient.invalidateQueries({ queryKey: queryKeys.auth.session() });
      toast.add({ title: "Profile saved", type: "success" });
    } catch (err) {
      toast.add({ title: "Couldn't save", description: toApiError(err).display, type: "error" });
    } finally {
      setSavingName(false);
    }
  }

  async function onPassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formEl = event.currentTarget;
    const form = new FormData(formEl);
    const parsed = changePasswordSchema.safeParse({
      current_password: String(form.get("current_password") ?? ""),
      new_password: String(form.get("new_password") ?? ""),
      confirm: String(form.get("confirm") ?? ""),
    });
    if (!parsed.success) {
      setPwErrors(fieldErrors(parsed.error));
      setPwError(firstZodMessage(parsed.error));
      return;
    }
    setPwErrors({});
    setPwError(null);
    setSavingPw(true);
    try {
      await changePassword(parsed.data.current_password, parsed.data.new_password);
      formEl.reset();
      toast.add({ title: "Password changed", description: "Other devices have been signed out.", type: "success" });
    } catch (err) {
      const e = toApiError(err);
      setPwError(e.status === 400 || e.status === 401 ? e.message : e.fields[0]?.message ?? e.display);
    } finally {
      setSavingPw(false);
    }
  }

  if (!me) return null;
  return (
    <div className="mx-auto grid max-w-2xl gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Profile</CardTitle>
          <CardDescription>
            {me.email} · {me.is_super_admin ? "Super admin" : me.roles.filter((r) => r !== "customer").join(", ")}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onName} className="flex flex-col gap-4 sm:flex-row sm:items-end">
            <OutlinedInput label="Full name" name="full_name" defaultValue={me.full_name ?? ""} className="flex-1" maxLength={200} />
            <Button type="submit" disabled={savingName} className="h-12.5">
              {savingName ? <LoaderCircle className="size-4 animate-spin" /> : "Save"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Change password</CardTitle>
          <CardDescription>You stay signed in here; every other device is signed out.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onPassword} className="grid gap-4" noValidate>
            <OutlinedPasswordInput
              label="Current password"
              name="current_password"
              autoComplete="current-password"
              error={pwErrors.current_password}
            />
            <OutlinedPasswordInput
              label="New password"
              name="new_password"
              autoComplete="new-password"
              error={pwErrors.new_password}
              hint="At least 8 characters (max 128)."
            />
            <OutlinedPasswordInput
              label="Confirm new password"
              name="confirm"
              autoComplete="new-password"
              error={pwErrors.confirm}
            />
            {pwError && <Alert>{pwError}</Alert>}
            <Button type="submit" disabled={savingPw} className="h-11 justify-self-start">
              {savingPw ? <LoaderCircle className="size-4 animate-spin" /> : "Change password"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
