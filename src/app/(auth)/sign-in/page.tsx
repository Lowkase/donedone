import type { Metadata } from "next";
import { Suspense } from "react";

import { Logo } from "@/components/app-shell/logo";
import { signInWithGoogle } from "@/features/auth/actions";
import { GoogleSignInButton } from "@/features/auth/components/google-sign-in-button";
import { TestSignInForm } from "@/features/auth/components/test-sign-in-form";
import { env } from "@/lib/env";

export const metadata: Metadata = { title: "Sign in" };

const ERRORS: Record<string, string> = {
  not_invited:
    "That Google account hasn't been invited to a household. Ask your household admin to invite this email address.",
  sign_in_failed: "Sign-in didn't finish. Try again.",
  google_unavailable: "Google sign-in isn't available right now. Try again in a moment.",
  test_sign_in_failed: "That test account didn't work.",
};

export default function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  return (
    <div className="rounded-2xl border bg-card p-6 shadow-xs sm:p-8">
      <Logo className="mb-8" />
      <h1 className="text-2xl leading-8 tracking-[-0.025em]">Sign in</h1>
      <p className="mt-1.5 mb-6 text-[0.9375rem] text-foreground-secondary">
        DoneDone is private to our household. Use the Google account you were invited with.
      </p>
      <Suspense>
        <SignInError searchParams={searchParams} />
      </Suspense>
      <form action={signInWithGoogle}>
        <GoogleSignInButton />
      </form>
      {env.testSignInEnabled ? (
        <div className="mt-6">
          <TestSignInForm />
        </div>
      ) : null}
    </div>
  );
}

async function SignInError({ searchParams }: Pick<PageProps<"/sign-in">, "searchParams">) {
  const { error } = await searchParams;
  const message = typeof error === "string" ? ERRORS[error] : undefined;
  if (!message) return null;
  return (
    <p
      role="alert"
      className="mb-4 rounded-lg bg-destructive-tint px-3 py-2.5 text-sm text-destructive"
    >
      {message}
    </p>
  );
}
