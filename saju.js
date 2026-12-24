/* usverse · saju.js
 * 60갑자 일진(일주) · 오행 상생상극 · 지지 육합/삼합/충/형/해 기반 궁합 엔진
 * - 일주 공식: (JDN + 49) mod 60  (0 = 甲子). 2000-01-01 = 戊午(54)로 검증됨.
 * - 연주: 입춘(2/4) 기준, 월주: 24절기 입절일 근사, 시주: 오호둔.
 * - 같은 날은 항상 같은 결과, 날짜가 바뀌면 결과가 바뀐다.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.USVERSE_SAJU = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  /* ───────────────────────── 기본 상수 ───────────────────────── */
  var STEMS = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'];
  var STEMS_HANJA = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
  var BRANCHES = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'];
  var BRANCHES_HANJA = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  var ZODIAC = ['쥐', '소', '호랑이', '토끼', '용', '뱀', '말', '양', '원숭이', '닭', '개', '돼지'];
  var ELEM_NAMES = ['목', '화', '토', '금', '수'];
  var ELEM_HANJA = ['木', '火', '土', '金', '水'];
  var ELEM_HEX = ['#9FD3AE', '#FFB4A8', '#F4D98F', '#D9D4CA', '#A9CFF7'];
  var ELEM_COLORS = [
    { key: '목', name: '연두', hex: '#D3F5DC' },
    { key: '화', name: '코랄핑크', hex: '#FFB7C5' },
    { key: '토', name: '버터', hex: '#FFEFA3' },
    { key: '금', name: '크림', hex: '#FFF3DC' },
    { key: '수', name: '스카이', hex: '#C7E5FF' }
  ];
  // 천간 오행: 갑을=목, 병정=화, 무기=토, 경신=금, 임계=수
  var STEM_ELEM = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4];
  // 지지 오행: 자=수, 축=토, 인=목, 묘=목, 진=토, 사=화, 오=화, 미=토, 신=금, 유=금, 술=토, 해=수
  var BRANCH_ELEM = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];
  // 상생: 목→화→토→금→수→목 / 상극: 목→토→수→화→금→목
  var GEN = [1, 2, 3, 4, 0];
  var CTRL = [2, 3, 4, 0, 1];

  var YUKHAP = [[0, 1], [2, 11], [3, 10], [4, 9], [5, 8], [6, 7]]; // 자축 인해 묘술 진유 사신 오미
  var CHUNG = [[0, 6], [1, 7], [2, 8], [3, 9], [4, 10], [5, 11]]; // 자오 축미 인신 묘유 진술 사해
  var SAMHAP = [[8, 0, 4], [11, 3, 7], [2, 6, 10], [5, 9, 1]]; // 신자진(수) 해묘미(목) 인오술(화) 사유축(금)
  var HYUNG = [[2, 5, 8], [1, 10, 7], [0, 3]]; // 인사신 · 축술미 · 자묘
  var HAE = [[0, 7], [1, 6], [2, 5], [3, 4], [8, 11], [9, 10]]; // 자미 축오 인사 묘진 신해 유술

  var MOODS = [
    { key: 'happy', label: '완전 행복' },
    { key: 'ok', label: '괜찮음' },
    { key: 'basic', label: '기본' },
    { key: 'gloomy', label: '시무룩' },
    { key: 'melted', label: '녹아내림' }
  ];
  var MOOD_KEYS = ['happy', 'ok', 'basic', 'gloomy', 'melted'];

  /* ───────────────────────── 유틸 ───────────────────────── */
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  function hashStr(str) {
    var h = 2166136261 >>> 0;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    h ^= h >>> 16; h = Math.imul(h, 2246822507) >>> 0;
    h ^= h >>> 13; h = Math.imul(h, 3266489909) >>> 0;
    h ^= h >>> 16;
    return h >>> 0;
  }
  function rand01(seed) { return (hashStr(String(seed)) % 1000003) / 1000003; }
  function pick(list, seed) { return list[Math.floor(rand01(seed) * list.length) % list.length]; }

  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function dateStrFromDate(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function parseDateStr(s) {
    var m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String(s || '').trim());
    if (!m) return null;
    var y = +m[1], mo = +m[2], da = +m[3];
    var d = new Date(y, mo - 1, da);
    if (d.getFullYear() !== y || d.getMonth() !== mo - 1 || d.getDate() !== da) return null;
    return { y: y, m: mo, d: da, date: d };
  }
  function addDays(dateStr, delta) {
    var p = parseDateStr(dateStr);
    if (!p) return dateStr;
    var d = new Date(p.y, p.m - 1, p.d + delta);
    return dateStrFromDate(d);
  }
  var WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
  function weekdayOf(dateStr) {
    var p = parseDateStr(dateStr);
    return p ? p.date.getDay() : 0;
  }
  function dateLabel(dateStr) {
    var p = parseDateStr(dateStr);
    if (!p) return '';
    return p.m + '월 ' + p.d + '일 ' + WEEKDAYS[p.date.getDay()] + '요일';
  }
  function shortDateLabel(dateStr) {
    var p = parseDateStr(dateStr);
    return p ? (p.m + '월 ' + p.d + '일') : '';
  }

  /* ───────────────────────── 60갑자 ───────────────────────── */
  function jdn(y, m, d) {
    var a = Math.floor((14 - m) / 12);
    var yy = y + 4800 - a;
    var mm = m + 12 * a - 3;
    return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
  }

  function pillarFromIndex(idx) {
    idx = ((idx % 60) + 60) % 60;
    var s = idx % 10, b = idx % 12;
    var se = STEM_ELEM[s], be = BRANCH_ELEM[b];
    return {
      idx: idx,
      stem: s, branch: b,
      stemName: STEMS[s], branchName: BRANCHES[b],
      stemHanja: STEMS_HANJA[s], branchHanja: BRANCHES_HANJA[b],
      name: STEMS[s] + BRANCHES[b],
      hanja: STEMS_HANJA[s] + BRANCHES_HANJA[b],
      label: STEMS[s] + BRANCHES[b] + '(' + STEMS_HANJA[s] + BRANCHES_HANJA[b] + ')',
      stemEl: se, branchEl: be,
      stemElName: ELEM_NAMES[se], branchElName: ELEM_NAMES[be],
      zodiac: ZODIAC[b]
    };
  }

  function combineIndex(stem, branch) {
    for (var i = stem; i < 60; i += 10) if (i % 12 === branch) return i;
    return 0;
  }

  // 일주(일진) — 절기와 무관한 연속 60일 순환
  function dayPillarIndex(y, m, d) { return ((jdn(y, m, d) + 49) % 60 + 60) % 60; }

  // 연주 — 입춘(2/4) 이후는 그 해, 이전은 전 해
  function yearPillarIndex(y, m, d) {
    var yy = y;
    if (m < 2 || (m === 2 && d < 4)) yy -= 1;
    return ((yy - 4) % 60 + 60) % 60;
  }

  // 월주 — 입절일 근사
  var TERM = { 1: [6, 1], 2: [4, 2], 3: [6, 3], 4: [5, 4], 5: [6, 5], 6: [6, 6], 7: [7, 7], 8: [8, 8], 9: [8, 9], 10: [8, 10], 11: [7, 11], 12: [7, 0] };
  function monthBranchOf(m, d) {
    var t = TERM[m];
    if (d >= t[0]) return t[1];
    var pm = m === 1 ? 12 : m - 1;
    return TERM[pm][1];
  }
  function monthPillarIndex(y, m, d) {
    var ys = yearPillarIndex(y, m, d);
    var yearStem = ys % 10;
    var branch = monthBranchOf(m, d);
    var offset = (branch - 2 + 12) % 12; // 인월 = 0
    var stem = (2 + 2 * (yearStem % 5) + offset) % 10; // 오호둔
    return combineIndex(stem, branch);
  }

  // 시주 — 오호둔 (hour 0~23)
  function hourPillarIndex(dayStemIdx, hour) {
    var h = ((hour % 24) + 24) % 24;
    var branch = Math.floor(((h + 1) % 24) / 2);
    var stem = ((dayStemIdx % 5) * 2 + branch) % 10;
    return combineIndex(stem, branch);
  }

  function hourFromTimeStr(timeStr) {
    var m = /^(\d{1,2}):(\d{1,2})$/.exec(String(timeStr || '').trim());
    if (!m) return null;
    var h = +m[1], mi = +m[2];
    if (h < 0 || h > 23 || mi < 0 || mi > 59) return null;
    return h;
  }

  /* ───────────────────────── 사주 기둥 ───────────────────────── */
  function pillarsFromBirth(birthDate, birthTime) {
    var p = parseDateStr(birthDate);
    if (!p) return null;
    var yIdx = yearPillarIndex(p.y, p.m, p.d);
    var mIdx = monthPillarIndex(p.y, p.m, p.d);
    var dIdx = dayPillarIndex(p.y, p.m, p.d);
    var year = pillarFromIndex(yIdx);
    var month = pillarFromIndex(mIdx);
    var day = pillarFromIndex(dIdx);
    var hour = null;
    var hNum = hourFromTimeStr(birthTime);
    if (hNum !== null) hour = pillarFromIndex(hourPillarIndex(day.stem, hNum));

    var counts = [0, 0, 0, 0, 0];
    [year, month, day].concat(hour ? [hour] : []).forEach(function (pl) {
      counts[pl.stemEl] += 1;
      counts[pl.branchEl] += 1;
    });
    var total = hour ? 8 : 6;
    var pct = counts.map(function (c) { return Math.round((c / total) * 100); });
    var dominantEl = 0;
    counts.forEach(function (c, i) { if (c > counts[dominantEl]) dominantEl = i; });
    var lackingEls = [];
    counts.forEach(function (c, i) { if (c === 0) lackingEls.push(i); });
    return {
      year: year, month: month, day: day, hour: hour,
      counts: counts, pct: pct, total: total,
      dominantEl: dominantEl, lackingEls: lackingEls
    };
  }

  /* ───────────────────────── 오행·지지 관계 ───────────────────────── */
  // otherEl(오늘·상대) → myEl(나) 관계
  function elementRelation(otherEl, myEl) {
    if (otherEl === myEl) return { type: '비화', label: '같은 기운', delta: 2 };
    if (GEN[otherEl] === myEl) return { type: '생아', label: '나를 살리는 기운', delta: 6 };
    if (GEN[myEl] === otherEl) return { type: '아생', label: '내가 살리는 기운', delta: 1 };
    if (CTRL[otherEl] === myEl) return { type: '극아', label: '나를 누르는 기운', delta: -6 };
    return { type: '아극', label: '내가 누르는 기운', delta: 3 }; // 재물
  }

  function inPairs(pairs, a, b) {
    for (var i = 0; i < pairs.length; i++) {
      if ((pairs[i][0] === a && pairs[i][1] === b) || (pairs[i][0] === b && pairs[i][1] === a)) return true;
    }
    return false;
  }
  function inGroup(groups, a, b) {
    for (var i = 0; i < groups.length; i++) {
      if (groups[i].indexOf(a) !== -1 && groups[i].indexOf(b) !== -1) return true;
    }
    return false;
  }

  function branchRelation(a, b) {
    if (a === b) return { type: 'same', label: '같은 지지', delta: 1 };
    if (inPairs(YUKHAP, a, b)) return { type: 'yukhap', label: '육합', delta: 8 };
    if (inPairs(CHUNG, a, b)) return { type: 'chung', label: '충', delta: -10 };
    if (inGroup(SAMHAP, a, b)) return { type: 'samhap', label: '삼합', delta: 5 };
    if (inGroup(HYUNG, a, b)) return { type: 'hyung', label: '형', delta: -4 };
    if (inPairs(HAE, a, b)) return { type: 'hae', label: '해', delta: -3 };
    return { type: 'none', label: '무난', delta: 0 };
  }

  /* ───────────────────────── 오늘 일진 ───────────────────────── */
  function dayPillar(dateStr) {
    var p = parseDateStr(dateStr);
    if (!p) return null;
    return pillarFromIndex(dayPillarIndex(p.y, p.m, p.d));
  }
  function todayInfo(dateStr) {
    var p = parseDateStr(dateStr);
    var day = pillarFromIndex(dayPillarIndex(p.y, p.m, p.d));
    var year = pillarFromIndex(yearPillarIndex(p.y, p.m, p.d));
    var month = pillarFromIndex(monthPillarIndex(p.y, p.m, p.d));
    return {
      dateStr: dateStr,
      day: day, year: year, month: month,
      label: year.name + '년 ' + month.name + '월 ' + day.name + '일'
    };
  }

  /* ───────────────────────── 점수 → 말투 ───────────────────────── */
  function verdictForScore(s) {
    if (s >= 90) return '좋은 기운 가득';
    if (s >= 82) return '좋은 흐름';
    if (s >= 74) return '무난한 하루';
    if (s >= 66) return '가벼운 출발';
    if (s >= 58) return '속도 조절';
    if (s >= 50) return '잠시 멈춤';
    return '무리 금물';
  }
  function gradeOfScore(s) {
    if (s >= 90) return '최고';
    if (s >= 76) return '좋음';
    if (s >= 60) return '무난';
    return '주의';
  }
  function moodFromScore(s) {
    if (s >= 88) return 'happy';
    if (s >= 76) return 'ok';
    if (s >= 60) return 'basic';
    if (s >= 46) return 'gloomy';
    return 'melted';
  }
  function verdictForCompat(s) {
    if (s >= 88) return '찰떡 호흡';
    if (s >= 78) return '좋은 흐름';
    if (s >= 66) return '무난한 사이';
    if (s >= 54) return '가벼운 대화';
    if (s >= 44) return '속도 차이 주의';
    return '잠시 멈춤';
  }
  function gradeOfCompat(s) {
    if (s >= 80) return '최고';
    if (s >= 60) return '보통';
    return '주의';
  }
  function temperatureOf(s) {
    if (s >= 86) return '뜨끈뜨끈';
    if (s >= 72) return '따뜻함';
    if (s >= 58) return '미지근';
    if (s >= 46) return '서늘함';
    return '차가움';
  }

  /* ───────────────────────── 오늘의 운세 ───────────────────────── */
  var SUB_META = {
    money: { label: '금전', high: ['지출 양호', '작은 횡재'], mid: ['지출 절약', '가계부 점검'], low: ['충동지출 주의', '결제 보류'] },
    work: { label: '일', high: ['우선순위 집중', '협업 유리'], mid: ['순서대로', '속도 유지'], low: ['아이디어 메모', '마감 체크'] },
    love: { label: '연애', high: ['감정 표현', '먼저 인사'], mid: ['안부 연락', '대화 추천'], low: ['거리 조절', '여유 있게'] },
    relation: { label: '관계', high: ['만남 추천', '가벼운 대화'], mid: ['경청 우선', '답장 여유'], low: ['오해 주의', '혼자 시간'] },
    condition: { label: '컨디션', high: ['가벼운 산책', '스트레칭'], mid: ['수분 보충', '카페인 조절'], low: ['충분한 휴식', '일찍 취침'] }
  };
  var SUB_KEYS = ['money', 'work', 'love', 'relation', 'condition'];

  function bandOf(s) { return s >= 78 ? 'high' : s >= 55 ? 'mid' : 'low'; }

  function luckFor(tp, birth, seedBase) {
    var myEl = birth.day.stemEl;
    var luckyEl = 0;
    for (var e = 0; e < 5; e++) if (GEN[e] === myEl) { luckyEl = e; break; } // 나를 살리는 인성
    if (birth.lackingEls.length) {
      if (birth.lackingEls.indexOf(tp.stemEl) !== -1) luckyEl = tp.stemEl;
      else if (birth.lackingEls.indexOf(tp.branchEl) !== -1) luckyEl = tp.branchEl;
    }
    var color = ELEM_COLORS[luckyEl];
    var num = 1 + (Math.floor(rand01(seedBase + '|lucknum') * 9) % 9);
    var cands = [];
    for (var b = 0; b < 12; b++) if (BRANCH_ELEM[b] === luckyEl) cands.push(b);
    var br = cands[Math.floor(rand01(seedBase + '|luckhour') * cands.length) % cands.length];
    return { element: luckyEl, elementName: ELEM_NAMES[luckyEl], color: color, number: num, hour: { branch: br, branchName: BRANCHES[br], range: hourRangeLabel(br) } };
  }

  function hourRangeLabel(branchIdx) {
    var start = (branchIdx * 2 + 23) % 24;
    var end = (start + 2) % 24;
    function fmt(h) { return h === 0 ? '0시' : h < 12 ? '오전 ' + h + '시' : h === 12 ? '낮 12시' : '오후 ' + (h - 12) + '시'; }
    return fmt(start) + '~' + fmt(end);
  }

  function dailyFortune(me, dateStr) {
    var t = todayInfo(dateStr);
    var tp = t.day;
    var birth = pillarsFromBirth(me.birthDate, me.birthTime);
    var dayP = birth.day;
    var yearP = birth.year;
    var seedBase = dateStr + '|' + me.birthDate + '|' + (me.birthTime || '') + '|' + (me.name || '');

    var stemRel = elementRelation(tp.stemEl, dayP.stemEl);
    var branchRel = branchRelation(tp.branch, dayP.branch);
    var yearRel = branchRelation(tp.branch, yearP.branch);
    var lackBonus = (birth.lackingEls.indexOf(tp.stemEl) !== -1 || birth.lackingEls.indexOf(tp.branchEl) !== -1) ? 4 : 0;

    var jitter = (rand01(seedBase + '|fortune') - 0.5) * 11; // -5.5 .. +5.5
    var raw = 64 + stemRel.delta * 1.45 + branchRel.delta * 1.9 + yearRel.delta * 0.65 + lackBonus + jitter;
    var score = clamp(Math.round(raw), 30, 99);

    var bias = {
      money: (stemRel.type === '아극' ? 9 : stemRel.type === '극아' ? -9 : 0) + (branchRel.type === 'chung' ? -5 : 0),
      work: (stemRel.type === '생아' ? 8 : stemRel.type === '극아' ? -8 : 0) + (branchRel.type === 'yukhap' ? 4 : 0),
      love: branchRel.delta * 1.4,
      relation: yearRel.delta * 1.8 + branchRel.delta * 0.5,
      condition: lackBonus * 2 - (branchRel.type === 'chung' ? 8 : 0) - (stemRel.type === '극아' ? 6 : 0) + (stemRel.type === '생아' ? 4 : 0)
    };

    var sub = {};
    SUB_KEYS.forEach(function (k, i) {
      var j = (rand01(seedBase + '|sub|' + k) - 0.5) * 20; // -10..+10
      var s = clamp(Math.round(score * 0.78 + 14 + bias[k] * 0.7 + j), 12, 99);
      var meta = SUB_META[k];
      var tipList = meta[bandOf(s)];
      sub[k] = {
        key: k, label: meta.label,
        score: s,
        tip: pick(tipList, seedBase + '|tip|' + k)
      };
    });

    // 오늘 한마디 (단답)
    var oneLinerPool = {
      high: ['기회 포착', '선제 행동', '긍정의 한마디', '작은 행운'],
      mid: ['평소대로', '한 박자 여유', '무리 금물', '정리 한 번'],
      low: ['휴식 우선', '결정 보류', '발언 신중', '일찍 마무리']
    };
    var oneLiner = pick(oneLinerPool[bandOf(score)], seedBase + '|oneliner');

    var luck = luckFor(tp, birth, seedBase);

    return {
      dateStr: dateStr,
      today: t,
      score: score,
      verdict: verdictForScore(score),
      grade: gradeOfScore(score),
      mood: moodFromScore(score),
      sub: sub,
      oneLiner: oneLiner,
      luck: luck,
      relations: { stem: stemRel, branch: branchRel, year: yearRel },
      elements: {
        counts: birth.counts, pct: birth.pct, total: birth.total,
        dominant: ELEM_NAMES[birth.dominantEl],
        lacking: birth.lackingEls.map(function (i) { return ELEM_NAMES[i]; })
      },
      pillars: { year: birth.year, month: birth.month, day: birth.day, hour: birth.hour }
    };
  }

  /* ───────────────────────── MBTI 기본 궁합 (mbti.js 있으면 사용) ───────────────────────── */
  function mbtiBaseSafe(a, b) {
    if (typeof root !== 'undefined' && root && root.USVERSE_MBTI && root.USVERSE_MBTI.base) return root.USVERSE_MBTI.base(a, b);
    // mbti.js 없이도 동작하는 동일 공식
    if (!a || !b || a.length !== 4 || b.length !== 4) return 70;
    var s = 48;
    s += a[0] !== b[0] ? 6 : 2;
    s += a[1] === b[1] ? 12 : 3;
    s += a[2] !== b[2] ? 7 : 5;
    s += a[3] !== b[3] ? 6 : 2;
    if (a[0] !== b[0] && a[1] === b[1] && a[3] !== b[3]) s += 6;
    if (a[0] === b[0] && a[1] !== b[1] && a[3] === b[3]) s -= 4;
    return s;
  }

  /* ───────────────────────── 사람 → 차트 ───────────────────────── */
  function chartOf(person) {
    if (person && person.birthDate) {
      var b = pillarsFromBirth(person.birthDate, person.birthTime);
      if (b) {
        return {
          kind: 'saju',
          day: b.day,
          yearBranch: b.year.branch,
          yearStemEl: b.year.stemEl,
          elements: b.counts,
          mbti: person.mbti || ''
        };
      }
    }
    if (person && typeof person.pillar === 'number') {
      var d = pillarFromIndex(person.pillar);
      return {
        kind: 'saju',
        day: d,
        yearBranch: typeof person.yearBranch === 'number' ? person.yearBranch : null,
        elements: null,
        mbti: person.mbti || ''
      };
    }
    if (person && typeof person.zodiac === 'number') {
      return { kind: 'zodiac', zodiac: person.zodiac, mbti: person.mbti || '' };
    }
    return { kind: 'basic', mbti: person && person.mbti ? person.mbti : '' };
  }

  function pairIdOf(person, fallback) {
    if (!person) return fallback;
    if (person.birthDate) return 'b:' + person.birthDate + ':' + (person.ch || '');
    if (typeof person.pillar === 'number') return 'p:' + person.pillar + ':' + (person.yearBranch != null ? person.yearBranch : '') + ':' + (person.ch || '');
    if (typeof person.zodiac === 'number') return 'z:' + person.zodiac + ':' + (person.ch || '');
    return 'x:' + (person.name || fallback || '?') + ':' + (person.ch || '');
  }

  var CAUTIONS = ['발언 신중', '지출은 각자', '고집 주의', '서운한 티 금지', '시간 엄수', '과한 장난 금지', '결정 보류', '한 박자 여유'];
  var ACTIONS = ['커피 한 잔', '함께 산책', '먼저 인사', '칭찬 한마디', '짧은 만남', '긴 대화 자제', '함께 식사', '사진 한 장'];
  var GROUP_CAUTIONS = ['한 명씩 발언', '역할 분담', '시간 엄수', '결정은 신속히', '지출은 각자', '짧은 만남'];
  var GROUP_ACTIONS = ['역할 분담', '한 명씩 발언', '가벼운 모임', '기념사진 한 장', '짧은 만남', '먼저 연락'];

  /* ── v14 쌍 정규화 ──
   * 두 사람을 기기·호출 순서와 무관한 결정론적 키로 정렬한다.
   * 같은 두 사람이면 누가 '나'로 보든 always 같은 (canonA, canonB) 순서가 되므로
   * 점수·지표·추천·조심할 점·verdict가 100% 대칭이 된다.
   * 키에는 생년월일·시간 원문(기기에 따라 있고 없음) 대신 어느 기기에서나 동일한
   * 일주 인덱스·띠·이름·캐릭터·MBTI만 쓴다. */
  function canonKeyOf(person, chart) {
    var ch = chart || chartOf(person);
    var name = String((person && person.name) || '').trim();
    var cc = String((person && person.ch) || '');
    var mb = String((ch && ch.mbti) || '');
    if (ch.kind === 'saju') return 's' + pad2(ch.day.idx) + '|' + name + '|' + cc + '|' + mb;
    if (ch.kind === 'zodiac') return 'z' + pad2(ch.zodiac) + '|' + name + '|' + cc + '|' + mb;
    return 'b|' + name + '|' + cc + '|' + mb;
  }

  // 쌍 시드 키 — personA/personB 순서를 바꿔도 항상 같은 문자열
  function pairSeedKey(personA, personB) {
    var ka = canonKeyOf(personA, chartOf(personA));
    var kb = canonKeyOf(personB, chartOf(personB));
    return kb < ka ? (kb + '|' + ka) : (ka + '|' + kb);
  }

  function compatBetween(personA, personB, dateStr, salt) {
    var t = todayInfo(dateStr).day;
    var A = chartOf(personA), B = chartOf(personB);
    var kA = canonKeyOf(personA, A), kB = canonKeyOf(personB, B);
    var swap = kB < kA;                 // true → personB가 정규화상 먼저
    var cA = swap ? B : A;              // 정규화 첫 번째 사람(차트)
    var cB = swap ? A : B;              // 정규화 두 번째 사람(차트)
    var cKA = swap ? kB : kA, cKB = swap ? kA : kB;
    var seed = dateStr + '|' + cKA + '|' + cKB + (salt || '');
    var jitter = (rand01(seed + '|pair') - 0.5) * 9; // -4.5..+4.5

    var baseCompat = 62, todayDelta = 0, mbtiDelta = 0;
    var method = '기본 궁합';
    var synergy = '무난한 조합';
    var detailLine = '오늘의 기운만 반영했어요';

    if (cA.kind === 'saju' && cB.kind === 'saju') {
      method = '사주 궁합';
      // 정규화 방향으로 한 번만 계산 → 누가 봐도 같은 기본 케미 (오행 극 방향 비대칭 제거)
      var stemRel = elementRelation(cB.day.stemEl, cA.day.stemEl);
      var brRel = branchRelation(cA.day.branch, cB.day.branch);
      baseCompat = 62 + stemRel.delta * 1.15 + brRel.delta * 2.0;
      // 오늘 일진 보정은 두 사람 각각의 일간·일지와의 관계를 모두 더한다 (대칭)
      todayDelta = (elementRelation(t.stemEl, cA.day.stemEl).delta * 0.55 + branchRelation(t.branch, cA.day.branch).delta * 0.5 +
        elementRelation(t.stemEl, cB.day.stemEl).delta * 0.55 + branchRelation(t.branch, cB.day.branch).delta * 0.5) * 0.6;
      synergy = (stemRel.type === '생아' || stemRel.type === '아생' ? '오행 상생' : stemRel.type === '비화' ? '같은 기운' : stemRel.type === '아극' ? '주고받는 기운' : '서로 누름')
        + ' · ' + (brRel.type === 'none' ? '무난' : brRel.label);
      // 관점 문구만 조회자(personA = '나') 시점으로 미러링
      var myEl = swap ? cB.day.stemEl : cA.day.stemEl;
      var otherEl = swap ? cA.day.stemEl : cB.day.stemEl;
      var viewerRelLabel = swap ? elementRelation(cA.day.stemEl, cB.day.stemEl).label : stemRel.label;
      detailLine = '내 ' + ELEM_NAMES[myEl] + ' · 상대 ' + ELEM_NAMES[otherEl] + ' / ' + viewerRelLabel;
      if (brRel.delta >= 5) detailLine += ' / 지지 ' + brRel.label;
      else if (brRel.delta <= -4) detailLine += ' / 지지 ' + brRel.label + ' 주의';
    } else if (cA.kind === 'saju' || cB.kind === 'saju') {
      var sajuP = cA.kind === 'saju' ? cA : cB;
      var otherP = cA.kind === 'saju' ? cB : cA;
      if (otherP.kind === 'zodiac') {
        method = '띠 궁합';
        var sb = sajuP.yearBranch != null ? sajuP.yearBranch : sajuP.day.branch;
        var yr = branchRelation(sb, otherP.zodiac);
        baseCompat = 60 + yr.delta * 2.1;
        todayDelta = (branchRelation(t.branch, otherP.zodiac).delta * 0.5 +
          elementRelation(t.stemEl, sajuP.day.stemEl).delta * 0.5 + branchRelation(t.branch, sajuP.day.branch).delta * 0.45) * 0.6;
        synergy = '띠 ' + (yr.type === 'none' ? '무난' : yr.label);
        detailLine = '띠 ' + ZODIAC[otherP.zodiac] + ' · ' + yr.label;
      } else if (otherP.mbti) {
        method = 'MBTI 궁합';
        var mb = sajuP.mbti ? mbtiBaseSafe(sajuP.mbti, otherP.mbti) : 70;
        baseCompat = mb;
        todayDelta = (elementRelation(t.stemEl, sajuP.day.stemEl).delta * 0.5 + branchRelation(t.branch, sajuP.day.branch).delta * 0.5) * 0.5;
        synergy = 'MBTI · ' + (mb >= 78 ? '잘 통함' : mb >= 62 ? '무난' : '차이 큼');
        detailLine = otherP.mbti + ' 성향 · 생일 없이 봤어요';
      } else {
        method = '기본 궁합';
        baseCompat = 62;
        todayDelta = (elementRelation(t.stemEl, sajuP.day.stemEl).delta * 0.5 + branchRelation(t.branch, sajuP.day.branch).delta * 0.45) * 0.4;
        synergy = '기본 조합';
        detailLine = '정보가 적어 기본으로 봤어요';
      }
    } else {
      if (cA.kind === 'zodiac' && cB.kind === 'zodiac') {
        method = '띠 궁합';
        var zr = branchRelation(cA.zodiac, cB.zodiac);
        baseCompat = 60 + zr.delta * 2.1;
        todayDelta = (branchRelation(t.branch, cA.zodiac).delta + branchRelation(t.branch, cB.zodiac).delta) * 0.25;
        synergy = '띠 ' + (zr.type === 'none' ? '무난' : zr.label);
        detailLine = '띠 ' + ZODIAC[cA.zodiac] + ' ↔ ' + ZODIAC[cB.zodiac];
      } else if (cA.mbti && cB.mbti) {
        method = 'MBTI 궁합';
        baseCompat = mbtiBaseSafe(cA.mbti, cB.mbti);
        todayDelta = 0;
        synergy = 'MBTI · ' + (baseCompat >= 78 ? '잘 통함' : baseCompat >= 62 ? '무난' : '차이 큼');
        detailLine = cA.mbti + ' ↔ ' + cB.mbti;
      } else {
        method = '기본 궁합';
        baseCompat = 62;
        todayDelta = (elementRelation(t.stemEl, 2).delta) * 0.2;
        synergy = '기본 조합';
        detailLine = '정보가 적어 기본으로 봤어요';
      }
    }

    if (cA.mbti && cB.mbti && method !== 'MBTI 궁합') {
      mbtiDelta = (mbtiBaseSafe(cA.mbti, cB.mbti) - 70) * 0.12; // ±2.4
    }

    var score = clamp(Math.round(baseCompat + todayDelta + mbtiDelta + jitter), 24, 99);
    var verdict = verdictForCompat(score);
    var caution = pick(CAUTIONS, seed + '|caution');
    var action = pick(ACTIONS, seed + '|action');

    return {
      dateStr: dateStr,
      score: score,
      verdict: verdict,
      grade: gradeOfCompat(score),
      temperature: temperatureOf(score),
      method: method,
      synergy: synergy,
      detailLine: detailLine,
      caution: caution,
      action: action,
      breakdown: [
        { label: '기본 케미', value: clamp(Math.round(baseCompat + mbtiDelta), 10, 99) },
        { label: '오늘 기운', value: clamp(Math.round(60 + todayDelta * 2 + jitter), 10, 99) },
        { label: '대화 호흡', value: clamp(Math.round(60 + (cA.mbti && cB.mbti ? (mbtiBaseSafe(cA.mbti, cB.mbti) - 70) : 0) + jitter * 0.8), 10, 99) }
      ]
    };
  }

  // 편한 호출: 나(me) vs 친구
  function pairCompatibility(me, friend, dateStr) {
    var r = compatBetween(me, friend, dateStr, '');
    r.friend = friend;
    return r;
  }

  // 친구 목록 전체 오늘의 궁합 (원래 순서 유지)
  function dailyCompatList(me, friends, dateStr) {
    return (friends || []).map(function (f) {
      var r = compatBetween(me, f, dateStr, '');
      r.friend = f;
      return r;
    });
  }

  // 2~6인 모임 케미 (나 + 고른 친구들)
  function groupChemistry(me, friends, dateStr) {
    var members = [me].concat(friends || []);
    var pairs = [];
    for (var i = 0; i < members.length; i++) {
      for (var j = i + 1; j < members.length; j++) {
        var r = compatBetween(members[i], members[j], dateStr, '|grp');
        pairs.push({ a: members[i], b: members[j], score: r.score, verdict: r.verdict });
      }
    }
    var sum = 0, best = pairs[0], worst = pairs[0];
    pairs.forEach(function (p) {
      sum += p.score;
      if (p.score > best.score) best = p;
      if (p.score < worst.score) worst = p;
    });
    var avg = pairs.length ? sum / pairs.length : 60;
    var bonus = 0;
    if (best && best.score >= 88) bonus += 2;
    if (worst && worst.score < 46) bonus -= 3;
    var score = clamp(Math.round(avg + bonus), 20, 99);
    var verdict;
    if (score >= 84) verdict = '찰떡 모임';
    else if (score >= 72) verdict = '화기애애';
    else if (score >= 60) verdict = '무난한 모임';
    else if (score >= 48) verdict = '역할 분담';
    else verdict = '짧은 만남';
    var seed = dateStr + '|group|' + members.map(function (m) { return pairIdOf(m, '?'); }).join(',');
    return {
      dateStr: dateStr,
      score: score,
      verdict: verdict,
      grade: gradeOfCompat(score),
      temperature: temperatureOf(score),
      members: members,
      friends: friends || [],
      pairs: pairs,
      best: best,
      worst: worst,
      caution: pick(GROUP_CAUTIONS, seed + '|caution'),
      action: pick(GROUP_ACTIONS, seed + '|action')
    };
  }

  /* ───────────────────────── 초대 링크 (비공개 연결) ───────────────────────── */
  function b64urlEncode(str) {
    var bytes = new TextEncoder().encode(str);
    var bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
  }
  function b64urlDecode(code) {
    var s = String(code || '').replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    var bin = atob(s);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  function sanitizeInvitePayload(o) {
    if (!o || typeof o !== 'object') return null;
    var name = String(o.n || '').trim().slice(0, 20);
    var ch = String(o.c || '').toUpperCase();
    var color = /^#[0-9a-fA-F]{6}$/.test(String(o.k || '')) ? String(o.k).toUpperCase() : '#FFF3DC';
    var d = Number(o.d);
    var y = Number(o.y);
    var mbti = /^[EI][SN][TF][JP]$/.test(String(o.m || '')) ? String(o.m) : '';
    if (!name || !/^[A-Z]$/.test(ch) || !(d >= 0 && d < 60) || !(y >= 0 && y < 12)) return null;
    return { v: 1, n: name, c: ch, k: color, d: d, y: y, m: mbti };
  }

  // 초대 페이로드: {v, n(닉네임), c(캐릭터), k(색), d(일주 0~59), y(년지 0~11), m(MBTI)}
  // 생년월일·시간 원문은 담지 않는다.
  function encodeInvite(me) {
    var p = pillarsFromBirth(me.birthDate, me.birthTime);
    if (!p) return '';
    var payload = {
      v: 1,
      n: String(me.name || '').trim().slice(0, 20),
      c: me.ch,
      k: me.color,
      d: p.day.idx,
      y: p.year.branch,
      m: /^[EI][SN][TF][JP]$/.test(me.mbti || '') ? me.mbti : ''
    };
    return b64urlEncode(JSON.stringify(payload));
  }

  function decodeInvite(code) {
    try {
      var json = b64urlDecode(code);
      return sanitizeInvitePayload(JSON.parse(json));
    } catch (e) {
      return null;
    }
  }

  /* ───────────────────────── 내보내기 ───────────────────────── */
  return {
    STEMS: STEMS, BRANCHES: BRANCHES, BRANCHES_HANJA: BRANCHES_HANJA, ZODIAC: ZODIAC,
    ELEM_NAMES: ELEM_NAMES, ELEM_HANJA: ELEM_HANJA, ELEM_HEX: ELEM_HEX, ELEM_COLORS: ELEM_COLORS,
    GEN: GEN, CTRL: CTRL,
    MOODS: MOODS, MOOD_KEYS: MOOD_KEYS, WEEKDAYS: WEEKDAYS,
    jdn: jdn,
    pillarFromIndex: pillarFromIndex,
    dayPillarIndex: dayPillarIndex,
    yearPillarIndex: yearPillarIndex,
    monthPillarIndex: monthPillarIndex,
    hourPillarIndex: hourPillarIndex,
    pillarsFromBirth: pillarsFromBirth,
    elementRelation: elementRelation,
    branchRelation: branchRelation,
    todayInfo: todayInfo,
    dayPillar: dayPillar,
    dailyFortune: dailyFortune,
    pairCompatibility: pairCompatibility,
    compatBetween: compatBetween,
    canonKeyOf: canonKeyOf,
    pairSeedKey: pairSeedKey,
    dailyCompatList: dailyCompatList,
    groupChemistry: groupChemistry,
    encodeInvite: encodeInvite,
    decodeInvite: decodeInvite,
    verdictForScore: verdictForScore,
    verdictForCompat: verdictForCompat,
    gradeOfCompat: gradeOfCompat,
    moodFromScore: moodFromScore,
    temperatureOf: temperatureOf,
    hourRangeLabel: hourRangeLabel,
    dateStrFromDate: dateStrFromDate,
    parseDateStr: parseDateStr,
    addDays: addDays,
    weekdayOf: weekdayOf,
    dateLabel: dateLabel,
    shortDateLabel: shortDateLabel,
    hashStr: hashStr,
    rand01: rand01
  };
});
