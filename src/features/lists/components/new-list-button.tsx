"use client";

import { Lock, Plus, Users } from "lucide-react";
import { useActionState, useState } from "react";

import { FormField } from "@/components/form-field";
import { ResponsiveSheet } from "@/components/responsive-sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { idle } from "@/lib/action-result";
import { useActionToast } from "@/lib/use-action-toast";

import { createList } from "../actions";
import { DEFAULT_VISIBILITY, type CreatableListKind, type Visibility } from "../schemas";
import { ChoiceGroup } from "./choice-group";
import { KIND } from "./kind";

export function NewListButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Plus aria-hidden="true" data-icon="inline-start" />
        New list
      </Button>
      <ResponsiveSheet open={open} onOpenChange={setOpen} title="New list">
        {open ? <NewListForm /> : null}
      </ResponsiveSheet>
    </>
  );
}

function NewListForm() {
  const [state, action, pending] = useActionState(createList, idle);
  const [kind, setKind] = useState<CreatableListKind>("checklist");
  const [visibility, setVisibility] = useState<Visibility>(DEFAULT_VISIBILITY.checklist);
  const [visibilityTouched, setVisibilityTouched] = useState(false);
  useActionToast(state);

  return (
    <form action={action} className="space-y-5">
      <FormField id="listName" label="Name" error={state.fieldErrors?.name?.[0]}>
        {(props) => (
          <Input
            {...props}
            name="name"
            required
            autoFocus
            autoComplete="off"
            placeholder={kind === "inventory" ? "Freezer" : "Christmas gifts"}
          />
        )}
      </FormField>

      <ChoiceGroup
        name="kind"
        legend="Type"
        value={kind}
        onChange={(k) => {
          setKind(k);
          if (!visibilityTouched) setVisibility(DEFAULT_VISIBILITY[k]);
        }}
        options={[
          {
            value: "checklist",
            label: KIND.checklist.label,
            description: "Things to do or get, ticked off as you go.",
            icon: KIND.checklist.icon,
          },
          {
            value: "inventory",
            label: KIND.inventory.label,
            description: "What's in the freezer, fridge or pantry.",
            icon: KIND.inventory.icon,
          },
        ]}
      />

      <ChoiceGroup
        name="visibility"
        legend="Who can see it"
        value={visibility}
        onChange={(v) => {
          setVisibility(v);
          setVisibilityTouched(true);
        }}
        options={[
          {
            value: "private",
            label: "Only me",
            description: "Nobody else can see it.",
            icon: Lock,
          },
          {
            value: "shared",
            label: "Household",
            description: "Everyone can see and edit it.",
            icon: Users,
          },
        ]}
      />

      <Button type="submit" className="w-full" disabled={pending}>
        Create list
      </Button>
    </form>
  );
}
