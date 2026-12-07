-- ShopEase: optional Supabase backend
-- Run this once in your Supabase project: Dashboard > SQL Editor > New query > paste > Run.
-- It is safe to run again; it only creates what is missing and refreshes the policies.
--
-- Tables
--   profiles                one row per shopper: details, cart, wishlist, saved addresses, preferences
--   orders                  orders placed at checkout
--   contact_messages        "Contact us" form submissions (write-only from the website)
--   newsletter_subscribers  newsletter sign-ups (write-only from the website)
--
-- Row level security: a signed-in shopper can only read and change their own rows.

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table if not exists public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  email         text,
  full_name     text not null default '',
  phone         text not null default '',
  dob           date,
  gender        text,
  bio           text not null default '',
  reward_points integer not null default 100,
  cart          jsonb not null default '[]'::jsonb,
  wishlist      jsonb not null default '[]'::jsonb,
  addresses     jsonb not null default '[]'::jsonb,
  prefs         jsonb not null default '{}'::jsonb,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table if not exists public.orders (
  id           uuid primary key default gen_random_uuid(),
  order_number text not null,
  user_id      uuid not null references auth.users (id) on delete cascade,
  placed_on    date not null default current_date,
  status       text not null default 'Processing'
               check (status in ('Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled', 'Returned')),
  payment      text not null,
  total        integer not null check (total >= 0),
  items        jsonb not null default '[]'::jsonb,
  address      text,
  eta          date,
  created_at   timestamptz not null default now(),
  unique (user_id, order_number)
);

create index if not exists orders_user_created_idx on public.orders (user_id, created_at desc);

create table if not exists public.contact_messages (
  id         bigint generated always as identity primary key,
  ticket     text not null,
  user_id    uuid default auth.uid() references auth.users (id) on delete set null,
  name       text not null,
  email      text not null,
  phone      text,
  order_ref  text,
  topic      text not null,
  message    text not null check (char_length(message) between 20 and 1000),
  created_at timestamptz not null default now()
);

create table if not exists public.newsletter_subscribers (
  email      text primary key check (email = lower(email)),
  created_at timestamptz not null default now()
);

-- Set by the newsletter-confirm Edge Function when the confirmation mail goes out.
-- Added with "if not exists" so a database created before this column can run the file again.
alter table public.newsletter_subscribers add column if not exists confirmation_sent_at timestamptz;

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.orders enable row level security;
alter table public.contact_messages enable row level security;
alter table public.newsletter_subscribers enable row level security;

drop policy if exists "Shoppers read their own profile" on public.profiles;
create policy "Shoppers read their own profile" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);

drop policy if exists "Shoppers create their own profile" on public.profiles;
create policy "Shoppers create their own profile" on public.profiles
  for insert to authenticated with check ((select auth.uid()) = id);

drop policy if exists "Shoppers update their own profile" on public.profiles;
create policy "Shoppers update their own profile" on public.profiles
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

drop policy if exists "Shoppers read their own orders" on public.orders;
create policy "Shoppers read their own orders" on public.orders
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Shoppers place their own orders" on public.orders;
create policy "Shoppers place their own orders" on public.orders
  for insert to authenticated with check ((select auth.uid()) = user_id and status = 'Processing');

drop policy if exists "Anyone can send a message" on public.contact_messages;
create policy "Anyone can send a message" on public.contact_messages
  for insert to anon, authenticated with check (user_id is null or user_id = (select auth.uid()));

drop policy if exists "Anyone can subscribe" on public.newsletter_subscribers;
create policy "Anyone can subscribe" on public.newsletter_subscribers
  for insert to anon, authenticated with check (true);

-- Column privileges: shoppers can edit their details, cart, wishlist, addresses
-- and preferences, but not their email, reward points or sign-up date.
revoke all on public.profiles, public.orders from anon;
revoke insert, update on public.profiles from authenticated;
grant select on public.profiles to authenticated;
grant insert (id, email, full_name, phone) on public.profiles to authenticated;
grant update (full_name, phone, dob, gender, bio, cart, wishlist, addresses, prefs, updated_at) on public.profiles to authenticated;

revoke update, delete on public.orders from authenticated;
grant select, insert on public.orders to authenticated;

revoke select, update, delete on public.contact_messages from anon, authenticated;
grant insert on public.contact_messages to anon, authenticated;

revoke select, update, delete on public.newsletter_subscribers from anon, authenticated;
grant insert on public.newsletter_subscribers to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Create a profile automatically for every new sign-up
-- ---------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name, phone, prefs)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.raw_user_meta_data ->> 'phone', ''),
    jsonb_build_object('offers', coalesce((new.raw_user_meta_data ->> 'offers')::boolean, true))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- "Delete account" in Settings: removes the signed-in shopper and, through
-- the foreign keys above, their profile and orders.
-- ---------------------------------------------------------------------------

create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Not signed in';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
