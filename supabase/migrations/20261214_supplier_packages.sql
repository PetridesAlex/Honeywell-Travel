-- Top Kinisis package snapshots.
-- Do not apply this to production until it has been reviewed.
-- The public site keeps using the static catalogue until this table exists
-- and a sync has written rows into it.

create table if not exists public.supplier_packages (
  id uuid primary key default gen_random_uuid(),
  supplier text not null default 'topkinisis',
  external_id integer not null,
  legacy_id integer not null,
  title text not null,
  destination text,
  category text,
  price numeric,
  duration text,
  description text,
  long_description text,
  image text,
  featured boolean not null default false,
  sort_order integer,
  package_type text,
  hidden boolean not null default false,
  published boolean not null default true,
  package jsonb not null default '{}'::jsonb,
  source_updated_at timestamptz,
  source_revision integer,
  content_hash text,
  listing_hash text,
  last_synced_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (supplier, external_id),
  unique (legacy_id)
);

create index if not exists idx_supplier_packages_published
  on public.supplier_packages (supplier, published, hidden);

create index if not exists idx_supplier_packages_source_updated
  on public.supplier_packages (source_updated_at desc);

alter table public.supplier_packages enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where tablename = 'supplier_packages'
      and policyname = 'Public can read published supplier packages'
  ) then
    create policy "Public can read published supplier packages"
      on public.supplier_packages
      for select
      to anon, authenticated
      using (published = true and hidden = false);
  end if;
end $$;

-- Hidden rows stay invisible to the browser. The catalogue uses this list
-- so a package Top Kinisis removed does not fall back to the static copy.
create or replace function public.supplier_package_suppressed_ids()
returns table (legacy_id integer)
language sql
stable
security definer
set search_path = public
as $$
  select sp.legacy_id
  from public.supplier_packages sp
  where sp.supplier = 'topkinisis'
    and (sp.hidden = true or sp.published = false);
$$;

revoke all on function public.supplier_package_suppressed_ids() from public;
grant execute on function public.supplier_package_suppressed_ids() to anon, authenticated;

-- The public website reads with the anon key. Without this grant it
-- keeps showing the old static catalogue.
grant select on public.supplier_packages to anon, authenticated;

notify pgrst, 'reload schema';
