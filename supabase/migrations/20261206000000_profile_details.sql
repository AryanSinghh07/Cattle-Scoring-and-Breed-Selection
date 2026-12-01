-- Gopalan AI: more profile details (#100)
--
-- An optional unique username, and an optional address (village/town,
-- district, state, PIN code) that helps the team give advice for the area.
-- Sign-in stays by email.
--
-- Run once after 20261205000000_ticket_photos.sql:
-- SQL Editor -> New query -> paste -> Run.

alter table public.profiles
  add column username text check (username ~ '^[a-z0-9_]{3,30}$'),
  add column village  text check (char_length(btrim(village)) between 1 and 80),
  add column district text check (char_length(btrim(district)) between 1 and 80),
  add column state    text check (state in (
    -- 28 states
    'andhra_pradesh', 'arunachal_pradesh', 'assam', 'bihar', 'chhattisgarh', 'goa', 'gujarat',
    'haryana', 'himachal_pradesh', 'jharkhand', 'karnataka', 'kerala', 'madhya_pradesh',
    'maharashtra', 'manipur', 'meghalaya', 'mizoram', 'nagaland', 'odisha', 'punjab',
    'rajasthan', 'sikkim', 'tamil_nadu', 'telangana', 'tripura', 'uttar_pradesh',
    'uttarakhand', 'west_bengal',
    -- 8 union territories
    'andaman_nicobar', 'chandigarh', 'dadra_nagar_haveli_daman_diu', 'delhi',
    'jammu_kashmir', 'ladakh', 'lakshadweep', 'puducherry'
  )),
  add column pin_code text check (pin_code ~ '^[1-9][0-9]{5}$');

comment on column public.profiles.username is 'Optional, unique, lower-case letters, digits and _. Not used for sign-in.';

create unique index profiles_username_key on public.profiles (username);

-- Users may edit these columns of their own row (the row rule is unchanged).
grant update (username, village, district, state, pin_code) on public.profiles to authenticated;
