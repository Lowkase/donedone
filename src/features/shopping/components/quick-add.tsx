"use client";

import { Plus } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";

import { ResponsiveSheet } from "@/components/responsive-sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { parsePastedList } from "@/features/lists/paste-import";
import { cn } from "@/lib/utils";
import { safely } from "@/lib/safe-action";

import { addToShoppingList, listStores } from "../actions";
import type { Store } from "../queries";
import { StorePicker } from "./store-picker";

/**
 * Add to the shopping list without opening it (D40, D69): an "Add" button on
 * Home's shopping card, and a sidebar button on larger screens. Hidden on the
 * shopping page itself, which has its own add box.
 */
export function QuickAdd({ variant }: { variant: "card" | "sidebar" }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  if (pathname.startsWith("/shopping")) return null;

  return (
    <>
      {variant === "card" ? (
        <QuickAddCardButton onClick={() => setOpen(true)} />
      ) : (
        <Button
          onClick={() => setOpen(true)}
          // No data-icon here: its extra left padding would push the icon off
          // centre in the icon-only rail (md); lg restores the same padding.
          className="w-full md:size-11 md:px-0 lg:h-11 lg:w-full lg:pr-4 lg:pl-3"
          aria-label="Add to shopping list"
        >
          <Plus aria-hidden="true" className="md:mx-auto lg:mx-0" />
          <span className="md:sr-only lg:not-sr-only">Add to shopping</span>
        </Button>
      )}
      <ResponsiveSheet open={open} onOpenChange={setOpen} title="Add to shopping list">
        {open ? <QuickAddForm onDone={() => setOpen(false)} /> : null}
      </ResponsiveSheet>
    </>
  );
}

/** Also the Suspense fallback on Home, so the card doesn't shift when it streams in. */
export function QuickAddCardButton({ onClick }: { onClick?: () => void }) {
  return (
    <Button
      variant="outline"
      onClick={onClick}
      disabled={!onClick}
      aria-label="Add to shopping list"
      className="shrink-0"
    >
      <Plus aria-hidden="true" data-icon="inline-start" />
      Add
    </Button>
  );
}

function QuickAddForm({ onDone }: { onDone: () => void }) {
  const [text, setText] = useState("");
  const [storeId, setStoreId] = useState<string | null>(null);
  const [stores, setStores] = useState<Store[]>([]);
  const [pending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    listStores().then((s) => active && setStores(s));
    return () => {
      active = false;
    };
  }, []);

  function submit(event: FormEvent) {
    event.preventDefault();
    const value = text.trim();
    if (!value) return;
    const parsed = parsePastedList(value)[0];
    startTransition(async () => {
      const result = await safely(() =>
        addToShoppingList({
          name: parsed?.name ?? value,
          amount: parsed?.amount ?? null,
          storeId,
        }),
      );
      if (!result.ok) return void toast.error(result.message ?? "That didn’t save. Try again.");
      toast.success(result.message);
      setText("");
      inputRef.current?.focus();
    });
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="quick-add-item">Item</Label>
        <Input
          ref={inputRef}
          id="quick-add-item"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="2 L milk"
          autoComplete="off"
          enterKeyHint="send"
          maxLength={200}
          autoFocus
        />
      </div>
      <StorePicker
        id="quick-add-store"
        stores={stores}
        value={storeId}
        onChange={(next, options) => {
          setStoreId(next);
          setStores(options);
        }}
      />
      <div className={cn("flex gap-2 pt-1")}>
        <Button type="button" variant="ghost" onClick={onDone}>
          Done
        </Button>
        <Button type="submit" className="ml-auto" disabled={!text.trim() || pending}>
          Add
        </Button>
      </div>
    </form>
  );
}
