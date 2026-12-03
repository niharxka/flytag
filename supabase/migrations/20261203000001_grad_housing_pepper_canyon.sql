-- colleges: rename "Graduate student" to "Grad Housing" and add "Pepper Canyon".
-- Why: the list answers "where do you live", and grad students live in grad housing; Pepper
-- Canyon is campus housing that belongs to no college, so its residents had no row to pick.
-- Spec: §6.2 table 1 (colleges), §9.3 onboarding.
-- Riders who picked "Graduate student" keep their choice: profiles point at the row's id, and
-- only its name changes, so they now show as "Grad Housing" everywhere.

-- 1. Move Grad Housing to the end first: `sort` is unique, and Pepper Canyon takes its place.
update public.colleges
set name = 'Grad Housing', sort = 10
where name = 'Graduate student';

-- 2. Pepper Canyon goes after the eight colleges, before Grad Housing.
insert into public.colleges (name, sort) values ('Pepper Canyon', 9);

comment on column public.colleges.sort is
  'Order in the home picker: the colleges in founding order, then Pepper Canyon, then Grad Housing.';
