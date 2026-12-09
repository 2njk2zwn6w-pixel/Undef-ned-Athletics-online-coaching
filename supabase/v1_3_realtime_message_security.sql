-- Keep Realtime notifications scoped by the existing messages RLS policies.
-- Only test/staging should receive this migration until end-to-end validation.
alter publication supabase_realtime add table public.messages;

-- Receivers may mark their own incoming messages as read.
-- They may not edit the sender, message body, participants or timestamps.
create or replace function public.enforce_message_read_only_update()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if auth.uid() is null or auth.uid() <> old.receiver_id then
    raise exception 'Bu mesajı güncelleme yetkiniz yok.';
  end if;
  if new.id is distinct from old.id
     or new.sender_id is distinct from old.sender_id
     or new.receiver_id is distinct from old.receiver_id
     or new.body is distinct from old.body
     or new.created_at is distinct from old.created_at then
    raise exception 'Mesaj içerikleri ve gönderen bilgileri değiştirilemez.';
  end if;
  if old.read_at is not null and new.read_at is distinct from old.read_at then
    raise exception 'Okunmuş mesajlar yeniden düzenlenemez.';
  end if;
  return new;
end;
$$;
revoke all on function public.enforce_message_read_only_update() from public, anon, authenticated;
drop trigger if exists trg_message_read_only_update on public.messages;
create trigger trg_message_read_only_update before update on public.messages
for each row execute function public.enforce_message_read_only_update();

-- This function is an event-trigger helper, not an API method.
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
