-- TwinFinder Plus ($2.99 one-time upgrade via Polar.sh):
-- * plus_entitlements: per-user entitlement synced from verified Polar webhooks
--   (order.paid / order.refunded) and checkout verification on redirect.
-- * submissions.plus_unlocked_at: denormalized copy so Closest lists can show
--   the Supporter badge without extra queries.
-- * webhook_events: idempotency log keyed by the webhook-id header.
-- * get_taste_rarity(): single indexed RPC returning live rarity stats across
--   all submissions for Taste Rarity Analytics.
-- * Performance indexes for closest_matches user lookups and music-overlap search.

alter table public.submissions
  add column if not exists plus_unlocked_at timestamptz;

create table if not exists public.plus_entitlements (
  user_id uuid primary key references auth.users (id) on delete cascade,
  provider text not null default 'polar',
  provider_order_id text,
  provider_customer_id text,
  amount_cents integer,
  currency text,
  unlocked_at timestamptz not null default now(),
  revoked_at timestamptz
);

create index if not exists plus_entitlements_order_id
  on public.plus_entitlements (provider_order_id)
  where provider_order_id is not null;

create table if not exists public.webhook_events (
  webhook_id text primary key,
  provider text not null,
  event_type text not null,
  received_at timestamptz not null default now()
);

-- Covering indexes for foreign keys flagged by Supabase Advisor + music-overlap search.
create index if not exists closest_matches_user_a on public.closest_matches (user_a);
create index if not exists closest_matches_user_b on public.closest_matches (user_b);

create index if not exists submissions_artist_a_lower
  on public.submissions (lower(trim(artist_a)))
  where artist_a is not null;

create index if not exists submissions_artist_b_lower
  on public.submissions (lower(trim(artist_b)))
  where artist_b is not null;

create index if not exists submissions_genre_lower
  on public.submissions (lower(trim(genre)))
  where genre is not null;

create index if not exists submissions_song_title_lower
  on public.submissions (lower(trim(song_title)))
  where song_title is not null;

create index if not exists submissions_closest_music_a
  on public.submissions (lower(trim(artist_a)))
  where closest_opt_in and status = 'searching' and artist_a is not null;

create index if not exists submissions_closest_music_b
  on public.submissions (lower(trim(artist_b)))
  where closest_opt_in and status = 'searching' and artist_b is not null;

create index if not exists submissions_closest_genre
  on public.submissions (lower(trim(genre)))
  where closest_opt_in and status = 'searching' and genre is not null;

create index if not exists submissions_closest_song
  on public.submissions (lower(trim(song_title)))
  where closest_opt_in and status = 'searching' and song_title is not null;

-- RLS enabled on all exposed tables; only service_role reads/writes.
alter table public.plus_entitlements enable row level security;
alter table public.webhook_events enable row level security;

create policy "read own plus entitlement" on public.plus_entitlements
  for select to authenticated using ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.plus_entitlements, public.webhook_events to service_role;

