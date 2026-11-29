"use client";

import { safely } from "@/lib/safe-action";

import { useState, useTransition } from "react";
import { toast } from "sonner";

import { ResponsiveSheet } from "@/components/responsive-sheet";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";

import { addIngredientsToShopping } from "../actions";
import type { Dinner } from "../queries";

/**
 * Tick the ingredients you need for a planned dinner and add them to the
 * shopping list (D30). Nothing is ticked to start with: you check the fridge.
 */
export function IngredientsSheet({
  dinner,
  onClose,
}: {
  dinner: Dinner | null;
  onClose: () => void;
}) {
  return (
    <ResponsiveSheet
      open={dinner !== null}
      onOpenChange={(open) => !open && onClose()}
      title={dinner ? `Shopping for ${dinner.title}` : "Shopping"}
      description="Tick what you need to buy."
    >
      {dinner?.recipe ? (
        <IngredientPicker key={dinner.date} dinner={dinner} onDone={onClose} />
      ) : null}
    </ResponsiveSheet>
  );
}

function IngredientPicker({ dinner, onDone }: { dinner: Dinner; onDone: () => void }) {
  const ingredients = dinner.recipe!.ingredients;
  const [picked, setPicked] = useState<string[]>([]);
  const [pending, startTransition] = useTransition();

  const toggle = (id: string, on: boolean) =>
    setPicked((p) => (on ? [...p, id] : p.filter((x) => x !== id)));

  function add() {
    startTransition(async () => {
      const ordered = ingredients.map((i) => i.id).filter((id) => picked.includes(id));
      const result = await safely(() => addIngredientsToShopping(dinner.recipe!.id, ordered));
      if (!result.ok) return void toast.error(result.message);
      toast.success(result.message);
      onDone();
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() =>
            setPicked(picked.length === ingredients.length ? [] : ingredients.map((i) => i.id))
          }
        >
          {picked.length === ingredients.length ? "Untick all" : "Tick all"}
        </Button>
      </div>
      <ul className="max-h-[50dvh] divide-y divide-border-faint overflow-y-auto rounded-lg border bg-card">
        {ingredients.map((item) => (
          <li key={item.id}>
            <label className="flex min-h-12 cursor-pointer items-center gap-3 px-3 py-2">
              <Checkbox
                checked={picked.includes(item.id)}
                onCheckedChange={(checked) => toggle(item.id, checked === true)}
              />
              <span className="text-[0.9375rem]">{item.original_text}</span>
            </label>
          </li>
        ))}
      </ul>
      <Button className="w-full" disabled={!picked.length || pending} onClick={add}>
        {picked.length === 0
          ? "Tick what you need"
          : picked.length === 1
            ? "Add 1 item to the shopping list"
            : `Add ${picked.length} items to the shopping list`}
      </Button>
    </div>
  );
}
