"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/toast";
import { toApiError } from "@/lib/api-error";
import { queryKeys } from "@/lib/query-keys";
import { createSource, refreshSource } from "@/services/sources.service";

/** First-time setup: connect the Orio account (token is stored encrypted, never shown again). */
export function SourceSetup() {
  const qc = useQueryClient();
  const create = useMutation({
    mutationFn: async (token: string) => {
      const s = await createSource({ code: "orio", name: "Orio", adapter_key: "orio", api_base_url: "https://oms.getorio.com/api/marketplace", token });
      await refreshSource(s.id);
      return s;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.sources.all });
      toast.add({ title: "Orio connected", description: "Loading the vendor list (about a minute).", type: "success" });
    },
    onError: (e) => toast.add({ title: "Couldn't connect", description: toApiError(e).display, type: "error" }),
  });
  return (
    <Card className="max-w-xl rounded-2xl border-0 shadow-sm ring-1 ring-border/60">
      <CardHeader>
        <CardTitle>Connect Orio</CardTitle>
        <CardDescription>Paste the marketplace API token from Orio. It&apos;s stored encrypted and never shown again.</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="flex flex-col gap-3 sm:flex-row sm:items-end"
          onSubmit={(e) => {
            e.preventDefault();
            create.mutate(String(new FormData(e.currentTarget).get("token")).trim());
          }}
        >
          <div className="grid flex-1 gap-1.5">
            <Label htmlFor="token">API token</Label>
            <Input id="token" name="token" type="password" autoComplete="off" required minLength={10} />
          </div>
          <Button type="submit" disabled={create.isPending}>
            Connect
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
