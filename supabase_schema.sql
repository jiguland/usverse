-- usverse · Supabase backend schema (Free tier, $0/mo · Northeast Asia (Seoul) ap-northeast-2)
-- Privacy-first: raw birthdate / birth time NEVER leave the device.
-- Cloud stores only: nickname, character, color, day-pillar index (0–59), zodiac (0–11), MBTI.
-- Direct table access is locked (RLS on, zero policies, privileges revoked);
-- everything goes through SECURITY DEFINER RPC functions below.
-- No secrets in this file.

create extension if not exists pgcrypto;

-- ───────────────────────── Tables ─────────────────────────

create table if not exists public.usverse_profiles (
  user_id        text primary key check (user_id ~ '^[A-Za-z0-9_-]{8,64}$'),
  sync_token     text not null check (length(sync_token) between 16 and 128),
  nickname       text not null check (length(nickname) between 1 and 20),
  char_code      text not null default 'U' check (char_code ~ '^[A-Z]$'),
  color          text not null default '#D3F5DC' check (color ~ '^#[0-9A-Fa-f]{6}$'),
  day_pillar_idx int  check (day_pillar_idx between 0 and 59),
  zodiac         int  check (zodiac between 0 and 11),
  mbti           text check (mbti is null or mbti ~ '^[EI][SN][TF][JP]$'),
  friend_code    text not null unique check (friend_code ~ '^USV-[0-9]{4}$'),
  updated_at     timestamptz not null default now()
);

