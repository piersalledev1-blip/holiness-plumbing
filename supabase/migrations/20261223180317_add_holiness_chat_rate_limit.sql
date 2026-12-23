create schema if not exists private;

create table if not exists private.holiness_chat_rate_limits (
  client_hash text primary key,
  window_started_at timestamptz not null default now(),
  request_count integer not null default 0,
  updated_at timestamptz not null default now()
);

alter table private.holiness_chat_rate_limits enable row level security;
revoke all on schema private from public, anon, authenticated;
revoke all on table private.holiness_chat_rate_limits from public, anon, authenticated;
grant usage on schema private to service_role;
grant select, insert, update, delete on table private.holiness_chat_rate_limits to service_role;

create or replace function public.consume_holiness_chat_limit(p_client_hash text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_count integer;
begin
  if p_client_hash is null or length(p_client_hash) <> 64 then
    return false;
  end if;

  insert into private.holiness_chat_rate_limits as limits
    (client_hash, window_started_at, request_count, updated_at)
  values
    (p_client_hash, now(), 1, now())
  on conflict (client_hash) do update
    set window_started_at = case
          when limits.window_started_at < now() - interval '1 minute' then now()
          else limits.window_started_at
        end,
        request_count = case
          when limits.window_started_at < now() - interval '1 minute' then 1
          else limits.request_count + 1
        end,
        updated_at = now()
  returning request_count into current_count;

  delete from private.holiness_chat_rate_limits
  where updated_at < now() - interval '2 days';

  return current_count <= 8;
end;
$$;

revoke all on function public.consume_holiness_chat_limit(text) from public, anon, authenticated;
grant execute on function public.consume_holiness_chat_limit(text) to service_role;
