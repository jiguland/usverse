/* usverse · mbti.js
 * 16 MBTI 유형 궁합 — 입력 없이 매일 자동 갱신 (날짜 시드 + 내 MBTI + 상대 MBTI)
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.USVERSE_MBTI = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var TYPES = [
    'ISTJ', 'ISFJ', 'INFJ', 'INTJ',
    'ISTP', 'ISFP', 'INFP', 'INTP',
    'ESTP', 'ESFP', 'ENFP', 'ENTP',
    'ESTJ', 'ESFJ', 'ENFJ', 'ENTJ'
  ];

  var NAMES = {
    ISTJ: '청렴결백한 논리주의자',
    ISFJ: '용감한 수호자',
    INFJ: '선의의 옹호자',
    INTJ: '용의주도한 전략가',
    ISTP: '만능 재주꾼',
    ISFP: '호기심 많은 예술가',
    INFP: '열정적인 중재자',
    INTP: '논리적인 사색가',
    ESTP: '모험을 즐기는 사업가',
    ESFP: '자유로운 영혼의 연예인',
    ENFP: '재기발랄한 활동가',
    ENTP: '뜨거운 논쟁을 즐기는 변론가',
    ESTJ: '엄격한 관리자',
    ESFJ: '사교적인 외교관',
    ENFJ: '정의로운 사회운동가',
    ENTJ: '대담한 통솔자'
  };

  function isValid(t) { return typeof t === 'string' && /^[EI][SN][TF][JP]$/.test(t) && !!NAMES[t]; }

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
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  // 기본 궁합 (날짜 무관) — 55~85
  function base(a, b) {
    if (!isValid(a) || !isValid(b)) return 70;
    var s = 48;
    s += a[0] !== b[0] ? 6 : 2;   // E/I: 다르면 보완
    s += a[1] === b[1] ? 12 : 3;  // N/S: 같으면 통하는 결
    s += a[2] !== b[2] ? 7 : 5;   // T/F: 다르면 균형
    s += a[3] !== b[3] ? 6 : 2;   // J/P: 다르면 템포 보완
    if (a[0] !== b[0] && a[1] === b[1] && a[3] !== b[3]) s += 6; // 찰떡 보너스
    if (a[0] === b[0] && a[1] !== b[1] && a[3] === b[3]) s -= 4; // 비슷한데 결이 먼 조합
    return s;
  }

  /* ───────── 오늘의 60갑자 일진 오행 보정 (투명·랜덤 없음) ─────────
   * 오늘 일진의 천간 오행(가중치 1.0) + 지지 오행(가중치 0.6)을 두 사람의 MBTI 특성에 대입해
   * -5..+5 사이의 정수 보정(delta)을 만든다. 기본 궁합(base)은 고정이고, 점수 = clamp(base + delta, 30, 99).
   * 같은 날 같은 유형이면 항상 같은 점수 — 해시 지터 없음. */
  function elementMods(el, a, b) {
    var aE = a[0] === 'E', bE = b[0] === 'E';
    var aN = a[1] === 'N', bN = b[1] === 'N';
    var aS = !aN, bS = !bN;
    var aT = a[2] === 'T', bT = b[2] === 'T';
    var aF = !aT, bF = !bT;
    var aJ = a[3] === 'J', bJ = b[3] === 'J';
    var aP = !aJ, bP = !bJ;
    if (el === 0) { // 목(木) · 추진·아이디어
      if (aS && bS && aJ && bJ) return -1; // S×J — 추진력 지연
      if ((aN && bN) || (aP && bP) || (aN && bP) || (bN && aP)) return 3; // N×N · N×P · P×P
      if (aN || aP || bN || bP) return 2;
      return 0;
    }
    if (el === 1) { // 화(火) · 에너지·직진
      if ((aE && bE) || (aT && bT)) return -3; // E×E · T×T — 과열·부딪힘 주의
      if ((aE !== bE) || aF || bF) return 2; // E×I · F 균형
      return 0;
    }
    if (el === 2) { // 토(土) · 안정·루틴
      if ((aS && bS) || (aJ && bJ) || (aJ && bS) || (aS && bJ)) return 3; // J×J · S×S · J×S
      if (aP && bP) return -2; // P×P — 결론 지연 주의
      return 0;
    }
    if (el === 3) { // 금(金) · 결단·직설
      if (aT !== bT) return -3; // T×F — 직설적 말투·결론 재촉 주의
      if (aT && bT) return 2; // T×T · S×T — 깔끔한 합의
      return 0;
    }
    // 수(水) · 공감·감정
    if ((aN || bN) && (aF || bF)) return 3; // F×F · N×F
    if (!aE && !bE) return 2; // I×I
    if (aT && bT) return -1; // T×T — 감정선 미스매치 주의
    return 0;
  }

  var REASONS = {
    0: { pos: '목 기운 · 아이디어 공유', neg: '목 기운 · 추진 속도 조절', zero: '목 기운 · 흐름 유지' },
    1: { pos: '화 기운 · 감정 표현 유리', neg: '화 기운 · 템포 조절', zero: '화 기운 · 차분한 대화' },
    2: { pos: '토 기운 · 일정 조율 유리', neg: '토 기운 · 결론 미루기 주의', zero: '토 기운 · 안정적 흐름' },
    3: { pos: '금 기운 · 깔끔한 합의', neg: '금 기운 · 말투 주의', zero: '금 기운 · 담백한 대화' },
    4: { pos: '수 기운 · 속마음 대화', neg: '수 기운 · 감정선 확인', zero: '수 기운 · 잔잔한 공감' }
  };

  function resolveDay(dateStr, dayPillar) {
    if (dayPillar && typeof dayPillar.stemEl === 'number' && typeof dayPillar.branchEl === 'number') {
      return { stemEl: dayPillar.stemEl, branchEl: dayPillar.branchEl };
    }
    return dayInfo(dateStr);
  }

  function breakdown(a, b, dateStr, dayPillar) {
    if (!isValid(a) || !isValid(b)) return null;
    var dp = resolveDay(dateStr, dayPillar);
    var baseScore = clamp(Math.round(base(a, b)), 30, 99);
    var stemMod = elementMods(dp.stemEl, a, b);
    var branchMod = elementMods(dp.branchEl, a, b);
    var delta = clamp(Math.round(stemMod * 1.0 + branchMod * 0.6), -5, 5);
    var score = clamp(baseScore + delta, 30, 99);
    var ws = Math.abs(stemMod * 1.0), wb = Math.abs(branchMod * 0.6);
    var domEl = dp.stemEl, domMod = stemMod;
    if (wb > ws) { domEl = dp.branchEl; domMod = branchMod; }
    var level = delta > 0 ? 'pos' : delta < 0 ? 'neg' : 'zero';
    return {
      baseScore: baseScore,
      delta: delta,
      score: score,
      reason: REASONS[domEl][level],
      stemEl: dp.stemEl,
      branchEl: dp.branchEl,
      stemElName: ELEM_NAMES[dp.stemEl],
      branchElName: ELEM_NAMES[dp.branchEl],
      stemMod: stemMod,
      branchMod: branchMod
    };
  }

  function score(a, b, dateStr, dayPillar) {
    var bd = breakdown(a, b, dateStr, dayPillar);
    return bd ? bd.score : 0;
  }

  /* ───────── 오늘의 포인트 (매일 갱신) ─────────
   * 오늘의 60갑자 일진(日辰) 천간 오행 × 두 사람의 MBTI 차이 축(E/I·S/N·T/F·J/P)으로 고른 단답.
   * 점수·등급은 고정이고 이 한 줄만 날마다 달라진다. */
  var STEM_ELEM = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4];
  var BRANCH_ELEM = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];
  var ELEM_NAMES = ['목', '화', '토', '금', '수'];

  function dayInfo(dateStr) {
    var m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String(dateStr || '').trim());
    if (!m) return { idx: 0, stem: 0, branch: 0, stemEl: 0, branchEl: 0 };
    var y = +m[1], mo = +m[2], d = +m[3];
    var a = Math.floor((14 - mo) / 12);
    var yy = y + 4800 - a, mm = mo + 12 * a - 3;
    var jdn = d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
    var idx = ((jdn + 49) % 60 + 60) % 60;
    var stem = idx % 10, branch = idx % 12;
    return { idx: idx, stem: stem, branch: branch, stemEl: STEM_ELEM[stem], branchEl: BRANCH_ELEM[branch] };
  }

  // 오늘의 오행별 포인트 — 모든 문구는 명사형 단답
  var DAILY_TIPS = {
    0: [ // 목 · 시작과 성장
      { dim: 'EI', cond: 'diff', text: '먼저 인사 추천' }, { dim: 'EI', cond: 'same', text: '함께 출발 추천' },
      { dim: 'SN', cond: 'diff', text: '새로운 관점 환영' }, { dim: 'SN', cond: 'same', text: '아이디어 확장 유리' },
      { dim: 'TF', cond: 'diff', text: '의견 차이 존중' }, { dim: 'TF', cond: 'same', text: '의견 공유 추천' },
      { dim: 'JP', cond: 'diff', text: '유연한 계획 추천' }, { dim: 'JP', cond: 'same', text: '작은 목표 설정' }
    ],
    1: [ // 화 · 표현과 열정
      { dim: 'EI', cond: 'diff', text: '표현 방식 존중' }, { dim: 'EI', cond: 'same', text: '가벼운 수다 추천' },
      { dim: 'SN', cond: 'diff', text: '사실 중심 대화' }, { dim: 'SN', cond: 'same', text: '유쾌한 대화 추천' },
      { dim: 'TF', cond: 'diff', text: '결론보다 공감' }, { dim: 'TF', cond: 'same', text: '솔직한 감정 표현' },
      { dim: 'JP', cond: 'diff', text: '즉흥 약속 주의' }, { dim: 'JP', cond: 'same', text: '활기찬 만남 추천' }
    ],
    2: [ // 토 · 안정과 신뢰
      { dim: 'EI', cond: 'diff', text: '한 명씩 대화 추천' }, { dim: 'EI', cond: 'same', text: '편안한 대화 유리' },
      { dim: 'SN', cond: 'diff', text: '구체적 설명 유리' }, { dim: 'SN', cond: 'same', text: '현실적 조언 유리' },
      { dim: 'TF', cond: 'diff', text: '배려가 먼저' }, { dim: 'TF', cond: 'same', text: '진심 어린 칭찬' },
      { dim: 'JP', cond: 'diff', text: '여유 있는 일정' }, { dim: 'JP', cond: 'same', text: '편안한 식사 추천' }
    ],
    3: [ // 금 · 정리와 결단
      { dim: 'EI', cond: 'diff', text: '거리감 조절 유의' }, { dim: 'EI', cond: 'same', text: '담백한 대화 유리' },
      { dim: 'SN', cond: 'diff', text: '핵심부터 전달' }, { dim: 'SN', cond: 'same', text: '명확한 표현 추천' },
      { dim: 'TF', cond: 'diff', text: '기준 차이 이해' }, { dim: 'TF', cond: 'same', text: '솔직한 피드백 유리' },
      { dim: 'JP', cond: 'diff', text: '명확한 역할 분담' }, { dim: 'JP', cond: 'same', text: '정리 정돈 추천' }
    ],
    4: [ // 수 · 소통과 휴식
      { dim: 'EI', cond: 'diff', text: '조용한 시간 배려' }, { dim: 'EI', cond: 'same', text: '깊은 대화 유리' },
      { dim: 'SN', cond: 'diff', text: '상상력 존중' }, { dim: 'SN', cond: 'same', text: '풍부한 공감 추천' },
      { dim: 'TF', cond: 'diff', text: '감정 이해 우선' }, { dim: 'TF', cond: 'same', text: '마음 표현 여유' },
      { dim: 'JP', cond: 'diff', text: '유연한 흐름 유지' }, { dim: 'JP', cond: 'same', text: '함께 휴식 추천' }
    ]
  };
  var SELF_TIPS = ['새로운 시도 추천', '활력 충전 추천', '편안한 휴식 유리', '생각 정리 추천', '마음 돌봄 추천'];

  function dailyTip(a, b, dateStr) {
    var day = dayInfo(dateStr);
    if (!isValid(a) || !isValid(b)) return '가벼운 대화';
    if (a === b) return SELF_TIPS[day.stemEl];
    var dyn = {
      EI: a[0] === b[0] ? 'same' : 'diff',
      SN: a[1] === b[1] ? 'same' : 'diff',
      TF: a[2] === b[2] ? 'same' : 'diff',
      JP: a[3] === b[3] ? 'same' : 'diff'
    };
    var pool = DAILY_TIPS[day.stemEl].filter(function (t) { return t.cond === dyn[t.dim]; });
    if (!pool.length) return '가벼운 대화';
    // v14: 두 유형을 사전순으로 정렬한 시드 → A×B와 B×A가 같은 오늘의 포인트를 갖는다
    var lo = a <= b ? a : b, hi = a <= b ? b : a;
    var idx = Math.floor(rand01(dateStr + '|mbtitip|' + lo + '|' + hi + '|' + day.stemEl) * pool.length) % pool.length;
    return pool[idx].text;
  }

  function verdict(s) {
    if (s >= 78) return '찰떡 호흡';
    if (s >= 70) return '잘 통하는 사이';
    if (s >= 63) return '무난한 호흡';
    if (s >= 55) return '가벼운 대화';
    if (s >= 48) return '속도 차이 주의';
    return '성향 차이 큼';
  }
  function grade(s) {
    if (s >= 78) return '최고';
    if (s >= 63) return '보통';
    return '주의';
  }

  // 단답 한 줄 — 어떤 결로 통하는지
  function line(a, b) {
    if (!isValid(a) || !isValid(b)) return '가벼운 대화';
    if (a === b) return '같은 결 · 편한 사이';
    if (a[1] === b[1] && a[2] === b[2]) return '대화 잘 통함';
    if (a[1] !== b[1]) return '생각 결 다름';
    if (a[0] !== b[0] && a[3] !== b[3]) return '서로 보완';
    if (a[2] !== b[2]) return '표현 방식 다름';
    return '템포 비슷';
  }

  // 16유형 전체 오늘의 궁합 (오늘 일진 오행 보정 반영 · 점수 높은 순)
  function dailyRank(myType, dateStr, dayPillar) {
    if (!isValid(myType)) return [];
    var dp = resolveDay(dateStr, dayPillar);
    var list = TYPES.map(function (t) {
      var bd = breakdown(myType, t, dateStr, dp);
      return {
        type: t,
        name: NAMES[t],
        baseScore: bd.baseScore,
        delta: bd.delta,
        score: bd.score,
        verdict: verdict(bd.score),
        grade: grade(bd.score),
        line: t === myType ? '오늘의 나' : line(myType, t),
        tip: dailyTip(myType, t, dateStr),
        reason: bd.reason,
        isSelf: t === myType
      };
    });
    list.sort(function (x, y) {
      if (y.score !== x.score) return y.score - x.score;
      var bx = base(myType, x.type), by = base(myType, y.type);
      if (by !== bx) return by - bx;
      return x.type < y.type ? -1 : 1;
    });
    return list;
  }

  return {
    TYPES: TYPES,
    NAMES: NAMES,
    isValid: isValid,
    base: base,
    score: score,
    breakdown: breakdown,
    elementMods: elementMods,
    verdict: verdict,
    grade: grade,
    line: line,
    dailyTip: dailyTip,
    dayInfo: dayInfo,
    dailyRank: dailyRank
  };
});
