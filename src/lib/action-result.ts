/** Shape returned by every Server Action used with useActionState. */
export type ActionResult = {
  ok: boolean;
  message?: string;
  fieldErrors?: Record<string, string[] | undefined>;
};

export const idle: ActionResult = { ok: false };
