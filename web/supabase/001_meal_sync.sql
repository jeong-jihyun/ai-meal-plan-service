-- 끼니맵(PRJ-0148): 로그인한 사람의 저장. 공용 DB(noshow-zero)를 함께 쓰므로 이름은 모두 meal_로 시작한다.
-- 동의(basic)한 사람만 저장할 수 있고, 건강 정보(key = 'health')는 따로 동의(health)한 사람만 저장된다. 화면이 아니라 여기서 막는다.
create table public.meal_consents (
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null check (kind in ('basic', 'health')),
  version text not null check (char_length(version) <= 20),
  agreed_at timestamptz not null default now(),
  primary key (owner, kind)
);
create table public.meal_data (
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  key text not null check (key ~ '^(health|taste|view|picks|kcal|shop|foods|sets|favs|searches|log:[0-9]{4}-[0-9]{2})$'),
  data jsonb not null check (octet_length(data::text) <= 200000),
  rev integer not null default 1,
  updated_at timestamptz not null default now(),
  primary key (owner, key)
);
comment on table public.meal_data is '끼니맵(PRJ-0148) 로그인한 사람의 기록. health는 따로 동의한 사람만';
alter table public.meal_consents enable row level security;
alter table public.meal_data enable row level security;
revoke all on public.meal_consents, public.meal_data from anon, authenticated;
grant select, insert, delete on public.meal_consents to authenticated;
grant select, insert, update, delete on public.meal_data to authenticated;

create function public.meal_agreed(p_key text) returns boolean language sql stable security invoker set search_path = '' as $$
  select exists (select 1 from public.meal_consents where owner = (select auth.uid()) and kind = 'basic')
    and (p_key <> 'health' or exists (select 1 from public.meal_consents where owner = (select auth.uid()) and kind = 'health'))
$$;
create policy meal_consents_select on public.meal_consents for select to authenticated using (owner = (select auth.uid()));
create policy meal_consents_insert on public.meal_consents for insert to authenticated with check (owner = (select auth.uid()));
create policy meal_consents_delete on public.meal_consents for delete to authenticated using (owner = (select auth.uid()));
create policy meal_data_select on public.meal_data for select to authenticated using (owner = (select auth.uid()));
create policy meal_data_insert on public.meal_data for insert to authenticated with check (owner = (select auth.uid()) and public.meal_agreed(key));
create policy meal_data_update on public.meal_data for update to authenticated using (owner = (select auth.uid())) with check (owner = (select auth.uid()) and public.meal_agreed(key));
create policy meal_data_delete on public.meal_data for delete to authenticated using (owner = (select auth.uid()));

-- 다른 기기가 먼저 고쳤으면(rev가 다르면) 덮어쓰지 않고 null을 준다. 새 자료는 p_rev = 0
create function public.meal_put(p_key text, p_data jsonb, p_rev integer) returns integer language plpgsql security invoker set search_path = '' as $$
declare r integer;
begin
  if p_rev = 0 then
    if (select count(*) from public.meal_data where owner = (select auth.uid())) >= 150 then raise exception 'MEAL_QUOTA' using errcode = 'P0001'; end if;
    insert into public.meal_data (key, data) values (p_key, p_data) on conflict (owner, key) do nothing returning rev into r;
  else
    update public.meal_data set data = p_data, rev = rev + 1, updated_at = now() where owner = (select auth.uid()) and key = p_key and rev = p_rev returning rev into r;
  end if;
  return r;
end $$;
-- 동의 거두기: 건강 정보만, 또는 모두. 저장한 자료도 바로 지운다.
create function public.meal_withdraw(p_kind text) returns void language plpgsql security invoker set search_path = '' as $$
begin
  if p_kind = 'health' then
    delete from public.meal_data where owner = (select auth.uid()) and key = 'health';
    delete from public.meal_consents where owner = (select auth.uid()) and kind = 'health';
  elsif p_kind = 'basic' then
    delete from public.meal_data where owner = (select auth.uid());
    delete from public.meal_consents where owner = (select auth.uid());
  else raise exception 'MEAL_KIND' using errcode = '22023';
  end if;
end $$;
revoke all on function public.meal_agreed(text), public.meal_put(text, jsonb, integer), public.meal_withdraw(text) from public, anon;
grant execute on function public.meal_agreed(text), public.meal_put(text, jsonb, integer), public.meal_withdraw(text) to authenticated;
