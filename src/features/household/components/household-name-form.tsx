"use client";

import { useActionState } from "react";

import { FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { idle } from "@/lib/action-result";
import { useActionToast } from "@/lib/use-action-toast";

import { renameHousehold } from "../actions";

export function HouseholdNameForm({ name }: { name: string }) {
  const [state, action, pending] = useActionState(renameHousehold, idle);
  useActionToast(state);

  return (
    <form action={action} className="flex flex-col gap-3 sm:flex-row sm:items-end">
      <FormField
        id="householdName"
        label="Household name"
        error={state.fieldErrors?.name?.[0]}
        className="flex-1"
      >
        {(props) => <Input {...props} name="name" defaultValue={name} autoComplete="off" />}
      </FormField>
      <Button type="submit" variant="outline" disabled={pending}>
        Save
      </Button>
    </form>
  );
}
