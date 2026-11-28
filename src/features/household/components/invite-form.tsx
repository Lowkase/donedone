"use client";

import { useActionState, useEffect, useRef } from "react";

import { FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { idle } from "@/lib/action-result";
import { useActionToast } from "@/lib/use-action-toast";

import { inviteMember } from "../actions";

export function InviteForm() {
  const [state, action, pending] = useActionState(inviteMember, idle);
  const formRef = useRef<HTMLFormElement>(null);
  useActionToast(state);
  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={action} className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <FormField
          id="inviteEmail"
          label="Google account email"
          error={state.fieldErrors?.email?.[0]}
          className="flex-1"
        >
          {(props) => (
            <Input
              {...props}
              name="email"
              type="email"
              inputMode="email"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="name@gmail.com"
              required
            />
          )}
        </FormField>
        <FormField id="inviteRole" label="Role" className="sm:w-40">
          {(props) => (
            <select
              {...props}
              name="role"
              defaultValue="member"
              className="h-11 w-full rounded-lg border border-input bg-card px-3 text-base focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              <option value="member">Member</option>
              <option value="admin">Admin</option>
            </select>
          )}
        </FormField>
      </div>
      <Button type="submit" disabled={pending}>
        Invite
      </Button>
    </form>
  );
}
