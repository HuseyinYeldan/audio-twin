-- Profile pictures on Closest cards arrived on 2026-12-03 (0008_avatars.sql),
-- and 0008/0009 filled in every existing submission's Google photo, shown by
-- default. People who signed up before then never agreed to show their face,
-- so their photo stays hidden until they turn it on themselves on /closest.
-- Submissions created after the cutoff saw the notice on the Closest page.

update public.submissions
set hide_avatar = true
where created_at < '2026-12-03 13:30:00+00'
  and hide_avatar = false;
