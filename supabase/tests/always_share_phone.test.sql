-- always_share_phone: a new rider's number reaches co-riders without any switch, and still
-- nobody else.
begin;
set local search_path = public, extensions;
select plan(3);

insert into auth.users (id, email, raw_user_meta_data) values
  ('aaaaaaaa-0000-4000-8000-000000000001', 'host@ucsd.edu', '{"display_name":"Hana"}'),
  ('bbbbbbbb-0000-4000-8000-000000000002', 'new@ucsd.edu', '{"display_name":"Nia"}'),
  ('dddddddd-0000-4000-8000-000000000004', 'outsider@ucsd.edu', '{"display_name":"Otto"}');
-- Nia only adds a number, the way onboarding now does; share_phone is left to its default.
update public.profile_private set phone_e164 = '+18585550144' where user_id = 'bbbbbbbb-0000-4000-8000-000000000002';

select ok((select share_phone from public.profile_private where user_id = 'bbbbbbbb-0000-4000-8000-000000000002'),
  'new riders start with sharing on');

insert into public.rides (id, created_by, direction, depart_at) values
  ('d0000000-0000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000001', 'to_airport', now() + interval '1 day');
insert into public.ride_members (ride_id, user_id, role) values
  ('d0000000-0000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000001', 'host'),
  ('d0000000-0000-4000-8000-000000000001', 'bbbbbbbb-0000-4000-8000-000000000002', 'rider');

create function pg_temp.as_user(u uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true);
$$;
set local role authenticated;

select pg_temp.as_user('aaaaaaaa-0000-4000-8000-000000000001');
select is(public.get_rider_contact('d0000000-0000-4000-8000-000000000001', 'bbbbbbbb-0000-4000-8000-000000000002'),
  '+18585550144', 'allowed: the host reaches a new rider in the ride');

select pg_temp.as_user('dddddddd-0000-4000-8000-000000000004');
select throws_ok($$select public.get_rider_contact('d0000000-0000-4000-8000-000000000001', 'bbbbbbbb-0000-4000-8000-000000000002')$$,
  'P0001', 'NOT_ALLOWED', 'denied: someone outside the ride still can''t');
reset role;

select * from finish();
rollback;