-- Live Taste Rarity Analytics: one fast indexed RPC per page view.
create or replace function public.get_taste_rarity(
  p_self_age smallint,
  p_self_sign text,
  p_artist_a text,
  p_artist_b text,
  p_genre text,
  p_song_title text,
  p_listening_age smallint,
  p_card_lang text
)
returns table (
  total_cards bigint,
  artist_a_count bigint,
  artist_b_count bigint,
  artist_bridge_count bigint,
  genre_count bigint,
  song_count bigint,
  listening_age_count bigint,
  looking_for_me_count bigint
)
language sql
stable
security invoker
set search_path = ''
as $$
  with norm as (
    select
      nullif(lower(trim(coalesce(p_artist_a, ''))), '') as a,
      nullif(lower(trim(coalesce(p_artist_b, ''))), '') as b,
      nullif(lower(trim(coalesce(p_genre, ''))), '') as g,
      nullif(lower(trim(coalesce(p_song_title, ''))), '') as s
  )
  select
    (select count(*) from public.submissions) as total_cards,
    coalesce((
      select count(*) from public.submissions sub, norm
      where norm.a is not null
        and (lower(trim(sub.artist_a)) = norm.a or lower(trim(sub.artist_b)) = norm.a)
    ), 0) as artist_a_count,
    coalesce((
      select count(*) from public.submissions sub, norm
      where norm.b is not null
        and (lower(trim(sub.artist_a)) = norm.b or lower(trim(sub.artist_b)) = norm.b)
    ), 0) as artist_b_count,
    coalesce((
      select count(*) from public.submissions sub, norm
      where norm.a is not null and norm.b is not null
        and (
          (lower(trim(sub.artist_a)) = norm.a and lower(trim(sub.artist_b)) = norm.b)
          or (lower(trim(sub.artist_a)) = norm.b and lower(trim(sub.artist_b)) = norm.a)
        )
    ), 0) as artist_bridge_count,
    coalesce((
      select count(*) from public.submissions sub, norm
      where norm.g is not null
        and sub.card_lang = coalesce(p_card_lang, 'en')
        and lower(trim(sub.genre)) = norm.g
    ), 0) as genre_count,
    coalesce((
      select count(*) from public.submissions sub, norm
      where norm.s is not null
        and lower(trim(sub.song_title)) = norm.s
    ), 0) as song_count,
    coalesce((
      select count(*) from public.submissions sub
      where p_listening_age is not null
        and sub.listening_age_decade = p_listening_age
    ), 0) as listening_age_count,
    coalesce((
      select count(*) from public.submissions sub
      where sub.status = 'searching'
        and sub.twin_age = p_self_age
        and sub.twin_sign = p_self_sign
    ), 0) as looking_for_me_count;
$$;

revoke all on function public.get_taste_rarity(smallint, text, text, text, text, text, smallint, text) from public, anon, authenticated;
grant execute on function public.get_taste_rarity(smallint, text, text, text, text, text, smallint, text) to service_role;

-- Indexed music-taste overlap candidate lookup for TwinFinder Plus.
create or replace function public.find_music_overlap_candidates(
  p_exclude_user_id uuid,
  p_artists text[],
  p_genre text,
  p_song_title text,
  p_card_lang text,
  p_limit integer default 200
)
returns setof public.submissions
language sql
stable
security invoker
set search_path = ''
as $$
  with norm as (
    select
      coalesce(array(
        select distinct lower(trim(x))
        from unnest(coalesce(p_artists, array[]::text[])) as x
        where trim(x) <> ''
      ), array[]::text[]) as artists,
      nullif(lower(trim(coalesce(p_genre, ''))), '') as g,
      nullif(lower(trim(coalesce(p_song_title, ''))), '') as s
  )
  select sub.*
  from public.submissions sub, norm
  where sub.closest_opt_in = true
    and sub.status = 'searching'
    and sub.self_age >= 18
    and sub.user_id <> p_exclude_user_id
    and (
      (cardinality(norm.artists) > 0 and (
        lower(trim(sub.artist_a)) = any(norm.artists)
        or lower(trim(sub.artist_b)) = any(norm.artists)
        or lower(trim(sub.song_artist)) = any(norm.artists)
      ))
      or (norm.g is not null and sub.card_lang = coalesce(p_card_lang, 'en') and lower(trim(sub.genre)) = norm.g)
      or (norm.s is not null and lower(trim(sub.song_title)) = norm.s)
    )
  order by sub.plus_unlocked_at desc nulls last, sub.created_at desc
  limit greatest(1, least(coalesce(p_limit, 200), 300));
$$;

revoke all on function public.find_music_overlap_candidates(uuid, text[], text, text, text, integer) from public, anon, authenticated;
grant execute on function public.find_music_overlap_candidates(uuid, text[], text, text, text, integer) to service_role;
