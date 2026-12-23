#!/usr/bin/env python3
"""usverse · test_cloud.py — Supabase RPC round-trip test (requests)

공개(publishable) 키만 사용한다. 비밀값 없음.
주의: 실행하면 임시 테스트 행(프로필 4개·문의 1건)이 생성된다.
      마지막에 친구 관계는 스스로 해제하고, 남은 행은 대시보드 SQL 로 정리한다.

  delete from public.usverse_feedback where message like '[TEST]%';
  delete from public.usverse_profiles where nickname in ('Alice-TEST', 'Bob-TEST', 'Carol-TEST');
"""
import re
import sys
import time
import secrets
import requests

BASE = 'https://paytbebvodpegxphvyyz.supabase.co'
KEY = 'sb_publishable_Gv3VOvhPlcQAI7BT_Z3v1g_5iUxQldU'
HEADERS = {'apikey': KEY, 'Authorization': 'Bearer ' + KEY, 'Content-Type': 'application/json'}
passed = []


def rpc(fn, args=None):
    res = requests.post(BASE + '/rest/v1/rpc/' + fn, headers=HEADERS, json=args or {}, timeout=20)
    try:
        data = res.json() if res.text else None
    except Exception:
        data = res.text
    return res.status_code, res.ok, data


def check(name, cond, extra=None):
    if not cond:
        print('FAIL:', name, '|', str(extra)[:600], file=sys.stderr)
        sys.exit(1)
    passed.append(name)
    print('PASS:', name)


