import "server-only";

import { notFound, redirect } from "next/navigation";

import { getCurrentMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

import type { ListColor } from "./colors";
import type { ListKind, Visibility } from "./schemas";

export type ListSummary = {
  id: string;
  name: string;
  kind: ListKind;
  visibility: Visibility;
  isOwner: boolean;
  pinned: boolean;
  color: ListColor | null;
  total: number;
  open: number;
};

export type ListItem = {
  id: string;
  name: string;
  amount: string | null;
  note: string | null;
  done: boolean;
  position: number;
  storeId: string | null;
};

type ItemRow = Omit<ListItem, "storeId"> & { store_id: string | null };
export const toItem = ({ store_id, ...rest }: ItemRow): ListItem => ({
  ...rest,
  storeId: store_id,
});

export type ListDetail = {
  id: string;
  name: string;
  kind: ListKind;
  visibility: Visibility;
  ownerName: string;
  isOwner: boolean;
  /** Owner, or an admin for a shared list (D11). */
  canTrash: boolean;
  pinned: boolean;
  color: ListColor | null;
  items: ListItem[];
};

// Every query runs as the signed-in member, so RLS decides what comes back.

/** Lists outside the trash that the member can see. */
export async function getLists(): Promise<ListSummary[]> {
  const member = await getCurrentMember();
  const supabase = await createClient();
  const [{ data, error }, { data: pins }] = await Promise.all([
    supabase
      .from("lists")
      .select("id, name, kind, visibility, color, owner_id, list_items(done)")
      .eq("household_id", member.householdId)
      .neq("kind", "shopping")
      .is("deleted_at", null)
      .order("name"),
    supabase.from("list_pins").select("list_id").eq("user_id", member.userId),
  ]);
  if (error) throw error;
  const pinned = new Set((pins ?? []).map((p) => p.list_id));

  return data.map((l) => ({
    id: l.id,
    name: l.name,
    kind: l.kind,
    visibility: l.visibility,
    color: l.color,
    isOwner: l.owner_id === member.userId,
    pinned: pinned.has(l.id),
    total: l.list_items.length,
    open: l.list_items.filter((i) => !i.done).length,
  }));
}

export async function getList(listId: string): Promise<ListDetail> {
  const member = await getCurrentMember();
  const supabase = await createClient();
  const [{ data: list }, { data: pin }] = await Promise.all([
    supabase
      .from("lists")
      .select(
        "id, name, kind, visibility, color, owner_id, deleted_at, owner:profiles!lists_owner_id_fkey(display_name), list_items(id, name, amount, note, done, position, store_id)",
      )
      .eq("id", listId)
      .maybeSingle(),
    supabase
      .from("list_pins")
      .select("list_id")
      .eq("user_id", member.userId)
      .eq("list_id", listId)
      .maybeSingle(),
  ]);
  // Missing, private to someone else, or in the trash: all look the same.
  if (!list || list.deleted_at) notFound();
  if (list.kind === "shopping") redirect("/shopping");

  const isOwner = list.owner_id === member.userId;
  const items = list.list_items
    .map(toItem)
    .sort((a, b) =>
      list.kind === "inventory"
        ? a.name.localeCompare(b.name, "en-CA", { sensitivity: "base" })
        : a.position - b.position,
    );

  return {
    id: list.id,
    name: list.name,
    kind: list.kind,
    visibility: list.visibility,
    color: list.color,
    ownerName: list.owner?.display_name ?? "Someone",
    isOwner,
    canTrash: isOwner || (list.visibility === "shared" && member.role === "admin"),
    pinned: Boolean(pin),
    items,
  };
}

export type TrashedList = {
  id: string;
  name: string;
  kind: ListKind;
  deletedAt: string;
  deletedByName: string | null;
  canManage: boolean;
};

export async function getTrashedLists(): Promise<TrashedList[]> {
  const member = await getCurrentMember();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("lists")
    .select(
      "id, name, kind, visibility, owner_id, deleted_at, deleted_by_profile:profiles!lists_deleted_by_fkey(display_name)",
    )
    .eq("household_id", member.householdId)
    .not("deleted_at", "is", null)
    .order("deleted_at", { ascending: false });
  if (error) throw error;
  return data.map((l) => ({
    id: l.id,
    name: l.name,
    kind: l.kind,
    deletedAt: l.deleted_at!,
    deletedByName: l.deleted_by_profile?.display_name ?? null,
    canManage:
      l.owner_id === member.userId || (l.visibility === "shared" && member.role === "admin"),
  }));
}

export type PinnedList = {
  id: string;
  name: string;
  kind: ListKind;
  visibility: Visibility;
  color: ListColor | null;
  /** Every open item, in list order. */
  items: string[];
  /** Show all items on Home (D78). */
  expanded: boolean;
};

/** The member's pinned lists for Home, with a few open items each. */
export async function getPinnedLists(): Promise<PinnedList[]> {
  const member = await getCurrentMember();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("list_pins")
    .select(
      "position, expanded, list:lists(id, name, kind, visibility, color, deleted_at, list_items(name, done, position))",
    )
    .eq("user_id", member.userId)
    .order("position")
    .order("created_at");
  if (error) throw error;

  return data.flatMap(({ list, expanded }) => {
    if (!list || list.deleted_at) return [];
    const open = list.list_items
      .filter((i) => !i.done)
      .sort((a, b) =>
        list.kind === "inventory" ? a.name.localeCompare(b.name) : a.position - b.position,
      );
    return [
      {
        id: list.id,
        name: list.name,
        kind: list.kind,
        visibility: list.visibility,
        color: list.color,
        items: open.map((i) => i.name),
        expanded,
      },
    ];
  });
}
