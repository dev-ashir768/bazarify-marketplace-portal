"use client";

import { useState } from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { ChevronsUpDown, LogOut, UserRound } from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import { routes } from "@/config/routes";
import { logout } from "@/services/auth.service";

type UserMenuProps = { name: string; email: string; role: string };

function initialsOf(name: string): string {
  const parts = name.replace(/@.*/, "").split(/[\s._-]+/).filter(Boolean);
  return (parts.slice(0, 2).map((p) => p[0]).join("") || "?").toUpperCase();
}

export function UserMenu({ name, email, role }: UserMenuProps) {
  const queryClient = useQueryClient();
  const [signingOut, setSigningOut] = useState(false);
  const displayName = name || email;
  const initials = initialsOf(displayName);

  async function signOut() {
    setSigningOut(true);
    await logout();
    queryClient.clear();
    window.location.assign(routes.auth.login);
  }

  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            className="h-10 gap-2 rounded-full px-1.5 hover:bg-surface sm:pr-2.5"
            aria-label="Open account menu"
          />
        }
      >
        <Avatar className="size-9">
          <AvatarFallback className="bg-brand text-xs font-semibold text-primary-foreground">
            {initials}
          </AvatarFallback>
        </Avatar>
        <span className="hidden min-w-0 flex-col items-start text-left sm:flex">
          <span className="max-w-[10rem] truncate text-sm font-medium leading-tight text-ink">{displayName}</span>
          <span className="max-w-[10rem] truncate text-xs leading-tight text-ink-muted">{role}</span>
        </span>
        <ChevronsUpDown className="hidden size-3.5 shrink-0 text-ink-muted sm:block" />
      </PopoverTrigger>

      <PopoverContent
        align="end"
        sideOffset={8}
        className="w-64 gap-0 rounded-md border border-border bg-background p-0 shadow-none ring-0"
      >
        <PopoverHeader className="gap-0.5 px-3 py-3">
          <PopoverTitle className="truncate text-sm font-semibold text-ink">{displayName}</PopoverTitle>
          <PopoverDescription className="text-xs text-ink-muted">
            {email}
            {role ? ` · ${role}` : ""}
          </PopoverDescription>
        </PopoverHeader>

        <Separator />

        <div className="flex flex-col p-1.5">
          <Link
            href={routes.admin.profile}
            className="flex items-center gap-2 rounded-md px-2.5 py-2 text-sm text-ink transition-colors hover:bg-surface"
          >
            <UserRound className="size-4 text-ink-muted" />
            Profile
          </Link>
        </div>

        <Separator />

        <div className="p-1.5">
          <button
            type="button"
            className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm text-sale transition-colors hover:bg-sale-soft"
            onClick={signOut}
            disabled={signingOut}
          >
            <LogOut className="size-4" />
            {signingOut ? "Signing out…" : "Sign out"}
          </button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
