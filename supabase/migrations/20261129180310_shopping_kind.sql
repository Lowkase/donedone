-- The household shopping list is a list kind (D19). Added on its own because a
-- new enum value can't be used in the same transaction that adds it.
alter type public.list_kind add value if not exists 'shopping';
