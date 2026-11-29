"use client";

import { RotateCcw, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { EmptyState } from "@/components/empty-state";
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
import { Button } from "@/components/ui/button";
import type { ActionResult } from "@/lib/action-result";
import { safely } from "@/lib/safe-action";

import { deleteListForever, restoreList } from "../actions";
import type { TrashedList } from "../queries";
import { KIND } from "./kind";

const DAY = 24 * 60 * 60 * 1000;

function daysLeft(deletedAt: string) {
  return Math.max(0, Math.ceil((new Date(deletedAt).getTime() + 30 * DAY - Date.now()) / DAY));
}

function report(result: ActionResult) {
  if (!result.message) return;
  if (result.ok) toast.success(result.message);
  else toast.error(result.message);
}

export function TrashList({ lists }: { lists: TrashedList[] }) {
  const [pending, startTransition] = useTransition();
  const [deleting, setDeleting] = useState<TrashedList | null>(null);

  if (!lists.length) {
    return (
      <EmptyState icon={Trash2} title="Trash is empty" description="Deleted lists show up here." />
    );
  }

  return (
    <>
      <ul className="divide-y divide-border-faint rounded-xl border bg-card shadow-xs">
        {lists.map((list) => {
          const { icon: Icon } = KIND[list.kind];
          const left = daysLeft(list.deletedAt);
          return (
            <li
              key={list.id}
              className="flex flex-wrap items-center gap-3 p-3 sm:flex-nowrap sm:p-4"
            >
              <Icon
                aria-hidden="true"
                className="size-5 shrink-0 text-muted-foreground"
                strokeWidth={1.75}
              />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{list.name}</p>
                <p className="text-sm text-muted-foreground">
                  {list.deletedByName ? `Deleted by ${list.deletedByName} · ` : ""}
                  {left === 1 ? "1 day left" : `${left} days left`}
                </p>
              </div>
              {list.canManage ? (
                <div className="flex gap-1">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={pending}
                    onClick={() =>
                      startTransition(async () => report(await safely(() => restoreList(list.id))))
                    }
                  >
                    <RotateCcw aria-hidden="true" data-icon="inline-start" />
                    Restore
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={pending}
                    className="text-destructive"
                    onClick={() => setDeleting(list)}
                  >
                    Delete forever
                  </Button>
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>

      <AlertDialog open={deleting !== null} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {deleting?.name} forever?</AlertDialogTitle>
            <AlertDialogDescription>
              The list and everything on it will be gone. This can’t be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                const target = deleting;
                setDeleting(null);
                if (target)
                  startTransition(async () =>
                    report(await safely(() => deleteListForever(target.id))),
                  );
              }}
            >
              Delete forever
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