create table if not exists public.usverse_friend_edges (
  id         uuid primary key default gen_random_uuid(),
  owner_id   text not null references public.usverse_profiles(user_id) on delete cascade,
  friend_id  text not null references public.usverse_profiles(user_id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (owner_id, friend_id),
  check (owner_id <> friend_id)
);
create index if not exists usverse_friend_edges_friend_idx on public.usverse_friend_edges (friend_id);

create table if not exists public.usverse_mood_logs (
  user_id    text not null references public.usverse_profiles(user_id) on delete cascade,
  date_str   text not null check (date_str ~ '^\d{4}-\d{2}-\d{2}$'),
  mood       text not null check (mood in ('happy', 'ok', 'basic', 'gloomy', 'melted')),
  note       text check (note is null or length(note) <= 120),
  updated_at timestamptz not null default now(),
  primary key (user_id, date_str)
);

create table if not exists public.usverse_feedback (
  id          uuid primary key default gen_random_uuid(),
  user_id     text,
  nickname    text check (nickname is null or length(nickname) <= 40),
  category    text not null default 'bug' check (category in ('bug', 'idea', 'other')),
  message     text not null check (length(message) between 1 and 2000),
  app_version text check (app_version is null or length(app_version) <= 40),
  user_agent  text check (user_agent is null or length(user_agent) <= 400),
  created_at  timestamptz not null default now()
);
create index if not exists usverse_feedback_created_idx on public.usverse_feedback (created_at desc);

-- ───────────────────────── RLS + grants ─────────────────────────
-- RLS on with NO policies + no table privileges = anon/authenticated cannot read or write tables directly.

alter table public.usverse_profiles     enable row level security;
alter table public.usverse_friend_edges enable row level security;
alter table public.usverse_mood_logs    enable row level security;
alter table public.usverse_feedback     enable row level security;

revoke all on table public.usverse_profiles     from anon, authenticated;
revoke all on table public.usverse_friend_edges from anon, authenticated;
revoke all on table public.usverse_mood_logs    from anon, authenticated;
revoke all on table public.usverse_feedback     from anon, authenticated;

-- ───────────────────────── RPC: profile ─────────────────────────

-- ① 프로필 생성/수정 — sync_token이 일치할 때만 수정된다. friend_code(USV-1234)는 처음 만들 때 발급.
create or replace function public.usverse_upsert_profile(
  p_user_id        text,
  p_sync_token     text,
  p_nickname       text,
  p_char_code      text default 'U',
  p_color          text default '#D3F5DC',
  p_day_pillar_idx int  default null,
  p_zodiac         int  default null,
  p_mbti           text default null
) returns jsonb
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_row   public.usverse_profiles%rowtype;
  v_code  text;
  v_try   int  := 0;
  v_name  text := btrim(coalesce(p_nickname, ''));
  v_ch    text := upper(btrim(coalesce(p_char_code, 'U')));
  v_color text := upper(btrim(coalesce(p_color, '#D3F5DC')));
  v_mbti  text := nullif(upper(btrim(coalesce(p_mbti, ''))), '');
begin
  if p_user_id is null or p_user_id !~ '^[A-Za-z0-9_-]{8,64}$' then raise exception 'invalid_user_id'; end if;
  if p_sync_token is null or length(p_sync_token) < 16 or length(p_sync_token) > 128 then raise exception 'invalid_token'; end if;
  if length(v_name) < 1 or length(v_name) > 20 then raise exception 'invalid_nickname'; end if;
  if v_ch !~ '^[A-Z]$' then raise exception 'invalid_char'; end if;
  if v_color !~ '^#[0-9A-F]{6}$' then raise exception 'invalid_color'; end if;
  if p_day_pillar_idx is not null and (p_day_pillar_idx < 0 or p_day_pillar_idx > 59) then raise exception 'invalid_pillar'; end if;
  if p_zodiac is not null and (p_zodiac < 0 or p_zodiac > 11) then raise exception 'invalid_zodiac'; end if;
  if v_mbti is not null and v_mbti !~ '^[EI][SN][TF][JP]$' then v_mbti := null; end if;

  select * into v_row from public.usverse_profiles where user_id = p_user_id for update;

  if found then
    if v_row.sync_token <> p_sync_token then
      raise exception 'invalid_token';
    end if;
    update public.usverse_profiles
       set nickname = v_name, char_code = v_ch, color = v_color,
           day_pillar_idx = p_day_pillar_idx, zodiac = p_zodiac, mbti = v_mbti,
           updated_at = now()
     where user_id = p_user_id
     returning * into v_row;
  else
    loop
      v_try := v_try + 1;
      v_code := 'USV-' || lpad(((random() * 9000)::int + 1000)::text, 4, '0');
      begin
        insert into public.usverse_profiles (user_id, sync_token, nickname, char_code, color, day_pillar_idx, zodiac, mbti, friend_code)
        values (p_user_id, p_sync_token, v_name, v_ch, v_color, p_day_pillar_idx, p_zodiac, v_mbti, v_code)
        returning * into v_row;
        exit;
      exception when unique_violation then
        if v_try >= 30 then raise exception 'friend_code_generation_failed'; end if;
      end;
    end loop;
  end if;

  return jsonb_build_object(
    'ok', true,
    'profile', jsonb_build_object(
      'user_id', v_row.user_id, 'nickname', v_row.nickname, 'char_code', v_row.char_code, 'color', v_row.color,
      'day_pillar_idx', v_row.day_pillar_idx, 'zodiac', v_row.zodiac, 'mbti', v_row.mbti,
      'friend_code', v_row.friend_code, 'updated_at', v_row.updated_at
    )
  );
end;
$$;

-- ② 초대 미리보기 — 공개 필드만 (sync_token 없음)
create or replace function public.usverse_get_public_card(p_user_id text)
returns jsonb
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  select jsonb_build_object(
    'user_id', user_id, 'nickname', nickname, 'char_code', char_code, 'color', color,
    'day_pillar_idx', day_pillar_idx, 'zodiac', zodiac, 'mbti', mbti
  )
  from public.usverse_profiles
  where user_id = p_user_id;
$$;

-- ───────────────────────── RPC: friends (TRUE two-way) ─────────────────────────

-- ③ 초대 수락 — 양방향 edge를 한 번에 만든다: (나→초대자) + (초대자→나)
create or replace function public.usverse_accept_invite(
  p_my_id      text,
  p_my_token   text,
  p_inviter_id text
) returns jsonb
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_me      public.usverse_profiles%rowtype;
  v_inviter public.usverse_profiles%rowtype;
begin
  select * into v_me from public.usverse_profiles where user_id = p_my_id;
  if not found or v_me.sync_token <> coalesce(p_my_token, '') then
    raise exception 'unauthorized';
  end if;

  -- 초대자: user_id 로 찾고, 없으면 친구 코드(USV-1234)로도 찾는다
  select * into v_inviter
    from public.usverse_profiles
   where user_id = coalesce(p_inviter_id, '')
      or friend_code = upper(btrim(coalesce(p_inviter_id, '')));
  if not found then raise exception 'inviter_not_found'; end if;
  if v_inviter.user_id = p_my_id then raise exception 'cannot_add_self'; end if;

  insert into public.usverse_friend_edges (owner_id, friend_id)
  values (p_my_id, v_inviter.user_id), (v_inviter.user_id, p_my_id)
  on conflict (owner_id, friend_id) do nothing;

  return jsonb_build_object('ok', true, 'inviter', jsonb_build_object(
    'user_id', v_inviter.user_id, 'nickname', v_inviter.nickname, 'char_code', v_inviter.char_code, 'color', v_inviter.color,
    'day_pillar_idx', v_inviter.day_pillar_idx, 'zodiac', v_inviter.zodiac, 'mbti', v_inviter.mbti, 'friend_code', v_inviter.friend_code
  ));
end;
$$;

-- ④ 친구 목록 — 공개 필드만. sync_token 은 절대 내보내지 않는다.
create or replace function public.usverse_get_friends(
  p_my_id    text,
  p_my_token text
) returns jsonb
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_friends jsonb;
begin
  if not exists (
    select 1 from public.usverse_profiles
     where user_id = p_my_id and sync_token = coalesce(p_my_token, '')
  ) then
    raise exception 'unauthorized';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
           'user_id', p.user_id, 'nickname', p.nickname, 'char_code', p.char_code, 'color', p.color,
           'day_pillar_idx', p.day_pillar_idx, 'zodiac', p.zodiac, 'mbti', p.mbti,
           'friend_code', p.friend_code, 'since', e.created_at
         ) order by e.created_at), '[]'::jsonb)
    into v_friends
    from public.usverse_friend_edges e
    join public.usverse_profiles p on p.user_id = e.friend_id
   where e.owner_id = p_my_id;

  return jsonb_build_object('ok', true, 'friends', v_friends);
