-- PREVIEW DRAFT. Apply only to the verified separate Supabase staging project.
-- Explicit grants; never add default grants for all users/coaches.
begin;

create table if not exists public.ua_private_exercise_media_grants (
  user_id uuid not null references public.profiles(id) on delete cascade,
  guide_id text not null check (guide_id in ('push-up','chest-dips')),
  revoked_at timestamptz,
  expires_at timestamptz,
  primary key (user_id, guide_id)
);
alter table public.ua_private_exercise_media_grants enable row level security;
revoke all on table public.ua_private_exercise_media_grants from public, anon, authenticated;
grant select on table public.ua_private_exercise_media_grants to authenticated;

drop policy if exists ua_private_exercise_media_grants_select on public.ua_private_exercise_media_grants;
create policy ua_private_exercise_media_grants_select on public.ua_private_exercise_media_grants
  for select to authenticated using (
    user_id = (select auth.uid())
    and revoked_at is null and (expires_at is null or expires_at > now())
    and coalesce((select auth.jwt())->>'is_anonymous','false') <> 'true'
    and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.status = 'active' and p.role in ('coach','athlete')
    )
  );

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
  values ('ua-private-exercise-media','ua-private-exercise-media',false,10485760,array['video/mp4'])
  on conflict (id) do update set public=false,file_size_limit=10485760,allowed_mime_types=array['video/mp4'];

-- RESTRICTIVE prevents any existing broader authenticated Storage SELECT policy from widening
-- this bucket. The first predicate leaves every other bucket unchanged.
drop policy if exists ua_private_exercise_media_restrict on storage.objects;
create policy ua_private_exercise_media_restrict on storage.objects
  as restrictive for select to authenticated using (
    bucket_id <> 'ua-private-exercise-media' or (
      (select auth.uid()) is not null
      and exists (
        select 1 from public.ua_private_exercise_media_grants g
        where g.user_id = (select auth.uid())
        and (g.guide_id, storage.objects.name) in (('push-up','v1/push-up.mp4'),('chest-dips','v1/chest-dips.mp4'))
      )
    )
  );
drop policy if exists ua_private_exercise_media_anon_deny on storage.objects;
create policy ua_private_exercise_media_anon_deny on storage.objects
  as restrictive for select to anon using (bucket_id <> 'ua-private-exercise-media');
drop policy if exists ua_private_exercise_media_member_read on storage.objects;
create policy ua_private_exercise_media_member_read on storage.objects
  for select to authenticated using (bucket_id = 'ua-private-exercise-media');

-- Prevent generic client upload policies from reaching this bucket.
drop policy if exists ua_private_exercise_media_no_insert on storage.objects;
create policy ua_private_exercise_media_no_insert on storage.objects as restrictive for insert to public
  with check (bucket_id <> 'ua-private-exercise-media');
drop policy if exists ua_private_exercise_media_no_update on storage.objects;
create policy ua_private_exercise_media_no_update on storage.objects as restrictive for update to public
  using (bucket_id <> 'ua-private-exercise-media') with check (bucket_id <> 'ua-private-exercise-media');
drop policy if exists ua_private_exercise_media_no_delete on storage.objects;
create policy ua_private_exercise_media_no_delete on storage.objects as restrictive for delete to public
  using (bucket_id <> 'ua-private-exercise-media');

commit;
