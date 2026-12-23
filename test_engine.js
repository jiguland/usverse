/* usverse 엔진 테스트 (node documents/usverse_app/test_engine.js) */
const path = require('path');
const S = require(path.join(__dirname, 'saju.js'));
const M = require(path.join(__dirname, 'mbti.js'));
globalThis.USVERSE_MBTI = M;

let pass = 0, fail = 0;
function ok(cond, msg) {
  if (cond) { pass++; }
  else { fail++; console.error('✗ FAIL:', msg); }
}
function eq(a, b, msg) { ok(a === b, msg + ' (got ' + a + ', want ' + b + ')'); }

/* 1. 60갑자 일진 기준일 검증 */
const refs = [
  ['2026-12-23', '신미'], ['2000-01-01', '무오'], ['2000-01-07', '갑자'],
  ['1985-03-10', '무신'], ['1990-05-15', '경진'], ['1993-11-20', '을사'],
  ['1997-07-07', '경술'], ['1988-11-02', '신유'], ['2026-11-02', '경진'],
  ['2026-12-22', '경오'], ['1996-05-31', '무진']
];
refs.forEach(([d, want]) => {
  const p = S.parseDateStr(d);
  const idx = S.dayPillarIndex(p.y, p.m, p.d);
  const pl = S.pillarFromIndex(idx);
  eq(pl.name, want, '일진 ' + d);
});

/* 2. 연·월·일주 (2026-12-23 = 병오년 경자월 신미일) */
const ti = S.todayInfo('2026-12-23');
eq(ti.year.name, '병오', '연주 2026-12-23');
eq(ti.month.name, '경자', '월주 2026-12-23');
eq(ti.day.name, '신미', '일주 2026-12-23');
eq(ti.day.idx, 7, '일주 index 7');
eq(ti.label, '병오년 경자월 신미일', 'todayInfo label');

/* 3. 생년월일 → 기둥 */
const b = S.pillarsFromBirth('1996-05-31', '');
eq(b.day.name, '무진', '1996-05-31 일주');
eq(b.year.name, '병자', '1996-05-31 연주');
eq(b.counts.reduce((a, c) => a + c, 0), 6, '3기둥 오행 합 6');
const b2 = S.pillarsFromBirth('1996-05-31', '09:30');
eq(b2.counts.reduce((a, c) => a + c, 0), 8, '4기둥 오행 합 8');
ok(b2.hour && b2.hour.name.length === 2, '시주 있음');
ok(S.pillarsFromBirth('1996-02-30') === null, '잘못된 생일 null');
ok(S.pillarsFromBirth('') === null, '빈 생일 null');
ok(!!S.pillarsFromBirth('1996-05-31', '14:46').hour, 'HH:MM 시주 파싱');
ok(S.pillarsFromBirth('1996-05-31', '').hour === null, '빈 시간 → 시주 없음');
ok(S.pillarsFromBirth('1996-05-31', '24:00').hour === null, '24:00 시주 없음');

/* 4. 오늘의 운세 결정성 + 날짜별 변화 */
const me = { name: '고민정', ch: 'C', color: '#D3F5DC', birthDate: '1996-05-31', birthTime: '09:30', mbti: 'ENFP' };
const f1 = S.dailyFortune(me, '2026-12-23');
const f1b = S.dailyFortune(me, '2026-12-23');
eq(JSON.stringify(f1), JSON.stringify(f1b), '같은 날 운세 동일');
ok(f1.score >= 30 && f1.score <= 99, '점수 범위');
ok(typeof f1.verdict === 'string' && f1.verdict.length > 0, 'verdict');
ok(['money', 'work', 'love', 'relation', 'condition'].every(k => f1.sub[k] && f1.sub[k].score >= 10 && f1.sub[k].tip), '5개 영역');
ok(f1.luck.color && f1.luck.color.hex && f1.luck.number >= 1 && f1.luck.number <= 9 && f1.luck.hour.range, '행운 3종');
ok(f1.elements.pct.length === 5 && f1.elements.pct.reduce((a, c) => a + c, 0) >= 98, '오행 bars');
ok(!/NaN|undefined|null/.test(JSON.stringify(f1)), 'NaN/undefined 없음');

