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

  // 날짜 시드로 매일 달라지는 점수 — 같은 날은 항상 같다
  function score(a, b, dateStr) {
    if (!isValid(a) || !isValid(b)) return 0;
    var j = (rand01(dateStr + '|mbti|' + a + '|' + b) - 0.5) * 10; // -5..+5
    return clamp(Math.round(base(a, b) + j), 30, 99);
  }

  function verdict(s) {
    if (s >= 78) return '찰떡 호흡';
    if (s >= 70) return '잘 통하는 사이';
    if (s >= 63) return '무난한 호흡';
    if (s >= 55) return '가볍게 대화';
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
    if (!isValid(a) || !isValid(b)) return '가볍게 대화';
    if (a === b) return '같은 결 · 편한 사이';
    if (a[1] === b[1] && a[2] === b[2]) return '대화 잘 통함';
    if (a[1] !== b[1]) return '생각 결 다름';
    if (a[0] !== b[0] && a[3] !== b[3]) return '서로 보완';
    if (a[2] !== b[2]) return '표현 방식 다름';
    return '템포 비슷';
  }

  // 16유형 전체 오늘의 궁합 (높은 순)
  function dailyRank(myType, dateStr) {
    if (!isValid(myType)) return [];
    var list = TYPES.map(function (t) {
      var s = score(myType, t, dateStr);
      return {
        type: t,
        name: NAMES[t],
        score: s,
        verdict: verdict(s),
        grade: grade(s),
        line: t === myType ? '오늘의 나' : line(myType, t),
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
    verdict: verdict,
    grade: grade,
    line: line,
    dailyRank: dailyRank
  };
});
