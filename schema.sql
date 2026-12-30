create table public.libraries (
  user_id uuid primary key references auth.users on delete cascade,
  data jsonb not null
);
alter table public.libraries enable row level security;
create policy "own library" on public.libraries for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
