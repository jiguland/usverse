/* usverse 모임 카드 모델 테스트 (node documents/usverse_app/test_card.js) */
const path = require('path');
const S = require(path.join(__dirname, 'saju.js'));
const M = require(path.join(__dirname, 'mbti.js'));
const SHMOD = require(path.join(__dirname, 'share-card.js'));
SHMOD.USVERSE_SAJU = S; SHMOD.USVERSE_MBTI = M; globalThis.USVERSE_MBTI = M;
const SH = SHMOD.USVERSE_SHARE;

let pass = 0, fail = 0;
function ok(cond, msg) { if (cond) pass++; else { fail++; console.error('✗ FAIL:', msg); } }
function eq(a, b, msg) { ok(a === b, msg + ' (got ' + a + ', want ' + b + ')'); }

const me = { name: '지민', ch: 'J', color: '#FFF3DC', birthDate: '1999-11-28', birthTime: '', mbti: 'ENFP' };
const friends = [
  { name: '하윤', ch: 'H', color: '#FFD3BF', birthDate: '1995-01-14', birthTime: '', mbti: 'INFJ' },
  { name: '서연', ch: 'S', color: '#C7E5FF', birthDate: '1994-11-19', birthTime: '', mbti: 'ESTP' },
  { name: '도윤', ch: 'D', color: '#D3F5DC', birthDate: '1994-05-07', birthTime: '', mbti: 'ISTP' },
  { name: '채원', ch: 'C', color: '#DDD0FF', birthDate: '1996-03-08', birthTime: '', mbti: 'INTP' },
  { name: '윤슬', ch: 'Y', color: '#FFEFA3', pillar: 12, yearBranch: 1, mbti: 'ESFJ' }
];
const D = '2026-12-24';
function model(n, theme, extra) {
  const fr = friends.slice(0, n - 1);
  const grp = S.groupChemistry(me, fr, D);
  return SH.models.group(Object.assign({ me, friends: fr, group: grp, dateStr: D, theme: theme || 'light' }, extra || {}));
}
function finite(m) {
  const j = JSON.stringify({ title: m.title, dateDot: m.dateDot, badge: m.badge, score: m.score, verdict: m.verdict, best: m.best, warn: m.warn, headline: m.headline, roles: m.roles, energy: m.energy, tip: m.tip, members: m.members.map(x => ({ n: x.name, meta: x.meta, e: x.elemIdx })) });
  return j;
}

/* 1. 4인 */
const m4 = model(4, 'light');
const g4 = S.groupChemistry(me, friends.slice(0, 3), D);
eq(m4.kind, 'group', 'kind');
eq(m4.n, 4, 'n=4');
eq(m4.title, '우리 모임 4인', '기본 모임명');
eq(m4.badge, '오늘의 모임 케미', '배지');
eq(m4.score, g4.score, '점수 = groupChemistry');
eq(m4.verdict, g4.verdict, 'verdict 일치');
eq(m4.dateDot, '2026.12.24 목', '날짜 표기');
ok(m4.members.every(x => x.meta && x.meta.indexOf('·') > 0), '멤버 meta MBTI · 오행');
eq(m4.members[0].meta, 'ENFP · 목', '지민 meta');
eq(m4.members[1].meta, 'INFJ · 목', '하윤 meta');
eq(m4.members[2].meta, 'ESTP · 토', '서연 meta');
eq(m4.members[3].meta, 'ISTP · 수', '도윤 meta');
ok(m4.members[0].isMe === true && m4.members[1].isMe === false, '나 뱃지');
eq(m4.best.label, '오늘의 베스트 케미', '베스트 라벨');
eq(m4.best.score, g4.best.score, '베스트 점수 = 실제 best');
eq(m4.warn.score, g4.worst.score, '주의보 점수 = 실제 worst');
ok(m4.best.tag && m4.best.why && m4.warn.tag && m4.warn.why, '태그·이유 채움');
ok(!(m4.best.a === m4.warn.a && m4.best.b === m4.warn.b), 'best/warn 쌍 다름');
ok(m4.headline.pre && m4.headline.hl === g4.verdict, '헤드라인 강조 = verdict');
eq(m4.roles.length, 4, '역할 4개');
eq(new Set(m4.roles).size, 4, '역할 중복 없음');
ok(m4.roles.every(r => r.length > 1 && r.length <= 14), '역할 길이');
eq(m4.energy.length, 4, '에너지 4줄');
eq(m4.energy.map(e => e.label).join(','), '수다력,텐션,눈치,결제력', '에너지 라벨');
ok(m4.energy.every(e => e.value >= 28 && e.value <= 97), '에너지 범위');
ok(m4.tip.indexOf('·') > 0 && /2차는/.test(m4.tip), '추천 문구');
eq(m4.filename, 'usverse-story-group-4-2026-12-24.png', '파일명');
eq(m4.shareText, '오늘 우리 모임도 몇 점일까?', '공유 문구');
ok(!/NaN|undefined|null/.test(finite(m4)), '4인 NaN/undefined 없음');
ok(!/1999-11-28|1995-01-14|1994-11-19|1994-05-07/.test(finite(m4)), '생년월일 원문 미노출');
/* 결정론 */
eq(finite(model(4, 'light')), finite(m4), '같은 날·같은 멤버 = 동일 카드');
/* 테마는 데이터에 영향 없음 */
eq(finite(model(4, 'dark')), finite(m4), '다크 테마 데이터 동일');
/* 모임명 직접 지정 */
eq(model(4, 'light', { groupName: '연말 송년회 4인' }).title, '연말 송년회 4인', '모임명 지정');

