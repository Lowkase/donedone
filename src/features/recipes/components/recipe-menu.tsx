"use client";

import { Lock, MoreHorizontal, Pencil, Trash2, Users } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { ActionResult } from "@/lib/action-result";
import { safely } from "@/lib/safe-action";

import { restoreRecipe, setRecipeVisibility, trashRecipe } from "../actions";
import type { RecipeDetail } from "../queries";

function report(result: ActionResult) {
  if (!result.message) return;
  if (result.ok) toast.success(result.message);
  else toast.error(result.message);
}

export function RecipeMenu({ recipe }: { recipe: RecipeDetail }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [confirmPrivate, setConfirmPrivate] = useState(false);

  function moveToTrash() {
    startTransition(async () => {
      const result = await safely(() => trashRecipe(recipe.id));
      if (!result.ok) return report(result);
      router.push("/recipes");
      toast(`${recipe.title} moved to trash`, {
        action: {
          label: "Undo",
          onClick: async () => {
            const undone = await safely(() => restoreRecipe(recipe.id));
            if (undone.ok) router.push(`/recipes/${recipe.id}`);
            else report(undone);
          },
        },
      });
    });
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button variant="outline" size="icon" aria-label="Recipe options" disabled={pending} />
          }
        >
          <MoreHorizontal aria-hidden="true" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-52">
          <DropdownMenuItem render={<Link href={`/recipes/${recipe.id}/edit`} />}>
            <Pencil aria-hidden="true" />
            Edit
          </DropdownMenuItem>
          {recipe.isOwner ? (
            recipe.visibility === "private" ? (
              <DropdownMenuItem
                onClick={() =>
                  startTransition(async () =>
                    report(await safely(() => setRecipeVisibility(recipe.id, "shared"))),
                  )
                }
              >
                <Users aria-hidden="true" />
                Share with household
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem onClick={() => setConfirmPrivate(true)}>
                <Lock aria-hidden="true" />
                Make private
              </DropdownMenuItem>
            )
          ) : null}
          {recipe.canTrash ? (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onClick={moveToTrash}>
                <Trash2 aria-hidden="true" />
                Move to trash
              </DropdownMenuItem>
            </>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={confirmPrivate} onOpenChange={setConfirmPrivate}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Make {recipe.title} private?</AlertDialogTitle>
            <AlertDialogDescription>
              Nobody else in the household will be able to see it, including admins. Their ratings
              stay with the recipe.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setConfirmPrivate(false);
                startTransition(async () =>
                  report(await safely(() => setRecipeVisibility(recipe.id, "private"))),
                );
              }}
            >
              Make private
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
