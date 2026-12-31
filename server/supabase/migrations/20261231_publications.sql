begin;
create table if not exists public."Publication" (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('news','events')),
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null,
  summary text not null,
  body text not null,
  "coverKey" text not null,
  "coverAlt" text not null,
  status text not null default 'draft' check (status in ('draft','published')),
  "publishAt" timestamptz not null,
  "startsAt" timestamptz,
  "endsAt" timestamptz,
  "timeZone" text,
  venue text,
  "onlineUrl" text,
  "registrationUrl" text,
  "updatedAt" timestamptz not null default now(),
  unique (kind, slug),
  check ("endsAt" is null or "endsAt" > "startsAt"),
  check (kind <> 'events' or ("startsAt" is not null and "timeZone" is not null
    and coalesce(nullif(venue,''),nullif("onlineUrl",'')) is not null))
);
create index if not exists publication_schedule on public."Publication" (kind, status, "publishAt" desc);
alter table public."Publication" enable row level security;
revoke all on public."Publication" from public, anon, authenticated;
grant select, insert, update, delete on public."Publication" to service_role;
commit;
