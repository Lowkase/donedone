import { z } from "zod";

const optionalInt = (max: number, label: string) =>
  z
    .string()
    .trim()
    .transform((v) => (v === "" ? null : Number(v)))
    .pipe(
      z
        .number({ error: `Enter ${label} as a number` })
        .int(`Enter ${label} as a whole number`)
        .min(0)
        .max(max, `Use ${max} or less`)
        .nullable(),
    );

export const recipeFormSchema = z.object({
  id: z
    .uuid()
    .optional()
    .or(z.literal("").transform(() => undefined)),
  title: z.string().trim().min(1, "Enter a title").max(150, "Use 150 characters or fewer"),
  description: z
    .string()
    .trim()
    .max(2000, "Use 2,000 characters or fewer")
    .transform((v) => v || null),
  servings: optionalInt(100, "servings").refine((v) => v === null || v >= 1, "Use at least 1"),
  prepMinutes: optionalInt(2880, "prep time"),
  cookMinutes: optionalInt(2880, "cook time"),
  ingredients: z.string().max(20000, "That's a lot of ingredients"),
  steps: z.string().max(40000, "That's a lot of steps"),
  tags: z
    .string()
    .transform((v) =>
      [
        ...new Set(
          v
            .split(",")
            .map((t) => t.trim().toLowerCase())
            .filter(Boolean),
        ),
      ].slice(0, 20),
    )
    .pipe(z.array(z.string().max(30, "Keep each tag under 30 characters"))),
  sourceUrl: z
    .string()
    .trim()
    .transform((v) => v || null)
    .pipe(
      z
        .url({ protocol: /^https?$/, error: "Enter a web address starting with http" })
        .max(2000)
        .nullable(),
    ),
  visibility: z.enum(["private", "shared"]).default("shared"),
});

export type RecipeForm = z.infer<typeof recipeFormSchema>;

/** Steps are written one per paragraph (blank line) or one per line. */
export function parseSteps(text: string): string[] {
  const blocks = text.includes("\n\n") ? text.split(/\n\s*\n/) : text.split(/\n/);
  return blocks
    .map((s) =>
      s
        .replace(/^\s*(?:\d+[.)]|step\s+\d+:?)\s*/i, "")
        .replace(/\s+/g, " ")
        .trim(),
    )
    .filter(Boolean)
    .map((s) => s.slice(0, 4000))
    .slice(0, 100);
}
