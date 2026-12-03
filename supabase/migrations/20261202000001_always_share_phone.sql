-- always_share_phone: every rider's number is visible to the people in an active ride with them.
-- Why: phone is now required at onboarding, and posting a ride says "your number is shared with
-- riders who join". A per-rider opt-out made that promise false. The column stays (not dropped)
-- so the choice can come back without a data migration; the app no longer offers the switch.
-- Who can see a number is unchanged: get_rider_contact still requires both people to be active
-- members of the same ride.
-- Spec: §9.3 onboarding, §9.5 post a ride.

-- 1. Riders who had the switch off are switched on.
update public.profile_private set share_phone = true where not share_phone;

-- 2. New rows start on.
alter table public.profile_private alter column share_phone set default true;

comment on column public.profile_private.share_phone is
  'Always true since 2026-12-02 (the app shares with co-riders by default). Kept so an opt-out can return.';
