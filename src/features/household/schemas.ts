import { z } from "zod";

export const displayNameSchema = z.object({
  displayName: z.string().trim().min(1, "Enter your name").max(80, "Use 80 characters or fewer"),
});

export const householdNameSchema = z.object({
  name: z.string().trim().min(1, "Enter a name").max(80, "Use 80 characters or fewer"),
});

export const weekStartSchema = z.object({
  weekStartsOn: z.coerce.number().int().min(0, "Choose a day").max(6, "Choose a day"),
});

export const inviteSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address")),
  role: z.enum(["admin", "member"]),
});

export const memberIdSchema = z.uuid();

export const roleChangeSchema = z.object({
  userId: z.uuid(),
  role: z.enum(["admin", "member"]),
});
