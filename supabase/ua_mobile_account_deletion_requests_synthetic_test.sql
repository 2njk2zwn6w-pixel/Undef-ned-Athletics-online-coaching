begin;
insert into auth.users(id,email,aud,role,created_at,updated_at) values ('10000000-a712-4d67-bc43-b75f754c9b91','ua-mobile-delete-a@example.invalid','authenticated','authenticated',now(),now()),('10000000-a712-4d67-bc43-b75f754c9b92','ua-mobile-delete-b@example.invalid','authenticated','authenticated',now(),now());
set local role authenticated;
select set_config('request.jwt.claim.sub','10000000-a712-4d67-bc43-b75f754c9b91',true);
insert into public.ua_account_deletion_requests(user_id) values ('10000000-a712-4d67-bc43-b75f754c9b91');
do $$ begin
 if (select count(*) from public.ua_account_deletion_requests) <> 1 then raise exception 'own request invisible'; end if;
 begin insert into public.ua_account_deletion_requests(user_id) values ('10000000-a712-4d67-bc43-b75f754c9b92'); raise exception 'cross user insert allowed'; exception when insufficient_privilege then null; end;
 begin update public.ua_account_deletion_requests set status='completed'; raise exception 'user status change allowed'; exception when insufficient_privilege then null; end;
 begin insert into public.ua_account_deletion_requests(user_id) values ('10000000-a712-4d67-bc43-b75f754c9b91'); raise exception 'duplicate pending request allowed'; exception when unique_violation then null; end;
end $$;
select set_config('request.jwt.claim.sub','10000000-a712-4d67-bc43-b75f754c9b92',true);
do $$ begin if (select count(*) from public.ua_account_deletion_requests) <> 0 then raise exception 'cross user read allowed'; end if; end $$;
reset role;
select 'RLS and duplicate guard passed' as result;
rollback;