end;
$$;

-- ⑤ 친구 끊기 — 양쪽 edge 모두 제거
create or replace function public.usverse_remove_friend(
  p_my_id     text,
  p_my_token  text,
  p_friend_id text
) returns jsonb
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_count int;
begin
  if not exists (
    select 1 from public.usverse_profiles
     where user_id = p_my_id and sync_token = coalesce(p_my_token, '')
  ) then
    raise exception 'unauthorized';
  end if;

  delete from public.usverse_friend_edges
   where (owner_id = p_my_id and friend_id = p_friend_id)
      or (owner_id = p_friend_id and friend_id = p_my_id);
  get diagnostics v_count = row_count;

  return jsonb_build_object('ok', true, 'removed', v_count);
end;
$$;

-- ───────────────────────── RPC: mood logs ─────────────────────────

-- ⑥ 기록 저장 (하루 1건 upsert)
create or replace function public.usverse_save_log(
  p_my_id      text,
  p_my_token   text,
  p_date_str   text,
  p_mood       text,
  p_note       text default null,
  p_updated_at timestamptz default null
) returns jsonb
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_note text := left(btrim(coalesce(p_note, '')), 120);
begin
  if not exists (
    select 1 from public.usverse_profiles
     where user_id = p_my_id and sync_token = coalesce(p_my_token, '')
  ) then
    raise exception 'unauthorized';
  end if;
  if p_date_str is null or p_date_str !~ '^\d{4}-\d{2}-\d{2}$' then raise exception 'invalid_date'; end if;
  if p_mood is null or p_mood not in ('happy', 'ok', 'basic', 'gloomy', 'melted') then raise exception 'invalid_mood'; end if;

  insert into public.usverse_mood_logs (user_id, date_str, mood, note, updated_at)
  values (p_my_id, p_date_str, p_mood, nullif(v_note, ''), coalesce(p_updated_at, now()))
  on conflict (user_id, date_str) do update
     set mood = excluded.mood, note = excluded.note, updated_at = excluded.updated_at;

  return jsonb_build_object('ok', true, 'date_str', p_date_str);
end;
$$;

