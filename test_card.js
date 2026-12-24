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
eq(m4.shareText, '오늘 우리 모임 몇 점일까?', '공유 문구');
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

/* 7. 매일 궁합 2인 카드 v13 (v10 디자인 통일) */
{
  const fr = friends[0]; // 하윤 (생년월일·MBTI 있음)
  const r = S.pairCompatibility(me, fr, D);
  const d1 = SH.models.daily({ me, friend: fr, result: r, dateStr: D, theme: 'light' });
  const d2 = SH.models.daily({ me, friend: fr, result: r, dateStr: D, theme: 'dark' });
  const dd = (x) => JSON.stringify({ title: x.title, badge: x.badge, dateDot: x.dateDot, score: x.score, verdict: x.verdict, headline: x.headline, best: x.best, warn: x.warn, energy: x.energy, tipLabel: x.tipLabel, tip: x.tip, footerQ: x.footerQ, hubKicker: x.hubKicker, members: x.members.map(m => ({ n: m.name, b: m.badge, meta: m.meta, e: m.elemIdx, c: m.ch })), filename: x.filename, shareText: x.shareText });
  eq(d1.kind, 'daily', 'daily kind');
  eq(d1.badge, '오늘의 매일 궁합', 'daily 배지');
  eq(d1.title, '지민 × 하윤', 'daily 제목');
  eq(d1.dateDot, '2026.12.24 목', 'daily 날짜');
  eq(d1.n, 2, 'daily n=2');
  eq(d1.score, r.score, 'daily 점수 = pairCompatibility');
  eq(d1.verdict, r.verdict, 'daily verdict');
  eq(d1.members.length, 2, 'daily 멤버 2');
  eq(d1.members[0].badge, '나', 'daily 나 뱃지');
  eq(d1.members[1].badge, '상대', 'daily 상대 뱃지');
  eq(d1.members[0].meta, 'ENFP · 목', 'daily 나 meta');
  eq(d1.members[1].meta, 'INFJ · 목', 'daily 상대 meta');
  eq(d1.best.label, '오늘의 케미 포인트', 'daily best 라벨');
  eq(d1.warn.label, '조심할 포인트', 'daily warn 라벨');
  eq(d1.best.score, r.score, 'daily best 점수 = 궁합 점수');
  eq(d1.warn.score, null, 'daily warn 점수 없음');
  eq(d1.warn.tag, r.caution, 'daily warn 태그 = caution');
  ok(d1.best.tag && d1.best.why, 'daily best 태그·이유');
  ok(d1.warn.why, 'daily warn 이유');
  eq(d1.headline.hl, r.verdict, 'daily 헤드라인 강조 = verdict');
  ok(d1.headline.pre && d1.headline.pre.slice(-1) === ' ', 'daily 헤드라인 pre');
  ok(d1.headline.pre.indexOf(r.verdict) === -1, 'daily 헤드라인 중복 없음');
  eq(d1.energy.map(e => e.label).join(','), '케미,대화,텐션,안정감', 'daily 밸런스 4지표');
  ok(d1.energy.every(e => e.value >= 30 && e.value <= 97), 'daily 밸런스 범위');
  ok(d1.tipLabel === '오늘의 추천' && d1.tip.indexOf('·') > 0, 'daily 추천 스트립');
  eq(d1.footerQ, '오늘 너랑 나 몇 점?', 'daily 푸터 문구');
  eq(d1.hubKicker, 'CHEMISTRY', 'daily 허브 라벨');
  eq(d1._angles.join(','), '210,330', 'daily 궤도 각도');
  ok(d1._points.length === 2 && d1._points[0].x < 540 && d1._points[1].x > 540 && Math.abs(d1._points[0].y - d1._points[1].y) < 1e-6 && Math.abs((d1._points[0].x + d1._points[1].x) / 2 - 540) < 1e-6, 'daily 대칭 궤도점');
  eq(d1.filename, 'usverse-story-daily-2026-12-24.png', 'daily 파일명');
  eq(d1.shareText, '오늘 너랑 나 몇 점?', 'daily 공유 문구');
  ok(!/NaN|undefined/.test(dd(d1)), 'daily NaN/undefined 없음');
  ok(!/1999-11-28|1995-01-14/.test(dd(d1)), 'daily 생년월일 미노출');
  eq(dd(d2), dd(d1), 'daily 다크 데이터 동일');
  eq(dd(SH.models.daily({ me, friend: fr, result: r, dateStr: D, theme: 'light' })), dd(d1), 'daily 결정론');
  const d25 = SH.models.daily({ me, friend: fr, result: S.pairCompatibility(me, fr, '2026-12-25'), dateStr: '2026-12-25', theme: 'light' });
  eq(d25.dateDot, '2026.12.25 금', 'daily 다른 날짜 표기');
  ok(dd(d25) !== dd(d1), 'daily 날짜별 변화');
  const bareD = SH.models.daily({ me, friend: bare, result: S.pairCompatibility(me, bare, D), dateStr: D, theme: 'light' });
  ok(bareD.best.why && bareD.warn.why && bareD.energy.every(e => e.value >= 30 && e.value <= 97), 'daily 정보 없는 친구');
  ok(!/NaN|undefined/.test(dd(bareD)), 'daily 정보 없는 친구 NaN 없음');
  // 60일 × 친구 전수: 밸런스 범위·문구 누락 없음
  let dbad = 0, ddd = '2026-12-01';
  for (let i = 0; i < 60; i++) {
    for (const f of friends) {
      const rr = S.pairCompatibility(me, f, ddd);
      const mm = SH.models.daily({ me, friend: f, result: rr, dateStr: ddd, theme: 'light' });
      if (/NaN|undefined/.test(dd(mm)) || !mm.best.tag || !mm.warn.why || mm.headline.hl !== rr.verdict || !mm.energy.every(e => e.value >= 30 && e.value <= 97)) dbad++;
    }
    ddd = S.addDays(ddd, 1);
  }
  eq(dbad, 0, 'daily 60일 전수 정상');
}

