import { z } from "zod";

import { FEEDBACK_KINDS, FEEDBACK_STATUSES } from "./labels";

const kinds = FEEDBACK_KINDS.map((k) => k.id) as [string, ...string[]];
const statuses = FEEDBACK_STATUSES.map((s) => s.id) as [string, ...string[]];

export const feedbackSchema = z.object({
  kind: z.enum(kinds, "Choose what kind it is"),
  body: z
    .string()
    .trim()
    .min(1, "Tell us a bit about it")
    .max(2000, "Use 2,000 characters or fewer"),
});

export const feedbackStatusSchema = z.object({
  id: z.uuid(),
  status: z.enum(statuses),
});

export const feedbackIdSchema = z.uuid();
