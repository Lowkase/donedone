import type { Metadata } from "next";

import { Logo } from "@/components/app-shell/logo";
import { Button } from "@/components/ui/button";
import { signOut } from "@/features/auth/actions";

export const metadata: Metadata = { title: "No access" };

export default function NoAccessPage() {
  return (
    <div className="rounded-2xl border bg-card p-6 shadow-xs sm:p-8">
      <Logo className="mb-8" />
      <h1 className="text-2xl leading-8 tracking-[-0.025em]">You’re not in a household</h1>
      <p className="mt-1.5 mb-6 text-[0.9375rem] text-foreground-secondary">
        This account isn’t a member of a household any more. Ask your household admin to invite you
        again.
      </p>
      <form action={signOut}>
        <Button type="submit" variant="outline" className="w-full">
          Sign out
        </Button>
      </form>
    </div>
  );
}
