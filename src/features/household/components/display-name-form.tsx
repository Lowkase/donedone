"use client";

import { useActionState } from "react";

import { FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { idle } from "@/lib/action-result";
import { useActionToast } from "@/lib/use-action-toast";

import { updateDisplayName } from "../actions";

export function DisplayNameForm({ displayName }: { displayName: string }) {
  const [state, action, pending] = useActionState(updateDisplayName, idle);
  useActionToast(state);

  return (
    <form action={action} className="flex flex-col gap-3 sm:flex-row sm:items-end">
      <FormField
        id="displayName"
        label="Your name"
        error={state.fieldErrors?.displayName?.[0]}
        className="flex-1"
      >
        {(props) => (
          <Input {...props} name="displayName" defaultValue={displayName} autoComplete="name" />
        )}
      </FormField>
      <Button type="submit" variant="outline" disabled={pending}>
        Save
      </Button>
    </form>
  );
}
