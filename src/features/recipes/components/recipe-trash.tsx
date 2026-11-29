"use client";

import { BookOpen, RotateCcw, Trash2 } from "lucide-react";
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

import { deleteRecipeForever, restoreRecipe } from "../actions";
import type { TrashedRecipe } from "../queries";

const DAY = 24 * 60 * 60 * 1000;
const daysLeft = (deletedAt: string) =>
  Math.max(0, Math.ceil((new Date(deletedAt).getTime() + 30 * DAY - Date.now()) / DAY));

function report(result: ActionResult) {
  if (!result.message) return;
  if (result.ok) toast.success(result.message);
  else toast.error(result.message);
}

export function RecipeTrash({ recipes }: { recipes: TrashedRecipe[] }) {
  const [pending, startTransition] = useTransition();
  const [deleting, setDeleting] = useState<TrashedRecipe | null>(null);

  if (!recipes.length) {
    return (
      <EmptyState
        icon={Trash2}
        title="Trash is empty"
        description="Deleted recipes show up here."
      />
    );
  }

  return (
    <>
      <ul className="divide-y divide-border-faint rounded-xl border bg-card shadow-xs">
        {recipes.map((r) => {
          const left = daysLeft(r.deletedAt);
          return (
            <li key={r.id} className="flex flex-wrap items-center gap-3 p-3 sm:flex-nowrap sm:p-4">
              <BookOpen
                aria-hidden="true"
                className="size-5 shrink-0 text-muted-foreground"
                strokeWidth={1.75}
              />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{r.title}</p>
                <p className="text-sm text-muted-foreground">
                  {r.deletedByName ? `Deleted by ${r.deletedByName} · ` : ""}
                  {left === 1 ? "1 day left" : `${left} days left`}
                </p>
              </div>
              {r.canManage ? (
                <div className="flex gap-1">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={pending}
                    onClick={() =>
                      startTransition(async () => report(await safely(() => restoreRecipe(r.id))))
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
                    onClick={() => setDeleting(r)}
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
            <AlertDialogTitle>Delete {deleting?.title} forever?</AlertDialogTitle>
            <AlertDialogDescription>
              The recipe, its photo and its ratings will be gone. This can’t be undone.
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
                    report(await safely(() => deleteRecipeForever(target.id))),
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
