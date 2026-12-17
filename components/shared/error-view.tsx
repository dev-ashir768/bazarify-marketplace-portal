"use client";

import { useEffect } from "react";
import { AlertTriangle } from "lucide-react";

const RELOAD_KEY = "bz:chunk-reload-at";

/**
 * After a deploy, a tab still running the old build asks for JS chunks that no longer exist.
 * That is not a bug in the page: one full reload fetches the new build and fixes it.
 */
export function isStaleBuildError(error: unknown) {
  const e = error as { name?: string; message?: string } | null;
  const text = `${e?.name ?? ""} ${e?.message ?? ""}`;
  return /ChunkLoadError|Loading (CSS )?chunk|Failed to fetch dynamically imported module|Failed to find Server Action|unexpected response was received from the server/i.test(
    text,
  );
}

/** Reload once for a stale build; the timestamp stops a reload loop if the cause is something else. */
function useAutoReload(error: unknown) {
  const stale = isStaleBuildError(error);
  useEffect(() => {
    if (!stale) return;
    const last = Number(sessionStorage.getItem(RELOAD_KEY) ?? 0);
    if (Date.now() - last < 30_000) return; // just reloaded and it still fails: show the error
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
    window.location.reload();
  }, [stale]);
  return stale;
}

export function ErrorView({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  const stale = useAutoReload(error);
  useEffect(() => console.error(error), [error]);

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-4 text-center">
      <AlertTriangle className="size-9 text-amber-500" aria-hidden />
      <div className="space-y-1">
        <h1 className="text-xl font-semibold text-ink">This page couldn’t load</h1>
        <p className="max-w-md text-sm text-ink-muted">
          {stale
            ? "The portal was updated while this tab was open. Loading the new version… if it doesn’t, press Reload."
            : "Something went wrong on this page. Try again, or reload the page."}
        </p>
        {!stale && error.message && (
          <p className="mx-auto max-w-lg break-words rounded-lg bg-surface px-3 py-2 font-mono text-xs text-ink-muted">
            {error.message}
            {error.digest && ` (ref ${error.digest})`}
          </p>
        )}
      </div>
      <div className="flex gap-2">
        {!stale && (
          <button
            type="button"
            onClick={() => retry()}
            className="h-9 rounded-xl bg-brand px-4 text-sm font-medium text-white hover:bg-brand/90"
          >
            Try again
          </button>
        )}
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="h-9 rounded-xl px-4 text-sm font-medium text-ink ring-1 ring-border hover:bg-surface"
        >
          Reload page
        </button>
      </div>
    </div>
  );
}
