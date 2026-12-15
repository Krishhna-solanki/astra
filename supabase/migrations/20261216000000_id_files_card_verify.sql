-- =============================================================================
-- Step 6A: private ID files (Supabase Storage) and public reporter-card checks.
-- Run after 20261215000000_init.sql (SQL Editor → paste → Run).
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. Card verification code. The QR on the card links to /verify/<code>.
--    Random, so nobody can list reporters by guessing card numbers.
-- ---------------------------------------------------------------------------
alter table public.profiles add column card_code text unique check (card_code ~ '^[a-f0-9]{20}$');

create or replace function public.set_card_code() returns trigger language plpgsql as $$
begin
  if new.card_no is not null and new.card_code is null then
    new.card_code := left(replace(gen_random_uuid()::text, '-', ''), 20);
  end if;
  return new;
end
$$;
create trigger profiles_card_code before insert or update of card_no on public.profiles
  for each row execute function public.set_card_code();
update public.profiles set card_code = left(replace(gen_random_uuid()::text, '-', ''), 20)
where card_no is not null and card_code is null;

-- Anyone (no login) can check a card by its QR code. Returns only what is printed on the card.
create or replace function public.verify_card(p_code text)
returns table (name text, district text, city text, card_no text, status text, valid_till timestamptz)
language sql stable security definer set search_path = public as $$
  select p.name, p.district, p.city, p.card_no,
    case when p.status = 'suspended' then 'suspended'
         when public.card_valid(p.id) then 'valid'
         else 'expired' end,
    s.valid_till
  from profiles p
  left join subscriptions s on s.user_id = p.id
  where p_code ~ '^[a-f0-9]{20}$' and p.card_code = p_code and p.card_no is not null and p.role = 'reporter'
$$;

-- ---------------------------------------------------------------------------
-- 2. Private bucket for ID documents and selfies: id-docs/<user id>/<file>.
--    Not public; files are opened only through short-lived signed links.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('id-docs', 'id-docs', false, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do nothing;

-- The reporter uploads into their own folder, only while the ID is not yet submitted/approved.
create policy "id files: owner uploads before review" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'id-docs'
    and (storage.foldername(name))[1] = auth.uid()::text
    and exists (select 1 from public.verifications v where v.user_id = auth.uid() and v.status in ('not_submitted', 'rejected'))
  );
-- The reporter and the people who verify IDs can open the files.
create policy "id files: owner and verifiers read" on storage.objects for select to authenticated
  using (bucket_id = 'id-docs' and ((storage.foldername(name))[1] = auth.uid()::text or public.has_permission('users.verify')));
-- Only verifiers delete (after the decision, for privacy).
create policy "id files: verifiers delete" on storage.objects for delete to authenticated
  using (bucket_id = 'id-docs' and public.has_permission('users.verify'));

-- Saved file paths must point into the reporter's own folder.
create or replace function public.check_id_paths() returns trigger language plpgsql as $$
begin
  if (new.doc_file_name like '%/%' and new.doc_file_name not like new.user_id::text || '/%')
     or (new.selfie_file_name like '%/%' and new.selfie_file_name not like new.user_id::text || '/%') then
    raise exception 'ASTRA:invalid_input';
  end if;
  return new;
end
$$;
create trigger verifications_paths before insert or update on public.verifications
  for each row execute function public.check_id_paths();

-- After approving/rejecting, a verifier can forget the ID files (the app deletes the stored files first).
create or replace function public.clear_id_files(p_user uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.has_permission('users.verify') or not public.can_manage(p_user) then perform fail('forbidden'); end if;
  if not exists (select 1 from verifications where user_id = p_user and status in ('approved', 'rejected')) then
    perform fail('wrong_status');
  end if;
  update verifications set doc_file_name = null, selfie_file_name = null where user_id = p_user;
  perform log_activity('verification.files_removed', 'user', p_user::text,
    jsonb_build_object('name', (select name from profiles where id = p_user)));
end
$$;

-- ---------------------------------------------------------------------------
-- Grants (Supabase grants EXECUTE to everyone by default — narrow it down).
-- ---------------------------------------------------------------------------
revoke execute on function public.set_card_code(), public.check_id_paths(),
  public.verify_card(text), public.clear_id_files(uuid) from public, anon, authenticated;
grant execute on function public.verify_card(text) to anon, authenticated;
grant execute on function public.clear_id_files(uuid) to authenticated;