-- ⑦ 기록 전체 조회 (내 것만)
create or replace function public.usverse_get_logs(
  p_my_id    text,
  p_my_token text
) returns jsonb
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_logs jsonb;
begin
  if not exists (
    select 1 from public.usverse_profiles
     where user_id = p_my_id and sync_token = coalesce(p_my_token, '')
  ) then
    raise exception 'unauthorized';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
           'date_str', date_str, 'mood', mood, 'note', note, 'updated_at', updated_at
         ) order by date_str), '[]'::jsonb)
    into v_logs
    from public.usverse_mood_logs
   where user_id = p_my_id;

  return jsonb_build_object('ok', true, 'logs', v_logs);
end;
$$;

-- ⑧ 기록 삭제
create or replace function public.usverse_delete_log(
  p_my_id    text,
  p_my_token text,
  p_date_str text
) returns jsonb
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
begin
  if not exists (
    select 1 from public.usverse_profiles
     where user_id = p_my_id and sync_token = coalesce(p_my_token, '')
  ) then
    raise exception 'unauthorized';
  end if;

  delete from public.usverse_mood_logs where user_id = p_my_id and date_str = p_date_str;
  return jsonb_build_object('ok', true, 'date_str', p_date_str);
end;
$$;

-- ───────────────────────── RPC: 문의하기 · 오류 제보 ─────────────────────────

-- ⑨ 문의/제보 접수 — 누구나 쓰기만 가능(읽기 API 없음 · 대시보드에서만 확인)
create or replace function public.usverse_submit_feedback(
  p_message     text,
  p_category    text default 'bug',
  p_user_id     text default null,
  p_nickname    text default null,
  p_app_version text default null,
  p_user_agent  text default null
) returns jsonb
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_msg text := btrim(coalesce(p_message, ''));
  v_cat text := lower(btrim(coalesce(p_category, 'bug')));
  v_id  uuid;
begin
  if length(v_msg) < 1 then raise exception 'empty_message'; end if;
  if length(v_msg) > 2000 then v_msg := left(v_msg, 2000); end if;
  if v_cat not in ('bug', 'idea', 'other') then v_cat := 'other'; end if;

  insert into public.usverse_feedback (user_id, nickname, category, message, app_version, user_agent)
  values (
    nullif(left(btrim(coalesce(p_user_id, '')), 64), ''),
    nullif(left(btrim(coalesce(p_nickname, '')), 40), ''),
    v_cat,
    v_msg,
    nullif(left(btrim(coalesce(p_app_version, '')), 40), ''),
    nullif(left(btrim(coalesce(p_user_agent, '')), 400), '')
  )
  returning id into v_id;

  return jsonb_build_object('ok', true, 'id', v_id);
end;
$$;

-- ───────────────────────── Function grants (anon + authenticated 만) ─────────────────────────

revoke all on function public.usverse_upsert_profile(text, text, text, text, text, int, int, text)      from public;
revoke all on function public.usverse_get_public_card(text)                                              from public;
revoke all on function public.usverse_accept_invite(text, text, text)                                    from public;
revoke all on function public.usverse_get_friends(text, text)                                            from public;
revoke all on function public.usverse_remove_friend(text, text, text)                                    from public;
revoke all on function public.usverse_save_log(text, text, text, text, text, timestamptz)                from public;
revoke all on function public.usverse_get_logs(text, text)                                               from public;
revoke all on function public.usverse_delete_log(text, text, text)                                       from public;
revoke all on function public.usverse_submit_feedback(text, text, text, text, text, text)                from public;

grant execute on function public.usverse_upsert_profile(text, text, text, text, text, int, int, text)      to anon, authenticated;
grant execute on function public.usverse_get_public_card(text)                                              to anon, authenticated;
grant execute on function public.usverse_accept_invite(text, text, text)                                    to anon, authenticated;
grant execute on function public.usverse_get_friends(text, text)                                            to anon, authenticated;
grant execute on function public.usverse_remove_friend(text, text, text)                                    to anon, authenticated;
grant execute on function public.usverse_save_log(text, text, text, text, text, timestamptz)                to anon, authenticated;
grant execute on function public.usverse_get_logs(text, text)                                               to anon, authenticated;
grant execute on function public.usverse_delete_log(text, text, text)                                       to anon, authenticated;
grant execute on function public.usverse_submit_feedback(text, text, text, text, text, text)                to anon, authenticated;

notify pgrst, 'reload schema';
