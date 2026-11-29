"use client";

import { LogOut, Settings } from "lucide-react";
import Link from "next/link";
import { useTransition } from "react";

import { MemberAvatar } from "@/components/member-avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { signOut } from "@/features/auth/actions";
import { cn } from "@/lib/utils";

type Props = {
  displayName: string;
  avatarUrl: string | null;
  householdName: string;
  /** Show the name next to the avatar (desktop sidebar). */
  showName?: boolean;
};

export function UserMenuClient({ displayName, avatarUrl, householdName, showName }: Props) {
  const [pending, startTransition] = useTransition();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={showName ? undefined : "Account and settings"}
        className={cn(
          "flex min-h-11 items-center gap-3 rounded-lg text-left transition-colors hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
          showName ? "w-full p-1.5 md:justify-center md:p-1 lg:justify-start lg:p-1.5" : "p-1",
        )}
      >
        <MemberAvatar name={displayName} avatarUrl={avatarUrl} />
        {showName ? (
          <span className="min-w-0 md:sr-only lg:not-sr-only">
            <span className="block truncate text-sm font-medium">{displayName}</span>
            <span className="block truncate text-xs text-muted-foreground">{householdName}</span>
            <span className="sr-only">, account and settings</span>
          </span>
        ) : null}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel>
            <span className="block truncate text-sm font-medium text-foreground">
              {displayName}
            </span>
            <span className="block truncate text-xs font-normal">{householdName}</span>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem render={<Link href="/settings" />}>
          <Settings aria-hidden="true" />
          Settings
        </DropdownMenuItem>
        <DropdownMenuItem disabled={pending} onClick={() => startTransition(() => signOut())}>
          <LogOut aria-hidden="true" />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
