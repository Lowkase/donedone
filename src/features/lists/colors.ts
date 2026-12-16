import type { CSSProperties } from "react";

/**
 * Sticky-note colours for lists (D79), light enough that every text colour
 * in the app keeps WCAG AA contrast on them. Matches the `list_color` enum.
 */
export const LIST_COLORS = [
  { id: "yellow", label: "Yellow", hex: "#fff6bf" },
  { id: "orange", label: "Orange", hex: "#ffe8d1" },
  { id: "pink", label: "Pink", hex: "#fde2ea" },
  { id: "purple", label: "Purple", hex: "#ece6fb" },
  { id: "blue", label: "Blue", hex: "#e0eeff" },
  { id: "green", label: "Green", hex: "#daf3e3" },
  { id: "teal", label: "Teal", hex: "#d8f2f0" },
  { id: "grey", label: "Grey", hex: "#ececec" },
] as const;

export type ListColor = (typeof LIST_COLORS)[number]["id"];

export const LIST_COLOR_IDS = LIST_COLORS.map((c) => c.id) as [ListColor, ...ListColor[]];

/**
 * Sets the list's surface colour for everything inside (`bg-list-surface`).
 * On a colour, muted text uses the darker secondary grey so it stays at or
 * above 4.5:1; inputs keep their white background.
 */
export function listColorStyle(color: ListColor | null): CSSProperties | undefined {
  const hex = LIST_COLORS.find((c) => c.id === color)?.hex;
  if (!hex) return undefined;
  return {
    "--list-surface": hex,
    "--muted-foreground": "var(--foreground-secondary)",
  } as CSSProperties;
}
