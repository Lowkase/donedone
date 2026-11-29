import { ListChecks, Refrigerator, ShoppingCart, type LucideIcon } from "lucide-react";

import type { ListKind } from "../schemas";

export const KIND: Record<ListKind, { label: string; icon: LucideIcon; addPlaceholder: string }> = {
  checklist: { label: "Checklist", icon: ListChecks, addPlaceholder: "Add an item" },
  inventory: {
    label: "Inventory",
    icon: Refrigerator,
    addPlaceholder: "Add an item, like 2 bags peas",
  },
  shopping: { label: "Shopping", icon: ShoppingCart, addPlaceholder: "Add an item, like 2 L milk" },
};
