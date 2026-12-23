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

/* 8. MBTI */
ok(M.TYPES.length === 16, '16유형');
const r1 = M.dailyRank('ENFP', '2026-12-23');
const r1b = M.dailyRank('ENFP', '2026-12-23');
eq(JSON.stringify(r1), JSON.stringify(r1b), 'MBTI 같은 날 동일');
ok(r1.length === 16 && r1.every(x => x.score >= 30 && x.score <= 99 && x.verdict && x.grade), 'MBTI 16행');
ok(r1.every((x, i) => i === 0 || r1[i - 1].score >= x.score), 'MBTI 내림차순');
const grades = new Set(r1.map(x => x.grade));
ok(grades.has('최고') && grades.has('보통') && grades.has('주의'), 'MBTI 등급 3종: ' + [...grades].join(','));
const r2 = M.dailyRank('ENFP', '2026-12-24');
ok(JSON.stringify(r1.map(x => x.score)) !== JSON.stringify(r2.map(x => x.score)), 'MBTI 날짜별 변화');
let mbtiVary = 0;
for (let i = 0; i < 16; i++) if (r1[i].score !== r2[i].score || r1[i].type !== r2[i].type) mbtiVary++;
ok(mbtiVary >= 8, 'MBTI 날짜별 변동 항목 ' + mbtiVary + '/16');
console.log('  MBTI ENFP 2026-12-23 상위:', r1.slice(0, 5).map(x => x.type + ' ' + x.score).join(', '), '| 하위:', r1.slice(-3).map(x => x.type + ' ' + x.score).join(', '));
console.log('  MBTI ENFP 2026-12-24 상위:', r2.slice(0, 5).map(x => x.type + ' ' + x.score).join(', '));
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
