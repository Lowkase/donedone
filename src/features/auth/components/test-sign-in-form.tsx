import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { signInWithTestAccount } from "../actions";

/** Local development and end-to-end tests only (NEXT_PUBLIC_ENABLE_TEST_SIGN_IN). */
export function TestSignInForm() {
  return (
    <form
      action={signInWithTestAccount}
      className="space-y-3 rounded-xl border border-dashed border-amber/40 bg-amber-tint/40 p-4"
    >
      <p className="text-xs font-semibold tracking-[0.02em] text-amber uppercase">
        Test accounts (local only)
      </p>
      <div className="space-y-1.5">
        <Label htmlFor="test-email">Email</Label>
        <Input id="test-email" name="email" type="email" autoComplete="off" required />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="test-password">Password</Label>
        <Input id="test-password" name="password" type="password" autoComplete="off" required />
      </div>
      <Button type="submit" variant="outline" className="w-full">
        Sign in with test account
      </Button>
    </form>
  );
}
