/**
 * Paste import for inventories (D13): turns a pasted list (for example from
 * ChatGPT voice mode) into items, and compares it with what's already there.
 * Pure functions, no I/O.
 */

export type ParsedItem = { name: string; amount: string | null };
export type ExistingItem = { id: string; name: string; amount: string | null };

export type ImportDiff = {
  added: ParsedItem[];
  removed: ExistingItem[];
  /** Same item, new amount. */
  updated: { item: ExistingItem; amount: string | null }[];
  unchanged: ExistingItem[];
};

const UNITS = [
  "bags?",
  "box(?:es)?",
  "packs?",
  "packages?",
  "pkgs?",
  "containers?",
  "tubs?",
  "cans?",
  "jars?",
  "bottles?",
  "cartons?",
  "trays?",
  "bunch(?:es)?",
  "loaf",
  "loaves",
  "dozen",
  "pieces?",
  "pcs?",
  "portions?",
  "servings?",
  "bowls?",
  "rolls?",
  "lbs?",
  "pounds?",
  "kg",
  "g",
  "l",
  "litres?",
  "liters?",
  "ml",
].join("|");

const QTY = String.raw`(?:\d+(?:[.,]\d+)?(?:\s*/\s*\d+)?|½|¼|¾|a|an|one|two|three|four|five|six|seven|eight|nine|ten|half(?:\s+a)?)`;

// "2 bags of peas", "2x peas", "3 peas", "1/2 bag peas"
const LEADING = new RegExp(
  String.raw`^(${QTY}\s*(?:x\b|×)?\s*(?:(?:${UNITS})\b\.?)?)\s*(?:of\s+)?(.+)$`,
  "i",
);
// "peas (2 bags)", "peas - 2 bags", "peas: 2", "peas x2", "peas, 2 bags", "peas – 3"
const TRAILING = new RegExp(
  String.raw`^(.+?)\s*(?:\(\s*(${QTY}[^)]*)\)|[-–—:,]\s*(${QTY}(?:\s*(?:${UNITS})\b\.?)?(?:\s+\w+)?)|\s(?:x|×)\s*(\d+))$`,
  "i",
);

const BULLET = /^\s*(?:[-*•·●▪◦+]|\d+[.)]|\[[ xX✓]?\]|☐|☑|✅)\s*/;

function clean(text: string) {
  return text.replace(/\s+/g, " ").trim();
}

/** Splits pasted text into items, ignoring bullets, numbering, headings and blank lines. */
export function parsePastedList(text: string): ParsedItem[] {
  const items: ParsedItem[] = [];
  for (const raw of text.split(/\r?\n/)) {
    let line = raw;
    // Strip repeated markers, e.g. "1. - peas".
    while (BULLET.test(line)) line = line.replace(BULLET, "");
    line = clean(line.replace(/\*\*|__/g, ""));
    if (!line || /:$/.test(line)) continue; // blank or a heading like "Freezer:"

    const trailing = TRAILING.exec(line);
    if (trailing) {
      const name = clean(trailing[1] ?? "");
      const amount = clean(trailing[2] ?? trailing[3] ?? (trailing[4] ? `x${trailing[4]}` : ""));
      if (name && amount) {
        items.push({ name, amount });
        continue;
      }
    }

    const leading = LEADING.exec(line);
    if (leading && leading[2] && !/^(a|an)$/i.test(clean(leading[1] ?? ""))) {
      items.push({ name: clean(leading[2]), amount: clean(leading[1] ?? "") || null });
      continue;
    }

    items.push({ name: line, amount: null });
  }
  return items;
}

/** Comparison key: case, punctuation and simple plurals don't matter. */
export function itemKey(name: string) {
  const words = name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  const last = words.pop();
  if (last) words.push(singular(last));
  return words.join(" ");
}

function singular(word: string) {
  if (word.length <= 3 || word.endsWith("ss")) return word;
  if (word.endsWith("ies")) return `${word.slice(0, -3)}y`;
  if (/(?:ches|shes|xes|zes|sses|oes)$/.test(word)) return word.slice(0, -2);
  if (word.endsWith("s")) return word.slice(0, -1);
  return word;
}

/** Compares a pasted list with the current items. The paste replaces the list. */
export function diffImport(current: ExistingItem[], pasted: ParsedItem[]): ImportDiff {
  const byKey = new Map<string, ExistingItem>();
  for (const item of current)
    if (!byKey.has(itemKey(item.name))) byKey.set(itemKey(item.name), item);

  const seen = new Set<string>();
  const diff: ImportDiff = { added: [], removed: [], updated: [], unchanged: [] };

  for (const item of pasted) {
    const key = itemKey(item.name);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    const match = byKey.get(key);
    if (!match) diff.added.push(item);
    else if ((match.amount ?? "") !== (item.amount ?? ""))
      diff.updated.push({ item: match, amount: item.amount });
    else diff.unchanged.push(match);
  }

  for (const item of current) {
    if (!seen.has(itemKey(item.name))) diff.removed.push(item);
  }
  return diff;
}

/** Instructions to give ChatGPT so its output pastes cleanly. */
export const CHATGPT_PROMPT =
  "I'm going to tell you what's in my freezer. When I'm done, reply with only a plain list: one item per line, the amount first if I said one (for example \"2 bags peas\"), no headings, no extra text.";