def rand_hex(n):
    return secrets.token_hex(n // 2)


def main():
    ts = format(int(time.time() * 1000), 'x')
    alice = {'id': 'test-alice-' + ts + '-' + rand_hex(6), 'token': rand_hex(32)}
    bob = {'id': 'test-bob-' + ts + '-' + rand_hex(6), 'token': rand_hex(32)}

    # 1) 프로필 생성
    _, ok, d = rpc('usverse_upsert_profile', {
        'p_user_id': alice['id'], 'p_sync_token': alice['token'], 'p_nickname': 'Alice-TEST',
        'p_char_code': 'A', 'p_color': '#FFD3BF', 'p_day_pillar_idx': 7, 'p_zodiac': 3, 'p_mbti': 'ENFP'})
    check('alice upsert ok', ok and d and d.get('ok') is True, d)
    check('alice friend_code USV-####', bool(re.match(r'^USV-\d{4}$', d['profile']['friend_code'])), d)
    check('upsert hides sync_token', 'sync_token' not in d['profile'] and alice['token'] not in str(d), d)
    alice_code = d['profile']['friend_code']

    _, ok, d = rpc('usverse_upsert_profile', {
        'p_user_id': bob['id'], 'p_sync_token': bob['token'], 'p_nickname': 'Bob-TEST',
        'p_char_code': 'B', 'p_color': '#C7E5FF', 'p_day_pillar_idx': 12, 'p_zodiac': 5, 'p_mbti': 'INTJ'})
    check('bob upsert ok', ok and d and d.get('ok') is True, d)

    # 2) 잘못된 토큰으로 수정 시도 → 거부
    _, ok, d = rpc('usverse_upsert_profile', {
        'p_user_id': alice['id'], 'p_sync_token': rand_hex(32), 'p_nickname': 'Hacker', 'p_char_code': 'Z'})
    check('wrong token rejected', ok is False and 'invalid_token' in str(d), d)

    # 3) 프로필 수정(토큰 일치) → friend_code 유지, 값 변경 반영
    _, ok, d = rpc('usverse_upsert_profile', {
        'p_user_id': alice['id'], 'p_sync_token': alice['token'], 'p_nickname': 'Alice-TEST',
        'p_char_code': 'C', 'p_color': '#FFEFA3', 'p_day_pillar_idx': 8, 'p_zodiac': 3, 'p_mbti': 'INFP'})
    check('update keeps friend_code + applies changes',
          ok and d['profile']['friend_code'] == alice_code and d['profile']['nickname'] == 'Alice-TEST' and d['profile']['char_code'] == 'C', d)
    # 되돌리기
    rpc('usverse_upsert_profile', {
        'p_user_id': alice['id'], 'p_sync_token': alice['token'], 'p_nickname': 'Alice-TEST',
        'p_char_code': 'A', 'p_color': '#FFD3BF', 'p_day_pillar_idx': 7, 'p_zodiac': 3, 'p_mbti': 'ENFP'})

    # 4) 공개 카드 — 공개 필드만
    _, ok, d = rpc('usverse_get_public_card', {'p_user_id': alice['id']})
    check('public card ok', ok and d and d.get('nickname') == 'Alice-TEST', d)
    check('public card has no sync_token', 'sync_token' not in d and alice['token'] not in str(d), d)

    # 5) Bob → Alice 초대 수락 (양방향 edge 생성)
    _, ok, d = rpc('usverse_accept_invite', {'p_my_id': bob['id'], 'p_my_token': bob['token'], 'p_inviter_id': alice['id']})
    check('bob accepts alice invite', ok and d.get('ok') is True and d['inviter']['nickname'] == 'Alice-TEST', d)

    # 6) Alice 쪽 친구 목록에 Bob, Bob 쪽에 Alice (TRUE two-way)
    _, ok, d = rpc('usverse_get_friends', {'p_my_id': alice['id'], 'p_my_token': alice['token']})
    check('Alice sees Bob', ok and any(f['user_id'] == bob['id'] and f['nickname'] == 'Bob-TEST' for f in d['friends']), d)
    check('friend list has no sync_token', bob['token'] not in str(d) and alice['token'] not in str(d), d)

    _, ok, d = rpc('usverse_get_friends', {'p_my_id': bob['id'], 'p_my_token': bob['token']})
    check('Bob sees Alice (two-way)', ok and any(f['user_id'] == alice['id'] and f['nickname'] == 'Alice-TEST' for f in d['friends']), d)

    # 7) 친구 코드로도 초대 수락 가능해야 한다
    carol = {'id': 'test-carol-' + ts + '-' + rand_hex(6), 'token': rand_hex(32)}
    rpc('usverse_upsert_profile', {'p_user_id': carol['id'], 'p_sync_token': carol['token'], 'p_nickname': 'Carol-TEST', 'p_char_code': 'D'})
    _, ok, d = rpc('usverse_accept_invite', {'p_my_id': carol['id'], 'p_my_token': carol['token'], 'p_inviter_id': alice_code})
    check('accept via friend_code', ok and d.get('ok') and d['inviter']['user_id'] == alice['id'], d)
    _, ok, d = rpc('usverse_get_friends', {'p_my_id': alice['id'], 'p_my_token': alice['token']})
    check('Alice now sees Bob + Carol', ok and len(d['friends']) == 2, d)

    # 8) 잘못된 토큰으로 친구 목록 → 거부
    _, ok, d = rpc('usverse_get_friends', {'p_my_id': alice['id'], 'p_my_token': bob['token']})
    check('friends wrong token rejected', ok is False and 'unauthorized' in str(d), d)

    # 9) 자기 자신 초대 → 거부
    _, ok, d = rpc('usverse_accept_invite', {'p_my_id': alice['id'], 'p_my_token': alice['token'], 'p_inviter_id': alice['id']})
    check('self invite rejected', ok is False and 'cannot_add_self' in str(d), d)

    # 10) 기록 저장/조회/삭제
    _, ok, d = rpc('usverse_save_log', {'p_my_id': alice['id'], 'p_my_token': alice['token'], 'p_date_str': '2026-12-23', 'p_mood': 'happy', 'p_note': '테스트 한 줄'})
    check('save log ok', ok and d.get('ok') is True, d)
    _, ok, d = rpc('usverse_save_log', {'p_my_id': alice['id'], 'p_my_token': alice['token'], 'p_date_str': '2026-12-23', 'p_mood': 'ok', 'p_note': '수정'})
    check('upsert same date ok', ok and d.get('ok') is True, d)
    _, ok, d = rpc('usverse_save_log', {'p_my_id': alice['id'], 'p_my_token': alice['token'], 'p_date_str': '2026-12-23', 'p_mood': 'nope', 'p_note': ''})
    check('invalid mood rejected', ok is False and 'invalid_mood' in str(d), d)
    _, ok, d = rpc('usverse_get_logs', {'p_my_id': alice['id'], 'p_my_token': alice['token']})
    check('get logs has 1 upserted row', ok and len(d['logs']) == 1 and d['logs'][0]['mood'] == 'ok' and d['logs'][0]['note'] == '수정', d)
    _, ok, d = rpc('usverse_delete_log', {'p_my_id': alice['id'], 'p_my_token': alice['token'], 'p_date_str': '2026-12-23'})
    check('delete log ok', ok and d.get('ok') is True, d)
    _, ok, d = rpc('usverse_get_logs', {'p_my_id': alice['id'], 'p_my_token': alice['token']})
    check('logs empty after delete', ok and len(d['logs']) == 0, d)

    # 11) 문의하기 접수
    _, ok, d = rpc('usverse_submit_feedback', {
        'p_message': '[TEST] usverse 자동 테스트 문의 — 삭제 예정', 'p_category': 'bug',
        'p_user_id': alice['id'], 'p_nickname': 'Alice-TEST', 'p_app_version': 'usverse-v5', 'p_user_agent': 'python-test'})
    check('feedback ok', ok and d.get('ok') is True and re.match(r'^[0-9a-f-]{36}$', d['id']), d)
    _, ok, d = rpc('usverse_submit_feedback', {'p_message': '   ', 'p_category': 'bug'})
    check('empty feedback rejected', ok is False and 'empty_message' in str(d), d)

    # 직접 테이블 읽기 → 차단되어야 함
    res = requests.get(BASE + '/rest/v1/usverse_feedback?select=*', headers=HEADERS, timeout=20)
    check('direct feedback read denied', res.status_code in (401, 403), res.status_code)
    res = requests.get(BASE + '/rest/v1/usverse_profiles?select=*', headers=HEADERS, timeout=20)
    check('direct profiles read denied', res.status_code in (401, 403), res.status_code)

    # 12) 친구 끊기 — 양쪽 모두 사라져야 함
    _, ok, d = rpc('usverse_remove_friend', {'p_my_id': bob['id'], 'p_my_token': bob['token'], 'p_friend_id': alice['id']})
    check('remove friend ok (2 edges)', ok and d.get('removed') == 2, d)
    _, ok, d = rpc('usverse_get_friends', {'p_my_id': alice['id'], 'p_my_token': alice['token']})
    check('Alice no longer sees Bob', ok and not any(f['user_id'] == bob['id'] for f in d['friends']), d)
    _, ok, d = rpc('usverse_get_friends', {'p_my_id': bob['id'], 'p_my_token': bob['token']})
    check('Bob no longer sees Alice', ok and len(d['friends']) == 0, d)
    # Carol 정리
    rpc('usverse_remove_friend', {'p_my_id': carol['id'], 'p_my_token': carol['token'], 'p_friend_id': alice['id']})

    print('\nALL PASSED:', len(passed), 'checks')
    print('leftover rows to clean in SQL editor:')
    print("  delete from public.usverse_feedback where message like '[TEST]%';")
    print("  delete from public.usverse_profiles where nickname in ('Alice-TEST','Bob-TEST','Carol-TEST');")


if __name__ == '__main__':
    main()
