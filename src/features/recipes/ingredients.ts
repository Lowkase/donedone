/**
 * Ingredient lines → quantity, unit, name and note, plus scaling for servings.
 * Pure functions. Anything that can't be parsed keeps its original text, so
 * nothing is ever lost (data-model: original_text).
 */

export type ParsedIngredient = {
  section: string | null;
  quantity: number | null;
  unit: string | null;
  name: string;
  note: string | null;
  original_text: string;
};

const UNICODE_FRACTIONS: Record<string, number> = {
  "½": 0.5,
  "⅓": 1 / 3,
  "⅔": 2 / 3,
  "¼": 0.25,
  "¾": 0.75,
  "⅛": 0.125,
  "⅜": 0.375,
  "⅝": 0.625,
  "⅞": 0.875,
  "⅕": 0.2,
  "⅙": 1 / 6,
};

// Canonical unit → spellings it's written as.
const UNITS: Record<string, string[]> = {
  cup: ["cups", "cup", "c"],
  tbsp: ["tablespoons", "tablespoon", "tbsps", "tbsp", "tbs", "tbl", "T"],
  tsp: ["teaspoons", "teaspoon", "tsps", "tsp", "t"],
  ml: ["millilitres", "milliliters", "millilitre", "milliliter", "ml", "mL"],
  l: ["litres", "liters", "litre", "liter", "l", "L"],
  g: ["grams", "gram", "g"],
  kg: ["kilograms", "kilogram", "kg"],
  oz: ["ounces", "ounce", "oz"],
  lb: ["pounds", "pound", "lbs", "lb"],
  "fl oz": ["fluid ounces", "fluid ounce", "fl oz", "fl. oz."],
  pinch: ["pinches", "pinch"],
  dash: ["dashes", "dash"],
  clove: ["cloves", "clove"],
  can: ["cans", "can", "tins", "tin"],
  package: ["packages", "package", "pkgs", "pkg"],
  bunch: ["bunches", "bunch"],
  slice: ["slices", "slice"],
  stick: ["sticks", "stick"],
  sprig: ["sprigs", "sprig"],
  head: ["heads", "head"],
  piece: ["pieces", "piece"],
  quart: ["quarts", "quart", "qt"],
  pint: ["pints", "pint", "pt"],
};

const UNIT_LOOKUP = new Map<string, string>();
for (const [canonical, spellings] of Object.entries(UNITS)) {
  for (const s of spellings) {
    // Single-letter T/t/L/c are case-sensitive; everything else isn't.
    UNIT_LOOKUP.set(s.length <= 1 ? s : s.toLowerCase(), canonical);
  }
}

function lookupUnit(word: string): string | null {
  const clean = word.replace(/\.$/, "");
  if (clean.length <= 1) return UNIT_LOOKUP.get(clean) ?? null;
  return UNIT_LOOKUP.get(clean.toLowerCase()) ?? null;
}

const NUMBER = String.raw`(?:\d+\s+\d+\s*\/\s*\d+|\d+\s*\/\s*\d+|\d+(?:[.,]\d+)?\s*[½⅓⅔¼¾⅛⅜⅝⅞⅕⅙]?|[½⅓⅔¼¾⅛⅜⅝⅞⅕⅙])`;
const LEADING_QUANTITY = new RegExp(`^(${NUMBER})(?:\\s*(?:-|–|to)\\s*(${NUMBER}))?\\s*`);

/** "1 1/2", "1½", "3/4", "2.5", "½" → number. */
export function parseNumber(text: string): number | null {
  const t = text.trim().replace(",", ".");
  let m = /^(\d+)\s+(\d+)\s*\/\s*(\d+)$/.exec(t);
  if (m) return Number(m[1]) + Number(m[2]) / Number(m[3]);
  m = /^(\d+)\s*\/\s*(\d+)$/.exec(t);
  if (m) return Number(m[1]) / Number(m[2]);
  m = /^(\d+(?:\.\d+)?)\s*([½⅓⅔¼¾⅛⅜⅝⅞⅕⅙])$/.exec(t);
  if (m) return Number(m[1]) + (UNICODE_FRACTIONS[m[2]!] ?? 0);
  if (t in UNICODE_FRACTIONS) return UNICODE_FRACTIONS[t]!;
  const n = Number(t);
  return Number.isFinite(n) && n > 0 ? n : null;
}

