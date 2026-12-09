"use client";

import { useActionState } from "react";

import { FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import { WEEKDAYS } from "@/features/meals/week";
import { idle } from "@/lib/action-result";
import { useActionToast } from "@/lib/use-action-toast";

import { setWeekStart } from "../actions";

export function WeekStartForm({ weekStartsOn }: { weekStartsOn: number }) {
  const [state, action, pending] = useActionState(setWeekStart, idle);
  useActionToast(state);

  return (
    <form action={action} className="flex flex-col gap-3 sm:flex-row sm:items-end">
      <FormField
        id="weekStartsOn"
        label="Meal plan week starts on"
        error={state.fieldErrors?.weekStartsOn?.[0]}
        className="flex-1"
      >
        {(props) => (
          <NativeSelect {...props} name="weekStartsOn" defaultValue={String(weekStartsOn)}>
            {WEEKDAYS.map((day, index) => (
              <option key={day} value={index}>
                {day}
              </option>
            ))}
          </NativeSelect>
        )}
      </FormField>
      <Button type="submit" variant="outline" disabled={pending}>
        Save
      </Button>
    </form>
  );
}
