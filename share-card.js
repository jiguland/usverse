/* usverse · share-card.js — 인스타 스토리 9:16(1080×1920) 결과 카드
 * - HTML5 Canvas만 사용한다(외부 이미지 없음 → taint 없음).
 * - 캐릭터는 vectors.js의 SVG path를 Path2D로 직접 그린다.
 * - 카드에는 생년월일·태어난 시간 원문을 넣지 않는다. 이름·캐릭터·점수·문구만.
 * - 광고 배너는 넣지 않는다.
 */
(function (root) {
  'use strict';

  var W = 1080, H = 1920;
  var FONT_BODY = '"Pretendard Variable", Pretendard, -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
  var FONT_DISPLAY = '"Gowun Dodum", "Pretendard Variable", Pretendard, -apple-system, sans-serif';
  var DEFAULT_CH = 'U';
  var CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  var TYPE_CHARS = CHARS;
  var TYPE_COLORS = ['#FFF3DC', '#FFD3BF', '#C7E5FF', '#DDD0FF', '#D3F5DC', '#FFB7C5', '#BEEFF2', '#FBE87E', '#CBE0C9', '#B9CEFF', '#F4B8C4', '#FFC299', '#FFEFA3', '#C8C2FA', '#E0F4B8', '#DEDBD4'];

  function normalizeHex(v) { return /^#[0-9a-fA-F]{6}$/.test(String(v || '')) ? String(v).toUpperCase() : '#D3F5DC'; }
  function hexToRgba(hex, a) {
    var h = normalizeHex(hex).slice(1);
    var r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
    return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
  }
  function hashStr(str) {
    var h = 2166136261 >>> 0;
    for (var i = 0; i < String(str || '').length; i++) {
      h ^= String(str).charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }
  function typeChar(t) { return TYPE_CHARS[hashStr('ch|' + t) % TYPE_CHARS.length]; }
  function typeColor(t) { return TYPE_COLORS[hashStr('color|' + t) % TYPE_COLORS.length]; }

  function roundRect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawCharacter(ctx, person, cx, cy, size, th) {
    var V = root.USVERSE_VECTORS || {};
    var ch = String((person && person.ch) || DEFAULT_CH).toUpperCase();
    var set = V[ch] || V[DEFAULT_CH] || null;
    if (!set) return;
    var arr = set.happy || set.ok || set.basic || set.gloomy || set.melted;
    if (!arr) return;
    var body = arr[0], mouth = arr[1], outline = arr[2], face = arr[3];
    var color = normalizeHex(person && person.color);

    ctx.save();
    ctx.translate(cx, cy);
    var scale = size / 2000;
    ctx.scale(scale, scale);
    ctx.translate(-1000, -1000);
    if (body) { ctx.fillStyle = color; ctx.fill(new Path2D(body)); }
    if (mouth) { ctx.fillStyle = th.charMouth; ctx.fill(new Path2D(mouth)); }
    if (outline) { ctx.fillStyle = th.charOutline; ctx.fill(new Path2D(outline), 'evenodd'); }
    if (face) { ctx.fillStyle = th.charEye; ctx.fill(new Path2D(face), 'evenodd'); }
    ctx.restore();
  }

  /* ═══════════════════════════════════════════════════════════════════════
   * usverse v10 · 모임 케미 카드 (승인 시안 반영 — 1080×1920)
   *  - 라이트 #FAF6EF / 다크 #15151A · Pretendard + Gowun Dodum · 유리 질감 카드
   *  - 모든 값은 실제 계산 결과(모임 케미·멤버·일진)에서 결정론적으로 채운다.
   * ═══════════════════════════════════════════════════════════════════════ */

  var ELEM_DOT = ['#55A06D', '#E8775A', '#B07B45', '#C29A22', '#4E86D9']; // 목·화·토·금·수

  var GT = {
    light: {
      dark: false,
      bg: '#FAF6EF', bgSolid: '#FBF8F2', ink: '#211F1D', ink2: '#544E47', muted: '#8B847A', faint: '#B3ACA1',
      line: 'rgba(42,39,36,0.10)', lineStrong: 'rgba(42,39,36,0.16)', track: 'rgba(42,39,36,0.075)',
      accent: '#3E6BE8', accent2: '#7E9EFF', accentSoft: '#E7EDFF',
      orbit: 'rgba(42,39,36,0.17)', orbitFaint: 'rgba(42,39,36,0.10)', orbitDot: '#3E6BE8',
      surface: 'rgba(255,255,255,0.80)', surfaceHi: 'rgba(255,255,255,0.95)', cardLine: 'rgba(42,39,36,0.075)',
      hubFill: 'rgba(255,255,255,0.88)', hubLine: 'rgba(42,39,36,0.13)', hubLineSoft: 'rgba(42,39,36,0.15)',
      bestStops: [[0, '#FFF7DE'], [0.60, '#FFFCF3'], [1, '#FFFDF9']],
      bestBorder: 'rgba(228,178,70,0.40)', bestBg: '#FFE9A6', bestLine: '#EDB648', bestIcon: '#DD9912', bestInk: '#A46A05',
      warnStops: [[0, '#FFEFE6'], [0.60, '#FFFBF7'], [1, '#FFFDFA']],
      warnBorder: 'rgba(240,150,120,0.38)', warnBg: '#FFD9C8', warnLine: '#F29A7B', warnIcon: '#EE6E48', warnInk: '#C0512D',
      hlButter: '#FFE7A0',
      discRing: 'rgba(255,255,255,0.55)', discBorder: 'rgba(42,39,36,0.10)', discShadow: 'rgba(96,72,44,0.34)',
      glows: ['#CFE4FF', '#FFEBB8', '#CDEFD8', '#FFDCCB', '#E0D6FF'], gop: 0.62,
      cardShadow: 'rgba(96,72,44,0.30)', grainMode: 'multiply', grainAlpha: 0.055,
      charOutline: '#26242A', charEye: '#222222', charMouth: '#FFFFFF'
    },
    dark: {
      dark: true,
      bg: '#15151A', bgSolid: '#17171D', ink: '#F3F0EA', ink2: '#C9C3BB', muted: '#918B84', faint: '#66615B',
      line: 'rgba(255,255,255,0.09)', lineStrong: 'rgba(255,255,255,0.16)', track: 'rgba(255,255,255,0.08)',
      accent: '#8AA4FF', accent2: '#C4D1FF', accentSoft: 'rgba(138,164,255,0.16)',
      orbit: 'rgba(255,255,255,0.17)', orbitFaint: 'rgba(255,255,255,0.08)', orbitDot: '#8AA4FF',
      surface: 'rgba(255,255,255,0.05)', surfaceHi: 'rgba(255,255,255,0.07)', cardLine: 'rgba(255,255,255,0.085)',
      hubFill: '#22222A', hubLine: 'rgba(255,255,255,0.13)', hubLineSoft: 'rgba(255,255,255,0.17)',
      bestStops: [[0, 'rgba(255,214,120,0.14)'], [0.58, 'rgba(255,255,255,0.055)'], [1, 'rgba(255,255,255,0.035)']],
      bestBorder: 'rgba(255,214,120,0.25)', bestBg: 'rgba(255,214,120,0.18)', bestLine: '#FFD36E', bestIcon: '#FFD36E', bestInk: '#FFD98A',
      warnStops: [[0, 'rgba(255,150,120,0.14)'], [0.58, 'rgba(255,255,255,0.055)'], [1, 'rgba(255,255,255,0.035)']],
      warnBorder: 'rgba(255,160,130,0.25)', warnBg: 'rgba(255,150,120,0.18)', warnLine: '#FF9E82', warnIcon: '#FF9E82', warnInk: '#FFAB92',
      hlButter: 'rgba(255,214,120,0.30)',
      discRing: 'rgba(255,255,255,0.045)', discBorder: 'rgba(255,255,255,0.13)', discShadow: 'rgba(0,0,0,0.60)',
      glows: ['#2F3F78', '#5A4828', '#1E4A43', '#5A3832', '#3D346C'], gop: 0.55,
      cardShadow: 'rgba(0,0,0,0.55)', grainMode: 'screen', grainAlpha: 0.07,
      charOutline: '#F2EFEA', charEye: '#222222', charMouth: '#FFFFFF'
    }
  };
  function gTheme(theme) { return theme === 'dark' ? GT.dark : GT.light; }

  /* ───────── v10 그리기 헬퍼 ───────── */
  function fb(ctx, weight, px) { ctx.font = weight + ' ' + px + 'px ' + FONT_BODY; }
  function fd(ctx, px) { ctx.font = '400 ' + px + 'px ' + FONT_DISPLAY; }

  function spacedW(ctx, text, spacing) {
    var chars = String(text == null ? '' : text).split('');
    var w = 0;
    for (var i = 0; i < chars.length; i++) w += ctx.measureText(chars[i]).width;
    return w + spacing * Math.max(0, chars.length - 1);
  }
  function spacedAt(ctx, text, x, y, spacing, align, baseline) {
    var chars = String(text == null ? '' : text).split('');
    ctx.textAlign = 'left';
    ctx.textBaseline = baseline || 'alphabetic';
    var total = spacedW(ctx, text, spacing);
    var sx = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
    for (var i = 0; i < chars.length; i++) {
      ctx.fillText(chars[i], sx, y);
      sx += ctx.measureText(chars[i]).width + spacing;
    }
    return total;
  }
  function cssGrad(ctx, x, y, w, h, deg, stops) {
    var rad = deg * Math.PI / 180;
    var dx = Math.sin(rad), dy = -Math.cos(rad);
    var cx = x + w / 2, cy = y + h / 2;
    var len = Math.abs(w * dx) + Math.abs(h * dy);
    var g = ctx.createLinearGradient(cx - dx * len / 2, cy - dy * len / 2, cx + dx * len / 2, cy + dy * len / 2);
    for (var i = 0; i < stops.length; i++) g.addColorStop(stops[i][0], stops[i][1]);
    return g;
  }
  function drawSparkleA(ctx, x, y, r, color, alpha) {
    ctx.save();
    if (alpha != null) ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.quadraticCurveTo(x + r * 0.16, y - r * 0.16, x + r, y);
    ctx.quadraticCurveTo(x + r * 0.16, y + r * 0.16, x, y + r);
    ctx.quadraticCurveTo(x - r * 0.16, y + r * 0.16, x - r, y);
    ctx.quadraticCurveTo(x - r * 0.16, y - r * 0.16, x, y - r);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  function drawGlowBlob(ctx, cx, cy, r, color, alpha) {
    var outer = r + 160;
    var g = ctx.createRadialGradient(cx, cy, 0, cx, cy, outer);
    var a = Math.max(0, Math.min(1, alpha));
    g.addColorStop(0, hexToRgba(color, a));
    g.addColorStop(Math.max(0, (r - 90) / outer), hexToRgba(color, a));
    g.addColorStop(Math.min(1, r / outer), hexToRgba(color, a * 0.58));
    g.addColorStop(Math.min(1, (r + 105) / outer), hexToRgba(color, 0));
    g.addColorStop(1, hexToRgba(color, 0));
    ctx.fillStyle = g;
    ctx.fillRect(cx - outer, cy - outer, outer * 2, outer * 2);
  }
  var _grainTile = null;
  function grainTile() {
    if (_grainTile) return _grainTile;
    var c = root.document.createElement('canvas');
    c.width = 260; c.height = 260;
    var g = c.getContext('2d');
    var img = g.createImageData(260, 260);
    var seed = 20261224;
    for (var i = 0; i < img.data.length; i += 4) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      var v = 84 + ((seed >>> 24) % 96);
      img.data[i] = v; img.data[i + 1] = v; img.data[i + 2] = v; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    _grainTile = c;
    return c;
  }
  function drawGrain(ctx, th) {
    try {
      ctx.save();
      ctx.globalAlpha = th.grainAlpha;
      ctx.globalCompositeOperation = th.grainMode;
      ctx.fillStyle = ctx.createPattern(grainTile(), 'repeat');
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    } catch (e) { /* ignore */ }
  }
  function drawGlassCard(ctx, x, y, w, h, r, fillStyle, borderColor, th, shadowBlur, shadowY) {
    ctx.save();
    ctx.shadowColor = th.cardShadow;
    ctx.shadowBlur = shadowBlur;
    ctx.shadowOffsetY = shadowY;
    roundRect(ctx, x, y, w, h, r);
    ctx.fillStyle = fillStyle;
    ctx.fill();
    ctx.restore();
    roundRect(ctx, x, y, w, h, r);
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + r, y + 2.6);
    ctx.lineTo(x + w - r, y + 2.6);
    ctx.strokeStyle = th.surfaceHi;
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
  function avatarDisc(ctx, cx, cy, r, color, th) {
    var pc = normalizeHex(color);
    ctx.beginPath(); ctx.arc(cx, cy, r + 3.5, 0, Math.PI * 2);
    ctx.fillStyle = th.discRing; ctx.fill();
    ctx.save();
    ctx.shadowColor = th.discShadow;
    ctx.shadowBlur = Math.max(10, r * 0.42);
    ctx.shadowOffsetY = Math.max(5, r * 0.20);
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
    var gx = cx - r * 0.32, gy = cy - r * 0.44;
    var g = ctx.createRadialGradient(gx, gy, 0, gx, gy, r * 1.95);
    if (th.dark) {
      g.addColorStop(0, 'rgba(255,255,255,0.17)');
      g.addColorStop(1, hexToRgba(pc, 0.17));
    } else {
      g.addColorStop(0, '#FFFFFF');
      g.addColorStop(0.82, pc);
      g.addColorStop(1, pc);
    }
    ctx.fillStyle = g; ctx.fill();
    ctx.restore();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = th.discBorder; ctx.lineWidth = 1.5; ctx.stroke();
  }
  function drawAvatar(ctx, cx, cy, r, m, th) {
    avatarDisc(ctx, cx, cy, r, m.color, th);
    var chSize = r >= 40 ? r * 1.8 : 2 * r - 4;
    drawCharacter(ctx, { ch: m.ch, color: m.color }, cx, cy, chSize, th);
  }
  function drawPairBadge(ctx, x, y, kind, th) {
    var isBest = kind === 'best';
    ctx.save();
    ctx.beginPath(); ctx.arc(x, y, 21, 0, Math.PI * 2);
    ctx.fillStyle = isBest ? th.bestBg : th.warnBg; ctx.fill();
    ctx.strokeStyle = isBest ? th.bestLine : th.warnLine; ctx.lineWidth = 2; ctx.stroke();
    ctx.translate(x, y);
    ctx.fillStyle = isBest ? th.bestIcon : th.warnIcon;
    if (isBest) {
      ctx.fill(new Path2D('M0 8.2 C-6.4 3.6 -9.6 0.2 -9.6 -3.6 C-9.6 -6.8 -7.1 -9 -4.2 -9 C-2.3 -9 -0.7 -7.8 0 -6.3 C0.7 -7.8 2.3 -9 4.2 -9 C7.1 -9 9.6 -6.8 9.6 -3.6 C9.6 0.2 6.4 3.6 0 8.2 Z'));
    } else {
      ctx.fill(new Path2D('M2.2 -11 L-7 1.6 L-1 1.6 L-2.6 11 L7 -2.2 L0.8 -2.2 Z'));
    }
    ctx.restore();
  }
  function drawGlyph(ctx, kind, cx, cy, size, color) {
    ctx.save();
    ctx.translate(cx, cy);
    var s = size / 24;
    ctx.scale(s, s);
    ctx.translate(-12, -12);
    ctx.fillStyle = color;
    if (kind === 'heart') {
      ctx.fill(new Path2D('M12 20.4 C4.9 15.2 2 11.4 2 7.4 C2 4.2 4.5 1.8 7.6 1.8 C9.6 1.8 11.2 3 12 4.6 C12.8 3 14.4 1.8 16.4 1.8 C19.5 1.8 22 4.2 22 7.4 C22 11.4 19.1 15.2 12 20.4 Z'));
    } else if (kind === 'bolt') {
      ctx.fill(new Path2D('M13.6 1.5 L3.4 13.6 L9.6 13.6 L8.2 22.5 L20.6 9.4 L13.2 9.4 Z'));
    } else {
      ctx.fill(new Path2D('M12 1.5 Q13 10 22.5 12 Q13 14 12 22.5 Q11 14 1.5 12 Q11 10 12 1.5 Z'));
    }
    ctx.restore();
  }

  /* ───────── v10 모임 카드 데이터 (실제 계산 결과 → 결정론) ───────── */
  function hashPick(list, seed) {
    if (!list || !list.length) return '';
    return list[hashStr(String(seed || '')) % list.length];
  }
  function mbtiValid(t, M) {
    if (M && typeof M.isValid === 'function') { try { return !!M.isValid(t); } catch (e) { /* ignore */ } }
    return /^[EI][SN][TF][JP]$/.test(String(t || ''));
  }
  function elemOfPerson(m, S) {
    if (!S || !m) return -1;
    try {
      if (m.birthDate && typeof S.pillarsFromBirth === 'function') {
        var b = S.pillarsFromBirth(m.birthDate, m.birthTime || '');
        if (b && b.day) return b.day.stemEl;
      }
      if (typeof m.pillar === 'number' && typeof S.pillarFromIndex === 'function') {
        return S.pillarFromIndex(m.pillar).stemEl;
      }
    } catch (e) { /* ignore */ }
    return -1;
  }
  function dayBranchOf(m, S) {
    if (!S || !m) return -1;
    try {
      if (m.birthDate && typeof S.pillarsFromBirth === 'function') {
        var b = S.pillarsFromBirth(m.birthDate, m.birthTime || '');
        if (b && b.day) return b.day.branch;
      }
      if (typeof m.pillar === 'number' && typeof S.pillarFromIndex === 'function') {
        return S.pillarFromIndex(m.pillar).branch;
      }
    } catch (e) { /* ignore */ }
    return -1;
  }
  function memberCardInfo(m, i, S, M) {
    var elIdx = elemOfPerson(m, S);
    var elName = (elIdx >= 0 && S && S.ELEM_NAMES) ? S.ELEM_NAMES[elIdx] : '';
    var mb = mbtiValid(m && m.mbti, M) ? String(m.mbti) : '';
    var meta = '';
    if (mb && elName) meta = mb + ' · ' + elName;
    else if (mb) meta = mb;
    else if (elName) meta = '오행 ' + elName;
    else meta = '기본 케미';
    return {
      raw: m,
      name: String((m && m.name) || '이름 없음').slice(0, 12),
      ch: (m && m.ch) || DEFAULT_CH,
      color: normalizeHex(m && m.color),
      mbti: mb, elemIdx: elIdx, elemName: elName, meta: meta,
      branch: dayBranchOf(m, S),
      isMe: i === 0
    };
  }
  function samePair(p, q) {
    if (!p || !q) return false;
    return (p.a === q.a && p.b === q.b) || (p.a === q.b && p.b === q.a);
  }
  function indexOfMember(members, person) {
    if (!person) return 0;
    for (var i = 0; i < members.length; i++) if (members[i].raw === person) return i;
    for (var j = 0; j < members.length; j++) {
      if (members[j].name === String(person.name || '') && members[j].ch === (person.ch || DEFAULT_CH)) return j;
    }
    return 0;
  }
  function dayStemElOf(dateStr, S) {
    try {
      if (S && typeof S.dayPillar === 'function') {
        var dp = S.dayPillar(dateStr);
        if (dp) return dp.stemEl;
      }
    } catch (e) { /* ignore */ }
    return 2; // 기본 토
  }
  function rolesFor(members, dateStr, S) {
    var used = {};
    var dayEl = dayStemElOf(dateStr, S);
    var general = ['웃음 담당', '분위기 메이커', '오늘의 진행자', '메뉴 결정러', '사진 담당', '조용한 관전자'];
    return members.map(function (m, i) {
      var mb = m.mbti || '';
      var pool = [];
      if (mb.charAt(0) === 'E') pool.push('분위기 띄우는 MC', '웃음 버튼 담당', '토크 스타터', '건배 제의 담당');
      if (mb.charAt(0) === 'I') pool.push('조용히 챙기는 센스왕', '조용한 관전자', '기록 담당 포토그래퍼', '귀가 시간 체커');
      if (mb.charAt(1) === 'N') pool.push('엉뚱한 아이디어 뱅크', '화제 던지는 스토리텔러', '상상력 폭주러');
      if (mb.charAt(1) === 'S') pool.push('현실적인 메뉴 픽커', '꼼꼼한 예약 담당', '맛집 데이터베이스');
      if (mb.charAt(2) === 'T') pool.push('냉정한 팩폭 담당', '오늘 결제/예약 추진러', '2차 갈지 말지 결정권자');
      if (mb.charAt(2) === 'F') pool.push('공감 요정', '눈치 빠른 중재자', '칭찬 담당 텐션 메이커');
      if (mb.charAt(3) === 'J') pool.push('시간 엄수 타임키퍼', '계획 세우는 플래너');
      if (mb.charAt(3) === 'P') pool.push('즉흥 2차 러버', '디저트/2차 메뉴 픽커', '웃음 버튼 담당');
      if (m.elemName === '목') pool.push('성장 에너지 담당');
      if (m.elemName === '화') pool.push('텐션 불씨 담당');
      if (m.elemName === '토') pool.push('중심 잡는 앵커');
      if (m.elemName === '금') pool.push('결정 정리 담당');
      if (m.elemName === '수') pool.push('흐름 읽는 센스 담당');
      if (m.elemIdx >= 0 && m.elemIdx === dayEl) pool.push('오늘 기운 받는 주인공');
      if (!pool.length) pool = general.slice();
      var seedBase = dateStr + '|role|' + m.name + '|' + m.ch + '|' + i;
      var h = hashStr(seedBase);
      var pick = '';
      for (var k = 0; k < pool.length; k++) {
        var cand = pool[(h + k) % pool.length];
        if (!used[cand]) { pick = cand; break; }
      }
      if (!pick) {
        for (var g = 0; g < general.length; g++) {
          var gc = general[(h + g) % general.length];
          if (!used[gc]) { pick = gc; break; }
        }
      }
      if (!pick) pick = general[0];
      used[pick] = true;
      return pick;
    });
  }
  function energyFor(members, score, dateStr, S) {
    var cnt = { E: 0, I: 0, N: 0, S: 0, T: 0, F: 0, J: 0, P: 0 };
    var el = [0, 0, 0, 0, 0];
    members.forEach(function (m) {
      var mb = m.mbti || '';
      for (var i = 0; i < 4; i++) { var c = mb.charAt(i); if (c && cnt[c] != null) cnt[c]++; }
      if (m.elemIdx >= 0) el[m.elemIdx]++;
    });
    var n = Math.max(1, members.length);
    var dayEl = dayStemElOf(dateStr, S);
    var seed = dateStr + '|energy|' + members.map(function (m) { return m.name + m.ch; }).join(',');
    function j(k) { return ((S && typeof S.rand01 === 'function') ? S.rand01(seed + '|' + k) : 0.5) - 0.5; }
    function cp(v) { return Math.max(28, Math.min(97, Math.round(v))); }
    var delta = ((Number(score) || 60) - 68) * 0.30;
    var talk = 44 + (cnt.E / n) * 40 - (cnt.I / n) * 8 + (cnt.N / n) * 6 + el[4] * 2 + el[1] * 2 + delta + j('talk') * 10;
    var tension = 42 + (cnt.E / n) * 36 + (cnt.P / n) * 10 + el[1] * 4 + (dayEl === 1 ? 4 : 0) + delta + j('tension') * 10;
    var nunchi = 44 + (cnt.F / n) * 26 + (cnt.N / n) * 14 + (cnt.I / n) * 8 + el[4] * 2 + (dayEl === 4 ? 3 : 0) + j('nunchi') * 10;
    var pay = 38 + (cnt.J / n) * 20 + (cnt.T / n) * 18 + (cnt.E / n) * 10 + el[3] * 4 + el[2] * 3 + (dayEl === 3 ? 4 : 0) + delta * 0.6 + j('pay') * 10;
    return [
      { key: 'talk', label: '수다력', value: cp(talk) },
      { key: 'tension', label: '텐션', value: cp(tension) },
      { key: 'nunchi', label: '눈치', value: cp(nunchi) },
      { key: 'pay', label: '결제력', value: cp(pay) }
    ];
  }
  var TIP_FIRST = ['산뜻한 채소 요리 + 가벼운 와인', '매콤한 안주 + 시원한 맥주', '든든한 한식 한 상 + 전통주', '고기구이 + 하이볼', '뜨거운 국물 + 가벼운 술'];
  var TIP_SECOND = ['2차는 산책', '2차는 노래방', '2차는 조용한 카페', '2차는 분위기 바', '2차는 조용한 바'];
  function tipFor(members, energy, dateStr, S) {
    var dayEl = dayStemElOf(dateStr, S);
    var counts = [0, 0, 0, 0, 0], dom = dayEl, bestC = 0;
    members.forEach(function (m) { if (m.elemIdx >= 0) counts[m.elemIdx]++; });
    counts.forEach(function (c, i) { if (c > bestC) { bestC = c; dom = i; } });
    if (bestC <= 0) dom = dayEl;
    var tension = 0;
    (energy || []).forEach(function (e) { if (e.key === 'tension') tension = e.value; });
    var second = tension >= 84 ? '2차는 노래방' : TIP_SECOND[dom];
    return TIP_FIRST[dayEl] + ' · ' + second;
  }
  function headlineFor(verdict, score, seed) {
    var v = String(verdict || '');
    var s = Number(score) || 0;
    var pool;
    if (s >= 84) pool = [
      { pre: '말은 많고 웃음은 더 많은 ', hl: '찰떡 모임' },
      { pre: '누가 와도 즐거운 오늘의 ', hl: '찰떡 모임' },
      { pre: '웃음이 끊이지 않는 ', hl: '찰떡 모임' }
    ];
    else if (s >= 72) pool = [
      { pre: '적당히 시끄럽고 적당히 다정한 ', hl: '화기애애' },
      { pre: '말이 잘 통하는 오늘의 ', hl: '화기애애' },
      { pre: '서로 맞춰가는 ', hl: '화기애애' }
    ];
    else if (s >= 60) pool = [
      { pre: '함께면 편안한 ', hl: '무난한 모임' },
      { pre: '탈 없이 흘러가는 ', hl: '무난한 모임' },
      { pre: '각자 자리에서 편한 ', hl: '무난한 모임' }
    ];
    else if (s >= 48) pool = [
      { pre: '역할이 또렷한 ', hl: '역할 분담' },
      { pre: '한 명씩 차례차례 ', hl: '역할 분담' },
      { pre: '각자 페이스가 분명한 ', hl: '역할 분담' }
    ];
    else pool = [
      { pre: '짧고 굵게 만나는 ', hl: '짧은 만남' },
      { pre: '오늘은 가볍게 스치는 ', hl: '짧은 만남' },
      { pre: '서로 여유를 두는 ', hl: '짧은 만남' }
    ];
    var pick = pool[hashStr(String(seed)) % pool.length];
    if (v && pick.hl !== v) pick = { pre: pick.pre, hl: v };
    return pick;
  }
  function bestTagFor(detail, score, seed) {
    var syn = String((detail && detail.synergy) || '');
    var method = String((detail && detail.method) || '');
    var cands = [];
    if (syn.indexOf('상생') >= 0) cands.push('상생 케미');
    if (syn.indexOf('육합') >= 0) cands.push('육합 찰떡');
    if (syn.indexOf('삼합') >= 0) cands.push('삼합 궁합');
    if (syn.indexOf('같은 기운') >= 0) cands.push('같은 기운');
    if (syn.indexOf('잘 통함') >= 0) cands.push('말맛 최고');
    if (method === 'MBTI 궁합') cands.push('속마음 통함');
    if (score >= 88) cands.push('환상 케미');
    if (score >= 80) cands.push('텐션 최고', '티키타카');
    if (!cands.length) cands = score >= 75 ? ['편한 합', '말맛 최고', '잘 통하는'] : ['편한 합', '알아가는 중', '천천히'];
    return hashPick(cands, seed + '|besttag');
  }
  function bestWhyFor(aName, bName, detail, seed) {
    var syn = String((detail && detail.synergy) || '');
    var out = [];
    if (syn.indexOf('상생') >= 0) out.push(aName + '·' + bName + ' 상생 기운, 대화가 술술');
    if (syn.indexOf('같은 기운') >= 0) out.push(aName + '·' + bName + ' 같은 기운, 말이 척척');
    if (syn.indexOf('육합') >= 0) out.push(aName + '·' + bName + ' 육합 기운, 손발이 착착');
    if (syn.indexOf('삼합') >= 0) out.push(aName + '·' + bName + ' 삼합 기운, 시너지 폭발');
    if (syn.indexOf('잘 통함') >= 0) out.push(aName + '·' + bName + ' MBTI 찰떡, 대화가 폭주');
    if (out.length) return hashPick(out, seed + '|bestwhy');
    var fallback = [
      aName + ' 드립 → ' + bName + ' 폭소, 텐션 최고조',
      aName + '·' + bName + ' 말맛이 통하는 찰떡 조합',
      aName + ' ↔ ' + bName + ', 말이 통하고 웃음이 많아요',
      aName + '·' + bName + ' 오늘 기운이 서로 잘 맞아요'
    ];
    return hashPick(fallback, seed + '|bestwhy');
  }
  function warnTagFor(detail, score, seed) {
    var caution = detail && detail.caution ? String(detail.caution) : '';
    if (caution) return caution;
    var pool = score <= 52 ? ['고집 대결', '온도 차이', '속도 차이'] : ['의견 차이', '결정 지연', '한 박자 여유'];
    return hashPick(pool, seed + '|warntag');
  }
  function warnWhyFor(aName, bName, detail, seed) {
    var syn = String((detail && detail.synergy) || '');
    var out = [];
    if (syn.indexOf('충') >= 0) out.push(aName + '·' + bName + ' 오늘 충, 말이 엇갈릴 수 있어요');
    if (syn.indexOf('형') >= 0 || syn.indexOf('해') >= 0) out.push(aName + '·' + bName + ' 오늘은 한 템포 쉬어가요');
    if (syn.indexOf('서로 누름') >= 0) out.push(aName + '·' + bName + ' 의견 팽팽, 결정은 천천히');
    if (syn.indexOf('주고받는 기운') >= 0) out.push(aName + '·' + bName + ' 오늘은 지출을 각자');
    if (syn.indexOf('차이 큼') >= 0) out.push(aName + '·' + bName + ' 취향 차이, 한 박자 여유');
    if (out.length) return hashPick(out, seed + '|warnwhy');
    var fallback = [
      '메뉴 정하다 30분째, 의견이 갈려요',
      aName + '·' + bName + ' 결정 지연 주의, 한 박자 여유',
      aName + '·' + bName + ' 말투가 살짝 엇갈려요',
      aName + '·' + bName + ' 속도 차이, 한 박자 여유'
    ];
    return hashPick(fallback, seed + '|warnwhy');
  }
  function dotDateLabel(dateStr, S) {
    var m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String(dateStr || ''));
    if (!m) return '';
    var mo = (m[2].length < 2 ? '0' : '') + m[2], da = (m[3].length < 2 ? '0' : '') + m[3];
    var wd = '';
    if (S && typeof S.weekdayOf === 'function' && S.WEEKDAYS) wd = S.WEEKDAYS[S.weekdayOf(dateStr)] || '';
    return m[1] + '.' + mo + '.' + da + (wd ? ' ' + wd : '');
  }
  function planetAngles(n) {
    if (n <= 1) return [270];
    if (n === 2) return [210, 330];
    if (n === 3) return [225, 315, 135];
    if (n === 4) return [225, 315, 135, 45];
    if (n === 5) return [270, 342, 54, 126, 198];
    return [240, 300, 0, 180, 60, 120];
  }
  function buildGroupCardModel(o) {
    var S = root.USVERSE_SAJU || null;
    var M = root.USVERSE_MBTI || null;
    var grp = o.group || {};
    var dateStr = o.dateStr || grp.dateStr || '';
    var raw = (grp.members && grp.members.length) ? grp.members : (o.me ? [o.me].concat(o.friends || []) : []);
    var members = raw.map(function (m, i) { return memberCardInfo(m, i, S, M); });
    var n = members.length;

    function detailOf(pair) {
      if (!pair || !S || typeof S.compatBetween !== 'function') return null;
      try { return S.compatBetween(pair.a, pair.b, dateStr, '|grp'); } catch (e) { return null; }
    }

    var bestPair = grp.best || null;
    var warnPair = grp.worst || null;
    var pairs = grp.pairs || [];
    if (pairs.length > 1 && bestPair && warnPair && samePair(bestPair, warnPair)) {
      // 점수가 같아 같은 쌍이 잡힌 경우 → 다른 쌍을 주의보로
      var alt = null;
      for (var p = 0; p < pairs.length; p++) {
        if (!samePair(pairs[p], bestPair)) { alt = pairs[p]; break; }
      }
      if (alt) warnPair = alt;
    }
    if (pairs.length === 1 && !bestPair) bestPair = pairs[0];
    if (pairs.length === 1 && !warnPair) warnPair = pairs[0];

    var bestI = bestPair ? indexOfMember(members, bestPair.a) : 0;
    var bestJ = bestPair ? indexOfMember(members, bestPair.b) : Math.min(1, Math.max(0, n - 1));
    var bestDet = detailOf(bestPair);
    var bestScore = bestPair ? bestPair.score : (grp.score || 0);
    var pairSeed = dateStr + '|' + members[bestI].name + '|' + members[bestJ].name + '|' + bestScore;
    var bestCard = {
      kind: 'best', icon: 'heart',
      label: n === 2 ? '오늘의 케미 포인트' : '오늘의 베스트 케미',
      a: bestI, b: bestJ,
      score: n === 2 ? (grp.score != null ? grp.score : bestScore) : bestScore,
      tag: bestTagFor(bestDet, bestScore, pairSeed),
      why: bestWhyFor(members[bestI].name, members[bestJ].name, bestDet, pairSeed)
    };

    var warnCard;
    if (n === 2) {
      var wDet = detailOf(pairs[0] || bestPair);
      var wSeed = dateStr + '|' + members[bestI].name + '|' + members[bestJ].name + '|w';
      warnCard = {
        kind: 'warn', icon: 'bolt',
        label: '조심할 포인트',
        a: bestI, b: bestJ,
        score: null,
        tag: warnTagFor(wDet, bestScore, wSeed),
        why: warnWhyFor(members[bestI].name, members[bestJ].name, wDet, wSeed)
      };
    } else {
      var wI = warnPair ? indexOfMember(members, warnPair.a) : bestI;
      var wJ = warnPair ? indexOfMember(members, warnPair.b) : bestJ;
      if (wI === bestI && wJ === bestJ) { wI = bestI; wJ = Math.min(n - 1, bestJ === n - 1 ? bestJ - 1 : bestJ + 1); }
      var wDet2 = detailOf(warnPair);
      var wScore = warnPair ? warnPair.score : 0;
      var wSeed2 = dateStr + '|' + members[wI].name + '|' + members[wJ].name + '|' + wScore;
      warnCard = {
        kind: 'warn', icon: 'bolt',
        label: '티키타카 주의보',
        a: wI, b: wJ,
        score: wScore,
        tag: warnTagFor(wDet2, wScore, wSeed2),
        why: warnWhyFor(members[wI].name, members[wJ].name, wDet2, wSeed2)
      };
    }

    var roles = rolesFor(members, dateStr, S);
    var energy = energyFor(members, grp.score, dateStr, S);
    var tip = tipFor(members, energy, dateStr, S);
    var seedAll = dateStr + '|hl|' + members.map(function (m) { return m.name + m.ch; }).join(',') + '|' + grp.score;
    var headline = headlineFor(grp.verdict, grp.score, seedAll);

    var gname = String(o.groupName || grp.name || '').trim();
    if (!gname) gname = '우리 모임 ' + n + '인';

    var angles = planetAngles(n);
    var points = angles.map(function (a) {
      var rad = a * Math.PI / 180;
      return { x: 540 + 379 * Math.cos(rad), y: 580 + 263 * Math.sin(rad), angle: a };
    });

    return {
      kind: 'group', theme: o.theme, dateStr: dateStr,
      dateDot: dotDateLabel(dateStr, S),
      badge: '오늘의 모임 케미',
      title: gname,
      score: grp.score,
      verdict: grp.verdict || '',
      n: n,
      members: members,
      best: bestCard, warn: warnCard,
      headline: headline,
      roles: roles,
      energy: energy,
      tip: tip,
      _angles: angles, _points: points,
      filename: 'usverse-story-group-' + n + '-' + dateStr + '.png',
      shareText: '오늘 우리 모임 몇 점일까?'
    };
  }

  /* ───────── v10 렌더 ───────── */
  function drawGroupBackdropV10(ctx, th) {
    ctx.fillStyle = th.bg;
    ctx.fillRect(0, 0, W, H);
    drawGlowBlob(ctx, 970, 70, 330, th.glows[0], th.gop);
    drawGlowBlob(ctx, 40, 550, 300, th.glows[1], th.gop);
    drawGlowBlob(ctx, 1000, 900, 280, th.glows[2], th.gop);
    drawGlowBlob(ctx, 50, 1550, 330, th.glows[3], th.gop);
    drawGlowBlob(ctx, 1020, 1800, 300, th.glows[4], th.gop);
    var stars = [
      [84, 142, 10.5, th.accent, 0.75],
      [1002, 318, 6.2, th.faint, 0.90],
      [58, 872, 7.2, th.bestLine, 0.85],
      [1044, 990, 9.5, th.accent, 0.55],
      [44, 1548, 6.0, th.faint, 0.80],
      [1040, 1452, 6.2, th.warnLine, 0.75]
    ];
    stars.forEach(function (s) { drawSparkleA(ctx, s[0], s[1], s[2], s[3], s[4]); });
    drawGrain(ctx, th);
  }

  function drawGroupTopbarV10(ctx, g, th) {
    // mark
    var mx = 60 + 16 * 34 / 36, my = 59 + 19.5 * 34 / 36;
    ctx.beginPath(); ctx.arc(mx, my, 9.2 * 34 / 36, 0, Math.PI * 2);
    ctx.strokeStyle = th.ink; ctx.lineWidth = 2.4 * 34 / 36; ctx.stroke();
    ctx.beginPath(); ctx.arc(60 + 27.5 * 34 / 36, 59 + 9.5 * 34 / 36, 4.2 * 34 / 36, 0, Math.PI * 2);
    ctx.fillStyle = th.accent; ctx.fill();
    // wordmark
    fb(ctx, 700, 33); ctx.fillStyle = th.ink;
    spacedAt(ctx, 'usverse', 105, 77, 33 * 0.30, 'left', 'middle');
    // date
    fb(ctx, 600, 25); ctx.fillStyle = th.ink2; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    ctx.fillText(g.dateDot, 1020, 77);
  }

  function drawGroupTitleV10(ctx, g, th) {
    // badge
    fb(ctx, 700, 21);
    var tw = ctx.measureText(g.badge).width;
    var bx = 60, by = 118, bh = 42;
    var bw = 18 + 8 + 9 + tw + 18;
    roundRect(ctx, bx, by, bw, bh, 21); ctx.fillStyle = th.accentSoft; ctx.fill();
    ctx.beginPath(); ctx.arc(bx + 18 + 4, by + bh / 2, 4, 0, Math.PI * 2); ctx.fillStyle = th.accent; ctx.fill();
    ctx.fillStyle = th.accent; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(g.badge, bx + 18 + 8 + 9, by + bh / 2 + 0.5);
    // title
    var fs = 58;
    fb(ctx, 800, fs);
    while (fs > 34 && ctx.measureText(g.title).width > 960) { fs -= 2; fb(ctx, 800, fs); }
    ctx.fillStyle = th.ink; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(g.title, 60, 175 + 63.8 / 2 * (fs / 58));
  }

  function angDist(a, b) {
    var d = Math.abs((((a - b) % 360) + 360) % 360);
    return Math.min(d, 360 - d);
  }
  function badgeSpotOk(g, px, py, placed) {
    if (px < 36 || px > 1044 || py < 40 || py > 930) return false;
    var small = g.n >= 5;
    var pr = small ? 56 : 70;
    var dLab = small ? 93 : 113;
    var hx = px - 540, hy = py - 580;
    if (hx * hx + hy * hy < 162 * 162) return false;
    for (var i = 0; i < g._points.length; i++) {
      var p = g._points[i];
      var dx = px - p.x, dy = py - p.y;
      var rr = pr + 21 + 24;
      if (dx * dx + dy * dy < rr * rr) return false;
      // 이름 + MBTI·오행 라벨 영역
      if (Math.abs(px - p.x) < 88 && Math.abs(py - (p.y + dLab)) < 44) return false;
    }
    if (placed) {
      for (var j = 0; j < placed.length; j++) {
        var bx = px - placed[j].x, by = py - placed[j].y;
        if (bx * bx + by * by < 54 * 54) return false;
      }
    }
    return true;
  }
  function drawGroupStageV10(ctx, g, th) {
    var CX = 540, CY = 580, RX = 379, RY = 263;
    // 궤도
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = th.orbitFaint; ctx.lineWidth = 1.6; ctx.setLineDash([1.5, 9]);
    ctx.beginPath(); ctx.ellipse(CX, CY, 438, 306, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = th.orbit; ctx.lineWidth = 2; ctx.setLineDash([2.5, 10]);
    ctx.beginPath(); ctx.ellipse(CX, CY, RX, RY, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // 페어 아크 (2인은 베스트 한 줄만)
    var arcs = [];
    ['best', 'warn'].forEach(function (kind) {
      if (kind === 'warn' && g.n === 2) return;
      var card = g[kind];
      if (!card || card.a === card.b) return;
      var a1 = g._angles[card.a], a2 = g._angles[card.b];
      if (a1 == null || a2 == null) return;
      var d = ((a2 - a1) % 360 + 360) % 360;
      var start, end;
      if (d <= 180) { start = a1; end = a1 + d; } else { start = a2; end = a2 + (360 - d); }
      var span = end - start;
      if (span < 1) return;
      arcs.push({ kind: kind, start: start, end: end, span: span, mid: start + span / 2 });
    });
    arcs.forEach(function (a) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = a.kind === 'best' ? th.bestLine : th.warnLine;
      ctx.lineWidth = 4.5;
      if (a.kind === 'warn') ctx.setLineDash([1, 13]);
      ctx.beginPath();
      ctx.ellipse(CX, CY, RX, RY, 0, a.start * Math.PI / 180, a.end * Math.PI / 180);
      ctx.stroke();
      ctx.restore();
    });

    // 장식 강조 아크: 페어 아크·행성·라벨과 겹치지 않는 자리에만 (시안 4인은 왼쪽 [150,205])
    var ACCENT_RANGES = [[150, 205], [155, 235], [335, 30], [95, 150], [30, 85], [205, 260], [280, 335]];
    var accent = null;
    for (var ci = 0; ci < ACCENT_RANGES.length && !accent; ci++) {
      var c0 = ACCENT_RANGES[ci][0], c1 = ACCENT_RANGES[ci][1];
      if (c1 < c0) c1 += 360;
      var ok = true;
      var prA = g.n >= 5 ? 56 : 70, dLabA = g.n >= 5 ? 93 : 113;
      for (var si = 0; si <= 8 && ok; si++) {
        var angA = c0 + (c1 - c0) * si / 8;
        var pxA = CX + 438 * Math.cos(angA * Math.PI / 180), pyA = CY + 306 * Math.sin(angA * Math.PI / 180);
        if (pxA < 12 || pxA > 1068 || pyA < 14 || pyA > 936) { ok = false; break; }
        for (var pi = 0; pi < g._points.length; pi++) {
          var pA = g._points[pi];
          var dxA = pxA - pA.x, dyA = pyA - pA.y;
          if (dxA * dxA + dyA * dyA < (prA + 26) * (prA + 26)) { ok = false; break; }
          if (Math.abs(pxA - pA.x) < 84 && Math.abs(pyA - (pA.y + dLabA)) < 42) { ok = false; break; }
        }
        if (!ok) break;
        for (var ai = 0; ai < arcs.length; ai++) {
          if (angDist(angA, arcs[ai].mid) < arcs[ai].span / 2 + 13) { ok = false; break; }
        }
      }
      if (ok) accent = [c0, c1 % 360];
    }
    if (accent) {
      var aa0 = accent[0], aa1 = accent[1]; if (aa1 < aa0) aa1 += 360;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = th.accent; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(CX, CY, 438, 306, 0, aa0 * Math.PI / 180, aa1 * Math.PI / 180); ctx.stroke();
      var ex = CX + 438 * Math.cos(aa1 * Math.PI / 180), ey = CY + 306 * Math.sin(aa1 * Math.PI / 180);
      ctx.beginPath(); ctx.arc(ex, ey, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = th.bgSolid; ctx.fill();
      ctx.strokeStyle = th.accent; ctx.lineWidth = 3.6; ctx.stroke();
      ctx.restore();
    }

    // 배지 (하트·번개): 아크 위에서 행성·라벨·허브와 겹치지 않는 자리
    var placed = [];
    arcs.forEach(function (a) {
      var fracs = [0.5, 0.46, 0.54, 0.42, 0.58, 0.38, 0.62, 0.34, 0.66, 0.30, 0.70, 0.26, 0.74, 0.22, 0.78, 0.18, 0.82, 0.14, 0.86, 0.10, 0.90];
      var bx = null, by = null;
      for (var fi = 0; fi < fracs.length; fi++) {
        var ang = (a.start + a.span * fracs[fi]) * Math.PI / 180;
        var px = CX + RX * Math.cos(ang), py = CY + RY * Math.sin(ang);
        if (badgeSpotOk(g, px, py, placed)) { bx = px; by = py; break; }
      }
      if (bx === null) {
        // 아크 안에서 못 찾으면 아크 바깥쪽으로 살짝 밀어서
        for (var fj = 0; fj < fracs.length && bx === null; fj++) {
          var angb = (a.start + a.span * fracs[fj]) * Math.PI / 180;
          var p0x = CX + RX * Math.cos(angb), p0y = CY + RY * Math.sin(angb);
          var ox = p0x - CX, oy = p0y - CY, ol = Math.sqrt(ox * ox + oy * oy) || 1;
          for (var off = 34; off <= 68 && bx === null; off += 17) {
            var qx = p0x + ox / ol * off, qy = p0y + oy / ol * off;
            if (badgeSpotOk(g, qx, qy, placed)) { bx = qx; by = qy; }
          }
        }
      }
      if (bx === null) {
        var am = (a.start + a.span / 2) * Math.PI / 180;
        bx = CX + RX * Math.cos(am); by = CY + RY * Math.sin(am);
      }
      placed.push({ x: bx, y: by });
      drawPairBadge(ctx, bx, by, a.kind, th);
    });

    // 궤도 위 중심점
    g._points.forEach(function (p) {
      ctx.beginPath(); ctx.arc(p.x, p.y, 3.6, 0, Math.PI * 2);
      ctx.fillStyle = th.orbitDot; ctx.fill();
    });
    // 스테이지 스파클 (시안)
    drawSparkleA(ctx, 196, 550, 5.0, th.bestLine, 0.55);
    drawSparkleA(ctx, 894, 622, 4.4, th.accent, 0.45);
    drawSparkleA(ctx, 870, 314, 5.0, th.faint, 0.80);

    // 점수 허브
    drawGroupHubV10(ctx, g, th);

    // 행성
    var small = g.n >= 5;
    g._points.forEach(function (p, i) { drawPlanetV10(ctx, p.x, p.y, g.members[i], th, small); });
  }

  function drawGroupHubV10(ctx, g, th) {
    var cx = 540, cy = 580, r = 131;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = th.track; ctx.lineWidth = 8; ctx.stroke();
    var val = Math.max(0, Math.min(100, Number(g.score) || 0));
    if (val > 0) {
      var gr = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
      gr.addColorStop(0, th.accent); gr.addColorStop(1, th.accent2);
      ctx.save();
      ctx.strokeStyle = gr; ctx.lineWidth = 8; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (val / 100));
      ctx.stroke();
      ctx.restore();
    }
    ctx.beginPath(); ctx.arc(cx, cy, 112, 0, Math.PI * 2);
    ctx.fillStyle = th.hubFill; ctx.fill();
    ctx.strokeStyle = th.hubLine; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.save();
    ctx.strokeStyle = th.hubLineSoft; ctx.lineWidth = 1.4; ctx.setLineDash([2, 7]);
    ctx.beginPath(); ctx.arc(cx, cy, 101, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    fb(ctx, 700, 13.5); ctx.fillStyle = th.accent;
    spacedAt(ctx, g.hubKicker || 'CHEMISTRY', cx, cy - 68.25, 13.5 * 0.30, 'center', 'middle');
    fb(ctx, 800, 112); ctx.fillStyle = th.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(g.score), cx - 2, cy - 3.75);
    if (g.hubCaption) {
      var capFs = 19;
      fb(ctx, 600, capFs);
      while (capFs > 14 && ctx.measureText(g.hubCaption).width > 178) { capFs -= 1; fb(ctx, 600, capFs); }
      ctx.fillStyle = th.ink2; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(g.hubCaption, cx, cy + 65.5);
      return;
    }
    var s1 = '100', s2 = '점 만점';
    fb(ctx, 700, 19); var w1 = ctx.measureText(s1).width;
    fb(ctx, 600, 19); var w2 = ctx.measureText(s2).width;
    var sx = cx - (w1 + w2) / 2;
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    fb(ctx, 700, 19); ctx.fillStyle = th.ink2; ctx.fillText(s1, sx, cy + 65.5);
    fb(ctx, 600, 19); ctx.fillStyle = th.muted; ctx.fillText(s2, sx + w1, cy + 65.5);
  }

  function drawPlanetV10(ctx, cx, cy, m, th, small) {
    var r = small ? 56 : 70;
    var nameFs = small ? 26 : 30;
    var metaFs = small ? 17 : 19;
    var meFs = small ? 13 : 15, meH = small ? 19 : 22;
    var dyName = small ? 79.3 : 97.5;
    var dyMeta = small ? 106.4 : 128.9;
    drawAvatar(ctx, cx, cy, r, m, th);
    // 이름 (+ 뱃지: 그룹은 나만, 2인 카드는 나/상대)
    var maxNameW = 214;
    var fs = nameFs;
    var badgeTxt = m.badge != null ? String(m.badge) : (m.isMe ? '나' : '');
    fb(ctx, 700, fs);
    var meW = 0;
    if (badgeTxt) { fb(ctx, 700, meFs); meW = 16 + ctx.measureText(badgeTxt).width; }
    var limit = maxNameW - (badgeTxt ? meW + 6 : 0);
    fb(ctx, 700, fs);
    while (fs > 18 && ctx.measureText(m.name).width > limit) { fs -= 1; fb(ctx, 700, fs); }
    var nameW = ctx.measureText(m.name).width;
    var gap = badgeTxt ? 6 : 0;
    var total = nameW + gap + meW;
    var startX = cx - total / 2;
    var ny = cy + dyName;
    fb(ctx, 700, fs); ctx.fillStyle = th.ink; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(m.name, startX, ny + 1);
    if (badgeTxt) {
      var bxx = startX + nameW + gap, byy = ny + 1 - meH / 2;
      roundRect(ctx, bxx, byy, meW, meH, meH / 2); ctx.fillStyle = th.accentSoft; ctx.fill();
      fb(ctx, 700, meFs); ctx.fillStyle = th.accent; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(badgeTxt, bxx + meW / 2, ny + 1.5);
    }
    // MBTI · 오행
    var metaUse = metaFs;
    var metaMax = 250;
    fb(ctx, 600, metaUse);
    while (metaUse > 13 && ctx.measureText(m.meta).width > metaMax) { metaUse -= 1; fb(ctx, 600, metaUse); }
    var tw = ctx.measureText(m.meta).width;
    var dotD = m.elemIdx >= 0 ? (small ? 8 : 9) : 0;
    var g2 = m.elemIdx >= 0 ? 6 : 0;
    var tot2 = dotD + g2 + tw;
    var sx = cx - tot2 / 2;
    var my = cy + dyMeta;
    if (m.elemIdx >= 0) {
      ctx.beginPath(); ctx.arc(sx + dotD / 2, my, dotD / 2, 0, Math.PI * 2);
      ctx.fillStyle = ELEM_DOT[m.elemIdx] || th.muted; ctx.fill();
    }
    ctx.fillStyle = th.muted; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(m.meta, sx + dotD + g2, my + 0.5);
  }

  function drawGroupHeadlineV10(ctx, g, th) {
    var pre = g.headline.pre, hl = g.headline.hl;
    var fs = 45;
    fd(ctx, fs);
    var fullW = ctx.measureText(pre + hl).width;
    if (fullW > 980) { fs = Math.max(26, Math.floor(fs * 980 / fullW)); fd(ctx, fs); }
    var preW = ctx.measureText(pre).width, hlW = ctx.measureText(hl).width;
    var x0 = 540 - (preW + hlW) / 2;
    var cy = 981.25;
    // 형광펜 하이라이트
    var pad = 5;
    roundRect(ctx, x0 + preW - pad, cy + 0.128 * fs, hlW + pad * 2, 0.492 * fs, 6);
    ctx.fillStyle = th.hlButter; ctx.fill();
    fd(ctx, fs); ctx.fillStyle = th.ink; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(pre, x0, cy);
    ctx.fillText(hl, x0 + preW, cy);
  }

  function drawGroupHCardsV10(ctx, g, th) {
    drawHCardV10(ctx, g, g.best, 60, 1034, th);
    drawHCardV10(ctx, g, g.warn, 552, 1034, th);
  }
  function drawHCardV10(ctx, g, card, x, y, th) {
    var w = 468, h = 184;
    var isBest = card.kind === 'best';
    var stops = isBest ? th.bestStops : th.warnStops;
    var border = isBest ? th.bestBorder : th.warnBorder;
    var bgTone = isBest ? th.bestBg : th.warnBg;
    var iconTone = isBest ? th.bestIcon : th.warnIcon;
    var inkTone = isBest ? th.bestInk : th.warnInk;
    drawGlassCard(ctx, x, y, w, h, 30, cssGrad(ctx, x, y, w, h, 155, stops), border, th, 36, 16);
    var cx0 = x + 27.5;
    var rowCy = y + 40;
    // row1: icon + label + score
    roundRect(ctx, cx0, y + 22, 34, 34, 12); ctx.fillStyle = bgTone; ctx.fill();
    drawGlyph(ctx, card.icon, cx0 + 17, y + 39, 20, iconTone);
    var labFs = 21;
    fb(ctx, 700, labFs);
    var scoreW = 0;
    if (card.score != null) {
      fb(ctx, 800, 35); scoreW = ctx.measureText(String(card.score)).width + 1;
      fb(ctx, 600, 20); scoreW += ctx.measureText('점').width;
    } else {
      fb(ctx, 700, 20); scoreW = ctx.measureText('오늘 주의').width;
    }
    var labMax = (x + w - 27.5 - scoreW - 12) - (cx0 + 44);
    fb(ctx, 700, labFs);
    while (labFs > 15 && ctx.measureText(card.label).width > labMax) { labFs -= 1; fb(ctx, 700, labFs); }
    ctx.fillStyle = inkTone; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(card.label, cx0 + 44, rowCy + 0.5);
    // score (right)
    var rEdge = x + 441;
    if (card.score != null) {
      fb(ctx, 800, 35); var sw = ctx.measureText(String(card.score)).width;
      fb(ctx, 600, 20); var jw = ctx.measureText('점').width;
      var sx = rEdge - sw - 1 - jw;
      fb(ctx, 800, 35); ctx.fillStyle = inkTone; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.fillText(String(card.score), sx, rowCy + 12);
      fb(ctx, 600, 20); ctx.fillStyle = inkTone; ctx.fillText('점', sx + sw + 1, rowCy + 12);
    } else {
      fb(ctx, 700, 20); ctx.fillStyle = inkTone; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.fillText('오늘 주의', x + w - 27.5, rowCy + 0.5);
    }
    // row2: mini × mini + names + tag
    var pcy = y + 71 + 23;
    fb(ctx, 700, 16);
    var tagW = ctx.measureText(card.tag).width + 22;
    var tagH = 28;
    var tagX = x + w - 27.5 - tagW;
    roundRect(ctx, tagX, pcy - tagH / 2, tagW, tagH, tagH / 2); ctx.fillStyle = bgTone; ctx.fill();
    fb(ctx, 700, 16); ctx.fillStyle = inkTone; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(card.tag, tagX + tagW / 2, pcy + 0.5);
    var mA = g.members[card.a], mB = g.members[card.b];
    var avail = tagX - 10 - cx0;
    var fsN = 31;
    function pairW(f) {
      fb(ctx, 700, f);
      var wa = ctx.measureText(mA.name).width, wb = ctx.measureText(mB.name).width;
      fb(ctx, 500, 20);
      var wx = ctx.measureText('×').width;
      return 46 + 7 + wa + 7 + wx + 7 + 46 + 7 + wb;
    }
    while (fsN > 18 && pairW(fsN) > avail) fsN -= 1;
    var px = cx0;
    drawAvatar(ctx, px + 23, pcy, 23, mA, th);
    px += 46 + 7;
    fb(ctx, 700, fsN); ctx.fillStyle = th.ink; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(mA.name, px, pcy + 1);
    px += ctx.measureText(mA.name).width + 7;
    fb(ctx, 500, 20); ctx.fillStyle = th.faint; ctx.fillText('×', px, pcy + 1);
    px += ctx.measureText('×').width + 7;
    drawAvatar(ctx, px + 23, pcy, 23, mB, th);
    px += 46 + 7;
    fb(ctx, 700, fsN); ctx.fillStyle = th.ink;
    ctx.fillText(mB.name, px, pcy + 1);
    // row3: why
    var whyFs = 22;
    fb(ctx, 500, whyFs);
    var maxWhy = x + w - 27.5 - cx0;
    while (whyFs > 14 && ctx.measureText(card.why).width > maxWhy) { whyFs -= 1; fb(ctx, 500, whyFs); }
    ctx.fillStyle = th.ink2; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(card.why, cx0, y + 141.2);
  }

  function drawSecHeadV10(ctx, x, y, ko, en, th) {
    var cy = y + 20;
    fb(ctx, 700, 29); ctx.fillStyle = th.ink; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(ko, x, cy + 0.5);
    var kw = ctx.measureText(ko).width;
    fb(ctx, 700, 15);
    var sp = 15 * 0.24;
    var ew = spacedW(ctx, en, sp);
    ctx.fillStyle = th.faint;
    spacedAt(ctx, en, x + 960, cy + 0.5, sp, 'right', 'middle');
    ctx.beginPath();
    ctx.moveTo(x + kw + 14, cy);
    ctx.lineTo(x + 960 - ew - 14, cy);
    ctx.strokeStyle = th.line; ctx.lineWidth = 1; ctx.stroke();
  }

  function drawGroupPositionsV10(ctx, g, th, compact) {
    var top = 1246;
    drawSecHeadV10(ctx, 60, top, '오늘 우리 ' + g.n + '인의 포지션', 'LINE-UP', th);
    var rowH = compact ? 68 : 90;
    var gapY = compact ? 8 : 10;
    var gy = top + 40 + (compact ? 10 : 14);
    for (var i = 0; i < g.n; i++) {
      var col = i % 2, row = Math.floor(i / 2);
      drawPosCardV10(ctx, 60 + col * 492, gy + row * (rowH + gapY), g.members[i], g.roles[i], i, th, compact);
    }
    var rows = Math.ceil(g.n / 2);
    return gy + rows * rowH + (rows - 1) * gapY;
  }
  function drawPosCardV10(ctx, x, y, m, role, idx, th, compact) {
    var w = 468, h = compact ? 68 : 90;
    var r = compact ? 20 : 26;
    ctx.save();
    ctx.shadowColor = th.cardShadow; ctx.shadowBlur = compact ? 22 : 30; ctx.shadowOffsetY = compact ? 10 : 14;
    roundRect(ctx, x, y, w, h, r); ctx.fillStyle = th.surface; ctx.fill();
    ctx.restore();
    roundRect(ctx, x, y, w, h, r); ctx.strokeStyle = th.cardLine; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + r, y + 2.5); ctx.lineTo(x + w - r, y + 2.5);
    ctx.strokeStyle = th.surfaceHi; ctx.lineWidth = 1.2; ctx.stroke();

    var num = (idx + 1 < 10 ? '0' : '') + (idx + 1);
    if (!compact) {
      drawAvatar(ctx, x + 44, y + 45, 29, m, th);
      var tx = x + 86, lineCy = y + 30.9;
      fb(ctx, 700, 25); ctx.fillStyle = th.ink; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(m.name, tx, lineCy + 0.5);
      var nw = ctx.measureText(m.name).width;
      var tagX = tx + nw + 8;
      fb(ctx, 600, 15);
      var tw = ctx.measureText(m.meta).width;
      var dot = m.elemIdx >= 0;
      var tagW = 9 + (dot ? 7 + 5 : 0) + tw + 9;
      roundRect(ctx, tagX, lineCy - 12, tagW, 24, 12);
      ctx.strokeStyle = th.lineStrong; ctx.lineWidth = 1; ctx.stroke();
      var txx = tagX + 9;
      if (dot) {
        ctx.beginPath(); ctx.arc(txx + 3.5, lineCy, 3.5, 0, Math.PI * 2);
        ctx.fillStyle = ELEM_DOT[m.elemIdx] || th.muted; ctx.fill();
        txx += 12;
      }
      fb(ctx, 600, 15); ctx.fillStyle = th.muted; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(m.meta, txx, lineCy + 0.5);
      var roleFs = 21;
      fb(ctx, 500, roleFs);
      var maxRole = x + w - 46 - tx;
      while (roleFs > 15 && ctx.measureText(role).width > maxRole) { roleFs -= 1; fb(ctx, 500, roleFs); }
      ctx.fillStyle = th.ink2; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(role, tx, y + 61.4);
      fb(ctx, 700, 15); ctx.fillStyle = th.faint;
      spacedAt(ctx, num, x + w - 20, y + 24.5, 15 * 0.14, 'right', 'middle');
    } else {
      drawAvatar(ctx, x + 35, y + 34, 23, m, th);
      var tx2 = x + 69, lineCy2 = y + 22.2;
      fb(ctx, 700, 21); ctx.fillStyle = th.ink; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(m.name, tx2, lineCy2 + 0.5);
      var nw2 = ctx.measureText(m.name).width;
      var tagX2 = tx2 + nw2 + 7;
      fb(ctx, 600, 13);
      var tw2 = ctx.measureText(m.meta).width;
      var dot2 = m.elemIdx >= 0;
      var tagW2 = 7 + (dot2 ? 6 + 4 : 0) + tw2 + 7;
      roundRect(ctx, tagX2, lineCy2 - 10, tagW2, 20, 10);
      ctx.strokeStyle = th.lineStrong; ctx.lineWidth = 1; ctx.stroke();
      var txx2 = tagX2 + 7;
      if (dot2) {
        ctx.beginPath(); ctx.arc(txx2 + 3, lineCy2, 3, 0, Math.PI * 2);
        ctx.fillStyle = ELEM_DOT[m.elemIdx] || th.muted; ctx.fill();
        txx2 += 10;
      }
      fb(ctx, 600, 13); ctx.fillStyle = th.muted; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(m.meta, txx2, lineCy2 + 0.5);
      var roleFs2 = 18;
      fb(ctx, 500, roleFs2);
      var maxRole2 = x + w - 40 - tx2;
      while (roleFs2 > 13 && ctx.measureText(role).width > maxRole2) { roleFs2 -= 1; fb(ctx, 500, roleFs2); }
      ctx.fillStyle = th.ink2; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(role, tx2, y + 47.6);
      fb(ctx, 700, 13); ctx.fillStyle = th.faint;
      spacedAt(ctx, num, x + w - 16, y + 20.5, 13 * 0.14, 'right', 'middle');
    }
  }

  function drawGroupEnergyV10(ctx, g, th, top, compact) {
    drawSecHeadV10(ctx, 60, top, '모임 에너지 밸런스', 'ENERGY MIX', th);
    var y0 = top + 40 + (compact ? 6 : 10);
    var rowH = compact ? 18 : 22, gap = compact ? 5 : 7;
    var fs = compact ? 20 : 23, trH = compact ? 10 : 12;
    var pctFs = compact ? 12 : 14;
    for (var i = 0; i < g.energy.length; i++) {
      var e = g.energy[i];
      var cy = y0 + i * (rowH + gap) + rowH / 2;
      fb(ctx, 600, fs); ctx.fillStyle = th.ink2; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(e.label, 60, cy + 0.5);
      var tx = 168, tw = 772;
      roundRect(ctx, tx, cy - trH / 2, tw, trH, trH / 2); ctx.fillStyle = th.track; ctx.fill();
      var pct = Math.max(0, Math.min(100, e.value));
      var fw = Math.max(trH, tw * pct / 100);
      var gr = ctx.createLinearGradient(tx, 0, tx + tw, 0);
      gr.addColorStop(0, th.accent); gr.addColorStop(1, th.accent2);
      roundRect(ctx, tx, cy - trH / 2, fw, trH, trH / 2); ctx.fillStyle = gr; ctx.fill();
      var vTxt = String(e.value);
      fb(ctx, 600, pctFs); var pw = ctx.measureText('%').width;
      fb(ctx, 700, fs); var vw = ctx.measureText(vTxt).width;
      var rx = 1020;
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillStyle = th.ink; ctx.fillText(vTxt, rx - pw - 2 - vw, cy + 0.5);
      fb(ctx, 600, pctFs); ctx.fillStyle = th.muted; ctx.fillText('%', rx - pw, cy + 2);
    }
    return y0 + 4 * rowH + 3 * gap;
  }

  function drawGroupTipV10(ctx, g, th, top, compact) {
    var h = compact ? 60 : 68;
    var x = 60, w = 960;
    drawGlassCard(ctx, x, top, w, h, 22, th.surface, th.cardLine, th, 28, 14);
    var cy = top + h / 2;
    var ir = compact ? 16 : 18;
    ctx.beginPath(); ctx.arc(x + 24 + ir, cy, ir, 0, Math.PI * 2); ctx.fillStyle = th.accentSoft; ctx.fill();
    drawGlyph(ctx, 'spark', x + 24 + ir, cy, compact ? 17 : 19, th.accent);
    var lx = x + 24 + ir * 2 + 12;
    var tipLabel = g.tipLabel || '추천 메뉴';
    fb(ctx, 700, compact ? 19 : 21); ctx.fillStyle = th.accent; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(tipLabel, lx, cy + 0.5);
    var lw = ctx.measureText(tipLabel).width;
    var barx = lx + lw + 12;
    ctx.fillStyle = th.lineStrong; ctx.fillRect(barx, cy - 9, 1.5, 18);
    var tx = barx + 1.5 + 12;
    var maxW = x + w - 24 - tx;
    var fs = compact ? 23 : 25;
    fb(ctx, 600, fs);
    while (fs > 15 && ctx.measureText(g.tip).width > maxW) { fs -= 1; fb(ctx, 600, fs); }
    ctx.fillStyle = th.ink; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(g.tip, tx, cy + 0.5);
  }

  function drawGroupFooterV10(ctx, g, th, top, compact) {
    var y = top;
    ctx.strokeStyle = th.line; ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(60, y + 11); ctx.lineTo(540 - 25, y + 11);
    ctx.moveTo(540 + 25, y + 11); ctx.lineTo(1020, y + 11);
    ctx.stroke();
    drawSparkleA(ctx, 540, y + 11, 11, th.accent, 1);
    var fqFs = compact ? 32 : 36;
    var fqCy = y + 22 + (compact ? 8 : 10) + fqFs * 1.2 / 2;
    fd(ctx, fqFs); ctx.fillStyle = th.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(g.footerQ || '오늘 우리 모임도 몇 점일까?', 540, fqCy);
    var urlFs = compact ? 24 : 26;
    var urlCy = fqCy + fqFs * 1.2 / 2 + (compact ? 4 : 6) + urlFs * 1.2 / 2;
    fb(ctx, 700, urlFs); ctx.fillStyle = th.accent;
    spacedAt(ctx, 'usverse.kr', 540, urlCy, urlFs * 0.18, 'center', 'middle');
  }

  function drawGroupCardV10(ctx, model) {
    var th = gTheme(model.theme);
    var compact = model.n >= 5;
    drawGroupBackdropV10(ctx, th);
    drawGroupTopbarV10(ctx, model, th);
    drawGroupTitleV10(ctx, model, th);
    drawGroupStageV10(ctx, model, th);
    drawGroupHeadlineV10(ctx, model, th);
    drawGroupHCardsV10(ctx, model, th);
    var posBottom = drawGroupPositionsV10(ctx, model, th, compact);
    var energyTop = compact ? posBottom + 10 : 1512;
    var energyBottom = drawGroupEnergyV10(ctx, model, th, energyTop, compact);
    var tipTop = compact ? energyBottom + 12 : 1684;
    drawGroupTipV10(ctx, model, th, tipTop, compact);
    var footerTop = compact ? tipTop + 60 + 12 : 1764;
    drawGroupFooterV10(ctx, model, th, footerTop, compact);
  }

  /* ═══════════════════════════════════════════════════════════════════════
   * usverse v13 · 매일 궁합 / MBTI 궁합 2인 카드 (v10 모임 카드 디자인 통일)
   *  - 배경·유리 카드·오르빗·점수 진행 링·Gowun Dodum 헤드라인·2칸 포인트 카드·
   *    오늘 밸런스 4줄 바·추천 스트립·usverse.kr 푸터를 모임 카드와 같은 언어로 그린다.
   *  - 모든 값은 실제 계산 결과(사주 궁합 result · MBTI breakdown · 오늘 일진)에서 나온다.
   * ═══════════════════════════════════════════════════════════════════════ */

  function drawPairBalanceV10(ctx, g, th) {
    var top = 1246;
    drawSecHeadV10(ctx, 60, top, '우리 둘의 오늘 밸런스', 'TODAY BALANCE', th);
    var y0 = top + 40 + 22;
    var rowH = 58, gap = 26, fs = 29, trH = 24, pctFs = 18;
    for (var i = 0; i < g.energy.length; i++) {
      var e = g.energy[i];
      var cy = y0 + i * (rowH + gap) + rowH / 2;
      fb(ctx, 600, fs); ctx.fillStyle = th.ink2; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(e.label, 60, cy + 0.5);
      var tx = 190, tw = 750;
      roundRect(ctx, tx, cy - trH / 2, tw, trH, trH / 2); ctx.fillStyle = th.track; ctx.fill();
      var pct = Math.max(0, Math.min(100, e.value));
      var fw = Math.max(trH, tw * pct / 100);
      var gr = ctx.createLinearGradient(tx, 0, tx + tw, 0);
      gr.addColorStop(0, th.accent); gr.addColorStop(1, th.accent2);
      roundRect(ctx, tx, cy - trH / 2, fw, trH, trH / 2); ctx.fillStyle = gr; ctx.fill();
      var vTxt = String(e.value);
      fb(ctx, 600, pctFs); var pw = ctx.measureText('%').width;
      fb(ctx, 700, fs); var vw = ctx.measureText(vTxt).width;
      var rx = 1020;
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillStyle = th.ink; ctx.fillText(vTxt, rx - pw - 2 - vw, cy + 0.5);
      fb(ctx, 600, pctFs); ctx.fillStyle = th.muted; ctx.fillText('%', rx - pw, cy + 2);
    }
  }

  function drawPairCardV10(ctx, model) {
    var th = gTheme(model.theme);
    drawGroupBackdropV10(ctx, th);
    drawGroupTopbarV10(ctx, model, th);
    drawGroupTitleV10(ctx, model, th);
    drawGroupStageV10(ctx, model, th);
    drawGroupHeadlineV10(ctx, model, th);
    drawGroupHCardsV10(ctx, model, th);
    drawPairBalanceV10(ctx, model, th);
    drawGroupTipV10(ctx, model, th, 1656, false);
    drawGroupFooterV10(ctx, model, th, 1764, false);
  }

  function drawCard(ctx, model) {
    if (model.kind === 'group') { drawGroupCardV10(ctx, model); return; }
    drawPairCardV10(ctx, model);
  }

  function buildCanvas(model) {
    var canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('no_canvas_ctx');
    drawCard(ctx, model);
    return canvas;
  }

  function ensureFonts() {
    if (!root.document || !root.document.fonts) return Promise.resolve();
    var waits = [];
    try {
      ['400', '500', '600', '700', '800'].forEach(function (w) {
        waits.push(root.document.fonts.load(w + ' 40px "Pretendard Variable"', '가나다 ABC 123'));
      });
      waits.push(root.document.fonts.load('400 45px "Gowun Dodum"', '가나다 ABC 123'));
    } catch (e) { /* ignore */ }
    var ready = Promise.all(waits).catch(function () { return null; });
    var timeout = new Promise(function (resolve) { setTimeout(resolve, 1500); });
    return Promise.race([ready, timeout]).then(function () {
      if (root.document.fonts.ready) return Promise.race([root.document.fonts.ready, timeout]);
      return null;
    }).catch(function () { return null; });
  }

  function renderBlob(model) {
    return ensureFonts().then(function () {
      return new Promise(function (resolve, reject) {
        var canvas;
        try { canvas = buildCanvas(model); } catch (e) { reject(e); return; }
        canvas.toBlob(function (blob) {
          if (blob) resolve(blob);
          else reject(new Error('blob_failed'));
        }, 'image/png');
      });
    });
  }

  function renderDataUrl(model) {
    return ensureFonts().then(function () {
      return buildCanvas(model).toDataURL('image/png');
    });
  }

  function downloadBlob(blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename || 'usverse-story-card.png';
    a.rel = 'noopener';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    /* 앵커는 잠시 뒤 정리하고, blob: URL 해제는 모바일에서 다운로드가 시작될 시간을 주도록 5초 뒤에 한다 */
    setTimeout(function () {
      if (a.parentNode) a.parentNode.removeChild(a);
    }, 1000);
    setTimeout(function () {
      try { URL.revokeObjectURL(url); } catch (e) { /* ignore */ }
    }, 5000);
    return Promise.resolve('saved');
  }

  /* 저장 전용: navigator.share 를 절대 호출하지 않고 PNG 다운로드만 트리거한다 */
  function save(model) {
    return renderBlob(model).then(function (blob) {
      return downloadBlob(blob, model.filename || 'usverse-story-card.png');
    });
  }

  /* 공유 전용: Web Share(파일) 지원 시 OS 공유 시트, 미지원/실패 시 다운로드 폴백 */
  function share(model) {
    return renderBlob(model).then(function (blob) {
      var filename = model.filename || 'usverse-story-card.png';
      var file = null;
      try {
        file = new File([blob], filename, { type: 'image/png' });
      } catch (e) { file = null; }
      var canShare = false;
      try {
        canShare = !!(file && root.navigator && typeof root.navigator.share === 'function' &&
          typeof root.navigator.canShare === 'function' && root.navigator.canShare({ files: [file] }));
      } catch (e) { canShare = false; }

      if (canShare) {
        var shareText = model.shareText || '오늘 너랑 나 몇 점?';
        var shareUrl = model.shareUrl || '';
        /* files 와 함께면 url 필드가 무시되는 앱이 많아 링크를 text 안에 직접 포함시킨다 */
        if (shareUrl && shareText.indexOf(shareUrl) === -1) shareText += '\n' + shareUrl;
        var payload = {
          files: [file],
          title: 'usverse · ' + (model.label || model.badge || '오늘의 궁합'),
          text: shareText
        };
        if (shareUrl) payload.url = shareUrl;
        return root.navigator.share(payload).then(function () { return 'share'; }, function (err) {
          if (err && err.name === 'AbortError') return 'cancelled';
          return downloadBlob(blob, filename).then(function () { return 'download'; });
        });
      }
      return downloadBlob(blob, filename).then(function () { return 'download'; });
    });
  }

  /* ───────── 카드 모델 (화면 데이터 → 카드 데이터) ───────── */

  /* ───────── v13 2인 카드 헬퍼 (매일 궁합 · MBTI 궁합) ───────── */
  var DAILY_ACTION_PHRASE = {
    '커피 한 잔': '커피 한 잔',
    '함께 산책': '함께 산책 한 바퀴',
    '먼저 인사': '먼저 인사 한마디',
    '칭찬 한마디': '칭찬 한마디',
    '짧은 만남': '짧은 만남',
    '긴 대화 자제': '긴 대화는 잠깐',
    '함께 식사': '함께 식사 한 끼',
    '사진 한 장': '사진 한 장'
  };
  var DAILY_CAUTION_PHRASE = {
    '발언 신중': '말은 한 박자 천천히',
    '지출은 각자': '지출은 각자',
    '고집 주의': '고집은 살짝 내려놓기',
    '서운한 티 금지': '서운한 티는 금지',
    '시간 엄수': '약속 시간은 꼭',
    '과한 장난 금지': '과한 장난은 잠깐',
    '결정 보류': '큰 결정은 내일로',
    '한 박자 여유': '한 박자 여유'
  };

  function dailyHeadlineFor(verdict, score, seed) {
    var s = Number(score) || 0;
    var pool;
    if (s >= 88) pool = ['오늘은 유난히 잘 통하는 ', '말만 걸어도 웃음 나는 ', '누가 봐도 잘 어울리는 '];
    else if (s >= 78) pool = ['기분 좋게 시작하는 ', '대화가 술술 풀리는 ', '오늘 따라 더 가까운 '];
    else if (s >= 66) pool = ['편안하게 이어지는 ', '적당히 맞춰가는 ', '탈 없이 어울리는 '];
    else if (s >= 54) pool = ['가볍게 안부 나누기 좋은 ', '짧게 웃고 넘어가기 좋은 ', '서로 여유 있는 '];
    else if (s >= 44) pool = ['한 박자 천천히 맞추는 ', '페이스를 조율하는 '];
    else pool = ['오늘은 살짝 거리를 두는 ', '잠깐 숨을 고르는 '];
    var pre = pool[hashStr(String(seed) + '|dhl') % pool.length];
    return { pre: pre, hl: String(verdict || '오늘의 궁합') };
  }

  function mbtiHeadlineFor(verdict, score, seed) {
    var s = Number(score) || 0;
    var pool;
    if (s >= 78) pool = ['말이 척척 통하는 ', '티키타카가 즐거운 ', '웃음이 끊이지 않는 '];
    else if (s >= 70) pool = ['함께 있으면 편한 ', '생각 결이 닿는 ', '마음이 따뜻한 '];
    else if (s >= 63) pool = ['편안하게 어울리는 ', '적당히 맞춰가는 ', '탈 없이 흐르는 '];
    else if (s >= 55) pool = ['가볍게 안부 나누기 좋은 ', '한 잔 하기 좋은 '];
    else if (s >= 48) pool = ['한 박자 천천히 맞추는 ', '속도를 조율하는 '];
    else pool = ['서로 다른 결을 배우는 ', '천천히 알아가는 '];
    var pre = pool[hashStr(String(seed) + '|mhl') % pool.length];
    return { pre: pre, hl: String(verdict || 'MBTI 궁합') };
  }

  function dailyBestTag(r, seed) {
    var syn = String((r && r.synergy) || '');
    var s = Number(r && r.score) || 0;
    var c = [];
    if (syn.indexOf('상생') >= 0) c.push('상생 케미');
    if (syn.indexOf('육합') >= 0) c.push('육합 찰떡');
    if (syn.indexOf('삼합') >= 0) c.push('삼합 궁합');
    if (syn.indexOf('같은 기운') >= 0) c.push('같은 기운');
    if (syn.indexOf('잘 통함') >= 0) c.push('말맛 최고');
    if (syn.indexOf('주고받는 기운') >= 0) c.push('주고받는 케미');
    if (syn.indexOf('무난') >= 0 && !c.length) c.push('무난한 합', '편한 합');
    if (s >= 88) c.push('환상 케미');
    if (s >= 80) c.push('티키타카');
    if (s >= 72) c.push('텐션 최고');
    if (!c.length) c = s >= 70 ? ['편한 합', '말맛 최고', '잘 통하는'] : s >= 54 ? ['편한 합', '무난한 합', '잘 통하는'] : ['알아가는 중', '천천히'];
    return hashPick(c, seed + '|dtag');
  }

  function dailyBestWhy(r) {
    var dl = String((r && r.detailLine) || '').trim();
    if (!dl) return '오늘의 기운을 함께 봤어요';
    if (r.method === '사주 궁합') {
      var parts = dl.split('/').map(function (x) { return String(x || '').trim(); });
      var elPart = (parts[0] || '').replace(/^내\s+/, '').replace(/\s*·\s*상대\s*/, '·');
      var txt = elPart;
      if (parts[1]) txt += ' ' + parts[1];
      if (parts[2]) txt += ' · ' + parts[2];
      return txt;
    }
    return dl;
  }

  function dailyWarnWhy(r, seed) {
    var syn = String((r && r.synergy) || '');
    var s = Number(r && r.score) || 0;
    var sp = [];
    if (syn.indexOf('충') >= 0) sp.push('오늘 지지 충, 말이 엇갈릴 수 있어요');
    if (syn.indexOf('형') >= 0 || syn.indexOf('해') >= 0) sp.push('오늘은 한 템포 쉬어가는 게 좋아요');
    if (syn.indexOf('서로 누름') >= 0) sp.push('의견이 팽팽, 결정은 천천히 해요');
    if (syn.indexOf('주고받는 기운') >= 0) sp.push('오늘은 지출을 각자 하는 게 좋아요');
    if (syn.indexOf('차이 큼') >= 0) sp.push('성향 차이, 한 박자 여유를 둬요');
    if (sp.length) return hashPick(sp, seed + '|dwarn');
    var gen = s < 54
      ? ['말투가 살짝 엇갈릴 수 있어요', '속도 차이, 한 박자 여유를 둬요', '서운한 티는 살짝 참아요']
      : ['의견 차이, 결정은 천천히 해요', '한 박자 여유를 두면 좋아요', '과한 장난은 잠깐 쉬어가요', '약속 시간은 여유 있게 잡아요'];
    return hashPick(gen, seed + '|dwarn');
  }

  function dailyTipLine(r) {
    var a = String((r && r.action) || '');
    var c = String((r && r.caution) || '');
    var ap = DAILY_ACTION_PHRASE[a] || a;
    var cp = DAILY_CAUTION_PHRASE[c] || c;
    if (ap && cp) return ap + ' · ' + cp;
    return ap || cp || '오늘의 기운에 맞춰 가볍게';
  }

  function mbtiBestTag(a, b, info, seed) {
    var s = Number(info && info.score) || 0;
    var c = [];
    if (a === b) c.push('같은 유형');
    if (a[1] === b[1]) c.push('대화 잘 통함');
    if (a[0] !== b[0]) c.push('텐션 보완');
    if (a[2] !== b[2]) c.push('판단 균형');
    if (a[3] !== b[3]) c.push('템포 보완');
    if (a[0] !== b[0] && a[1] === b[1] && a[3] !== b[3]) c.push('찰떡 케미');
    if (s >= 78) c.push('환상 케미');
    if (!c.length) c = s >= 63 ? ['편한 합', '잘 통하는'] : ['알아가는 중', '천천히'];
    return hashPick(c, seed + '|mbesttag');
  }

  function mbtiBestWhy(a, b, info, seed) {
    if (a === b) return a + ' 같은 유형, 편하게 통해요';
    function pt(x, y, sep) { return x <= y ? (x + sep + y) : (y + sep + x); }
    var w = [];
    if (a[1] === b[1]) w.push({ k: 12, t: a[1] + '·' + b[1] + ' 같은 결, 대화가 잘 통해요' });
    else w.push({ k: 3, t: pt(a[1], b[1], '↔') + ' 다른 시선, 새로운 관점이에요' });
    if (a[0] !== b[0]) w.push({ k: 6, t: pt(a[0], b[0], '↔') + ' 보완, 텐션 균형이에요' });
    if (a[2] !== b[2]) w.push({ k: 7, t: pt(a[2], b[2], '↔') + ' 보완, 판단이 균형 잡혀요' });
    if (a[3] !== b[3]) w.push({ k: 6, t: pt(a[3], b[3], '↔') + ' 보완, 템포가 맞아요' });
    w.sort(function (x, y) { return y.k - x.k; });
    return w[0].t;
  }

  function mbtiWarnTag(a, b, info, seed) {
    var c = [];
    if (info && Number(info.delta) < 0 && info.reason) {
      var rp = String(info.reason).split('·');
      if (rp[1] && rp[1].trim()) c.push(rp[1].trim());
    }
    if (a[0] === b[0]) c.push(a[0] === 'E' ? '텐션 과열' : '조용한 시간 필요');
    if (a[1] !== b[1]) c.push('생각 결 차이');
    if (a[2] === b[2]) c.push(a[2] === 'T' ? '팩폭 주의' : '감정 과잉');
    else c.push('표현 방식 차이');
    if (a[3] !== b[3]) c.push('템포 차이');
    if (!c.length) c = ['취향 차이', '한 박자 여유'];
    return hashPick(c, seed + '|mwarn');
  }

  function mbtiWarnWhy(a, b, info, seed) {
    function pt(x, y, sep) { return x <= y ? (x + sep + y) : (y + sep + x); }
    var out = [];
    if (info && Number(info.delta) < 0 && info.reason) {
      var rp = String(info.reason).split('·');
      out.push('오늘은 ' + (rp[0] || '').trim() + ' · ' + (rp[1] || '').trim());
    }
    if (a[0] === b[0]) out.push(a[0] === 'E' ? '둘 다 E, 말이 길어질 수 있어요' : '둘 다 I, 먼저 말 걸기가 어려워요');
    if (a[1] !== b[1]) out.push(pt(a[1], b[1], '↔') + ' 생각 결 차이, 설명은 천천히');
    if (a[2] === b[2]) out.push(a[2] === 'T' ? '둘 다 T, 팩폭은 살짝 참아요' : '둘 다 F, 감정이 앞서기 쉬워요');
    if (a[3] !== b[3]) out.push(pt(a[3], b[3], '↔') + ' 템포 차이, 한 박자 여유');
    if (a[2] !== b[2]) out.push(pt(a[2], b[2], '↔') + ' 표현 방식 차이, 한 박자 여유');
    if (!out.length) out.push('취향 차이, 한 박자 여유를 둬요');
    return hashPick(out, seed + '|mwarnwhy');
  }

  function pairOrbitPoints(angles) {
    return angles.map(function (a) {
      var rad = a * Math.PI / 180;
      return { x: 540 + 379 * Math.cos(rad), y: 580 + 263 * Math.sin(rad), angle: a };
    });
  }

  /* 우리 둘의 오늘 밸런스 — 두 사람의 일주(오행)·지지·MBTI·오늘 일진에서 결정론적으로 계산 */
  function pairBalance(members, score, dateStr, S, kind) {
    var dp = null;
    try { if (S && typeof S.dayPillar === 'function') dp = S.dayPillar(dateStr); } catch (e) { dp = null; }
    var dayStem = dp && typeof dp.stemEl === 'number' ? dp.stemEl : 2;
    var dayBranch = dp && typeof dp.branchEl === 'number' ? dp.branchEl : 2;
    var a = members[0] || {}, b = members[1] || members[0] || {};
    var ma = String(a.mbti || ''), mb = String(b.mbti || '');
    var valid = /^[EI][SN][TF][JP]$/.test(ma) && /^[EI][SN][TF][JP]$/.test(mb);
    var cE = 0, cI = 0, cN = 0, cS = 0, cT = 0, cF = 0, cJ = 0, cP = 0;
    if (valid) {
      var ts = [ma, mb];
      for (var ti = 0; ti < 2; ti++) {
        var t = ts[ti];
        if (t.charAt(0) === 'E') cE++; else cI++;
        if (t.charAt(1) === 'N') cN++; else cS++;
        if (t.charAt(2) === 'T') cT++; else cF++;
        if (t.charAt(3) === 'J') cJ++; else cP++;
      }
    }
    var el = [0, 0, 0, 0, 0];
    var isMbti = kind === 'mbti';
    // v14: MBTI 카드는 상대가 '유형'이라 상대 오행이 없다 → 내 오행만 넣으면 A×B·B×A가 달라지므로 중립(둘 다 없음)으로 본다
    if (!isMbti) {
      if (a.elemIdx >= 0) el[a.elemIdx]++;
      if (b.elemIdx >= 0) el[b.elemIdx]++;
    }
    var brDelta = 0;
    if (!isMbti && a.branch >= 0 && b.branch >= 0 && S && typeof S.branchRelation === 'function') {
      try { brDelta = S.branchRelation(a.branch, b.branch).delta || 0; } catch (e2) { brDelta = 0; }
    }
    // v14: 시드를 정규화 — 호출 순서를 바꿔도 같은 쌍이면 같은 밸런스 4지표
    var seed;
    if (isMbti) {
      var mts = [ma, mb].sort();
      seed = dateStr + '|balance|' + kind + '|' + mts.join('|') + '|' + score;
    } else {
      var pk = (S && typeof S.pairSeedKey === 'function' && a.raw && b.raw)
        ? S.pairSeedKey(a.raw, b.raw)
        : [String(a.name || '') + '|' + String(a.ch || ''), String(b.name || '') + '|' + String(b.ch || '')].sort().join('|');
      seed = dateStr + '|balance|' + kind + '|' + pk + '|' + score;
    }
    function j(k) { return ((S && typeof S.rand01 === 'function') ? S.rand01(seed + '|' + k) : 0.5) - 0.5; }
    function cp(v) { return Math.max(30, Math.min(97, Math.round(v))); }
    var s = Number(score) || 60;
    var delta = (s - 66) * 0.30;
    var nSame = valid ? (ma.charAt(1) === mb.charAt(1) ? 1 : 0) : 0;
    var eDiff = valid ? (ma.charAt(0) !== mb.charAt(0) ? 1 : 0) : 0;
    var mbBase = valid ? 0 : 6; // MBTI 정보가 없으면 중립 보정
    var chem = s + j('chem') * 8;
    var talk = 40 + mbBase + nSame * 22 + cF * 4 + eDiff * 5 +
      el[4] * 3 + el[0] * 2 + (dayStem === 4 ? 4 : 0) + (dayStem === 0 ? 3 : 0) + (dayBranch === 4 ? 2 : 0) +
      delta + j('talk') * 10;
    var tension = 40 + mbBase + cE * 10 + cN * 4 + cP * 4 + el[1] * 4 + (dayStem === 1 ? 6 : 0) + (dayBranch === 1 ? 3 : 0) +
      delta * 0.8 + j('tension') * 10;
    var calm = 48 + mbBase + cJ * 8 + cS * 5 + el[2] * 5 + el[3] * 3 + (dayStem === 2 ? 5 : 0) + (dayBranch === 2 ? 3 : 0) +
      brDelta * 1.0 + delta * 0.7 + j('calm') * 10;
    return [
      { key: 'chem', label: '케미', value: cp(chem) },
      { key: 'talk', label: '대화', value: cp(talk) },
      { key: 'tension', label: '텐션', value: cp(tension) },
      { key: 'calm', label: '안정감', value: cp(calm) }
    ];
  }

  function dailyModel(o) {
    var S = root.USVERSE_SAJU || null;
    var M = root.USVERSE_MBTI || null;
    var r = o.result || {};
    var dateStr = o.dateStr || r.dateStr || '';
    var meInfo = memberCardInfo(o.me || {}, 0, S, M);
    var otherInfo = memberCardInfo(o.friend || {}, 1, S, M);
    meInfo.isMe = true; meInfo.badge = '나';
    otherInfo.isMe = false; otherInfo.badge = '상대';
    var members = [meInfo, otherInfo];
    var score = Number(r.score) || 0;
    var verdict = String(r.verdict || '');
    // v14: 두 사람을 정규화한 쌍 키로 시드 → 지구→주디·주디→지구가 같은 태그·헤드라인
    var pairKey = (S && typeof S.pairSeedKey === 'function')
      ? S.pairSeedKey(o.me || {}, o.friend || {})
      : [meInfo.name, otherInfo.name].slice().sort().join('|');
    var seed = dateStr + '|daily|' + pairKey + '|' + score;
    var angles = [210, 330];
    return {
      kind: 'daily', theme: o.theme, dateStr: dateStr,
      dateDot: dotDateLabel(dateStr, S),
      badge: '오늘의 매일 궁합',
      title: meInfo.name + ' × ' + otherInfo.name,
      score: score, verdict: verdict, n: 2,
      members: members,
      best: {
        kind: 'best', icon: 'heart', label: '오늘의 케미 포인트', a: 0, b: 1,
        score: score,
        tag: dailyBestTag(r, seed),
        why: dailyBestWhy(r)
      },
      warn: {
        kind: 'warn', icon: 'bolt', label: '조심할 포인트', a: 0, b: 1,
        score: null,
        tag: String(r.caution || '한 박자 여유'),
        why: dailyWarnWhy(r, seed)
      },
      headline: dailyHeadlineFor(verdict, score, seed),
      energy: pairBalance(members, score, dateStr, S, 'daily'),
      tipLabel: '오늘의 추천',
      tip: dailyTipLine(r),
      footerQ: '오늘 너랑 나 몇 점?',
      hubKicker: 'CHEMISTRY',
      _angles: angles, _points: pairOrbitPoints(angles),
      filename: 'usverse-story-daily-' + dateStr + '.png',
      shareText: '오늘 너랑 나 몇 점?'
    };
  }

  function mbtiModel(o) {
    var S = root.USVERSE_SAJU || null;
    var M = root.USVERSE_MBTI || null;
    var myType = String(o.myType || '');
    var target = String(o.targetType || '');
    var info = o.info || {};
    var dateStr = o.dateStr || '';
    var meInfo = memberCardInfo(o.me || {}, 0, S, M);
    if (myType) meInfo.mbti = myType;
    meInfo.meta = myType + (meInfo.elemName ? ' · ' + meInfo.elemName : '');
    meInfo.isMe = true; meInfo.badge = '나';
    var targetName = (M && M.NAMES && M.NAMES[target]) || '상대 유형';
    var otherInfo = {
      raw: null, name: target || '상대 유형', ch: typeChar(target), color: typeColor(target),
      mbti: target, elemIdx: -1, elemName: '', branch: -1, meta: targetName,
      isMe: false, badge: '상대'
    };
    var members = [meInfo, otherInfo];
    var score = Number(info.score) || 0;
    var verdict = (M && M.verdict) ? M.verdict(score) : '';
    var d = Number(info.delta) || 0;
    var deltaTxt = (d > 0 ? '+' : '') + d;
    // v14: 두 유형을 사전순으로 정렬한 시드 → ENFP×INFJ와 INFJ×ENFP가 같은 태그·헤드라인
    var tpair = [myType, target].sort();
    var seed = dateStr + '|mbti|' + tpair[0] + '|' + tpair[1] + '|' + score;
    var angles = [210, 330];
    var line = (M && M.line) ? M.line(myType, target) : '';
    var tip = (M && M.dailyTip) ? M.dailyTip(myType, target, dateStr) : '';
    return {
      kind: 'mbti', theme: o.theme, dateStr: dateStr,
      dateDot: dotDateLabel(dateStr, S),
      badge: 'MBTI 궁합',
      title: meInfo.name + ' × ' + target,
      score: score, verdict: verdict, n: 2,
      members: members,
      best: {
        kind: 'best', icon: 'heart', label: '잘 맞는 포인트', a: 0, b: 1,
        score: score,
        tag: mbtiBestTag(myType, target, info, seed),
        why: mbtiBestWhy(myType, target, info, seed)
      },
      warn: {
        kind: 'warn', icon: 'bolt', label: '부딪힐 포인트', a: 0, b: 1,
        score: null,
        tag: mbtiWarnTag(myType, target, info, seed),
        why: mbtiWarnWhy(myType, target, info, seed)
      },
      headline: mbtiHeadlineFor(verdict, score, seed),
      energy: pairBalance(members, score, dateStr, S, 'mbti'),
      tipLabel: '오늘의 팁',
      tip: (line && tip) ? (line + ' · ' + tip) : (tip || line || '가볍게 안부 나누기'),
      footerQ: '오늘 너랑 나 몇 점?',
      hubKicker: 'MBTI MATCH',
      hubCaption: '기본 ' + (Number(info.baseScore) || 0) + ' · 오늘 ' + deltaTxt,
      _angles: angles, _points: pairOrbitPoints(angles),
      filename: 'usverse-story-mbti-' + myType + '-' + target + '-' + dateStr + '.png',
      shareText: '오늘 너랑 나 몇 점?'
    };
  }

  function groupModel(o) {
    return buildGroupCardModel(o || {});
  }

  root.USVERSE_SHARE = {
    W: W, H: H,
    buildCanvas: buildCanvas,
    renderBlob: renderBlob,
    renderDataUrl: renderDataUrl,
    save: save,
    share: share,
    models: { daily: dailyModel, mbti: mbtiModel, group: groupModel }
  };
})(typeof window !== 'undefined' ? window : this);
