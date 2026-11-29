"use client";

import { MoreHorizontal, ShieldCheck, UserMinus, UserRound } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { MemberAvatar } from "@/components/member-avatar";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { ActionResult } from "@/lib/action-result";
import { safely } from "@/lib/safe-action";

import { changeRole, removeMember } from "../actions";

type Member = {
  userId: string;
  role: "admin" | "member";
  displayName: string;
  avatarUrl: string | null;
  isYou: boolean;
};

function report(result: ActionResult) {
  if (!result.message) return;
  if (result.ok) toast.success(result.message);
  else toast.error(result.message);
}

export function MemberList({ members, canManage }: { members: Member[]; canManage: boolean }) {
  const [pending, startTransition] = useTransition();
  const [removing, setRemoving] = useState<Member | null>(null);

  return (
    <>
      <ul className="divide-y divide-border-faint">
        {members.map((m) => (
          <li key={m.userId} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
            <MemberAvatar name={m.displayName} avatarUrl={m.avatarUrl} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">
                {m.displayName}
                {m.isYou ? <span className="font-normal text-muted-foreground"> (you)</span> : null}
              </p>
            </div>
            {m.role === "admin" ? (
              <Badge variant="secondary">Admin</Badge>
            ) : (
              <span className="text-sm text-muted-foreground">Member</span>
            )}
            {canManage && !m.isYou ? (
              <DropdownMenu>
                <DropdownMenuTrigger
                  aria-label={`Manage ${m.displayName}`}
                  disabled={pending}
                  className="flex size-11 items-center justify-center rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                >
                  <MoreHorizontal aria-hidden="true" className="size-5" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="min-w-48">
                  {m.role === "member" ? (
                    <DropdownMenuItem
                      onClick={() =>
                        startTransition(async () =>
                          report(await safely(() => changeRole(m.userId, "admin"))),
                        )
                      }
                    >
                      <ShieldCheck aria-hidden="true" />
                      Make admin
                    </DropdownMenuItem>
                  ) : (
                    <DropdownMenuItem
                      onClick={() =>
                        startTransition(async () =>
                          report(await safely(() => changeRole(m.userId, "member"))),
                        )
                      }
                    >
                      <UserRound aria-hidden="true" />
                      Make member
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem variant="destructive" onClick={() => setRemoving(m)}>
                    <UserMinus aria-hidden="true" />
                    Remove from household
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : null}
          </li>
        ))}
      </ul>

      <AlertDialog open={removing !== null} onOpenChange={(open) => !open && setRemoving(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {removing?.displayName}?</AlertDialogTitle>
            <AlertDialogDescription>
              They’ll lose access to the household straight away. Their private lists and recipes
              stay private. You can invite them again later.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                const target = removing;
                setRemoving(null);
                if (target)
                  startTransition(async () =>
                    report(await safely(() => removeMember(target.userId))),
                  );
              }}
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