const scores = [];
let d = '2026-12-01';
for (let i = 0; i < 60; i++) { scores.push(S.dailyFortune(me, d).score); d = S.addDays(d, 1); }
const uniq = new Set(scores);
ok(uniq.size >= 18, '60일 점수 다양성 (' + uniq.size + '종)');
ok(Math.min(...scores) >= 30 && Math.max(...scores) <= 99, '60일 범위 ' + Math.min(...scores) + '~' + Math.max(...scores));
const verdicts = new Set(scores.map(S.verdictForScore));
ok(verdicts.size >= 4, 'verdict 종류 ' + verdicts.size);
const moods = new Set(scores.map(S.moodFromScore));
ok(moods.size >= 3, 'mood 종류 ' + moods.size);
console.log('  fortune 60일 점수:', Math.min(...scores) + '~' + Math.max(...scores), '평균', (scores.reduce((a, c) => a + c, 0) / 60).toFixed(1), '고유값', uniq.size);
// 문구 톤 점검: 운세·궁합에 반말/어색한 지시형이 없어야 한다
{
  const badCopy = /무리만 말기|지출 가봐|물 많이|안부 묻기|가볍게 대화|흐름이 좋아|가볍게 시작|웃으며 넘기기|먼저 움직여|오늘은 쉬어|한 박자 쉬어|약속 비우기|고집 부리지 않기|말 빠르게 X|먼저 말 걸기|짧게 만나기|긴 얘기 피하기|한 명씩 말하기|역할 나누기|약속 시간 엄수/;
  let hits = 0, dd = '2026-01-01';
  for (let i = 0; i < 120; i++) {
    const f = S.dailyFortune(me, dd);
    if (badCopy.test(JSON.stringify(f))) hits++;
    dd = S.addDays(dd, 1);
  }
  eq(hits, 0, '운세 120일 반말 문구 없음');
}

