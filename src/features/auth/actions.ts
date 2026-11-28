"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

import { env } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

async function siteOrigin() {
  const fromEnv = process.env.NEXT_PUBLIC_SITE_URL;
  if (fromEnv) return fromEnv.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "http";
  return `${proto}://${host}`;
}

export async function signInWithGoogle() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${await siteOrigin()}/auth/callback` },
  });
  if (error || !data.url) redirect("/sign-in?error=google_unavailable");
  redirect(data.url);
}

const testSignInSchema = z.object({
  email: z.email(),
  password: z.string().min(1),
});

/** Email/password sign-in for local development and end-to-end tests only. */
export async function signInWithTestAccount(formData: FormData) {
  if (!env.testSignInEnabled) redirect("/sign-in");
  const parsed = testSignInSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) redirect("/sign-in?error=test_sign_in_failed");

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) redirect("/sign-in?error=test_sign_in_failed");
  redirect("/");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/sign-in");
}
