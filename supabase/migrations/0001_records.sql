-- One row per saved item. The browser decides what is in `data` and checks it when reading.
create table public.records (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  collection text not null
    check (collection in ('workspaces', 'notes', 'exercises', 'experiments', 'progress')),
  id text not null check (char_length(id) between 1 and 80),
  version text not null check (char_length(version) <= 200),
  data jsonb not null check (pg_column_size(data) <= 1000000),
  stored_at timestamptz not null default now(),
  primary key (user_id, collection, id)
);

-- Without a policy nothing is allowed. Every policy is limited to the signed-in owner.
alter table public.records enable row level security;
alter table public.records force row level security;

create policy "Read own records" on public.records
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Add own records" on public.records
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Change own records" on public.records
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Delete own records" on public.records
  for delete to authenticated using ((select auth.uid()) = user_id);

revoke all on public.records from anon;
grant select, insert, update, delete on public.records to authenticated;

-- Keeps one account from filling the database.
create function public.limit_records() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.records where user_id = new.user_id) >= 25000 then
    raise exception 'The account is full.';
  end if;
  return new;
end;
$$;
revoke execute on function public.limit_records() from public, anon, authenticated;
create trigger limit_records before insert on public.records
  for each row execute function public.limit_records();

-- Deletes the account of the caller. The records go with it through the foreign key.
create function public.delete_account() returns void
language sql security definer set search_path = '' as $$
  delete from auth.users where id = (select auth.uid());
$$;
revoke execute on function public.delete_account() from public, anon;
grant execute on function public.delete_account() to authenticated;