/* 5. 궁합 — 다양한 친구 유형 */
const inviteCode = S.encodeInvite(me);
const inv = S.decodeInvite(inviteCode);
ok(inv && inv.n === '고민정' && inv.c === 'C' && inv.d === S.pillarFromIndex(S.dayPillarIndex(1996, 5, 31)).idx, '초대 인코딩/디코딩');
ok(!/1996|05-31|birth/i.test(JSON.stringify(inv)), '초대 페이로드에 생일 원문 없음');
const decodedJson = Buffer.from(inviteCode.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');
ok(decodedJson.indexOf('1996') === -1 && decodedJson.indexOf('31') === -1, '초대 코드에 생일 없음: ' + decodedJson);

const friends = [
  { id: 'f1', name: '수지', ch: 'F', color: '#FFD3BF', source: 'invite', pillar: inv.d, yearBranch: inv.y, mbti: 'INFJ' },
  { id: 'f2', name: '민주', ch: 'M', color: '#DDD0FF', source: 'manual', birthDate: '2000-08-15', birthTime: '', mbti: '' },
  { id: 'f3', name: '상사', ch: 'B', color: '#C7E5FF', source: 'manual', zodiac: 6, mbti: 'ESTJ' },
  { id: 'f4', name: '크러시', ch: 'T', color: '#FFB7C5', source: 'manual', mbti: 'INTJ' },
  { id: 'f5', name: '아는사람', ch: 'A', color: '#FFF3DC', source: 'manual' }
];
const list1 = S.dailyCompatList(me, friends, '2026-12-23');
const list1b = S.dailyCompatList(me, friends, '2026-12-23');
eq(JSON.stringify(list1.map(x => x.score)), JSON.stringify(list1b.map(x => x.score)), '궁합 같은 날 동일');
ok(list1.every(x => x.score >= 24 && x.score <= 99 && x.verdict && x.synergy && x.caution && x.action && x.method), '궁합 필드');
ok(!/NaN|undefined/.test(JSON.stringify(list1)), '궁합 NaN 없음');
{
  const badCopy = /가볍게 대화|고집 부리지 않기|말 빠르게 X|먼저 말 걸기|짧게 만나기|긴 얘기 피하기|한 명씩 말하기|역할 나누기|약속 시간 엄수|산책 같이|같이 먹기/;
  let chits = 0, ddc = '2026-01-01';
  for (let i = 0; i < 40; i++) {
    const arr = S.dailyCompatList(me, friends, ddc);
    const gr = S.groupChemistry(me, friends.slice(0, 3), ddc);
    if (badCopy.test(JSON.stringify([arr, gr]))) chits++;
    ddc = S.addDays(ddc, 1);
  }
  eq(chits, 0, '궁합·모임 40일 반말 문구 없음');
}
console.log('  궁합 2026-12-23:', list1.map(x => x.friend.name + ' ' + x.score + ' ' + x.verdict + ' [' + x.method + ']').join(' | '));

const scoresByDate = {};
['2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26'].forEach(dd => { scoresByDate[dd] = S.dailyCompatList(me, friends, dd).map(x => x.score); });
const dayDiff = new Set(Object.values(scoresByDate).map(a => a.join(',')));
ok(dayDiff.size >= 4, '날짜별 궁합 변화 (' + dayDiff.size + '종/5일)');
console.log('  날짜별 궁합(수지):', Object.keys(scoresByDate).map(k => k.slice(5) + ':' + scoresByDate[k][0]).join(' '));

/* 6. 모임 케미 (나 + 2~5명) */
const grp = S.groupChemistry(me, friends.slice(0, 3), '2026-12-23');
ok(grp.members.length === 4 && grp.pairs.length === 6, '4인 모임 쌍 6개');
ok(grp.score >= 20 && grp.score <= 99 && grp.verdict && grp.best && grp.worst && grp.caution && grp.action, '모임 케미 필드');
ok(!/NaN|undefined/.test(JSON.stringify(grp)), '모임 NaN 없음');
const grp6 = S.groupChemistry(me, friends, '2026-12-23');
ok(grp6.members.length === 6 && grp6.pairs.length === 15, '6인 모임 쌍 15개');
console.log('  모임 4인:', grp.score, grp.verdict, '/ 6인:', grp6.score, grp6.verdict);

/* 7. 지지 관계 표 검증 */
eq(S.branchRelation(0, 1).type, 'yukhap', '자축 육합');
eq(S.branchRelation(0, 6).type, 'chung', '자오 충');
eq(S.branchRelation(0, 4).type, 'samhap', '자진 삼합');
eq(S.branchRelation(2, 5).type, 'hyung', '인사 형');
eq(S.branchRelation(0, 7).type, 'hae', '자미 해');

/* 8. MBTI — 기본 궁합 + 오늘 일진(60갑자) 오행 보정, 랜덤 없음 */
ok(M.TYPES.length === 16, '16유형');
const dp23 = S.dayPillar('2026-12-23');
eq(dp23.name, '신미', '2026-12-23 일진 신미');
eq(dp23.stemElName, '금', '신미 천간 금');
eq(dp23.branchElName, '토', '신미 지지 토');
const r1 = M.dailyRank('ENFP', '2026-12-23', dp23);
const r1b = M.dailyRank('ENFP', '2026-12-23', S.dayPillar('2026-12-23'));
eq(JSON.stringify(r1), JSON.stringify(r1b), 'MBTI 같은 날 동일');
ok(r1.length === 16 && r1.every(x => x.score >= 30 && x.score <= 99 && x.baseScore && typeof x.delta === 'number' && x.verdict && x.grade && x.tip && x.reason), 'MBTI 16행 필드');
ok(r1.every(x => x.score === Math.max(30, Math.min(99, x.baseScore + x.delta))), 'MBTI 점수 = clamp(기본 + 오늘 보정)');
ok(r1.every(x => Number.isInteger(x.delta) && x.delta >= -5 && x.delta <= 5), 'MBTI 보정 -5..+5 정수');
ok(r1.every(x => /^[목화토금수] 기운 · /.test(x.reason)), 'MBTI 이유 = 오늘 오행 기운');
ok(r1.every((x, i) => i === 0 || r1[i - 1].score >= x.score), 'MBTI 내림차순');
const top1 = r1.find(x => x.type === 'INTJ');
eq(top1.baseScore, 85, 'ENFP×INTJ 기본 85');
eq(top1.delta, -3, '신미일(금·토) ENFP×INTJ 보정 -3 (금 T×F)');
eq(top1.score, 82, 'ENFP×INTJ 오늘 점수 82');
ok(top1.reason.indexOf('금 기운') === 0 && top1.reason.indexOf('말투') !== -1, 'ENFP×INTJ 이유: ' + top1.reason);
const grades = new Set(r1.map(x => x.grade));
ok(grades.has('최고') && grades.has('보통') && grades.has('주의'), 'MBTI 등급 3종: ' + [...grades].join(','));
// 랜덤 제로: 같은 오행이면 다른 날짜라도 점수·보정·이유가 똑같아야 한다
const rAny = M.dailyRank('ENFP', '2026-01-01', { stemEl: dp23.stemEl, branchEl: dp23.branchEl });
eq(JSON.stringify(rAny.map(x => [x.type, x.baseScore, x.delta, x.score, x.reason])), JSON.stringify(r1.map(x => [x.type, x.baseScore, x.delta, x.score, x.reason])), 'MBTI 점수는 날짜 해시가 아니라 오행으로만 결정');
// 다음 날 임신일(수·금) — 일진이 바뀌면 점수도 투명하게 바뀐다
const dp24 = S.dayPillar('2026-12-24');
eq(dp24.name, '임신', '2026-12-24 일진 임신');
eq(dp24.stemElName, '수', '임신 천간 수');
eq(dp24.branchElName, '금', '임신 지지 금');
const r2 = M.dailyRank('ENFP', '2026-12-24', dp24);
ok(r2.every(x => x.score === Math.max(30, Math.min(99, x.baseScore + x.delta))), 'MBTI 다음 날도 기본 + 보정');
ok(r2.some((x, i) => x.score !== r1[i].score), 'MBTI 날짜별 점수 변동 (일진 오행)');
const r2map = {}; r2.forEach(x => { r2map[x.type] = x; });
let tipVary = 0;
r1.forEach(x => { if (r2map[x.type].tip !== x.tip) tipVary++; });
ok(tipVary >= 6, 'MBTI 오늘의 포인트 날짜별 변동 ' + tipVary + '/16');
const allTips = [...new Set([...r1, ...r2].map(x => x.tip))];
ok(allTips.every(t => t && !/(해봐|가봐|하기|말기|줘|어$|마$)/.test(t)), 'MBTI 포인트 단답 명사형');
const allReasons = [...new Set([...r1, ...r2].map(x => x.reason))];
ok(allReasons.every(t => /^[목화토금수] 기운 · /.test(t) && !/(해봐|가봐|하기|말기|줘|어$|마$)/.test(t)), 'MBTI 이유 단답 명사형: ' + allReasons.join(', '));
// 오행별 보정 규칙 직접 확인
elementModsChecks();
function elementModsChecks() {
  eq(M.elementMods(0, 'ENFP', 'INFJ'), 3, '목: N×N +3');
  eq(M.elementMods(0, 'ENFP', 'INFP'), 3, '목: P×P +3');
  eq(M.elementMods(0, 'ISTJ', 'ESTJ'), -1, '목: S×J -1');
  eq(M.elementMods(1, 'ENFP', 'ENFJ'), -3, '화: E×E -3');
  eq(M.elementMods(1, 'INTJ', 'ENTJ'), -3, '화: T×T -3');
  eq(M.elementMods(1, 'ENFP', 'INFJ'), 2, '화: E×I +2');
  eq(M.elementMods(2, 'ISTJ', 'ESTJ'), 3, '토: J×J +3');
  eq(M.elementMods(2, 'ENFP', 'INFP'), -2, '토: P×P -2');
  eq(M.elementMods(3, 'ENFP', 'INTJ'), -3, '금: T×F -3');
  eq(M.elementMods(3, 'INTJ', 'ENTJ'), 2, '금: T×T +2');
  eq(M.elementMods(4, 'ENFP', 'INFJ'), 3, '수: N×F +3');
  eq(M.elementMods(4, 'ISTJ', 'INTJ'), 2, '수: I×I +2');
  eq(M.elementMods(4, 'ESTJ', 'ENTJ'), -1, '수: T×T -1');
}
console.log('  MBTI ENFP 2026-12-23 상위:', r1.slice(0, 5).map(x => x.type + ' ' + x.baseScore + (x.delta >= 0 ? '+' : '') + x.delta + '=' + x.score + ' ' + x.reason).join(' | '));
console.log('  MBTI ENFP 2026-12-24 상위:', r2.slice(0, 5).map(x => x.type + ' ' + x.baseScore + (x.delta >= 0 ? '+' : '') + x.delta + '=' + x.score + ' ' + x.reason).join(' | '));
ok(M.dailyRank('', '2026-12-23').length === 0, 'MBTI 없으면 빈 배열');

/* 9. 점수 범위 전수 점검 (1년 × MBTI) */
let bad = 0;
for (let i = 0; i < 365; i++) {
  const dd = S.addDays('2026-01-01', i);
  const f = S.dailyFortune(me, dd);
  if (!(f.score >= 30 && f.score <= 99) || /NaN|undefined/.test(JSON.stringify(f))) bad++;
}
eq(bad, 0, '1년 운세 전수 점검');

console.log('\n결과: pass ' + pass + ' / fail ' + fail);
process.exit(fail ? 1 : 0);
