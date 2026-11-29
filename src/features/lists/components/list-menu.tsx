"use client";

import { Lock, MoreHorizontal, Pencil, Pin, PinOff, Trash2, Users } from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState, useTransition } from "react";
import { toast } from "sonner";

import { FormField } from "@/components/form-field";
import { ResponsiveSheet } from "@/components/responsive-sheet";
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
import { Input } from "@/components/ui/input";
import { idle, type ActionResult } from "@/lib/action-result";
import { safely } from "@/lib/safe-action";
import { useActionToast } from "@/lib/use-action-toast";

import { renameList, restoreList, setListVisibility, setPinned, trashList } from "../actions";
import type { ListDetail } from "../queries";

function report(result: ActionResult) {
  if (!result.message) return;
  if (result.ok) toast.success(result.message);
  else toast.error(result.message);
}

export function ListMenu({ list }: { list: ListDetail }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [renaming, setRenaming] = useState(false);
  const [confirmPrivate, setConfirmPrivate] = useState(false);

  function moveToTrash() {
    startTransition(async () => {
      const result = await safely(() => trashList(list.id));
      if (!result.ok) return report(result);
      router.push("/lists");
      toast(`${list.name} moved to trash`, {
        action: {
          label: "Undo",
          onClick: async () => {
            const undone = await safely(() => restoreList(list.id));
            if (undone.ok) router.push(`/lists/${list.id}`);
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
            <Button variant="outline" size="icon" aria-label="List options" disabled={pending} />
          }
        >
          <MoreHorizontal aria-hidden="true" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-52">
          <DropdownMenuItem onClick={() => setRenaming(true)}>
            <Pencil aria-hidden="true" />
            Rename
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() =>
              startTransition(async () =>
                report(await safely(() => setPinned(list.id, !list.pinned))),
              )
            }
          >
            {list.pinned ? <PinOff aria-hidden="true" /> : <Pin aria-hidden="true" />}
            {list.pinned ? "Unpin from Home" : "Pin to Home"}
          </DropdownMenuItem>
          {list.isOwner ? (
            list.visibility === "private" ? (
              <DropdownMenuItem
                onClick={() =>
                  startTransition(async () =>
                    report(await safely(() => setListVisibility(list.id, "shared"))),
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
          {list.canTrash ? (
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

      <ResponsiveSheet open={renaming} onOpenChange={setRenaming} title="Rename list">
        {renaming ? <RenameForm list={list} onDone={() => setRenaming(false)} /> : null}
      </ResponsiveSheet>

      <AlertDialog open={confirmPrivate} onOpenChange={setConfirmPrivate}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Make {list.name} private?</AlertDialogTitle>
            <AlertDialogDescription>
              Nobody else in the household will be able to see or edit it, including admins.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setConfirmPrivate(false);
                startTransition(async () =>
                  report(await safely(() => setListVisibility(list.id, "private"))),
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

function RenameForm({ list, onDone }: { list: ListDetail; onDone: () => void }) {
  const [state, action, pending] = useActionState(renameList, idle);
  useActionToast(state);
  useEffect(() => {
    if (state.ok) onDone();
  }, [state, onDone]);

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="listId" value={list.id} />
      <FormField id="renameList" label="Name" error={state.fieldErrors?.name?.[0]}>
        {(props) => (
          <Input
            {...props}
            name="name"
            defaultValue={list.name}
            autoFocus
            autoComplete="off"
            maxLength={80}
          />
        )}
      </FormField>
      <Button type="submit" className="w-full" disabled={pending}>
        Save
      </Button>
    </form>
  );
}
