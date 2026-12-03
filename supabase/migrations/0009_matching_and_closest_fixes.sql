-- Production matching, Closest ranking, and avatar reliability fixes:
-- 1. find_closest_candidates(): computes exact closeness (Haversine distance,
--    age gap, sign, join date) across ALL opted-in adult candidates in the age
--    band instead of arbitrarily truncating at 500 unordered rows.
-- 2. find_music_overlap_candidates(): rewrites the OR-over-CTE query into
--    indexed UNION branches + adds submissions_closest_song_artist so Postgres
--    uses partial functional indexes instead of scanning every submission.
-- 3. Covering indexes for foreign keys on reports & feedback (fast user delete).
-- 4. BEFORE INSERT trigger + backfill so every submission inherits Google
--    avatar_url even from stale/skew-protected client sessions.
-- 5. Release any orphaned `status = 'matched'` submissions with no active match.

create index if not exists submissions_closest_song_artist
  on public.submissions (lower(trim(song_artist)))
  where closest_opt_in and status = 'searching' and song_artist is not null;

create index if not exists feedback_user_id_idx on public.feedback (user_id);
create index if not exists reports_match_id_idx on public.reports (match_id) where match_id is not null;
create index if not exists reports_closest_match_id_idx on public.reports (closest_match_id) where closest_match_id is not null;
create index if not exists reports_reporter_id_idx on public.reports (reporter_id);

-- Ranked closest-listener lookup matching src/lib/closest.ts closeness() exactly.
create or replace function public.find_closest_candidates(
  p_exclude_user_id uuid,
  p_min_age smallint,
  p_max_age smallint,
  p_card_age smallint,
  p_card_sign text,
  p_card_lat double precision,
  p_card_lng double precision,
  p_card_join_year smallint,
  p_card_join_month smallint,
  p_limit integer default 150
)
returns setof public.submissions
language sql
stable
security invoker
set search_path = ''
as $$
  with scored as (
    select
      sub.id,
      sub.plus_unlocked_at,
      sub.created_at,
      round((
        (
          35.0 * (
            case
              when dist.km <= 25.0 then 1.0
              when dist.km <= 100.0 then 0.8
              when dist.km <= 300.0 then 0.6
              when dist.km <= 1000.0 then 0.4
              when dist.km <= 3000.0 then 0.2
              else 0.0
            end
          )
          + 30.0 * greatest(0.0, 1.0 - abs(sub.self_age - p_card_age)::double precision / 4.0)
          + 25.0 * (case when sub.self_sign = p_card_sign then 1.0 else 0.0 end)
          + (
            case
              when sub.self_join_year is not null and p_card_join_year is not null then
                10.0 * (
                  case
                    when sub.self_join_year = p_card_join_year then
                      case
                        when sub.self_join_month is not null and sub.self_join_month = p_card_join_month then 1.0
                        else 0.5
                      end
                    else 0.0
                  end
                )
              else 0.0
            end
          )
        ) / (case when sub.self_join_year is not null and p_card_join_year is not null then 100.0 else 90.0 end)
      ) * 100.0) as closeness_score
    from public.submissions sub
    cross join lateral (
      select
        2.0 * 6371.0 * asin(
          least(
            1.0,
            sqrt(
              greatest(
                0.0,
                power(sin(radians(p_card_lat - sub.self_lat) / 2.0), 2)
                + cos(radians(sub.self_lat))
                  * cos(radians(p_card_lat))
                  * power(sin(radians(p_card_lng - sub.self_lng) / 2.0), 2)
              )
            )
          )
        ) as km
    ) dist
    where sub.closest_opt_in = true
      and sub.status = 'searching'
      and sub.self_age >= p_min_age
      and sub.self_age <= p_max_age
      and sub.user_id <> p_exclude_user_id
  ),
  ranked as (
    select id, closeness_score
    from scored
    where closeness_score >= 20
    order by closeness_score desc, plus_unlocked_at desc nulls last, created_at desc
    limit greatest(1, least(coalesce(p_limit, 150), 300))
  )
  select sub.*
  from public.submissions sub
  join ranked r on r.id = sub.id
  order by r.closeness_score desc, sub.plus_unlocked_at desc nulls last, sub.created_at desc;
$$;

revoke all on function public.find_closest_candidates(uuid, smallint, smallint, smallint, text, double precision, double precision, smallint, smallint, integer) from public, anon, authenticated;
grant execute on function public.find_closest_candidates(uuid, smallint, smallint, smallint, text, double precision, double precision, smallint, smallint, integer) to service_role;

