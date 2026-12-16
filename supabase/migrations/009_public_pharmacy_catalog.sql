-- Patient facing pharmacy search. Listings are private until a pharmacy opts in.
alter table public.organizations
  add column if not exists public_contact_phone text,
  add column if not exists public_address text,
  add column if not exists public_city text;

alter table public.medicines
  add column if not exists public_listing boolean not null default false;

-- Profiles expose non-sensitive details, but a user must never promote their own account role.
revoke update on public.profiles from public, anon, authenticated;
grant update (full_name, phone) on public.profiles to authenticated;

comment on column public.organizations.public_contact_phone is 'Phone number intentionally published for public pharmacy enquiries.';
comment on column public.organizations.public_address is 'Address intentionally published for patients finding this pharmacy.';
comment on column public.organizations.public_city is 'City or locality intentionally published for pharmacy search.';
comment on column public.medicines.public_listing is 'Explicit pharmacy opt-in for the limited public medicine directory.';

create or replace function public.search_public_pharmacy_catalog(search_term text default null)
returns table (
  medicine_id uuid,
  medicine_name text,
  strength text,
  dosage_form text,
  quantity integer,
  unit_price numeric,
  pharmacy_name text,
  contact_phone text,
  address text,
  city text
)
language sql
stable
security definer
set search_path = ''
as $$
  select m.id, m.name, m.strength, m.dosage_form, m.quantity, m.unit_price,
         o.name, o.public_contact_phone, o.public_address, o.public_city
  from public.medicines m
  join public.organizations o on o.id = m.organization_id
  where m.active
    and m.public_listing
    and m.quantity > 0
    and lower(o.type) = 'pharmacy'
    and lower(o.verification_status) = 'verified'
    and (
      nullif(btrim(search_term), '') is null
      or m.name ilike '%' || left(btrim(search_term), 100) || '%'
      or coalesce(m.strength, '') ilike '%' || left(btrim(search_term), 100) || '%'
      or coalesce(o.name, '') ilike '%' || left(btrim(search_term), 100) || '%'
      or coalesce(o.public_city, '') ilike '%' || left(btrim(search_term), 100) || '%'
    )
  order by m.name, o.name
  limit 200;
$$;

revoke all on function public.search_public_pharmacy_catalog(text) from public;
grant execute on function public.search_public_pharmacy_catalog(text) to anon, authenticated;

create or replace function public.get_my_pharmacy_accounts()
returns table (
  organization_id uuid,
  organization_name text,
  contact_phone text,
  address text,
  city text
)
language sql
stable
security definer
set search_path = ''
as $$
  select o.id, o.name, o.public_contact_phone, o.public_address, o.public_city
  from public.organizations o
  join public.organization_memberships om on om.organization_id = o.id
  where om.user_id = auth.uid()
    and om.active
    and lower(o.type) = 'pharmacy'
    and (public.current_role() in ('pharmacist', 'pharmacy', 'admin'))
  order by o.name;
$$;

create or replace function public.get_my_pharmacy_medicines(target_organization uuid)
returns table (
  medicine_id uuid,
  medicine_name text,
  strength text,
  dosage_form text,
  quantity integer,
  unit_price numeric,
  active boolean,
  public_listing boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if public.current_role() not in ('pharmacist', 'pharmacy', 'admin')
     or (public.current_role() <> 'admin' and not public.is_org_member(target_organization)) then
    raise exception 'Not authorized to view this pharmacy inventory' using errcode = '42501';
  end if;
  return query
    select m.id, m.name, m.strength, m.dosage_form, m.quantity, m.unit_price, m.active, m.public_listing
    from public.medicines m
    where m.organization_id = target_organization
    order by m.name;
end;
$$;

create or replace function public.save_pharmacy_public_contact(
  target_organization uuid,
  contact_phone text,
  address text,
  city text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if public.current_role() not in ('pharmacist', 'pharmacy', 'admin')
     or (public.current_role() <> 'admin' and not public.is_org_member(target_organization)) then
    raise exception 'Not authorized to edit this pharmacy profile' using errcode = '42501';
  end if;
  update public.organizations
    set public_contact_phone = nullif(left(btrim(contact_phone), 40), ''),
        public_address = nullif(left(btrim(address), 240), ''),
        public_city = nullif(left(btrim(city), 100), '')
    where id = target_organization and lower(type) = 'pharmacy';
  if not found then
    raise exception 'Pharmacy account not found' using errcode = '22023';
  end if;
end;
$$;

create or replace function public.save_pharmacy_medicine(
  target_organization uuid,
  target_medicine uuid,
  medicine_name text,
  medicine_strength text,
  medicine_form text,
  available_quantity integer,
  price numeric,
  publish_listing boolean
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare saved_id uuid;
begin
  if public.current_role() not in ('pharmacist', 'pharmacy', 'admin')
     or (public.current_role() <> 'admin' and not public.is_org_member(target_organization)) then
    raise exception 'Not authorized to edit this pharmacy inventory' using errcode = '42501';
  end if;
  if not exists (select 1 from public.organizations o where o.id = target_organization and lower(o.type) = 'pharmacy') then
    raise exception 'Pharmacy account not found' using errcode = '22023';
  end if;
  if nullif(btrim(medicine_name), '') is null or available_quantity < 0 or price < 0 then
    raise exception 'Medicine name, stock, or price is invalid' using errcode = '22023';
  end if;
  if target_medicine is null then
    insert into public.medicines (organization_id, name, strength, dosage_form, quantity, unit_price, active, public_listing)
    values (target_organization, left(btrim(medicine_name), 160), nullif(left(btrim(medicine_strength), 80), ''),
      nullif(left(btrim(medicine_form), 80), ''), available_quantity, price, true, publish_listing)
    returning id into saved_id;
  else
    update public.medicines m
      set name = left(btrim(medicine_name), 160),
          strength = nullif(left(btrim(medicine_strength), 80), ''),
          dosage_form = nullif(left(btrim(medicine_form), 80), ''),
          quantity = available_quantity,
          unit_price = price,
          active = true,
          public_listing = publish_listing
      where m.id = target_medicine and m.organization_id = target_organization
      returning m.id into saved_id;
    if saved_id is null then
      raise exception 'Medicine listing was not found in this pharmacy' using errcode = '22023';
    end if;
  end if;
  return saved_id;
end;
$$;

revoke all on function public.get_my_pharmacy_accounts() from public;
revoke all on function public.get_my_pharmacy_medicines(uuid) from public;
revoke all on function public.save_pharmacy_public_contact(uuid, text, text, text) from public;
revoke all on function public.save_pharmacy_medicine(uuid, uuid, text, text, text, integer, numeric, boolean) from public;
grant execute on function public.get_my_pharmacy_accounts() to authenticated;
grant execute on function public.get_my_pharmacy_medicines(uuid) to authenticated;
grant execute on function public.save_pharmacy_public_contact(uuid, text, text, text) to authenticated;
grant execute on function public.save_pharmacy_medicine(uuid, uuid, text, text, text, integer, numeric, boolean) to authenticated;
