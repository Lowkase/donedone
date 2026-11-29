// Public settings (inlined into the browser bundle). Referenced one by one so
// Next.js can replace them at build time. Kept free of Zod so the validation
// library stays out of the browser bundle.

function required(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(
      `${name} is not set. Add it to .env.local (pnpm env:local) or to the Vercel project settings.`,
    );
  }
  return value;
}

const supabaseUrl = required("NEXT_PUBLIC_SUPABASE_URL", process.env.NEXT_PUBLIC_SUPABASE_URL);
if (!/^https?:\/\//.test(supabaseUrl)) {
  throw new Error("NEXT_PUBLIC_SUPABASE_URL must be a web address starting with http.");
}

export const env = {
  supabaseUrl,
  supabasePublishableKey: required(
    "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  ),
  /** Email/password sign-in for local development and end-to-end tests only. */
  testSignInEnabled: process.env.NEXT_PUBLIC_ENABLE_TEST_SIGN_IN === "true",
};
