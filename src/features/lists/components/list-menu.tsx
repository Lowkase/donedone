"use client";

import {
  Check,
  Lock,
  MoreHorizontal,
  Palette,
  Pencil,
  Pin,
  PinOff,
  Trash2,
  Users,
} from "lucide-react";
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

import {
  renameList,
  restoreList,
  setListColor,
  setListVisibility,
  setPinned,
  trashList,
} from "../actions";
import { LIST_COLORS, type ListColor } from "../colors";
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
  const [colouring, setColouring] = useState(false);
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
          <DropdownMenuItem onClick={() => setColouring(true)}>
            <Palette aria-hidden="true" />
            Colour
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

      <ResponsiveSheet
        open={colouring}
        onOpenChange={setColouring}
        title="List colour"
        description={
          list.visibility === "shared" ? "Everyone in the household sees this colour." : undefined
        }
      >
        <ColourPicker
          value={list.color}
          onPick={(color) => {
            setColouring(false);
            startTransition(async () => report(await safely(() => setListColor(list.id, color))));
          }}
        />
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

/** A fixed set of light colours (D79), shown as named swatches. */
function ColourPicker({
  value,
  onPick,
}: {
  value: ListColor | null;
  onPick: (color: ListColor | null) => void;
}) {
  const options = [{ id: null, label: "None", hex: "#ffffff" }, ...LIST_COLORS];
  return (
    <ul className="grid grid-cols-3 gap-2 sm:grid-cols-3" aria-label="Colours">
      {options.map((option) => {
        const selected = option.id === value;
        return (
          <li key={option.label}>
            <button
              type="button"
              aria-pressed={selected}
              onClick={() => onPick(option.id)}
              className="flex min-h-11 w-full items-center gap-2 rounded-lg border p-2 text-left text-sm font-medium hover:border-foreground/30 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none aria-pressed:border-foreground aria-pressed:ring-1 aria-pressed:ring-foreground"
            >
              <span
                aria-hidden="true"
                className="flex size-7 shrink-0 items-center justify-center rounded-md border border-foreground/15"
                style={{ backgroundColor: option.hex }}
              >
                {selected ? <Check className="size-4" /> : null}
              </span>
              {option.label}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