/** Parses one ingredient line. */
export function parseIngredient(line: string, section: string | null = null): ParsedIngredient {
  const original = line.replace(/\s+/g, " ").trim();
  let rest = original.replace(/^[-*•·]\s*/, "");
  let quantity: number | null = null;
  let unit: string | null = null;

  const q = LEADING_QUANTITY.exec(rest);
  if (q) {
    // Ranges ("2-3 cloves") keep the lower amount for scaling; the text keeps both.
    quantity = parseNumber(q[1]!);
    if (quantity !== null) rest = rest.slice(q[0].length);
  }

  // Unit: "cups", "tbsp.", "(14 oz) can" is left as part of the name.
  const unitMatch = /^([A-Za-z]+(?:\s+oz)?\.?)\s+/.exec(rest);
  if (quantity !== null && unitMatch) {
    const found = lookupUnit(unitMatch[1]!);
    if (found) {
      unit = found;
      rest = rest.slice(unitMatch[0].length);
    }
  }
  // A conversion right after the amount ("2 cups (500 ml) potatoes") becomes part of the note.
  const notes: string[] = [];
  const conversion = /^\(([^)]*)\)\s*/.exec(rest);
  if (quantity !== null && conversion) {
    notes.push(conversion[1]!.trim());
    rest = rest.slice(conversion[0].length);
  }
  rest = rest.replace(/^of\s+/i, "");

  // Note: text after the first comma, or in trailing parentheses.
  let note: string | null = null;
  const comma = rest.indexOf(",");
  if (comma > 0) {
    note = rest.slice(comma + 1).trim() || null;
    rest = rest.slice(0, comma);
  }
  const paren = /\s*\(([^)]*)\)\s*$/.exec(rest);
  if (paren && paren.index > 0) {
    note = [paren[1]!.trim(), note].filter(Boolean).join(", ") || null;
    rest = rest.slice(0, paren.index);
  }

  const name = rest.trim() || original;
  note = [...notes, note].filter(Boolean).join(", ") || null;
  return { section, quantity, unit, name, note, original_text: original };
}

/** Parses a block of lines. A line ending in ":" starts a section ("For the sauce:"). */
export function parseIngredientLines(text: string): ParsedIngredient[] {
  const items: ParsedIngredient[] = [];
  let section: string | null = null;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    if (/:$/.test(line) && !LEADING_QUANTITY.test(line)) {
      section = line.slice(0, -1).trim() || null;
      continue;
    }
    items.push(parseIngredient(line, section));
  }
  return items;
}

/** Turns stored ingredients back into editable lines, with section headings. */
export function ingredientsToLines(items: Pick<ParsedIngredient, "section" | "original_text">[]) {
  const lines: string[] = [];
  let section: string | null = null;
  for (const item of items) {
    if (item.section && item.section !== section) {
      if (lines.length) lines.push("");
      lines.push(`${item.section}:`);
    }
    section = item.section;
    lines.push(item.original_text);
  }
  return lines.join("\n");
}

const NICE_FRACTIONS: [number, string][] = [
  [1 / 8, "⅛"],
  [1 / 4, "¼"],
  [1 / 3, "⅓"],
  [3 / 8, "⅜"],
  [1 / 2, "½"],
  [5 / 8, "⅝"],
  [2 / 3, "⅔"],
  [3 / 4, "¾"],
  [7 / 8, "⅞"],
];

/** 1.5 → "1½", 0.333 → "⅓", 2 → "2", 2.3 → "2.3". */
export function formatQuantity(n: number): string {
  const whole = Math.floor(n + 1e-9);
  const frac = n - whole;
  if (frac < 0.02) return String(whole);
  if (frac > 0.98) return String(whole + 1);
  for (const [value, glyph] of NICE_FRACTIONS) {
    if (Math.abs(frac - value) < 0.02) return whole ? `${whole}${glyph}` : glyph;
  }
  return String(Math.round(n * 10) / 10);
}

/**
 * How an ingredient reads at a given scale. Unscaled, or without a parsed
 * quantity, it reads exactly as written.
 */
export function displayIngredient(
  item: Pick<ParsedIngredient, "quantity" | "unit" | "name" | "note" | "original_text">,
  factor: number,
): string {
  if (factor === 1 || item.quantity === null) return item.original_text;
  const scaled = item.quantity * factor;
  const unit = item.unit && scaled > 1 ? pluralUnit(item.unit) : item.unit;
  return (
    [formatQuantity(scaled), unit, item.name].filter(Boolean).join(" ") +
    (item.note ? `, ${item.note}` : "")
  );
}

const PLURAL_SKIP = new Set(["tbsp", "tsp", "ml", "l", "g", "kg", "oz", "lb", "fl oz"]);

function pluralUnit(unit: string) {
  if (PLURAL_SKIP.has(unit)) return unit;
  return /(?:ch|sh)$/.test(unit) ? `${unit}es` : `${unit}s`;
}

/** The amount part on its own ("2 cups"), for shopping list items. */
export function ingredientAmount(
  item: Pick<ParsedIngredient, "quantity" | "unit">,
  factor = 1,
): string | null {
  if (item.quantity === null) return null;
  const scaled = item.quantity * factor;
  const unit = item.unit && scaled > 1 ? pluralUnit(item.unit) : item.unit;
  return [formatQuantity(scaled), unit].filter(Boolean).join(" ");
}
