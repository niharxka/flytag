-- signup_platform: which platform a rider finished onboarding on (web, ios or android).
-- Why: marketing hands out a web link and, once the apps are in the stores, an app QR code.
-- signup_source only works on the web (app stores drop link tags), so this is what tells web
-- signups from app signups, per channel, in analytics.signups_by_source.
-- Private like the other acquisition answers (profile_private), written once at onboarding.
-- Spec: §14 success metrics (acquisition), §13.1 step 1.

create type public.signup_platform as enum ('web', 'ios', 'android');

alter table public.profile_private add column signup_platform public.signup_platform;

comment on column public.profile_private.signup_platform is
  'Platform the rider finished onboarding on. Null for riders who signed up before 2026-12-03.';

-- Owners write it at onboarding, like heard_from and signup_source.
grant update (signup_platform) on public.profile_private to authenticated;

-- Same view as before, plus the platform as a new last column (create or replace can only add
-- columns at the end). Older signups show '(unknown)'.
create or replace view analytics.signups_by_source as
select
  date_trunc('month', p.created_at at time zone 'America/Los_Angeles')::date as month,
  coalesce(pp.signup_source, '(untagged)') as signup_source,
  coalesce(pp.heard_from::text, '(no answer)') as heard_from,
  count(*) as signups,
  count(p.onboarded_at) as onboarded,
  coalesce(pp.signup_platform::text, '(unknown)') as signup_platform
from public.profiles p
join public.profile_private pp on pp.user_id = p.id
group by 1, 2, 3, 6
order by 1 desc, 4 desc;

comment on view analytics.signups_by_source is
  'Signups per month by tagged link (utm_source), onboarding answer and platform (web / ios / android). onboarded = finished onboarding.';