/* 2. 2인 */
const m2 = model(2, 'light');
const g2 = S.groupChemistry(me, friends.slice(0, 1), D);
eq(m2.n, 2, 'n=2');
eq(m2.best.label, '오늘의 케미 포인트', '2인 베스트 라벨');
eq(m2.warn.label, '조심할 포인트', '2인 주의보 라벨');
eq(m2.best.score, g2.score, '2인 베스트 점수 = 모임 점수');
eq(m2.warn.score, null, '2인 주의보 점수 없음(중복 방지)');
ok(m2.best.tag !== m2.warn.tag || m2.best.why !== m2.warn.why, '2인 두 카드 내용 구분');
eq(m2.roles.length, 2, '2인 역할 2개');
eq(new Set(m2.roles).size, 2, '2인 역할 중복 없음');
eq(m2._angles.length, 2, '2인 궤도점 2개');
ok(!/NaN|undefined/.test(finite(m2)), '2인 NaN 없음');

/* 3. 3·5·6인 + 궤도점 */
[3, 5, 6].forEach(n => {
  const m = model(n, 'light');
  eq(m.n, n, n + '인 n');
  eq(m.title, '우리 모임 ' + n + '인', n + '인 제목');
  eq(m.roles.length, n, n + '인 역할 수');
  eq(new Set(m.roles).size, n, n + '인 역할 중복 없음');
  eq(m._angles.length, n, n + '인 궤도점');
  ok(m._points.every(p => p.x >= 60 && p.x <= 1020 && p.y >= 250 && p.y <= 930), n + '인 궤도점 카드 안');
  ok(m.energy.every(e => e.value >= 28 && e.value <= 97), n + '인 에너지 범위');
  ok(!/NaN|undefined/.test(finite(m)), n + '인 NaN 없음');
  // 다른 인원과 궤도점이 겹치지 않는다 (서로 120px 이상 간격)
  let minD = 1e9;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const dx = m._points[i].x - m._points[j].x, dy = m._points[i].y - m._points[j].y;
    minD = Math.min(minD, Math.hypot(dx, dy));
  }
  ok(minD >= 240, n + '인 행성 최소 간격 ' + Math.round(minD));
});

/* 4. 정보가 거의 없는 멤버 */
const bare = { name: '아는사람', ch: 'A', color: '#FFF3DC' };
const gb = S.groupChemistry(me, [friends[1], bare], D);
const mb = SH.models.group({ me, friends: [friends[1], bare], group: gb, dateStr: D, theme: 'light' });
eq(mb.members[2].meta, '기본 케미', '정보 없는 멤버 meta');
eq(mb.members[2].elemIdx, -1, '정보 없는 멤버 elemIdx');
ok(!/NaN|undefined/.test(finite(mb)), 'bare NaN 없음');

/* 5. 날짜가 바뀌면 달라진다 */
const d2 = '2026-12-25';
const mn = SH.models.group({ me, friends: friends.slice(0, 3), group: S.groupChemistry(me, friends.slice(0, 3), d2), dateStr: d2, theme: 'light' });
eq(mn.dateDot, '2026.12.25 금', '다른 날짜 표기');
ok(finite(mn) !== finite(m4), '날짜별 카드 변화');

/* 6. 모든 쌍 점수가 같아 best === worst 여도 카드가 다르게 */
{
  const tieFriends = [{ name: '갑', ch: 'A', color: '#FFF3DC', mbti: 'ENFP' }, { name: '을', ch: 'B', color: '#FFD3BF', mbti: 'ENFP' }];
  const meTie = { name: '나', ch: 'U', color: '#D3F5DC', mbti: 'ENFP' };
  const gt = S.groupChemistry(meTie, tieFriends, D);
  const mt = SH.models.group({ me: meTie, friends: tieFriends, group: gt, dateStr: D, theme: 'light' });
  ok(mt.best.label === '오늘의 베스트 케미' && mt.warn.label === '티키타카 주의보', '동점 카드 라벨');
  ok(!(mt.best.a === mt.warn.a && mt.best.b === mt.warn.b), '동점이어도 best/warn 쌍 분리');
}

console.log('결과: pass ' + pass + ' / fail ' + fail);
if (fail) process.exit(1);