/* 8. MBTI 궁합 2인 카드 v13 (v10 디자인 통일) */
{
  const dp = S.dayPillar(D);
  const info = M.breakdown('ENFP', 'INFJ', D, dp);
  const m1 = SH.models.mbti({ me, myType: 'ENFP', targetType: 'INFJ', info, dateStr: D, theme: 'light' });
  const m2 = SH.models.mbti({ me, myType: 'ENFP', targetType: 'INFJ', info, dateStr: D, theme: 'dark' });
  const md = (x) => JSON.stringify({ title: x.title, badge: x.badge, dateDot: x.dateDot, score: x.score, verdict: x.verdict, headline: x.headline, best: x.best, warn: x.warn, energy: x.energy, tipLabel: x.tipLabel, tip: x.tip, footerQ: x.footerQ, hubKicker: x.hubKicker, hubCaption: x.hubCaption, members: x.members.map(m => ({ n: m.name, b: m.badge, meta: m.meta, e: m.elemIdx, c: m.ch, col: m.color })), filename: x.filename, shareText: x.shareText });
  eq(m1.kind, 'mbti', 'mbti kind');
  eq(m1.badge, 'MBTI 궁합', 'mbti 배지');
  eq(m1.title, '지민 × INFJ', 'mbti 제목');
  eq(m1.dateDot, '2026.12.24 목', 'mbti 날짜');
  eq(m1.score, info.score, 'mbti 점수 = breakdown.score');
  eq(m1.verdict, M.verdict(info.score), 'mbti verdict');
  eq(m1.members.length, 2, 'mbti 멤버 2');
  eq(m1.members[0].badge, '나', 'mbti 나 뱃지');
  eq(m1.members[1].badge, '상대', 'mbti 상대 뱃지');
  eq(m1.members[0].meta, 'ENFP · 목', 'mbti 나 meta');
  eq(m1.members[1].name, 'INFJ', 'mbti 상대 이름 = 유형');
  eq(m1.members[1].meta, '선의의 옹호자', 'mbti 상대 meta = 유형 별명');
  ok(m1.members[1].ch && /^#[0-9A-F]{6}$/.test(m1.members[1].color), 'mbti 상대 캐릭터·색');
  eq(m1.best.label, '잘 맞는 포인트', 'mbti best 라벨');
  eq(m1.warn.label, '부딪힐 포인트', 'mbti warn 라벨');
  eq(m1.best.score, info.score, 'mbti best 점수');
  eq(m1.warn.score, null, 'mbti warn 점수 없음');
  ok(m1.best.tag && m1.best.why && m1.warn.tag && m1.warn.why, 'mbti 포인트 채움');
  eq(m1.headline.hl, M.verdict(info.score), 'mbti 헤드라인 강조 = verdict');
  eq(m1.energy.map(e => e.label).join(','), '케미,대화,텐션,안정감', 'mbti 밸런스 4지표');
  ok(m1.energy.every(e => e.value >= 30 && e.value <= 97), 'mbti 밸런스 범위');
  ok(m1.tipLabel === '오늘의 팁' && m1.tip.indexOf('·') > 0, 'mbti 추천 스트립');
  eq(m1.footerQ, '오늘 너랑 나 몇 점?', 'mbti 푸터 문구');
  eq(m1.hubKicker, 'MBTI MATCH', 'mbti 허브 라벨');
  eq(m1.hubCaption, '기본 ' + info.baseScore + ' · 오늘 ' + (info.delta > 0 ? '+' : '') + info.delta, 'mbti 허브 캡션');
  eq(m1.filename, 'usverse-story-mbti-ENFP-INFJ-2026-12-24.png', 'mbti 파일명');
  eq(m1.shareText, '오늘 너랑 나 몇 점?', 'mbti 공유 문구');
  ok(!/NaN|undefined/.test(md(m1)), 'mbti NaN/undefined 없음');
  ok(!/1999-11-28|1995-01-14/.test(md(m1)), 'mbti 생년월일 미노출');
  eq(md(m2), md(m1), 'mbti 다크 데이터 동일');
  eq(md(SH.models.mbti({ me, myType: 'ENFP', targetType: 'INFJ', info, dateStr: D, theme: 'light' })), md(m1), 'mbti 결정론');
  // 음수 보정일(2026-12-23 신미일 금·토 → ENFP×INTJ 85 -3 = 82)
  const d23 = '2026-12-23';
  const i23 = M.breakdown('ENFP', 'INTJ', d23, S.dayPillar(d23));
  const m23 = SH.models.mbti({ me, myType: 'ENFP', targetType: 'INTJ', info: i23, dateStr: d23, theme: 'light' });
  eq(i23.delta, -3, '2026-12-23 ENFP×INTJ 보정 -3');
  eq(m23.score, 82, 'mbti 2026-12-23 점수 82');
  eq(m23.hubCaption, '기본 85 · 오늘 -3', 'mbti 음수 보정 캡션');
  eq(m23.verdict, M.verdict(82), 'mbti 2026-12-23 verdict');
  // 16유형 × 14일 전수
  let mbad = 0;
  for (let i = 0; i < 14; i++) {
    const dt = S.addDays('2026-12-18', i);
    const dpp = S.dayPillar(dt);
    for (const t of M.TYPES) {
      const ii = M.breakdown('ENFP', t, dt, dpp);
      const mm = SH.models.mbti({ me, myType: 'ENFP', targetType: t, info: ii, dateStr: dt, theme: 'light' });
      if (/NaN|undefined/.test(md(mm)) || !mm.best.tag || !mm.warn.why || mm.score !== ii.score || mm.headline.hl !== M.verdict(ii.score) || !mm.energy.every(e => e.value >= 30 && e.value <= 97)) mbad++;
    }
  }
  eq(mbad, 0, 'mbti 16유형×14일 전수 정상');
  // 같은 유형
  const same = SH.models.mbti({ me, myType: 'ENFP', targetType: 'ENFP', info: M.breakdown('ENFP', 'ENFP', D, dp), dateStr: D, theme: 'light' });
  ok(same.best.tag === '같은 유형' || same.best.why.indexOf('같은 유형') >= 0, 'mbti 같은 유형 포인트');
  ok(!/NaN|undefined/.test(md(same)), 'mbti 같은 유형 NaN 없음');
}

/* 9. v14 대칭성 — dailyModel(A,B) vs dailyModel(B,A), mbtiModel(A,B) vs mbtiModel(B,A) */
{
  const NAMES = ['가온', '나래', '다온', '라온', '마루', '바다', '사랑', '아라', '자은', '차오', '카이', '타니', '파도', '하늘', '가비', '나비', '다비', '라비', '마비', '바비', '세라', '아린', '지오', '유진'];
  const MB16 = ['ISTJ', 'ISFJ', 'INFJ', 'INTJ', 'ISTP', 'ISFP', 'INFP', 'INTP', 'ESTP', 'ESFP', 'ENFP', 'ENTP', 'ESTJ', 'ESFJ', 'ENFJ', 'ENTJ'];
  const people = NAMES.map((nm, i) => ({
    name: nm, ch: String.fromCharCode(65 + (i % 26)), color: '#D3F5DC',
    birthDate: S.addDays('1990-04-11', i * 53 + (i % 4)), birthTime: i % 2 ? '09:30' : '', mbti: MB16[i % 16]
  }));
  function invite(p) {
    const b = S.pillarsFromBirth(p.birthDate, p.birthTime);
    return { name: p.name, ch: p.ch, color: p.color, pillar: b.day.idx, yearBranch: b.year.branch, mbti: p.mbti, source: 'invite' };
  }
  function dm(me, fr, date) {
    return SH.models.daily({ me, friend: fr, result: S.pairCompatibility(me, fr, date), dateStr: date, theme: 'light' });
  }
  const cardSig = (m) => JSON.stringify([m.score, m.verdict, m.headline, m.best.score, m.best.tag, m.warn.tag, m.warn.why, m.energy, m.tipLabel, m.tip, m.footerQ, m.hubKicker]);
  const cdates = ['2026-12-24', '2026-12-25', '2026-07-07'];
  let dAsym = [], devAsym = [], dChecked = 0;
  for (let i = 0; i < people.length; i++) for (let j = i + 1; j < people.length; j++) for (const date of cdates) {
    const A = people[i], B = people[j];
    const m1 = dm(A, B, date), m2 = dm(B, A, date);
    dChecked++;
    if (cardSig(m1) !== cardSig(m2)) dAsym.push(A.name + '↔' + B.name + '@' + date + ' ' + cardSig(m1) + ' vs ' + cardSig(m2));
    // 다른 기기: 지구 기기(me=A, friend=초대 B) vs 주디 기기(me=B, friend=초대 A)
    const v1 = dm(A, invite(B), date), v2 = dm(B, invite(A), date);
    if (cardSig(v1) !== cardSig(v2)) devAsym.push(A.name + '↔' + B.name + '@' + date);
    // 베스트 이유(관점 문구)만 미러링: 내 X·상대 Y → 내 Y·상대 X
    const ca = S.pillarsFromBirth(A.birthDate, A.birthTime).day, cb = S.pillarsFromBirth(B.birthDate, B.birthTime).day;
    const preA = S.ELEM_NAMES[ca.stemEl] + '·' + S.ELEM_NAMES[cb.stemEl] + ' ';
    const preB = S.ELEM_NAMES[cb.stemEl] + '·' + S.ELEM_NAMES[ca.stemEl] + ' ';
    if (v1.best.why.indexOf(preA) !== 0) dAsym.push('whyA ' + v1.best.why + ' != ' + preA);
    if (v2.best.why.indexOf(preB) !== 0) dAsym.push('whyB ' + v2.best.why + ' != ' + preB);
  }
  eq(dAsym.length, 0, 'v14 dailyModel(A,B)↔(B,A) 완전 일치 (' + dChecked + '회) ' + dAsym.slice(0, 3).join(' ; '));
  eq(devAsym.length, 0, 'v14 dailyModel 다른 기기(초대 친구) 일치 ' + devAsym.slice(0, 3).join(' ; '));
  ok(dChecked >= 300, 'dailyModel 대칭 검증 ' + dChecked + '회');
  console.log('  v14 일일 카드 대칭: ' + dChecked + '회 비교 — 점수·4지표·추천·주의·헤드라인·태그 불일치 0');

  // 지구 × 주디 실사용 회귀 (다른 기기 구성)
  const jiguMe = { name: '지구', ch: 'G', color: '#FFF3DC', birthDate: '1996-05-31', birthTime: '', mbti: 'ESTP' };
  const jiguInv = { name: '지구', ch: 'G', color: '#FFF3DC', pillar: 4, yearBranch: 0, mbti: 'ESTP' };
  const judiInv = { name: '주디', ch: 'J', color: '#FFD3BF', pillar: 51, yearBranch: 1, mbti: 'ENFJ' };
  const judiMe = { name: '주디', ch: 'J', color: '#FFD3BF', birthDate: '1997-03-14', birthTime: '', mbti: 'ENFJ' };
  for (const date of ['2026-12-24', '2026-12-25']) {
    const g = dm(jiguMe, judiInv, date), j = dm(judiMe, jiguInv, date);
    eq(cardSig(g), cardSig(j), '지구↔주디 dailyModel ' + date + ' 완전 일치');
    eq(g.best.why, '토·목 ' + S.elementRelation(0, 2).label, '지구 화면 베스트 이유(토·목 나를 누르는 기운)');
    eq(j.best.why, '목·토 ' + S.elementRelation(2, 0).label, '주디 화면 베스트 이유(목·토 내가 누르는 기운)');
  }

  // MBTI 궁합 카드 — 유형 16종 쌍 전수 × 날짜 3일
  const meA = { name: '지민', ch: 'J', color: '#FFF3DC', birthDate: '1999-11-28', birthTime: '', mbti: 'ENFP' };
  const meB = { name: '하윤', ch: 'H', color: '#FFD3BF', birthDate: '1995-01-14', birthTime: '', mbti: 'INFJ' };
  const mbtiSig = (m) => JSON.stringify([m.score, m.verdict, m.headline, m.best.score, m.best.tag, m.best.why, m.warn.tag, m.warn.why, m.energy, m.tipLabel, m.tip, m.footerQ, m.hubKicker, m.hubCaption]);
  let mAsym = [], mChecked = 0;
  for (const date of cdates) {
    const dp = S.dayPillar(date);
    for (let i = 0; i < M.TYPES.length; i++) for (let j = i + 1; j < M.TYPES.length; j++) {
      const ta = M.TYPES[i], tb = M.TYPES[j];
      const ia = M.breakdown(ta, tb, date, dp), ib = M.breakdown(tb, ta, date, dp);
      mChecked++;
      if (ia.score !== ib.score || ia.baseScore !== ib.baseScore || ia.delta !== ib.delta || ia.reason !== ib.reason) mAsym.push('breakdown ' + ta + '×' + tb + '@' + date);
      const pA = Object.assign({}, meA, { mbti: ta }), pB = Object.assign({}, meB, { mbti: tb });
      const m1 = SH.models.mbti({ me: pA, myType: ta, targetType: tb, info: ia, dateStr: date, theme: 'light' });
      const m2 = SH.models.mbti({ me: pB, myType: tb, targetType: ta, info: ib, dateStr: date, theme: 'light' });
      if (mbtiSig(m1) !== mbtiSig(m2)) mAsym.push(ta + '×' + tb + '@' + date + ' ' + mbtiSig(m1) + ' vs ' + mbtiSig(m2));
      if (M.dailyTip(ta, tb, date) !== M.dailyTip(tb, ta, date)) mAsym.push('dailyTip ' + ta + '×' + tb + '@' + date);
      if (M.line(ta, tb) !== M.line(tb, ta)) mAsym.push('line ' + ta + '×' + tb);
    }
  }
  eq(mAsym.length, 0, 'v14 MBTI 카드·breakdown A×B↔B×A 완전 일치 (' + mChecked + '회) ' + mAsym.slice(0, 3).join(' ; '));
  ok(mChecked >= 300, 'mbti 대칭 검증 ' + mChecked + '회');
  console.log('  v14 MBTI 카드 대칭: ' + mChecked + '회 비교 — 점수·4지표·팁·포인트·헤드라인 불일치 0');
}

console.log('결과: pass ' + pass + ' / fail ' + fail);
if (fail) process.exit(1);
