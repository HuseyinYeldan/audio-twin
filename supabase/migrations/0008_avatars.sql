-- Store each user's Google profile picture URL on submissions so Closest
-- listeners can display it without N+1 auth lookups, plus a per-user toggle
-- (`hide_avatar`) so anyone can opt out of showing their photo at any time.

alter table public.submissions
  add column if not exists avatar_url text check (char_length(avatar_url) <= 2048),
  add column if not exists hide_avatar boolean not null default false;

-- Backfill existing submissions from auth.users Google OAuth metadata.
update public.submissions s
set avatar_url = coalesce(
  nullif(trim(u.raw_user_meta_data->>'avatar_url'), ''),
  nullif(trim(u.raw_user_meta_data->>'picture'), '')
)
from auth.users u
where s.user_id = u.id
  and s.avatar_url is null
  and coalesce(
    nullif(trim(u.raw_user_meta_data->>'avatar_url'), ''),
    nullif(trim(u.raw_user_meta_data->>'picture'), '')
  ) is not null;
