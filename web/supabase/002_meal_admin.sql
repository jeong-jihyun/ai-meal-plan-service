-- 끼니맵(PRJ-0148): 의견 보내기와 운영 화면. 운영자는 meal_admins에 넣은 계정뿐이고, 남의 식사 기록과 건강 정보는 운영자에게도 보여 주지 않는다(숫자로 센 것만).
create table public.meal_admins (owner uuid primary key references auth.users(id) on delete cascade, added_at timestamptz not null default now());
create table public.meal_feedback (
  id bigint generated always as identity primary key,
  kind text not null check (kind in ('trouble', 'wish', 'menu', 'etc')),
  body text not null check (char_length(btrim(body)) between 2 and 500),
  done boolean not null default false,
  created_at timestamptz not null default now()
);
comment on table public.meal_feedback is '끼니맵(PRJ-0148) 의견. 누가 보냈는지는 저장하지 않는다. 1년이 지나면 지운다';
alter table public.meal_admins enable row level security;
alter table public.meal_feedback enable row level security;
revoke all on public.meal_admins, public.meal_feedback from anon, authenticated;
grant select, delete on public.meal_feedback to authenticated;
grant update (done) on public.meal_feedback to authenticated;

create function public.meal_is_admin() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.meal_admins where owner = (select auth.uid()))
$$;
create policy meal_feedback_select on public.meal_feedback for select to authenticated using ((select public.meal_is_admin()));
create policy meal_feedback_update on public.meal_feedback for update to authenticated using ((select public.meal_is_admin())) with check ((select public.meal_is_admin()));
create policy meal_feedback_delete on public.meal_feedback for delete to authenticated using ((select public.meal_is_admin()));

-- 로그인하지 않아도 보낼 수 있다. 보낸 사람을 모르므로 하루 전체 개수로 막는다.
create function public.meal_feedback_send(p_kind text, p_body text) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtext('meal_feedback_send'));
  delete from public.meal_feedback where created_at < now() - interval '1 year';
  if (select count(*) from public.meal_feedback where created_at > now() - interval '1 day') >= 200 then raise exception 'MEAL_FEEDBACK_FULL' using errcode = 'P0001'; end if;
  insert into public.meal_feedback (kind, body) values (p_kind, btrim(p_body));
end $$;

-- 이용 현황: 사람 수만 센다
create function public.meal_admin_stats() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare t date := (now() at time zone 'Asia/Seoul')::date;
begin
  if not public.meal_is_admin() then raise exception 'MEAL_ADMIN' using errcode = '42501'; end if;
  return (
    with seen as (select owner, max(updated_at) at time zone 'Asia/Seoul' as at from public.meal_data group by owner),
         joined as (select (agreed_at at time zone 'Asia/Seoul')::date as day from public.meal_consents where kind = 'basic')
    select jsonb_build_object(
      'people', (select count(*) from joined),
      'today', (select count(*) from seen where at::date = t),
      'week', (select count(*) from seen where at::date > t - 7),
      'month', (select count(*) from seen where at::date > t - 30),
      'health', (select count(*) from public.meal_consents where kind = 'health'),
      'unread', (select count(*) from public.meal_feedback where not done),
      'days', (select jsonb_agg(jsonb_build_object('day', d::date, 'n', (select count(*) from joined where day = d::date)) order by d) from generate_series(t - 13, t, interval '1 day') d)
    )
  );
end $$;
revoke all on function public.meal_is_admin(), public.meal_feedback_send(text, text), public.meal_admin_stats() from public, anon, authenticated;
grant execute on function public.meal_is_admin(), public.meal_admin_stats() to authenticated;
grant execute on function public.meal_feedback_send(text, text) to anon, authenticated;
-- 운영자 등록은 관리 도구에서 한 번: insert into public.meal_admins (owner) values ('계정 id');