-- Indexed UNION rewrite of find_music_overlap_candidates so Postgres uses partial functional indexes.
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
  with norm_artists as (
    select distinct lower(trim(x)) as a
    from unnest(coalesce(p_artists, array[]::text[])) as x
    where trim(x) <> ''
  ),
  matched_ids as (
    (
      select sub.id
      from public.submissions sub
      where sub.closest_opt_in = true
        and sub.status = 'searching'
        and sub.self_age >= 18
        and sub.user_id <> p_exclude_user_id
        and sub.artist_a is not null
        and lower(trim(sub.artist_a)) in (select a from norm_artists)
      limit 250
    )
    union
    (
      select sub.id
      from public.submissions sub
      where sub.closest_opt_in = true
        and sub.status = 'searching'
        and sub.self_age >= 18
        and sub.user_id <> p_exclude_user_id
        and sub.artist_b is not null
        and lower(trim(sub.artist_b)) in (select a from norm_artists)
      limit 250
    )
    union
    (
      select sub.id
      from public.submissions sub
      where sub.closest_opt_in = true
        and sub.status = 'searching'
        and sub.self_age >= 18
        and sub.user_id <> p_exclude_user_id
        and sub.song_artist is not null
        and lower(trim(sub.song_artist)) in (select a from norm_artists)
      limit 250
    )
    union
    (
      select sub.id
      from public.submissions sub
      where nullif(lower(trim(coalesce(p_genre, ''))), '') is not null
        and sub.closest_opt_in = true
        and sub.status = 'searching'
        and sub.self_age >= 18
        and sub.user_id <> p_exclude_user_id
        and sub.genre is not null
        and sub.card_lang = coalesce(p_card_lang, 'en')
        and lower(trim(sub.genre)) = lower(trim(p_genre))
      limit 250
    )
    union
    (
      select sub.id
      from public.submissions sub
      where nullif(lower(trim(coalesce(p_song_title, ''))), '') is not null
        and sub.closest_opt_in = true
        and sub.status = 'searching'
        and sub.self_age >= 18
        and sub.user_id <> p_exclude_user_id
        and sub.song_title is not null
        and lower(trim(sub.song_title)) = lower(trim(p_song_title))
      limit 250
    )
  )
  select sub.*
  from public.submissions sub
  join matched_ids m on m.id = sub.id
  order by sub.plus_unlocked_at desc nulls last, sub.created_at desc
  limit greatest(1, least(coalesce(p_limit, 200), 300));
$$;

revoke all on function public.find_music_overlap_candidates(uuid, text[], text, text, text, integer) from public, anon, authenticated;
grant execute on function public.find_music_overlap_candidates(uuid, text[], text, text, text, integer) to service_role;

-- Populate Google avatar_url automatically on insert if missing (e.g. stale client bundle).
create or replace function public.fill_submission_avatar()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_url text;
begin
  if new.avatar_url is null then
    select coalesce(
      nullif(trim(u.raw_user_meta_data->>'avatar_url'), ''),
      nullif(trim(u.raw_user_meta_data->>'picture'), '')
    )
    into v_url
    from auth.users u
    where u.id = new.user_id;

    if v_url is not null and left(v_url, 8) = 'https://' and char_length(v_url) <= 2048 then
      new.avatar_url := v_url;
    end if;
  end if;
  return new;
end;
$$;

create or replace trigger trg_fill_submission_avatar
  before insert on public.submissions
  for each row
  execute function public.fill_submission_avatar();

-- Backfill any remaining submissions whose Google avatar was missed during deploy skew.
update public.submissions s
set avatar_url = coalesce(
  nullif(trim(u.raw_user_meta_data->>'avatar_url'), ''),
  nullif(trim(u.raw_user_meta_data->>'picture'), '')
)
from auth.users u
where s.user_id = u.id
  and s.avatar_url is null
  and left(coalesce(
    nullif(trim(u.raw_user_meta_data->>'avatar_url'), ''),
    nullif(trim(u.raw_user_meta_data->>'picture'), ''),
    ''
  ), 8) = 'https://'
  and char_length(coalesce(
    nullif(trim(u.raw_user_meta_data->>'avatar_url'), ''),
    nullif(trim(u.raw_user_meta_data->>'picture'), ''),
    ''
  )) <= 2048;

-- Release any orphaned `status = 'matched'` submissions with no active pending/revealed match.
update public.submissions s
set status = 'searching', updated_at = now()
where s.status = 'matched'
  and not exists (
    select 1
    from public.matches m
    where (m.sub_a = s.id or m.sub_b = s.id)
      and m.status in ('pending', 'revealed')
  );
