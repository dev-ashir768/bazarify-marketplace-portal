"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronsUpDown, LogOut, Settings, UserRound } from "lucide-react";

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

type UserMenuProps = {
  name?: string;
  email?: string;
  initials?: string;
  settingsHref?: string;
  profileHref?: string;
};

export function UserMenu({
  name = "Admin User",
  email = "admin@bazarify.com",
  initials = "AD",
  settingsHref = routes.admin.settings,
  profileHref = routes.admin.settings,
}: UserMenuProps) {
  const router = useRouter();

  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            className="h-10 gap-2 rounded-md px-1.5 hover:bg-surface"
            aria-label="Open account menu"
          />
        }
      >
        <Avatar className="size-9">
          <AvatarFallback className="bg-brand text-xs font-semibold text-primary-foreground">
            {initials}
          </AvatarFallback>
        </Avatar>
        <ChevronsUpDown className="hidden size-4 text-ink-muted sm:block" />
      </PopoverTrigger>

      <PopoverContent
        align="end"
        sideOffset={8}
        className="w-64 gap-0 rounded-md border border-border bg-background p-0 shadow-none ring-0"
      >
        <PopoverHeader className="gap-0.5 px-3 py-3">
          <PopoverTitle className="text-sm font-semibold text-ink">{name}</PopoverTitle>
          <PopoverDescription className="text-xs text-ink-muted">
            {email}
          </PopoverDescription>
        </PopoverHeader>

        <Separator />

        <div className="flex flex-col p-1.5">
          <Link
            href={profileHref}
            className="flex items-center gap-2 rounded-md px-2.5 py-2 text-sm text-ink transition-colors hover:bg-surface"
          >
            <UserRound className="size-4 text-ink-muted" />
            Profile
          </Link>
          <Link
            href={settingsHref}
            className="flex items-center gap-2 rounded-md px-2.5 py-2 text-sm text-ink transition-colors hover:bg-surface"
          >
            <Settings className="size-4 text-ink-muted" />
            Settings
          </Link>
        </div>

        <Separator />

        <div className="p-1.5">
          <button
            type="button"
            className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm text-sale transition-colors hover:bg-sale-soft"
            onClick={() => router.push(routes.auth.login)}
          >
            <LogOut className="size-4" />
            Sign out
          </button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
