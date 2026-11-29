"use client";

import { safely } from "@/lib/safe-action";

import { Mail } from "lucide-react";
import { useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import { cancelInvite } from "../actions";

type Invite = { id: string; email: string; role: "admin" | "member" };

export function PendingInvites({ invites }: { invites: Invite[] }) {
  const [pending, startTransition] = useTransition();
  if (!invites.length) {
    return <p className="text-sm text-muted-foreground">No pending invites.</p>;
  }
  return (
    <ul className="divide-y divide-border-faint">
      {invites.map((invite) => (
        <li key={invite.id} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
          <Mail
            aria-hidden="true"
            className="size-5 shrink-0 text-muted-foreground"
            strokeWidth={1.75}
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[0.9375rem]">{invite.email}</p>
            <p className="text-xs text-muted-foreground">
              {invite.role === "admin" ? "Admin" : "Member"} · waiting to sign in
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            disabled={pending}
            aria-label={`Cancel invite for ${invite.email}`}
            onClick={() =>
              startTransition(async () => {
                const result = await safely(() => cancelInvite(invite.id));
                if (result.ok) toast.success(result.message);
                else toast.error(result.message);
              })
            }
          >
            Cancel
          </Button>
        </li>
      ))}
    </ul>
  );
}
