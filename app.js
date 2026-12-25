/* usverse · app.js — 어스버스 (데일리 관계 콘텐츠 웹앱)
 * 정적 클라이언트 앱 · localStorage 저장 · GitHub Pages 배포
 */
(function () {
  'use strict';

  var S = window.USVERSE_SAJU;
  var M = window.USVERSE_MBTI;
  var V = window.USVERSE_VECTORS;

  var KEY = 'usverse:v1';
  var DEFAULT_CH = 'U';
  var DEFAULT_COLOR = '#D3F5DC';

  var PALETTE = [
    { name: '크림', hex: '#FFF3DC' }, { name: '버터', hex: '#FFEFA3' }, { name: '레몬', hex: '#FBE87E' }, { name: '피치', hex: '#FFD3BF' },
    { name: '살구', hex: '#FFC299' }, { name: '코랄핑크', hex: '#FFB7C5' }, { name: '로즈', hex: '#F4B8C4' }, { name: '라벤더', hex: '#DDD0FF' },
    { name: '퍼플미스트', hex: '#C8C2FA' }, { name: '스카이', hex: '#C7E5FF' }, { name: '페리윙클', hex: '#B9CEFF' }, { name: '아쿠아', hex: '#BEEFF2' },
    { name: '민트', hex: '#D3F5DC' }, { name: '세이지', hex: '#CBE0C9' }, { name: '라임', hex: '#E0F4B8' }, { name: '웜그레이', hex: '#DEDBD4' }
  ];
  var COLOR_NAME = {};
  PALETTE.forEach(function (c) { COLOR_NAME[c.hex] = c.name; });
  var CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  var SUB_ORDER = ['money', 'work', 'love', 'relation', 'condition'];

  /* ───────── state ───────── */
  function defaultState() {
    return {
      version: 1,
      onboarded: false,
      me: null,
      friends: [],
      logs: {},
      cloud: { lastSyncAt: 0, lastError: '', pendingAccepts: [] },
      settings: { theme: 'light', ring: true, screen: 'main', usTab: 'daily', bellSeen: '', installSnoozeUntil: 0, installNever: false }
    };
  }
  function loadState() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var s = JSON.parse(raw);
        var base = defaultState();
        var merged = Object.assign(base, s || {});
        merged.settings = Object.assign(defaultState().settings, (s && s.settings) || {});
        if (!merged.friends || !Array.isArray(merged.friends)) merged.friends = [];
        if (!merged.logs || typeof merged.logs !== 'object') merged.logs = {};
        merged.cloud = Object.assign({ lastSyncAt: 0, lastError: '', pendingAccepts: [] }, merged.cloud || {});
        if (!Array.isArray(merged.cloud.pendingAccepts)) merged.cloud.pendingAccepts = [];
        return merged;
      }
    } catch (e) { /* ignore */ }
    return defaultState();
  }
  function saveState() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
  }

  var state = loadState();
  var ui = {
    screen: state.settings.screen || 'main',
    usTab: state.settings.usTab || 'daily',
    mbtiFilter: '전체',
    multi: false,
    selected: [],
    logMonth: null,
    logDraftMood: undefined,
    logDraftNote: undefined,
    onb: null,
    settingsDraft: null,
    manual: null,
    pendingInvite: null,
    feedback: null,
    sheetOpen: false,
    sheetType: null,
    drawerOpen: false,
    installPrompt: null,
    friendCodeInput: '',
    friendHint: '',
    friendHintKind: '',
    friendBusy: false
  };

  /* ───────── helpers ───────── */
  function $(sel, el) { return (el || document).querySelector(sel); }
  function $$(sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function todayStr() { return S.dateStrFromDate(new Date()); }
  function uid() { return 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function normalizeHex(v) { return /^#[0-9a-fA-F]{6}$/.test(String(v || '')) ? String(v).toUpperCase() : '#D3F5DC'; }
  function colorName(hex) { return COLOR_NAME[String(hex || '').toUpperCase()] || '직접 색'; }
  function subColor(s) { return s >= 78 ? '#8FD0A8' : s >= 55 ? '#F0D184' : '#FFA79B'; }
  function randomChar() { return CHARS[Math.floor(Math.random() * CHARS.length)]; }
  function randomPalette() { return PALETTE[Math.floor(Math.random() * PALETTE.length)].hex; }
  function zodiacFromBirth(birthDate) {
    if (!birthDate || !S.parseDateStr(birthDate)) return null;
    var b = S.pillarsFromBirth(birthDate, '');
    if (!b) return null;
    return { index: b.year.branch, name: b.year.zodiac };
  }
  /* 태어난 시간: 1446·0930·9:30·14:46 모두 HH:MM로 정리, 비어 있으면 '' (선택) */
  function normalizeBirthTime(raw) {
    var s = String(raw || '').trim();
    if (!s) return '';
    var h, mi;
    if (s.indexOf(':') !== -1) {
      var parts = s.split(':');
      if (parts.length > 2) return null;
      var hd = (parts[0] || '').replace(/[^0-9]/g, '');
      var md = (parts[1] || '').replace(/[^0-9]/g, '');
      if (!hd) return null;
      h = Number(hd);
      mi = md === '' ? 0 : Number(md);
    } else {
      var digits = s.replace(/[^0-9]/g, '');
      if (!digits) return '';
      if (digits.length <= 2) { h = Number(digits); mi = 0; }
      else if (digits.length === 3) { h = Number(digits.slice(0, 1)); mi = Number(digits.slice(1)); }
      else if (digits.length === 4) { h = Number(digits.slice(0, 2)); mi = Number(digits.slice(2)); }
      else return null;
    }
    if (!(h >= 0 && h <= 23) || !(mi >= 0 && mi <= 59)) return null;
    return pad2(h) + ':' + pad2(mi);
  }
  function autoFormatTime(raw) {
    var s = String(raw || '');
    if (s.indexOf(':') !== -1) return s;
    var digits = s.replace(/[^0-9]/g, '').slice(0, 4);
    if (digits.length === 4) return digits.slice(0, 2) + ':' + digits.slice(2);
    return digits;
  }
  function showTimeHint(target, show) {
    var h = $('[data-time-hint="' + target + '"]');
    if (h) h.hidden = !show;
  }
  function timeFieldHTML(target, value) {
    return '<div class="time-row">' +
        '<input class="text-input" type="text" inputmode="numeric" autocomplete="off" maxlength="5" placeholder="예: 14:46" data-field="' + target + '.birthTime" value="' + esc(value || '') + '">' +
        '<button type="button" class="chip-btn time-clear" data-action="time-clear" data-target="' + target + '">모름</button>' +
      '</div>' +
      '<p class="field-hint" data-time-hint="' + target + '" hidden>시간은 00:00~23:59 사이로 입력해 주세요</p>' +
      '<p class="field-hint time-guide">숫자만 1446처럼 입력해도 14:46으로 맞춰져요 · 모르면 모름</p>';
  }

  /* ───────── 캐릭터 SVG ───────── */
  function charSVG(ch, mood, color, cls) {
    var set = V[ch] || V[DEFAULT_CH];
    var arr = set[mood] || set.basic || set.ok || set.happy;
    var body = arr[0], mouth = arr[1], outline = arr[2], face = arr[3];
    return '<svg class="char-svg ' + (cls || '') + '" viewBox="0 0 2000 2000" aria-hidden="true" style="--body-color:' + normalizeHex(color) + '">' +
      '<path d="' + body + '" fill="var(--body-color,#FFF3DC)"/>' +
      (mouth ? '<path d="' + mouth + '" fill="var(--mouth-color,#FFFFFF)"/>' : '') +
      (outline ? '<path d="' + outline + '" fill="var(--ink-color,#222222)" fill-rule="evenodd"/>' : '') +
      (face ? '<path d="' + face + '" fill="var(--eye-color,#222222)" fill-rule="evenodd"/>' : '') +
      '</svg>';
  }

  /* ───────── 동적 앱 아이콘 (내 캐릭터) ─────────
   * 실제 vectors.js 경로를 canvas Path2D로 그려 512/192/180/64 PNG data URL을 만든다.
   * 비율은 tools/make_icons.py(정적 U 아이콘)와 동일: 크림 #FFFDF9 배경, 0.72(64px는 0.78) 스케일, translateY -1.5%. */
  var ICON_BG = '#FFFDF9';
  var ICON_INK = '#222222';
  var ICON_LINKS = [
    { sel: 'link[rel="apple-touch-icon"]', rel: 'apple-touch-icon', sizes: '180x180', fallback: 'apple-touch-icon.png', size: 180 },
    { sel: 'link[rel="icon"][sizes="64x64"]', rel: 'icon', sizes: '64x64', fallback: 'favicon.png', size: 64 },
    { sel: 'link[rel="icon"][sizes="192x192"]', rel: 'icon', sizes: '192x192', fallback: 'icon-192.png', size: 192 }
  ];
  var iconDataCache = {};
  var iconCacheOrder = [];
  var iconOriginalHref = null;

  function iconCanvas(ch, color, size) {
    var c = document.createElement('canvas');
    c.width = size; c.height = size;
    var ctx = c.getContext && c.getContext('2d');
    if (!ctx || typeof Path2D === 'undefined') return null;
    ctx.fillStyle = ICON_BG;
    ctx.fillRect(0, 0, size, size);
    var set = V[ch] || V[DEFAULT_CH];
    var arr = (set && (set.basic || set.happy || set.ok)) || null;
    if (!arr) return c;
    var body = arr[0], mouth = arr[1], outline = arr[2], face = arr[3];
    var inner = size * (size <= 64 ? 0.78 : 0.72);
    ctx.save();
    ctx.translate(size / 2, size / 2 - inner * 0.015);
    ctx.scale(inner / 2000, inner / 2000);
    ctx.translate(-1000, -1000);
    if (body) { ctx.fillStyle = normalizeHex(color); ctx.fill(new Path2D(body)); }
    if (mouth) { ctx.fillStyle = '#FFFFFF'; ctx.fill(new Path2D(mouth)); }
    if (outline) { ctx.fillStyle = ICON_INK; ctx.fill(new Path2D(outline), 'evenodd'); }
    if (face) { ctx.fillStyle = ICON_INK; ctx.fill(new Path2D(face), 'evenodd'); }
    ctx.restore();
    return c;
  }

  function iconDataUrl(ch, color, size) {
    var key = (ch || DEFAULT_CH) + '|' + normalizeHex(color) + '|' + size;
    if (iconDataCache[key]) return iconDataCache[key];
    var url = '';
    try {
      var c = iconCanvas(ch, color, size);
      if (c) url = c.toDataURL('image/png');
    } catch (e) { url = ''; }
    if (!url) return '';
    iconDataCache[key] = url;
    iconCacheOrder.push(key);
    while (iconCacheOrder.length > 24) delete iconDataCache[iconCacheOrder.shift()];
    return url;
  }

  function iconLink(def) {
    var el = $(def.sel);
    if (!el) {
      el = document.createElement('link');
      el.setAttribute('rel', def.rel);
      el.setAttribute('type', 'image/png');
      el.setAttribute('sizes', def.sizes);
      el.setAttribute('href', def.fallback);
      document.head.appendChild(el);
    }
    return el;
  }

  function captureIconOriginals() {
    if (iconOriginalHref) return;
    iconOriginalHref = ICON_LINKS.map(function (def) { return iconLink(def).getAttribute('href'); });
  }

  function restoreStaticIcons() {
    if (!iconOriginalHref) return;
    ICON_LINKS.forEach(function (def, i) { iconLink(def).setAttribute('href', iconOriginalHref[i]); });
  }

  function applyCharacterIcon(ch, color) {
    if (!ch) { restoreStaticIcons(); return; }
    captureIconOriginals();
    ICON_LINKS.forEach(function (def, i) {
      var url = iconDataUrl(ch, color, def.size);
      iconLink(def).setAttribute('href', url || iconOriginalHref[i]);
    });
  }

  function updateIconPreview(scope, ch, color) {
    $$('[data-icon-preview]', scope).forEach(function (img) {
      var url = iconDataUrl(ch, color, 128);
      if (url) img.src = url;
    });
  }

  function downloadCharacterIcon(ch, color) {
    var url = iconDataUrl(ch, color, 512);
    if (!url) return false;
    var a = document.createElement('a');
    a.href = url;
    a.download = 'usverse-icon-' + (ch || DEFAULT_CH) + '.png';
    a.rel = 'noopener';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { if (a.parentNode) a.parentNode.removeChild(a); }, 0);
    return true;
  }

  function faceSVG(kind) {
    var st = 'fill="none" stroke="#3A3330" stroke-width="1.9" stroke-linecap="round"';
    function dot(x, y) { return '<circle cx="' + x + '" cy="' + y + '" r="1.7" fill="#3A3330"/>'; }
    if (kind === 'happy') return '<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="16" fill="#FFD3BF"/><path d="M10.4 14.6q2.3-2.6 4.6 0" ' + st + '/><path d="M17 14.6q2.3-2.6 4.6 0" ' + st + '/><path d="M11.8 18.7q4.2 4 8.4 0" ' + st + '/></svg>';
    if (kind === 'ok') return '<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="16" fill="#FFEFA3"/>' + dot(11.6, 14.8) + dot(20.4, 14.8) + '<path d="M12.2 19q3.8 3.3 7.6 0" ' + st + '/></svg>';
    if (kind === 'basic') return '<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="16" fill="#C7E5FF"/>' + dot(11.6, 15) + dot(20.4, 15) + '<path d="M12.6 20h6.8" ' + st + '/></svg>';
    if (kind === 'gloomy') return '<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="16" fill="#DDD0FF"/><path d="M10.6 15.4q2.2 1.9 4.4 0" ' + st + '/><path d="M17 15.4q2.2 1.9 4.4 0" ' + st + '/><path d="M13.6 20q2.4 1.5 4.8 0" ' + st + '/></svg>';
    return '<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="16" fill="#CBE0C9"/><path d="M10.6 15h4.2" ' + st + '/><path d="M17.2 15h4.2" ' + st + '/><path d="M12.2 20.2q1.9 1.6 3.8 0t3.8 0" ' + st + '/></svg>';
  }

  /* ───────── 오비트 링 ─────────
   * 5개 무드 조각이 8°씩 같은 간격으로 360°를 빈틈없이 채운다.
   * 위(12시)부터 시계방향: 완전 행복(happy) → 괜찮음(ok) → 기본(basic) → 시무룩(gloomy) → 녹아내림(melted)
   * 노브는 항상 현재 무드 조각 안에서만 움직이고, 배지는 그 조각 정중앙에 붙는다.
   * 무드 글자 라벨은 그리지 않고(face 아이콘만), 활성 배지는 검은 테두리 대신 파스텔 헤일로로 표시.
   * 노브(반경 104)와 배지(반경 141 + 헤일로) 사이에는 항상 5px 이상의 여유를 둔다. */
  var RING_BANDS = [
    { key: 'happy', label: '완전 행복', lo: 88, hi: 100, color: '#FFA79B', halo: 'rgba(255,167,155,.40)' },
    { key: 'ok', label: '괜찮음', lo: 76, hi: 87, color: '#F3D98B', halo: 'rgba(243,217,139,.45)' },
    { key: 'basic', label: '기본', lo: 60, hi: 75, color: '#A9CFF7', halo: 'rgba(169,207,247,.48)' },
    { key: 'gloomy', label: '시무룩', lo: 46, hi: 59, color: '#B7C5FA', halo: 'rgba(183,197,250,.48)' },
    { key: 'melted', label: '녹아내림', lo: 0, hi: 45, color: '#D9C3F4', halo: 'rgba(217,195,244,.48)' }
  ];
  var ORBIT_R = 104, ORBIT_BADGE_R = 141, ORBIT_BOX = 300, ORBIT_KNOB_R = 7.5;

  function polar(cx, cy, r, deg) {
    var rad = (deg - 90) * Math.PI / 180;
    return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
  }
  function ringBandIndex(moodKey) {
    for (var i = 0; i < RING_BANDS.length; i++) if (RING_BANDS[i].key === moodKey) return i;
    return 2;
  }
  function ringKnobAngle(score, moodKey) {
    var i = ringBandIndex(moodKey);
    var b = RING_BANDS[i];
    var s = Math.max(0, Math.min(100, Number(score) || 0));
    var clamped = Math.max(b.lo, Math.min(b.hi, s));
    var t = b.hi === b.lo ? 0.5 : (clamped - b.lo) / (b.hi - b.lo);
    return i * 72 + (-18 + t * 36);
  }
  function orbitRingSVG(score, moodKey) {
    var cx = 150, cy = 150, r = ORBIT_R;
    var active = ringBandIndex(moodKey);
    var arcs = RING_BANDS.map(function (b, i) {
      var c = i * 72;
      var p0 = polar(cx, cy, r, c - 32), p1 = polar(cx, cy, r, c + 32);
      var d = 'M' + p0.x.toFixed(1) + ' ' + p0.y.toFixed(1) + 'A' + r + ' ' + r + ' 0 0 1 ' + p1.x.toFixed(1) + ' ' + p1.y.toFixed(1);
      return '<path class="orbit-arc' + (i === active ? ' is-active' : '') + '" d="' + d + '" fill="none" stroke="' + b.color + '" stroke-width="13" stroke-linecap="round"/>';
    }).join('');
    var kp = polar(cx, cy, r, ringKnobAngle(score, moodKey));
    return '<svg class="orbit-svg" viewBox="0 0 300 300" aria-hidden="true">' + arcs +
      '<circle class="orbit-knob" cx="' + kp.x.toFixed(1) + '" cy="' + kp.y.toFixed(1) + '" r="' + ORBIT_KNOB_R + '" fill="var(--surface)" stroke="var(--ink)" stroke-width="1.8"/>' +
      '</svg>';
  }
  function orbitBadgesHTML(moodKey) {
    var active = ringBandIndex(moodKey);
    return RING_BANDS.map(function (b, i) {
      var rad = (i * 72) * Math.PI / 180;
      var x = 50 + (ORBIT_BADGE_R * Math.sin(rad)) / ORBIT_BOX * 100;
      var y = 50 - (ORBIT_BADGE_R * Math.cos(rad)) / ORBIT_BOX * 100;
      return '<div class="orbit-badge' + (i === active ? ' is-active' : '') + '" style="left:' + x.toFixed(2) + '%;top:' + y.toFixed(2) + '%;--halo:' + b.halo + '" role="img" aria-label="' + b.label + '">' +
        faceSVG(b.key) + '</div>';
    }).join('');
  }

  /* ───────── 테마 ───────── */
  function applyTheme() {
    var t = state.settings.theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', t);
    var meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', t === 'dark' ? '#1B1B20' : '#FFFDF9');
  }

  /* ───────── 토스트 ───────── */
  var toastTimer = null;
  function toast(msg) {
    var el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    requestAnimationFrame(function () { el.classList.add('show'); });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove('show');
      setTimeout(function () { if (!el.classList.contains('show')) el.hidden = true; }, 220);
    }, 1900);
  }

  /* ───────── 시트 · 드로어 ───────── */
  function openSheet(html, type) {
    var sheet = $('#sheet'), ov = $('#sheet-overlay');
    sheet.innerHTML = html;
    sheet.hidden = false;
    ov.hidden = false;
    document.body.classList.add('lock');
    ui.sheetOpen = true;
    ui.sheetType = type || null;
    requestAnimationFrame(function () { sheet.classList.add('open'); ov.classList.add('show'); });
    sheet.scrollTop = 0;
  }
  function updateSheet(html) {
    var sheet = $('#sheet');
    sheet.innerHTML = html;
    sheet.scrollTop = 0;
  }
  function closeSheet() {
    if (!ui.sheetOpen) return;
    var sheet = $('#sheet'), ov = $('#sheet-overlay');
    sheet.classList.remove('open');
    ov.classList.remove('show');
    ui.sheetOpen = false;
    ui.sheetType = null;
    if (!ui.drawerOpen) document.body.classList.remove('lock');
    setTimeout(function () {
      if (!ui.sheetOpen) { sheet.hidden = true; ov.hidden = true; sheet.innerHTML = ''; }
    }, 280);
  }
  function openDrawer() {
    var d = $('#drawer'), ov = $('#drawer-overlay');
    d.hidden = false;
    ov.hidden = false;
    ui.drawerOpen = true;
    document.body.classList.add('lock');
    syncDrawer();
    requestAnimationFrame(function () { d.classList.add('open'); ov.classList.add('show'); });
  }
  function closeDrawer() {
    if (!ui.drawerOpen) return;
    var d = $('#drawer'), ov = $('#drawer-overlay');
    d.classList.remove('open');
    ov.classList.remove('show');
    ui.drawerOpen = false;
    if (!ui.sheetOpen) document.body.classList.remove('lock');
    setTimeout(function () {
      if (!ui.drawerOpen) { d.hidden = true; ov.hidden = true; }
    }, 280);
  }
  function syncDrawer() {
    $$('.drawer-item').forEach(function (el) {
      el.classList.toggle('on', el.dataset.screen === ui.screen);
    });
    $$('.switch[data-action="toggle-theme"]').forEach(function (sw) {
      sw.setAttribute('aria-checked', state.settings.theme === 'dark' ? 'true' : 'false');
    });
  }

  /* ───────── 상단 바 ───────── */
  function renderTopbar() {
    var t = todayStr();
    var logged = !!state.logs[t];
    var unseen = state.settings.bellSeen !== t;
    $('#topbar').innerHTML =
      '<button class="icon-btn" data-action="open-drawer" aria-label="메뉴">' +
        '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>' +
      '</button>' +
      '<span class="brand">usverse</span>' +
      '<button class="icon-btn bell-btn" data-action="bell" aria-label="알림">' +
        '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 16.5V11a6 6 0 1 1 12 0v5.5l1.6 1.9H4.4z"/><path d="M10 20.3a2.1 2.1 0 0 0 4 0"/></svg>' +
        (logged || !unseen ? '' : '<span class="bell-dot"></span>') +
      '</button>';
  }

  /* ───────── 알림 시트 ───────── */
  function openBellSheet() {
    var t = todayStr();
    if (state.settings.bellSeen !== t) {
      state.settings.bellSeen = t;
      saveState();
    }
    openSheet(bellSheetHTML());
    renderTopbar();
  }
  function bellSheetHTML() {
    var t = todayStr();
    var f = S.dailyFortune(state.me, t);
    var tlog = state.logs[t];
    var my = state.me.mbti || '';
    var mbtiSub = '내 MBTI를 고르면 오늘 궁합이 열려요';
    if (M.isValid(my)) {
      var rank = M.dailyRank(my, t, S.dayPillar(t));
      if (rank && rank.length) mbtiSub = '나 ' + my + ' · 1위 ' + rank[0].type + ' ' + rank[0].score + '점';
    }
    var friendSub = state.friends.length ? '친구 ' + state.friends.length + '명 오늘 궁합 갱신 완료' : '아직 등록한 친구가 없어요';
    var pencil = '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20l4.2-1 10.4-10.4a2 2 0 0 0 0-2.8l-.4-.4a2 2 0 0 0-2.8 0L5 15.8 4 20z"/><path d="M14.2 6.4l3.4 3.4"/></svg>';
    var heart = '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20s-7-4.6-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.4-7 10-7 10z"/></svg>';
    var diaryItem = tlog
      ? '<div class="notif-item"><span class="ni-ico">' + charSVG(state.me.ch, tlog.mood, state.me.color) + '</span>' +
          '<span class="ni-body"><b>오늘 기록 완료</b><span>' + (tlog.note ? '“' + esc(tlog.note) + '”' : '한 줄 메모는 없어요') + '</span></span></div>'
      : '<div class="notif-item"><span class="ni-ico ni-plain">' + pencil + '</span>' +
          '<span class="ni-body"><b>오늘 한 줄 기록 남기기</b><span>선택이에요 · 안 남겨도 돼요</span></span></div>';
    var diaryBtn = tlog
      ? '<button class="ghost-btn notif-btn" data-action="bell-go-log">오늘 기록 보기</button>'
      : '<button class="primary-btn notif-btn" data-action="bell-go-log">오늘 한 줄 기록 남기기</button>';
    return '<div class="sheet-handle"></div>' +
      '<div class="sheet-head"><h2>알림</h2><button class="icon-btn" data-action="sheet-close" aria-label="닫기">✕</button></div>' +
      '<p class="sheet-desc">' + S.dateLabel(t) + ' · 이 기기에 저장된 오늘 알림이에요.</p>' +
      '<div class="notif-list">' +
        '<div class="notif-item"><span class="ni-ico">' + charSVG(state.me.ch, f.mood, state.me.color) + '</span>' +
          '<span class="ni-body"><b>오늘의 운세</b><span>' + f.score + '점 자동 기록됨 · ' + esc(f.verdict) + '</span></span></div>' +
        '<div class="notif-item"><span class="ni-ico ni-num">16</span>' +
          '<span class="ni-body"><b>오늘의 MBTI 16유형 갱신 완료</b><span>' + esc(mbtiSub) + '</span></span></div>' +
        '<div class="notif-item"><span class="ni-ico ni-plain">' + heart + '</span>' +
          '<span class="ni-body"><b>오늘의 궁합</b><span>' + esc(friendSub) + '</span></span></div>' +
        diaryItem +
      '</div>' +
      diaryBtn +
      '<p class="foot-note">오늘 하루 기준 알림이에요</p>';
  }

  /* ───────── 홈 화면에 추가 안내 ───────── */
  var deferredInstall = null;
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredInstall = e;
  });
  window.addEventListener('appinstalled', function () {
    state.settings.installNever = true;
    saveState();
    if (ui.sheetOpen && ui.sheetType === 'install') closeSheet();
  });
  function isStandaloneApp() {
    try {
      if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) return true;
      if (window.navigator && window.navigator.standalone === true) return true;
    } catch (e) { /* ignore */ }
    return false;
  }
  function installEnv() {
    var ua = (window.navigator && window.navigator.userAgent) || '';
    if (/KAKAOTALK|Instagram|FBAN|FBAV|NAVER/i.test(ua)) return 'inapp';
    if (/iPad|iPhone|iPod/.test(ua) || (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1)) return 'ios';
    return 'other';
  }
  function openInstallSheet() {
    openSheet(installSheetHTML(), 'install');
  }
  function installSheetHTML() {
    var env = installEnv();
    var canPrompt = !!deferredInstall;
    var note = '주소창의 설치 아이콘 또는 브라우저 메뉴에서 홈 화면에 추가할 수 있어요.';
    var hint = '주소를 붙여 넣어 연 뒤, 브라우저 메뉴(⋮) → 홈 화면에 추가';
    if (env === 'ios') { note = '공유(↑) → 홈 화면에 추가'; hint = 'Safari 하단 공유(↑) → 홈 화면에 추가'; }
    else if (env === 'inapp') { note = '우하단 ⋮ → 다른 브라우저로 열기 후 설치'; hint = '우하단 ⋮ → 다른 브라우저로 열기 → 복사한 주소를 붙여넣기'; }
    else if (canPrompt) note = '홈 화면에 추가하면 앱처럼 바로 열려요.';
    var ico = iconDataUrl(state.me.ch, state.me.color, 128);
    return '<div class="sheet-handle"></div>' +
      '<div class="sheet-head"><h2>홈 화면에 usverse 추가하기</h2><button class="icon-btn" data-action="install-close" aria-label="닫기">✕</button></div>' +
      '<div class="install-hero">' +
        '<div class="install-ico"><img src="' + ico + '" alt="usverse 앱 아이콘"></div>' +
        '<div class="install-copy"><b>앱처럼 바로 열 수 있어요.</b><span>' + note + '</span></div>' +
      '</div>' +
      '<button class="primary-btn install-cta" data-action="install-cta">홈 화면에 추가하기</button>' +
      '<div class="install-hint" data-install-hint hidden><b>주소를 복사했어요</b><span>' + hint + '</span></div>' +
      '<div class="install-actions">' +
        '<button class="chip-btn" data-action="install-today">오늘 그만 보기</button>' +
        '<button class="chip-btn" data-action="install-never">다시 보지 않기</button>' +
      '</div>' +
      '<p class="foot-note">' + (canPrompt ? 'Android Chrome은 설치 창이 바로 열려요' : '이 기기에만 저장되는 설정이에요') + '</p>';
  }
  function maybeShowInstallPrompt() {
    if (!state.onboarded || !state.me) return;
    if (isStandaloneApp()) return;
    if (state.settings.installNever) return;
    if ((state.settings.installSnoozeUntil || 0) > Date.now()) return;
    if (ui.sheetOpen || ui.drawerOpen) return;
    openInstallSheet();
  }

  /* ───────── 메인 ───────── */
  function ticksSVG() {
    return '<svg class="wd-ticks" viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 11L5.5 5M7 11L9.5 5.5M11 10.5L12.5 7.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>';
  }
  function weekStripHTML(t, f) {
    var p = S.parseDateStr(t);
    var dow = p.date.getDay();
    var sun = new Date(p.y, p.m - 1, p.d - dow);
    var h = '';
    for (var i = 0; i < 7; i++) {
      var d = new Date(sun.getFullYear(), sun.getMonth(), sun.getDate() + i);
      var ds = S.dateStrFromDate(d);
      var isToday = ds === t;
      var log = state.logs[ds];
      var stampMood = isToday ? (log ? log.mood : f.mood) : (log ? log.mood : null);
      h += '<div class="wd-col ' + (isToday ? 'is-today' : '') + '">' +
        '<span class="wd-label">' + S.WEEKDAYS[i] + '</span>' +
        '<span class="wd-num">' + d.getDate() + (isToday ? ticksSVG() : '') + '</span>' +
        (stampMood ? '<span class="wd-stamp ' + (isToday ? (log ? 'is-manual' : 'is-auto') : '') + '">' + charSVG(state.me.ch, stampMood, state.me.color) + '</span>'
             : (ds > t ? '<span class="wd-dot"></span>' : '<span class="wd-dot is-blank"></span>')) +
        '</div>';
    }
    return h;
  }

  function mainHTML() {
    var t = todayStr();
    var me = state.me;
    var f = S.dailyFortune(me, t);
    var tlog = state.logs[t];
    var mood = tlog ? tlog.mood : f.mood;
    var ring = !!state.settings.ring;
    var badges = ring ? orbitBadgesHTML(mood) : '';
    return '<div class="date-head">' + S.dateLabel(t) + '</div>' +
      '<div class="week-strip">' + weekStripHTML(t, f) + '</div>' +
      '<div class="hero ' + (ring ? 'ring-on' : '') + '" style="--hero-color:' + normalizeHex(me.color) + '">' +
        '<button class="ring-toggle" data-action="toggle-ring" aria-label="오비트 링 전환">' + (ring ? '◎ 링' : '○ 링') + '</button>' +
        (ring ? '<div class="orbit">' + orbitRingSVG(f.score, mood) + badges + '</div>' : '') +
        (ring ? '' : '<span class="hero-shadow"></span>') +
        '<div class="hero-char">' + charSVG(me.ch, mood, me.color) + '</div>' +
      '</div>' +
      '<div class="score-line"><span class="dash">—</span>' + f.score + '점<span class="dash">—</span></div>' +
      '<div class="verdict-line">' + esc(f.verdict) + '</div>' +
      '<button class="cta-pill" data-action="open-fortune">오늘의 운세' +
        '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>' +
      '</button>';
  }

  function openFortuneSheet() {
    var t = todayStr();
    var f = S.dailyFortune(state.me, t);
    var ti = S.todayInfo(t);
    var pct = f.elements.pct;
    var bars = S.ELEM_NAMES.map(function (n, i) {
      return '<div class="ebar-row"><span class="ebar-name">' + n + '</span><span class="ebar-track"><span class="ebar-fill" style="width:' + Math.max(4, pct[i]) + '%;background:' + S.ELEM_HEX[i] + '"></span></span><span class="ebar-num">' + pct[i] + '%</span></div>';
    }).join('');
    var subs = SUB_ORDER.map(function (k) {
      var s = f.sub[k];
      return '<div class="sub-row"><span class="sr-name">' + s.label + '</span><span class="sr-track"><span class="sr-fill" style="width:' + s.score + '%;background:' + subColor(s.score) + '"></span></span><span class="sr-score">' + s.score + '</span><span class="sr-tip">' + esc(s.tip) + '</span></div>';
    }).join('');
    var luck = f.luck;
    openSheet(
      '<div class="sheet-handle"></div>' +
      '<div class="sheet-head"><h2>오늘의 운세</h2><button class="icon-btn" data-action="sheet-close" aria-label="닫기">✕</button></div>' +
      '<div class="fortune-meta">' + S.dateLabel(f.dateStr) + ' · <b>' + ti.day.label + '일</b></div>' +
      '<div class="fortune-ganji">' + ti.year.name + '년 ' + ti.month.name + '월 ' + ti.day.name + '일 · 60갑자 ' + (ti.day.idx + 1) + '번째</div>' +
      '<div class="fortune-hero"><div class="fh-score">' + f.score + '<small>점</small></div><div class="fh-verdict">' + esc(f.verdict) + '</div><div class="fh-one">' + esc(f.oneLiner) + '</div></div>' +
      '<div class="sheet-sec-title">내 사주 오행 <small>' + (f.elements.lacking.length ? '부족: ' + f.elements.lacking.join('·') : '고르게 있음') + '</small></div>' +
      bars +
      '<div class="sheet-sec-title">오늘의 5가지 기운</div>' +
      '<div class="sub-list">' + subs + '</div>' +
      '<div class="sheet-sec-title">오늘의 행운</div>' +
      '<div class="luck-grid">' +
        '<div class="luck-box"><span class="lb-label">행운 색</span><span class="lb-value"><i class="luck-swatch" style="background:' + luck.color.hex + '"></i>' + luck.color.name + '</span></div>' +
        '<div class="luck-box"><span class="lb-label">행운 숫자</span><span class="lb-value">' + luck.number + '</span></div>' +
        '<div class="luck-box"><span class="lb-label">행운 시간</span><span class="lb-value" style="font-size:12.5px">' + luck.hour.range + '</span></div>' +
      '</div>' +
      '<p class="foot-note">재미로 보는 참고용 · 60갑자 일진과 오행 상생상극 기반</p>'
    );
  }

  /* ───────── 친구 코드(USV-####) ─────────
   * usv 1234 · usv1234 · USV-1234 · 1234 → 모두 'USV-1234' 로 정리한다. 형식이 아니면 ''. */
  var FRIEND_ADD_HINT = '상대의 친구 코드를 넣으면 서로의 어스에 바로 이어져요';
  function normalizeFriendCode(raw) {
    var s = String(raw == null ? '' : raw).toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (s.indexOf('USV') === 0) s = s.slice(3);
    if (!/^[0-9]{4}$/.test(s)) return '';
    return 'USV-' + s;
  }
  function setFriendAddHint(msg, kind) {
    ui.friendHint = msg || '';
    ui.friendHintKind = kind || '';
    var input = $('[data-field="friend.code"]');
    if (input) input.classList.toggle('invalid', kind === 'err');
    var hint = $('[data-friend-add-hint]');
    if (hint) {
      hint.textContent = ui.friendHint || FRIEND_ADD_HINT;
      hint.className = 'friend-add-hint' + (kind === 'err' ? ' is-err' : kind === 'ok' ? ' is-ok' : '');
    }
  }
  function refreshFriendAddUI() {
    var btn = $('[data-action="add-friend-code"]');
    if (btn) {
      btn.disabled = !!ui.friendBusy;
      btn.textContent = ui.friendBusy ? '추가 중…' : '추가';
    }
  }

  /* ───────── 어스 ───────── */
  function usHTML() {
    var tabs = [['friends', '친구 관리'], ['daily', '매일 궁합'], ['mbti', 'MBTI 궁합']];
    var body = ui.usTab === 'daily' ? usDailyHTML() : ui.usTab === 'friends' ? usFriendsHTML() : usMbtiHTML();
    var spin = cloudState.syncing ? ' spinning' : '';
    return '<div class="page-head">' +
      '<div class="page-head-copy"><h1 class="page-title">어스</h1><p class="page-sub">오늘 우리 사이</p></div>' +
      '<button class="icon-btn cloud-refresh-btn' + spin + '" data-action="cloud-refresh" aria-label="새로고침" title="새로고침">' +
        '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.35-5.65"/><path d="M20 4.6V9h-4.4"/></svg>' +
      '</button></div>' +
      '<div class="seg">' + tabs.map(function (t) {
        return '<button class="' + (ui.usTab === t[0] ? 'on' : '') + '" data-action="us-tab" data-tab="' + t[0] + '">' + t[1] + '</button>';
      }).join('') + '</div>' +
      '<div id="us-body">' + body + '</div>';
  }

  function usDailyHTML() {
    var t = todayStr();
    var list = S.dailyCompatList(state.me, state.friends, t);
    if (!state.friends.length) {
      return '<div class="empty-box">' +
        '<div class="emo-char">' + charSVG(state.me.ch, 'ok', state.me.color) + '</div>' +
        '<p>아직 친구가 없어요.<br>초대 링크로 맺거나, 혼자 몰래 등록해 보세요.</p>' +
        '<div class="btn-row">' +
          '<button class="chip-btn" data-action="us-tab" data-tab="friends">친구 관리</button>' +
          '<button class="chip-btn" data-action="open-manual">직접 등록</button>' +
        '</div></div>';
    }
    var cards = list.map(function (r) {
      var f = r.friend;
      var sel = ui.selected.indexOf(f.id) !== -1;
      return '<button class="compat-card ' + (sel ? 'selected' : '') + '" data-action="compat-card" data-id="' + esc(f.id) + '">' +
        (ui.multi ? '<span class="check-dot">✓</span>' : '') +
        '<span class="mini-char">' + charSVG(f.ch, 'basic', f.color) + '</span>' +
        '<span class="cc-info">' +
          '<span class="cc-name">' + esc(f.name) + ' <i class="tag ' + (f.source === 'invite' ? 'invite' : '') + '">' + (f.source === 'invite' ? '친구' : '직접 등록') + '</i></span>' +
          '<span class="cc-sub">' + r.method + ' · ' + esc(r.synergy) + '</span>' +
        '</span>' +
        '<span class="cc-score"><b>' + r.score + '</b><small>' + esc(r.verdict) + '</small></span>' +
      '</button>';
    }).join('');
    var selCount = ui.selected.length;
    var bar = ui.multi
      ? '<div class="group-bar">' + (selCount >= 2
          ? '<button class="primary-btn" data-action="group-view">' + selCount + '명 선택 · 모임 케미 보기</button>'
          : '<div class="foot-note">함께 볼 친구를 2~5명 골라 주세요 (나 포함 최대 6명)</div>') + '</div>'
      : '';
    return '<div class="sec-head">' +
        '<h2>오늘의 궁합 <span class="sub">' + S.shortDateLabel(t) + '</span></h2>' +
        '<button class="chip-btn ' + (ui.multi ? 'on' : '') + '" data-action="toggle-multi">' + (ui.multi ? '모임 끄기' : '2~6인 모임 케미') + '</button>' +
      '</div>' +
      (ui.multi ? '<p class="foot-note" style="margin:-4px 0 10px;text-align:left">함께 볼 친구를 2~5명 골라 주세요.</p>' : '') +
      cards + bar;
  }

  function usFriendsHTML() {
    var url = inviteUrl();
    var list = state.friends;
    var listHTML = list.length ? list.map(function (f) {
      var meta = [f.source === 'invite' ? '초대 연결' : '직접 등록'];
      if (f.birthDate || typeof f.pillar === 'number') meta.push('사주');
      if (typeof f.zodiac === 'number') meta.push(S.ZODIAC[f.zodiac] + '띠');
      if (f.mbti) meta.push(f.mbti);
      return '<div class="friend-row">' +
        '<span class="mini-char">' + charSVG(f.ch, 'basic', f.color) + '</span>' +
        '<span class="fr-info"><span class="fr-name">' + esc(f.name) + ' <i class="tag ' + (f.source === 'invite' ? 'invite' : '') + '">' + (f.source === 'invite' ? '친구' : '직접 등록') + '</i></span><span class="fr-sub">' + esc(meta.join(' · ')) + '</span></span>' +
        '<button class="fr-del" data-action="ask-delete-friend" data-id="' + esc(f.id) + '" aria-label="지우기">' +
          '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>' +
        '</button></div>';
    }).join('') : '<p class="desc">아직 등록한 친구가 없어요.</p>';
    return '<div class="card">' +
        '<h3>초대 링크로 친구 맺기 <span class="tag">양방향 친구</span></h3>' +
        '<p class="desc">링크를 보내면 서로의 생일·시간은 보이지 않고, 사주 기운만 비공개로 연결돼요.</p>' +
        '<div class="invite-link-box"><code>' + esc(url) + '</code><button class="copy-btn" data-action="copy-invite">복사</button></div>' +
        (state.me.friendCode ? '<div class="friend-code-row"><span>내 친구 코드</span><b>' + esc(state.me.friendCode) + '</b><button class="copy-btn" data-action="copy-friend-code">복사</button></div>' : '') +
        '<p class="foot-note" style="text-align:left;margin-top:6px">받은 사람이 친구 추가를 누르면 내 어스에도 자동으로 나타나요 · 클라우드 동기화</p>' +
        '<div class="friend-add-box">' +
          '<label class="friend-add-label" for="friend-code-input">코드로 친구 추가</label>' +
          '<div class="friend-add-row">' +
            '<input id="friend-code-input" class="text-input' + (ui.friendHintKind === 'err' ? ' invalid' : '') + '" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="12" placeholder="USV-1234" aria-label="친구 코드" data-field="friend.code" value="' + esc(ui.friendCodeInput || '') + '">' +
            '<button class="friend-add-btn" data-action="add-friend-code"' + (ui.friendBusy ? ' disabled' : '') + '>' + (ui.friendBusy ? '추가 중…' : '추가') + '</button>' +
          '</div>' +
          '<p class="friend-add-hint' + (ui.friendHintKind === 'err' ? ' is-err' : ui.friendHintKind === 'ok' ? ' is-ok' : '') + '" data-friend-add-hint>' + esc(ui.friendHint || FRIEND_ADD_HINT) + '</p>' +
        '</div>' +
      '</div>' +
      '<div class="card">' +
        '<h3>비친구 직접 등록 <span class="tag">혼자 몰래 보기</span></h3>' +
        '<p class="desc">상사·썸·동료처럼 친구가 아닌 사람도 아는 정보만 넣어 몰래 볼 수 있어요.</p>' +
        '<button class="chip-btn" data-action="open-manual" style="margin-top:10px">+ 직접 등록</button>' +
      '</div>' +
      '<div class="card"><h3>친구 목록 <span class="tag">' + list.length + '명</span></h3>' + listHTML + '</div>';
  }

  function usMbtiHTML() {
    var my = state.me.mbti || '';
    var t = todayStr();
    if (!M.isValid(my)) {
      return '<div class="card mbti-prompt">' +
        '<h3>내 MBTI를 고르면 16유형 궁합이 열려요</h3>' +
        '<p class="desc">기본 궁합에 오늘 일진의 오행을 더해 16유형 점수가 매일 바뀌어요.</p>' +
        '<div class="pick-grid">' + M.TYPES.map(function (tp) {
          return '<button class="mbti-chip" data-action="set-mbti" data-type="' + tp + '">' + tp + '</button>';
        }).join('') + '</div></div>';
    }
    var dp = S.dayPillar(t);
    var dayNote = dp.name + '일(' + dp.stemElName + '·' + dp.branchElName + ')';
    var rank = M.dailyRank(my, t, dp);
    var filtered = rank.filter(function (x) { return ui.mbtiFilter === '전체' || x.grade === ui.mbtiFilter; });
    var rows = filtered.map(function (x) {
      var dCls = x.delta > 0 ? 'up' : x.delta < 0 ? 'down' : 'zero';
      var dTxt = (x.delta > 0 ? '+' : '') + x.delta;
      return '<button class="mbti-row ' + (x.score === rank[0].score ? 'top1' : '') + '" data-action="mbti-detail" data-type="' + x.type + '">' +
        '<span class="mbti-type">' + x.type + '</span>' +
        '<span class="mbti-info"><span class="mbti-name">' + x.name + '</span>' +
          '<span class="mbti-tags"><i class="reason-pill">' + esc(x.reason) + '</i><span class="mbti-line">' + esc(x.tip) + '</span></span></span>' +
        '<span class="mbti-score"><b>' + x.score + '</b><small>' + x.verdict + '</small><em class="mbti-breakdown">기본 ' + x.baseScore + ' <i class="bd-delta ' + dCls + '">' + dTxt + '</i></em></span>' +
      '</button>';
    }).join('');
    var pills = ['전체', '최고', '보통', '주의'].map(function (p) {
      return '<button class="' + (ui.mbtiFilter === p ? 'on' : '') + '" data-action="mbti-filter" data-grade="' + p + '">' + p + '</button>';
    }).join('');
    return '<div class="sec-head">' +
        '<h2>오늘의 MBTI 궁합 <span class="sub">' + S.shortDateLabel(t) + '</span></h2>' +
        '<span class="pill-badge">나 ' + my + '</span>' +
      '</div>' +
      '<p class="foot-note mbti-day-note" style="margin:-4px 0 12px;text-align:left">' + dayNote + ' 기운 반영 · 기본 궁합 + 오늘 보정</p>' +
      '<div class="filter-pills">' + pills + '</div>' +
      (rows || '<div class="empty-box"><p>이 등급은 오늘 없어요.</p></div>') +
      '<div class="foot-note">MBTI는 재미로 보는 참고용 · 점수 = 기본 궁합 + 오늘 일진 오행 보정</div>';
  }

  function storyCardBtnHTML(kind, attr) {
    var saveIcon = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M12 4.2v10.2M8.2 10.8 12 14.6l3.8-3.8M5 19.6h14"/></svg>';
    var shareIcon = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<circle cx="18" cy="5.2" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.8" r="2.5"/><path d="m8.2 10.8 7.6-4.4M8.2 13.2l7.6 4.4"/></svg>';
    return '<div class="story-card-actions">' +
      '<button class="story-card-btn is-primary" data-action="save-card" data-kind="' + kind + '" ' + attr + '>' + saveIcon + '<span>저장</span></button>' +
      '<button class="story-card-btn is-ghost" data-action="share-card" data-kind="' + kind + '" ' + attr + '>' + shareIcon + '<span>공유</span></button>' +
      '</div>';
  }

  function compatDetailHTML(r, friend) {
    var me = state.me;
    var bd = r.breakdown.map(function (b) {
      return '<div class="bd-row"><span class="bd-label">' + b.label + '</span><span class="bd-track"><span class="bd-fill" style="width:' + b.value + '%;background:' + subColor(b.value) + '"></span></span><span class="bd-val">' + b.value + '</span></div>';
    }).join('');
    return '<div class="sheet-handle"></div>' +
      '<div class="sheet-head"><h2>오늘의 궁합</h2><button class="icon-btn" data-action="sheet-close" aria-label="닫기">✕</button></div>' +
      '<div class="pair-head">' +
        '<div class="pair-char">' + charSVG(me.ch, 'happy', me.color) + '</div>' +
        '<span class="pair-x">×</span>' +
        '<div class="pair-char">' + charSVG(friend.ch, 'happy', friend.color) + '</div>' +
      '</div>' +
      '<div class="pair-names">' + esc(me.name) + ' · ' + esc(friend.name) + '</div>' +
      '<div class="big-score">' + r.score + '<small>점</small></div>' +
      '<div class="big-verdict">' + esc(r.verdict) + '</div>' +
      '<div class="chip-row"><span class="chip">' + r.method + '</span><span class="chip">' + esc(r.temperature) + '</span><span class="chip">' + S.shortDateLabel(r.dateStr) + '</span></div>' +
      '<p class="detail-line">' + esc(r.synergy) + ' · ' + esc(r.detailLine) + '</p>' +
      storyCardBtnHTML('daily', 'data-id="' + esc(friend.id) + '"') +
      '<div class="sheet-sec-title">오늘 케미 풀어보기</div>' + bd +
      '<div class="kv-list">' +
        '<div class="kv"><span>오늘 조심할 점</span><b>' + esc(r.caution) + '</b></div>' +
        '<div class="kv"><span>추천 액션</span><b>' + esc(r.action) + '</b></div>' +
      '</div>' +
      '<p class="foot-note">' + (r.method === '사주 궁합' ? '60갑자 일진과 오행·지지 관계로 본 오늘의 궁합' : r.method + ' 기준 · 재미로 보는 참고용') + '</p>';
  }

  function groupSheetHTML(grp) {
    var memberHTML = grp.members.map(function (m) {
      return '<div class="grp-member"><div class="gm-char">' + charSVG(m.ch, 'happy', m.color) + '</div><div class="gm-name">' + esc(m.name) + '</div></div>';
    }).join('');
    var pairs = grp.pairs.slice().sort(function (a, b) { return b.score - a.score; });
    var pairChips = pairs.map(function (p) {
      var isBest = grp.best && p.a === grp.best.a && p.b === grp.best.b;
      var isWorst = grp.worst && p.a === grp.worst.a && p.b === grp.worst.b;
      return '<span class="pair-chip ' + (isBest ? 'best' : isWorst ? 'worst' : '') + '">' + esc(p.a.name) + '×' + esc(p.b.name) + ' ' + p.score + '</span>';
    }).join('');
    return '<div class="sheet-handle"></div>' +
      '<div class="sheet-head"><h2>' + grp.members.length + '인 모임 케미</h2><button class="icon-btn" data-action="sheet-close" aria-label="닫기">✕</button></div>' +
      '<div class="grp-members">' + memberHTML + '</div>' +
      '<div class="big-score">' + grp.score + '<small>점</small></div>' +
      '<div class="big-verdict">' + esc(grp.verdict) + '</div>' +
      '<div class="chip-row"><span class="chip">' + esc(grp.temperature) + '</span><span class="chip">' + S.shortDateLabel(grp.dateStr) + '</span></div>' +
      storyCardBtnHTML('group', 'data-ids="' + esc((grp.friends || []).map(function (f) { return f.id; }).join(',')) + '"') +
      '<div class="sheet-sec-title">짝별 케미 <small>높은 순</small></div>' +
      '<div class="pair-chip-list">' + pairChips + '</div>' +
      '<div class="kv-list">' +
        '<div class="kv"><span>모임 포인트</span><b>' + esc(grp.action) + '</b></div>' +
        '<div class="kv"><span>오늘 조심할 점</span><b>' + esc(grp.caution) + '</b></div>' +
      '</div>' +
      '<p class="foot-note">나 포함 ' + grp.members.length + '명 · 2~6인 모임 케미</p>';
  }

  function openMbtiDetail(target) {
    var my = state.me.mbti;
    if (!M.isValid(my) || !M.isValid(target)) return;
    var t = todayStr();
    var dp = S.dayPillar(t);
    var info = M.breakdown(my, target, t, dp);
    var s = info.score;
    var dayNote = dp.name + '일(' + dp.stemElName + '·' + dp.branchElName + ')';
    var dCls = info.delta > 0 ? 'up' : info.delta < 0 ? 'down' : 'zero';
    var dTxt = (info.delta > 0 ? '+' : '') + info.delta;
    var dims = [
      ['E/I', my[0] === target[0] ? '비슷한 속도' : '서로 보완'],
      ['S/N', my[1] === target[1] ? '통하는 결' : '새로운 시각'],
      ['T/F', my[2] !== target[2] ? '균형 잡힘' : '비슷한 결'],
      ['J/P', my[3] !== target[3] ? '템포 보완' : '비슷한 리듬']
    ];
    openSheet('<div class="sheet-handle"></div>' +
      '<div class="sheet-head"><h2>MBTI 궁합</h2><button class="icon-btn" data-action="sheet-close" aria-label="닫기">✕</button></div>' +
      '<div class="pair-names" style="font-size:22px;font-family:var(--font-display);color:var(--ink);margin-top:6px">' + my + ' × ' + target + '</div>' +
      '<div class="big-score">' + s + '<small>점</small></div>' +
      '<div class="big-verdict">' + M.verdict(s) + '</div>' +
      '<div class="mbti-eq">기본 궁합 <b>' + info.baseScore + '</b> <i class="bd-delta ' + dCls + '">' + dTxt + '</i> <span>=</span> <b>' + s + '점</b></div>' +
      '<div class="badge-center"><span class="reason-pill">' + esc(info.reason) + '</span></div>' +
      '<p class="mbti-day-note-sheet">' + dayNote + ' 기운 반영 · 기본 궁합 + 오늘 보정</p>' +
      '<div class="chip-row"><span class="chip">' + target + ' · ' + M.NAMES[target] + '</span><span class="chip">' + M.line(my, target) + '</span></div>' +
      storyCardBtnHTML('mbti', 'data-target="' + target + '"') +
      '<div class="kv-list">' +
        '<div class="kv"><span>오늘의 포인트</span><b>' + esc(M.dailyTip(my, target, t)) + '</b></div>' +
        dims.map(function (d) { return '<div class="kv"><span>' + d[0] + '</span><b>' + d[1] + '</b></div>'; }).join('') +
      '</div>' +
      '<p class="foot-note">기본 궁합 + 오늘 일진 오행 보정 · 랜덤 없음 · 재미로 보는 참고용</p>');
  }

  /* ───────── 직접 등록 ───────── */
  function openManualSheet() {
    ui.manual = { name: '', ch: randomChar(), color: randomPalette(), birthDate: '', mbti: '' };
    var html = manualSheetHTML();
    if (ui.sheetOpen) updateSheet(html); else openSheet(html);
  }
  function manualSheetHTML() {
    var m = ui.manual;
    var zb = zodiacFromBirth(m.birthDate);
    var chBtns = CHARS.map(function (c) {
      return '<button class="ch-btn ' + (m.ch === c ? 'on' : '') + '" data-action="manual-ch" data-ch="' + c + '">' + c + '</button>';
    }).join('');
    var swBtns = PALETTE.map(function (c) {
      return '<button class="sw ' + (String(m.color).toUpperCase() === c.hex ? 'on' : '') + '" data-action="manual-color" data-hex="' + c.hex + '" style="background:' + c.hex + '" aria-label="' + c.name + '" title="' + c.name + '"></button>';
    }).join('');
    var mOpts = '<option value="">모름</option>' + M.TYPES.map(function (t) {
      return '<option value="' + t + '" ' + (m.mbti === t ? 'selected' : '') + '>' + t + '</option>';
    }).join('');
    return '<div class="sheet-handle"></div>' +
      '<div class="sheet-head"><h2>비친구 직접 등록</h2><button class="icon-btn" data-action="sheet-close" aria-label="닫기">✕</button></div>' +
      '<p class="sheet-desc">혼자 몰래 보기 · 아는 것만 넣어도 돼요.</p>' +
      '<div class="manual-preview">' +
        '<div class="mp-char" data-preview-char data-preview-mood="basic">' + charSVG(m.ch, 'basic', m.color) + '</div>' +
        '<div class="mp-controls">' +
          '<div class="ch-grid ch-grid-sm">' + chBtns + '</div>' +
          '<button class="chip-btn" data-action="manual-random">랜덤 캐릭터</button>' +
        '</div>' +
      '</div>' +
      '<div class="form-sec"><h3>색 <span class="h3-right"><span data-color-name>' + colorName(m.color) + '</span></span></h3><div class="pal pal-sm">' + swBtns + '</div></div>' +
      '<div class="form-row"><label>닉네임 <span class="req">*</span></label><input class="text-input" data-field="manual.name" maxlength="12" value="' + esc(m.name) + '" placeholder="어떻게 부를까요?"></div>' +
      '<div class="form-row"><label>생년월일 (선택)<span class="auto-badge" data-zodiac-badge' + (zb ? '' : ' hidden') + '>' + (zb ? zb.name + '띠 자동' : '') + '</span></label><input class="text-input" type="date" data-field="manual.birthDate" value="' + (m.birthDate || '') + '" min="1920-01-01" max="2026-12-31"><p class="field-hint" data-zodiac-hint' + (zb ? '' : ' hidden') + '>' + (zb ? '생년월일로 ' + zb.name + '띠를 자동으로 정했어요' : '') + '</p></div>' +
      '<div class="form-row"><label>MBTI (선택)</label><select class="select-input" data-field="manual.mbti">' + mOpts + '</select></div>' +
      '<button class="primary-btn" data-action="manual-save">저장</button>' +
      '<p class="foot-note">혼자만 보기 · 이 기기에만 저장 · 언제든 지울 수 있어요</p>';
  }
  function syncManualZodiac() {
    if (!ui.manual) return;
    var zb = zodiacFromBirth(ui.manual.birthDate);
    var bd = $('[data-zodiac-badge]'), hint = $('[data-zodiac-hint]');
    if (bd) { bd.textContent = zb ? zb.name + '띠 자동' : ''; bd.hidden = !zb; }
    if (hint) { hint.textContent = zb ? '생년월일로 ' + zb.name + '띠를 자동으로 정했어요' : ''; hint.hidden = !zb; }
  }
  function refreshPicker(scope, obj, mood) {
    if (!scope) return;
    $$('.ch-btn', scope).forEach(function (b) { b.classList.toggle('on', b.dataset.ch === obj.ch); });
    $$('.sw', scope).forEach(function (b) { b.classList.toggle('on', String(b.dataset.hex || '').toUpperCase() === String(obj.color || '').toUpperCase()); });
    $$('[data-preview-char]', scope).forEach(function (pv) { pv.innerHTML = charSVG(obj.ch, pv.dataset.previewMood || mood || 'basic', obj.color); });
    updateIconPreview(scope, obj.ch, obj.color);
    $$('[data-color-name]', scope).forEach(function (cn) { cn.textContent = colorName(obj.color); });
    $$('input[type="color"]', scope).forEach(function (inp) { if (String(inp.value).toUpperCase() !== String(obj.color).toUpperCase()) inp.value = obj.color; });
  }

  /* ───────── 기록 ───────── */
  function logHTML() {
    var t = todayStr();
    var tf = S.dailyFortune(state.me, t);
    var tp = S.parseDateStr(t);
    if (!ui.logMonth) ui.logMonth = { y: tp.y, m: tp.m };
    var y = ui.logMonth.y, m = ui.logMonth.m;
    var firstDow = new Date(y, m - 1, 1).getDay();
    var daysInMonth = new Date(y, m, 0).getDate();
    var cells = S.WEEKDAYS.map(function (w) { return '<div class="cal-wd">' + w + '</div>'; }).join('');
    for (var i = 0; i < firstDow; i++) cells += '<div class="cal-cell blank"></div>';
    for (var d = 1; d <= daysInMonth; d++) {
      var ds = y + '-' + pad2(m) + '-' + pad2(d);
      var log = state.logs[ds];
      var isToday = ds === t;
      var mood = log ? log.mood : (isToday ? tf.mood : null);
      var action = log ? 'view-log' : (isToday ? 'open-fortune' : '');
      cells += '<button class="cal-cell ' + (log ? 'has-log' : '') + ' ' + (isToday ? 'is-today' : '') + ' ' + (isToday && !log ? 'has-auto' : '') + '" ' + (action ? 'data-action="' + action + '" ' : '') + 'data-date="' + ds + '" ' + (action ? '' : 'tabindex="-1"') + '>' +
        '<span class="cal-num">' + d + '</span>' +
        (mood ? '<span class="cal-char">' + charSVG(state.me.ch, mood, state.me.color) + '</span>' : '') +
        '</button>';
    }
    var tlog = state.logs[t];
    var selMood = ui.logDraftMood !== undefined ? ui.logDraftMood : (tlog ? tlog.mood : null);
    var noteVal = ui.logDraftNote !== undefined ? ui.logDraftNote : (tlog ? (tlog.note || '') : '');
    var moodBtns = S.MOODS.map(function (md) {
      return '<button class="mood-btn ' + (selMood === md.key ? 'on' : '') + '" data-action="pick-mood" data-mood="' + md.key + '">' +
        '<span class="mc">' + charSVG(state.me.ch, md.key, state.me.color) + '</span><span>' + md.label + '</span></button>';
    }).join('');
    return '<h1 class="page-title">기록</h1>' +
      '<p class="page-sub">매일의 기분을 우주에 남겨요</p>' +
      '<div class="month-nav">' +
        '<button data-action="cal-prev" aria-label="이전 달"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></button>' +
        '<b>' + y + '년 ' + m + '월</b>' +
        '<button data-action="cal-next" aria-label="다음 달"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg></button>' +
      '</div>' +
      '<div class="cal">' + cells + '</div>' +
      '<div class="card log-today-card">' +
        '<h3>오늘의 기분 <span>' + S.dateLabel(t) + '</span></h3>' +
        (tlog ? '' : '<p class="log-auto-hint">오늘 칸에는 오늘 캐릭터가 자동으로 들어가 있어요 · 아래에서 한 줄 일기를 따로 남길 수 있어요</p>') +
        '<div class="mood-row">' + moodBtns + '</div>' +
        '<input class="text-input" type="text" maxlength="60" placeholder="오늘 한 줄 (선택)" data-field="logNote" value="' + esc(noteVal) + '">' +
        '<div class="log-save-row"><button class="primary-btn" data-action="save-log">' + (tlog ? '다시 저장' : '저장') + '</button></div>' +
      '</div>' +
      '<p class="foot-note">기록은 이 기기에만 저장돼요.</p>';
  }

  function saveLog() {
    var t = todayStr();
    var tlog = state.logs[t];
    var mood = ui.logDraftMood !== undefined ? ui.logDraftMood : (tlog ? tlog.mood : null);
    if (!mood) { toast('오늘 기분을 먼저 골라 주세요'); return; }
    var note = (ui.logDraftNote !== undefined ? ui.logDraftNote : (tlog ? tlog.note : '') || '').trim().slice(0, 60);
    state.logs[t] = { mood: mood, note: note, savedAt: Date.now() };
    saveState();
    ui.logDraftMood = undefined;
    ui.logDraftNote = undefined;
    render();
    toast('오늘 기록을 저장했어요');
    cloudPushLog(t);
  }

  function openLogView(ds) {
    var log = state.logs[ds];
    if (!log) return;
    var md = null;
    S.MOODS.forEach(function (x) { if (x.key === log.mood) md = x; });
    openSheet('<div class="sheet-handle"></div>' +
      '<div class="sheet-head"><h2>' + S.dateLabel(ds) + '</h2><button class="icon-btn" data-action="sheet-close" aria-label="닫기">✕</button></div>' +
      '<div class="invite-preview"><div class="invite-char">' + charSVG(state.me.ch, log.mood, state.me.color) + '</div></div>' +
      '<div class="badge-center"><span class="pill-badge">' + (md ? md.label : log.mood) + '</span></div>' +
      '<p class="sheet-desc" style="text-align:center;margin-top:10px">' + (log.note ? '“' + esc(log.note) + '”' : '한 줄 메모는 없어요') + '</p>' +
      '<div class="sheet-actions"><button class="ghost-btn" data-action="sheet-close">닫기</button><button class="danger-btn" data-action="ask-delete-log" data-date="' + ds + '">지우기</button></div>');
  }

  /* ───────── 설정 ───────── */
  function settingsHTML() {
    if (!ui.settingsDraft) ui.settingsDraft = Object.assign({}, state.me);
    var d = ui.settingsDraft;
    var chBtns = CHARS.map(function (c) {
      return '<button class="ch-btn ' + (d.ch === c ? 'on' : '') + '" data-action="settings-ch" data-ch="' + c + '">' + c + '</button>';
    }).join('');
    var swBtns = PALETTE.map(function (c) {
      return '<button class="sw ' + (String(d.color).toUpperCase() === c.hex ? 'on' : '') + '" data-action="settings-color" data-hex="' + c.hex + '" style="background:' + c.hex + '" aria-label="' + c.name + '" title="' + c.name + '"></button>';
    }).join('');
    var mbtiOpts = '<option value="">선택 안 함</option>' + M.TYPES.map(function (t) {
      return '<option value="' + t + '" ' + (d.mbti === t ? 'selected' : '') + '>' + t + '</option>';
    }).join('');
    var moon = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.2A8.2 8.2 0 0 1 9.8 4 8.2 8.2 0 1 0 20 14.2z"/></svg>';
    return '<h1 class="page-title">설정</h1>' +
      '<p class="page-sub">내 캐릭터와 앱을 바꿔요</p>' +
      '<div class="card">' +
        '<div class="preview-box">' +
          '<div class="pv-char" data-preview-char data-preview-mood="basic">' + charSVG(d.ch, 'basic', d.color) + '</div>' +
          '<div class="pv-name" data-preview-name>' + esc(d.name || '닉네임') + '</div>' +
        '</div>' +
        '<div class="form-sec"><h3>캐릭터</h3><div class="ch-grid">' + chBtns + '</div></div>' +
        '<div class="form-sec"><h3>색 <span class="h3-right"><span data-color-name>' + colorName(d.color) + '</span> <label class="custom-color">직접<input type="color" data-field="settings.color" value="' + normalizeHex(d.color) + '"></label></span></h3><div class="pal">' + swBtns + '</div></div>' +
        '<div class="form-row"><label>닉네임 <span class="req">*</span></label><input class="text-input" data-field="settings.name" maxlength="12" value="' + esc(d.name || '') + '" placeholder="닉네임"></div>' +
        '<div class="form-row"><label>생년월일 <span class="req">*</span></label><input class="text-input" type="date" data-field="settings.birthDate" value="' + (d.birthDate || '') + '" min="1920-01-01" max="2026-12-31"></div>' +
        '<div class="form-row"><label>태어난 시간 (선택)</label>' + timeFieldHTML('settings', d.birthTime) + '</div>' +
        '<div class="form-row"><label>MBTI (선택)</label><select class="select-input" data-field="settings.mbti">' + mbtiOpts + '</select></div>' +
        '<button class="primary-btn" data-action="settings-save">저장</button>' +
      '</div>' +
      '<div class="card icon-card">' +
        '<div class="icon-row">' +
          '<img class="icon-preview" data-icon-preview width="56" height="56" alt="내 캐릭터 앱 아이콘 미리보기" src="' + iconDataUrl(d.ch, d.color, 128) + '">' +
          '<div class="icon-info">' +
            '<button class="ghost-btn icon-save-btn" data-action="save-icon">' +
              '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11"/><path d="M7.5 11l4.5 4.5 4.5-4.5"/><path d="M5 19.5h14"/></svg>' +
              '<span>내 캐릭터 아이콘 저장</span>' +
            '</button>' +
            '<p class="icon-note">iOS Safari: 홈 화면에 추가 시 자동 반영 · Android는 정적 U 기본 아이콘</p>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="card">' +
        '<h3>내 초대 링크 · 친구 코드 <span class="tag">양방향 친구</span></h3>' +
        '<p class="desc">친구에게 보내면 서로의 사주 정보 없이 비공개로 연결되고, 서로의 어스에 자동으로 나타나요.</p>' +
        '<div class="invite-link-box"><code>' + esc(inviteUrl()) + '</code><button class="copy-btn" data-action="copy-invite">복사</button></div>' +
        (state.me.friendCode ? '<div class="friend-code-row"><span>내 친구 코드</span><b>' + esc(state.me.friendCode) + '</b><button class="copy-btn" data-action="copy-friend-code">복사</button></div>' : '') +
        '<p class="foot-note" style="text-align:left;margin-top:6px">' + esc(cloudStatusText()) + '</p>' +
      '</div>' +
      '<div class="card">' +
        '<h3>문의 · 오류 제보</h3>' +
        '<p class="desc">쓰다가 불편한 점이나 아이디어가 있으면 보내 주세요. 확인 후 반영할게요.</p>' +
        '<button class="ghost-btn" data-action="open-feedback" style="margin-top:10px">문의 · 오류 제보</button>' +
      '</div>' +
      '<div class="card"><div class="setting-row"><span class="sr-label">' + moon + ' 다크 모드</span><button class="switch" data-action="toggle-theme" role="switch" aria-checked="' + (state.settings.theme === 'dark') + '" aria-label="다크 모드"><span class="switch-knob"></span></button></div></div>' +
      '<div class="card"><h3>데이터</h3><p class="desc">캐릭터·친구·기록이 이 기기에서 모두 지워져요.</p><button class="ghost-btn" data-action="reset-ask" style="margin-top:10px">모든 데이터 초기화</button></div>' +
      '<p class="foot-note">usverse · 재미로 보는 참고용 궁합</p>';
  }

  function cloudStatusText() {
    if (navigator.onLine === false) return '오프라인 · 연결되면 자동으로 맞춰요';
    if (!state.cloud.lastSyncAt) return '클라우드 동기화 켜짐 · 잠시 후 자동으로 맞춰요';
    var d = new Date(state.cloud.lastSyncAt);
    return '클라우드 동기화 켜짐 · 최근 ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ' 동기화';
  }

  function saveSettings() {
    var d = ui.settingsDraft;
    var name = (d.name || '').trim();
    if (!name) { toast('닉네임을 입력해 주세요'); return; }
    if (!S.parseDateStr(d.birthDate)) { toast('생년월일을 입력해 주세요'); return; }
    var bt = normalizeBirthTime(d.birthTime || '');
    if (bt === null) { toast('태어난 시간은 00:00~23:59로 입력해 주세요'); focusField('settings.birthTime'); return; }
    state.me = {
      name: name,
      ch: d.ch || DEFAULT_CH,
      color: normalizeHex(d.color),
      birthDate: d.birthDate,
      birthTime: bt || '',
      mbti: M.isValid(d.mbti) ? d.mbti : ''
    };
    saveState();
    ui.settingsDraft = Object.assign({}, state.me);
    render();
    toast('저장했어요');
    cloudSync({});
  }

  /* ───────── 온보딩 ───────── */
  function initOnb() {
    ui.onb = { ch: DEFAULT_CH, color: DEFAULT_COLOR, name: '', birthDate: '', birthTime: '', mbti: '' };
  }
  function onboardingHTML() {
    var o = ui.onb;
    var chBtns = CHARS.map(function (c) {
      return '<button class="ch-btn ' + (o.ch === c ? 'on' : '') + '" data-action="ob-ch" data-ch="' + c + '">' + c + '</button>';
    }).join('');
    var swBtns = PALETTE.map(function (c) {
      return '<button class="sw ' + (String(o.color).toUpperCase() === c.hex ? 'on' : '') + '" data-action="ob-color" data-hex="' + c.hex + '" style="background:' + c.hex + '" aria-label="' + c.name + '" title="' + c.name + '"></button>';
    }).join('');
    var mbtiOpts = '<option value="">선택 안 함</option>' + M.TYPES.map(function (t) {
      return '<option value="' + t + '" ' + (o.mbti === t ? 'selected' : '') + '>' + t + '</option>';
    }).join('');
    return '<div class="ob-inner">' +
      '<div class="ob-top"><span class="brand">usverse</span></div>' +
      '<h1 class="ob-title">내 캐릭터 만들기</h1>' +
      '<p class="ob-sub">오늘의 우주에 내 별을 띄워요</p>' +
      '<div class="ob-preview"><div class="ob-char" data-preview-char data-preview-mood="happy">' + charSVG(o.ch, 'happy', o.color) + '</div></div>' +
      '<div class="ob-name-preview" id="ob-name-preview">' + esc(o.name || '이름 없음') + '</div>' +
      '<div class="form-sec">' +
        '<h3>캐릭터 <button class="chip-btn" data-action="ob-random">랜덤</button></h3>' +
        '<div class="ch-grid">' + chBtns + '</div>' +
      '</div>' +
      '<div class="form-sec">' +
        '<h3>색 <span class="h3-right"><span data-color-name>' + colorName(o.color) + '</span> <label class="custom-color">직접<input type="color" data-field="onb.color" value="' + normalizeHex(o.color) + '"></label></span></h3>' +
        '<div class="pal">' + swBtns + '</div>' +
      '</div>' +
      '<div class="form-sec"><h3>닉네임 <em>필수</em></h3><input class="text-input" data-field="onb.name" maxlength="12" value="' + esc(o.name) + '" placeholder="어떻게 불러드릴까요?"></div>' +
      '<div class="form-sec"><h3>생년월일 <em>필수</em></h3><input class="text-input" type="date" data-field="onb.birthDate" value="' + (o.birthDate || '') + '" min="1920-01-01" max="2026-12-31"></div>' +
      '<div class="form-sec"><h3>태어난 시간 <em>선택</em></h3>' + timeFieldHTML('onb', o.birthTime) + '</div>' +
      '<div class="form-sec"><h3>MBTI <em>선택</em></h3><select class="select-input" data-field="onb.mbti">' + mbtiOpts + '</select></div>' +
      '<button class="primary-btn" data-action="ob-start">시작하기</button>' +
      '<p class="foot-note">모든 정보는 이 기기에만 저장돼요 · 언제든 설정에서 바꿀 수 있어요</p>' +
      '</div>';
  }
  function startOnboarding() {
    var o = ui.onb;
    var name = (o.name || '').trim();
    if (!name) { toast('닉네임을 입력해 주세요'); focusField('onb.name'); return; }
    if (!S.parseDateStr(o.birthDate)) { toast('생년월일을 입력해 주세요'); focusField('onb.birthDate'); return; }
    var bt = normalizeBirthTime(o.birthTime || '');
    if (bt === null) { toast('태어난 시간은 00:00~23:59로 입력해 주세요'); focusField('onb.birthTime'); return; }
    state.me = {
      name: name,
      ch: o.ch || DEFAULT_CH,
      color: normalizeHex(o.color),
      birthDate: o.birthDate,
      birthTime: bt || '',
      mbti: M.isValid(o.mbti) ? o.mbti : ''
    };
    state.onboarded = true;
    state.settings.screen = 'main';
    ui.screen = 'main';
    saveState();
    ui.onb = null;
    render();
    toast(name + '님, 환영해요!');
    cloudSync({});
    if (ui.pendingInvite) showInviteSheet(ui.pendingInvite);
    else setTimeout(maybeShowInstallPrompt, 2000);
  }
  function focusField(field) {
    var el = $('[data-field="' + field + '"]');
    if (el && el.focus) { try { el.focus(); } catch (e) { /* ignore */ } }
  }

  /* ───────── 클라우드 동기화 (Supabase · 오프라인 우선) ───────── */
  var CL = window.USVERSE_CLOUD;
  var cloudState = { busy: false, syncing: false, queued: false, promise: null };

  function cloudReady() { return !!(CL && typeof CL.rpc === 'function'); }

  /* 기기 신원 — 무작위 user_id(공개) + sync_token(비밀 · 이 기기의 localStorage 에만 저장) */
  function ensureCloudId() {
    if (!state.me || !cloudReady()) return state.me;
    var changed = false;
    if (!state.me.userId) { state.me.userId = CL.newUserId(); changed = true; }
    if (!state.me.syncToken) { state.me.syncToken = CL.newSyncToken(); changed = true; }
    if (changed) saveState();
    return state.me;
  }

  /* 서버로 보내는 프로필 — 생년월일·시간 원문은 보내지 않는다 (일주 인덱스·띠·MBTI 만) */
  function cloudProfileArgs() {
    var me = ensureCloudId();
    var b = null;
    try { b = S.pillarsFromBirth(me.birthDate, me.birthTime || ''); } catch (e) { b = null; }
    return {
      p_user_id: me.userId,
      p_sync_token: me.syncToken,
      p_nickname: String(me.name || '').trim().slice(0, 20) || '나',
      p_char_code: me.ch || DEFAULT_CH,
      p_color: normalizeHex(me.color),
      p_day_pillar_idx: b ? b.day.idx : null,
      p_zodiac: b ? b.year.branch : null,
      p_mbti: M.isValid(me.mbti) ? me.mbti : null
    };
  }

  function cloudFriendToLocal(cf) {
    var hasPillar = typeof cf.day_pillar_idx === 'number';
    var hasZodiac = typeof cf.zodiac === 'number';
    return {
      id: 'usv_' + cf.user_id,
      uid: cf.user_id,
      name: String(cf.nickname || '').slice(0, 20) || '친구',
      ch: /^[A-Z]$/.test(String(cf.char_code || '')) ? cf.char_code : DEFAULT_CH,
      color: normalizeHex(cf.color),
      source: 'invite',
      pillar: hasPillar ? cf.day_pillar_idx : undefined,
      yearBranch: hasZodiac ? cf.zodiac : undefined,
      zodiac: hasZodiac ? cf.zodiac : undefined,
      mbti: M.isValid(cf.mbti) ? cf.mbti : '',
      friendCode: /^USV-[0-9]{4}$/.test(String(cf.friend_code || '')) ? cf.friend_code : '',
      addedAt: cf.since ? (Date.parse(cf.since) || Date.now()) : Date.now(),
      remote: true
    };
  }

  /* 서버 친구 목록을 로컬에 합친다. 바뀐 개수를 반환. */
  function mergeCloudFriends(list) {
    var changed = 0;
    var keep = {};
    (list || []).forEach(function (cf) {
      if (!cf || !cf.user_id) return;
      keep['usv_' + cf.user_id] = true;
      var nf = cloudFriendToLocal(cf);
      var cur = null;
      for (var i = 0; i < state.friends.length; i++) {
        if (state.friends[i].uid === cf.user_id || state.friends[i].id === nf.id) { cur = state.friends[i]; break; }
      }
      if (cur) {
        var before = [cur.name, cur.ch, cur.color, cur.pillar, cur.yearBranch, cur.mbti, cur.remote, cur.friendCode].join('|');
        cur.id = nf.id; cur.uid = cf.user_id; cur.name = nf.name; cur.ch = nf.ch; cur.color = nf.color;
        cur.pillar = nf.pillar; cur.yearBranch = nf.yearBranch; cur.zodiac = nf.zodiac; cur.mbti = nf.mbti; cur.friendCode = nf.friendCode;
        cur.source = 'invite'; cur.remote = true;
        if (before !== [cur.name, cur.ch, cur.color, cur.pillar, cur.yearBranch, cur.mbti, cur.remote, cur.friendCode].join('|')) changed++;
      } else {
        state.friends.push(nf);
        changed++;
      }
    });
    // 서버에서 친구가 끊긴 사람은 목록에서도 내린다 (직접 등록·로컬 전용은 유지)
    var kept = state.friends.filter(function (f) { return !f.uid || keep['usv_' + f.uid]; });
    if (kept.length !== state.friends.length) { changed++; }
    state.friends = kept;
    return changed;
  }

  function safeRenderAfterSync() {
    var ae = document.activeElement;
    var tag = ae && ae.tagName ? ae.tagName : '';
    if (ui.sheetOpen || ui.drawerOpen || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    render();
  }

  /* 전체 동기화: 프로필 올리기 → 기록 양방향 → 친구 목록 받기 */
  function cloudSync(opts) {
    opts = opts || {};
    if (!state.onboarded || !state.me || !cloudReady()) return Promise.resolve({ skipped: true, ok: false });
    if (opts.manual && navigator.onLine === false) {
      return Promise.resolve({ ok: false, offline: true });
    }
    ensureCloudId();
    if (cloudState.busy) { cloudState.queued = true; return cloudState.promise || Promise.resolve({ ok: false, busy: true }); }
    cloudState.busy = true;
    if (opts.manual) { cloudState.syncing = true; if (ui.screen === 'us') renderScreen(); }

    var summary = { ok: false, added: 0, logsPulled: 0, friendCodeUpdated: false };
    var p = CL.upsertProfile(cloudProfileArgs()).then(function (res) {
      if (res && res.profile && res.profile.friend_code) {
        if (state.me.friendCode !== res.profile.friend_code) summary.friendCodeUpdated = true;
        state.me.friendCode = res.profile.friend_code;
      }
      // 오프라인 때 못 보낸 초대 수락 재시도
      var pend = (state.cloud.pendingAccepts || []).slice();
      return pend.reduce(function (prev, uid) {
        return prev.then(function () {
          return CL.acceptInvite(state.me.userId, state.me.syncToken, uid).then(function () {
            state.cloud.pendingAccepts = (state.cloud.pendingAccepts || []).filter(function (x) { return x !== uid; });
          }, function () { /* 다음에 또 시도 */ });
        });
      }, Promise.resolve());
    }).then(function () {
      return CL.getLogs(state.me.userId, state.me.syncToken);
    }).then(function (res) {
      var remote = (res && res.logs) || [];
      var remoteMap = {};
      remote.forEach(function (r) { remoteMap[r.date_str] = r; });
      remote.forEach(function (r) {
        var local = state.logs[r.date_str];
        var rts = Date.parse(r.updated_at) || 0;
        if (!local || (local.savedAt || 0) < rts) {
          state.logs[r.date_str] = { mood: r.mood, note: r.note || '', savedAt: rts };
          summary.logsPulled++;
        }
      });
      var pushes = [];
      Object.keys(state.logs).forEach(function (ds) {
        var l = state.logs[ds];
        if (!l || !l.mood) return;
        var r = remoteMap[ds];
        if (!r || (l.savedAt || 0) > (Date.parse(r.updated_at) || 0)) {
          pushes.push(CL.saveLog(state.me.userId, state.me.syncToken, ds, l.mood, l.note || '', new Date(l.savedAt || Date.now()).toISOString()).catch(function () { /* 다음 동기화에 재시도 */ }));
        }
      });
      return Promise.all(pushes);
    }).then(function () {
      return CL.getFriends(state.me.userId, state.me.syncToken);
    }).then(function (res) {
      var list = (res && res.friends) || [];
      summary.added = mergeCloudFriends(list);
      state.cloud.lastSyncAt = Date.now();
      state.cloud.lastError = '';
      summary.ok = true;
    }).catch(function (err) {
      summary.error = (err && err.message) || 'error';
      state.cloud.lastError = summary.error;
    }).then(function () {
      cloudState.busy = false;
      cloudState.syncing = false;
      saveState();
      if (opts.manual) { if (ui.screen === 'us') renderScreen(); }
      else if (summary.ok && (summary.added || summary.friendCodeUpdated)) safeRenderAfterSync();
      if (cloudState.queued) { cloudState.queued = false; return cloudSync({}); }
      return summary;
    });
    cloudState.promise = p;
    return p;
  }

  function cloudSummaryToast(summary) {
    if (!summary || summary.ok === false) {
      if (summary && summary.offline) { toast('오프라인이라 지금은 맞출 수 없어요'); return; }
      toast('지금은 연결할 수 없어요 · 잠시 후 다시 시도해 주세요');
      return;
    }
    if (summary.added) toast('새 친구 ' + summary.added + '명을 불러왔어요');
    else toast('최신 상태로 맞췄어요');
  }

  function cloudPushLog(ds) {
    if (!state.me || !state.me.userId || !cloudReady() || navigator.onLine === false) return;
    var l = state.logs[ds];
    if (!l || !l.mood) return;
    CL.saveLog(state.me.userId, state.me.syncToken, ds, l.mood, l.note || '', new Date(l.savedAt || Date.now()).toISOString()).then(function () {
      state.cloud.lastSyncAt = Date.now();
      state.cloud.lastError = '';
      saveState();
    }, function (err) {
      state.cloud.lastError = (err && err.message) || 'error';
      saveState();
    });
  }

  function cloudDeleteLog(ds) {
    if (!state.me || !state.me.userId || !cloudReady() || navigator.onLine === false) return;
    CL.deleteLog(state.me.userId, state.me.syncToken, ds).catch(function () { /* 다음 동기화에 반영 */ });
  }

  function cloudRemoveFriend(uidStr) {
    if (!uidStr || !state.me || !state.me.userId || !cloudReady() || navigator.onLine === false) return;
    CL.removeFriend(state.me.userId, state.me.syncToken, uidStr).catch(function () { /* 다음 동기화에 반영 */ });
  }

  function cloudAcceptFlow(inv, uidStr) {
    ensureCloudId();
    CL.upsertProfile(cloudProfileArgs()).then(function (res) {
      if (res && res.profile && res.profile.friend_code) state.me.friendCode = res.profile.friend_code;
      return CL.acceptInvite(state.me.userId, state.me.syncToken, uidStr);
    }).then(function (res) {
      var inviter = res && res.inviter;
      if (inviter) {
        var nf = cloudFriendToLocal(Object.assign({ user_id: inviter.user_id, since: null }, inviter));
        var exists = state.friends.some(function (f) { return f.uid === inviter.user_id; });
        if (!exists) state.friends.push(nf);
        else state.friends = state.friends.map(function (f) { return f.uid === inviter.user_id ? nf : f; });
        saveState();
      }
      toast(inv.n + '님과 친구가 됐어요 · 서로의 어스에 나타나요');
      safeRenderAfterSync();
      return cloudSync({ afterAccept: true });
    }).catch(function () {
      // 오프라인 등: 로컬에 추가해 두고 온라인될 때 수락 재시도
      var already = state.friends.some(function (f) { return f.uid === uidStr; });
      if (!already) {
        state.friends.push({
          id: 'usv_' + uidStr, uid: uidStr, name: inv.n, ch: inv.c, color: inv.k, source: 'invite',
          pillar: inv.d, yearBranch: inv.y, zodiac: inv.y, mbti: inv.m || '', addedAt: Date.now()
        });
      }
      state.cloud.pendingAccepts = state.cloud.pendingAccepts || [];
      if (state.cloud.pendingAccepts.indexOf(uidStr) === -1) state.cloud.pendingAccepts.push(uidStr);
      saveState();
      toast(inv.n + '님을 추가했어요 · 연결되면 서로의 어스에 나타나요');
      safeRenderAfterSync();
    });
  }

  /* 코드 초대(?c=USV-####) 수락 — upsertProfile 후 acceptInvite(코드)로 양방향 연결 */
  function cloudAcceptCodeFlow(code) {
    ensureCloudId();
    CL.upsertProfile(cloudProfileArgs()).then(function (res) {
      if (res && res.profile && res.profile.friend_code) state.me.friendCode = res.profile.friend_code;
      return CL.acceptInvite(state.me.userId, state.me.syncToken, code);
    }).then(function (res) {
      var inviter = res && res.inviter;
      if (!inviter || !inviter.user_id) throw new Error('inviter_not_found');
      var nf = cloudFriendToLocal(inviter);
      var exists = state.friends.some(function (f) { return f.uid === inviter.user_id; });
      if (!exists) state.friends.push(nf);
      state.cloud.lastSyncAt = Date.now();
      state.cloud.lastError = '';
      saveState();
      render();
      toast(nf.name + '님과 친구가 됐어요 · 서로의 어스에 나타나요');
      cloudSync({});
    }).catch(function (err) {
      var msg = (err && err.message) || '';
      if (msg.indexOf('cannot_add_self') !== -1) { toast('내 코드는 추가할 수 없어요'); return; }
      if (msg.indexOf('inviter_not_found') !== -1) { toast('친구 코드를 다시 확인해 주세요'); return; }
      // 오프라인 등: 연결되면 다시 수락 재시도
      state.cloud.pendingAccepts = state.cloud.pendingAccepts || [];
      if (state.cloud.pendingAccepts.indexOf(code) === -1) state.cloud.pendingAccepts.push(code);
      saveState();
      toast('연결되면 친구로 이어져요 · 잠시 후 다시 시도해 주세요');
    });
  }

  /* ───────── 코드로 친구 추가 (USV-####) ─────────
   * usverse_accept_invite 가 친구 코드를 inviter_id 로 받아 양방향 친구를 만든다. */
  function addFriendByCode() {
    if (ui.friendBusy) return;
    var input = $('[data-field="friend.code"]');
    var raw = input ? input.value : ui.friendCodeInput;
    ui.friendCodeInput = raw || '';
    var code = normalizeFriendCode(raw);
    if (!code) {
      setFriendAddHint('친구 코드는 USV-1234 형식이에요', 'err');
      if (input && input.focus) { try { input.focus(); } catch (e) { /* ignore */ } }
      return;
    }
    if (input) input.value = code;
    ui.friendCodeInput = code;
    if (state.me.friendCode && code === state.me.friendCode) {
      setFriendAddHint('내 코드는 추가할 수 없어요', 'err');
      return;
    }
    var known = state.friends.filter(function (f) { return f.friendCode && f.friendCode === code; })[0];
    if (known) {
      setFriendAddHint('이미 친구 목록에 있어요', 'err');
      return;
    }
    if (!cloudReady() || navigator.onLine === false) {
      setFriendAddHint('연결되면 다시 시도해 주세요', 'err');
      return;
    }
    ui.friendBusy = true;
    setFriendAddHint('', '');
    refreshFriendAddUI();
    ensureCloudId();
    CL.upsertProfile(cloudProfileArgs()).then(function (res) {
      if (res && res.profile && res.profile.friend_code) state.me.friendCode = res.profile.friend_code;
      return CL.acceptInvite(state.me.userId, state.me.syncToken, code);
    }).then(function (res) {
      var inviter = res && res.inviter;
      if (!inviter || !inviter.user_id) throw new Error('inviter_not_found');
      var exists = state.friends.some(function (f) { return f.uid === inviter.user_id; });
      if (exists) {
        ui.friendBusy = false;
        setFriendAddHint('이미 친구 목록에 있어요', 'err');
        refreshFriendAddUI();
        return;
      }
      var nf = cloudFriendToLocal(inviter);
      state.friends.push(nf);
      state.cloud.lastSyncAt = Date.now();
      state.cloud.lastError = '';
      saveState();
      ui.friendBusy = false;
      ui.friendCodeInput = '';
      ui.friendHint = '';
      ui.friendHintKind = '';
      renderScreen();
      toast(nf.name + '님과 친구가 됐어요 · 서로의 어스에 나타나요');
      cloudSync({});
    }).catch(function (err) {
      ui.friendBusy = false;
      var msg = (err && err.message) || '';
      if (msg.indexOf('cannot_add_self') !== -1) setFriendAddHint('내 코드는 추가할 수 없어요', 'err');
      else if (msg.indexOf('inviter_not_found') !== -1) setFriendAddHint('친구 코드를 다시 확인해 주세요', 'err');
      else setFriendAddHint('연결되면 다시 시도해 주세요', 'err');
      refreshFriendAddUI();
    });
  }

  /* ───────── 문의 · 오류 제보 ───────── */
  function openFeedbackSheet() {
    ui.feedback = { category: 'bug', message: '', sending: false };
    var html = feedbackSheetHTML();
    if (ui.sheetOpen) updateSheet(html); else openSheet(html);
  }
  function feedbackSheetHTML() {
    var f = ui.feedback || { category: 'bug', message: '' };
    var cats = [['bug', '오류 제보'], ['idea', '아이디어'], ['other', '기타']];
    var chips = cats.map(function (c) {
      return '<button class="chip-btn ' + (f.category === c[0] ? 'on' : '') + '" data-action="feedback-cat" data-cat="' + c[0] + '">' + c[1] + '</button>';
    }).join('');
    return '<div class="sheet-handle"></div>' +
      '<div class="sheet-head"><h2>문의 · 오류 제보</h2><button class="icon-btn" data-action="sheet-close" aria-label="닫기">✕</button></div>' +
      '<p class="sheet-desc">불편한 점이나 아이디어를 보내 주세요. 확인 후 반영할게요.</p>' +
      '<div class="fb-cats">' + chips + '</div>' +
      '<textarea class="fb-textarea" data-field="feedback.message" maxlength="1000" rows="5" placeholder="어떤 점이 불편했는지 적어 주세요">' + esc(f.message || '') + '</textarea>' +
      '<div class="sheet-actions"><button class="ghost-btn" data-action="sheet-close">취소</button>' +
        '<button class="primary-btn" data-action="feedback-send"' + (f.sending ? ' disabled' : '') + '>' + (f.sending ? '보내는 중…' : '보내기') + '</button></div>' +
      '<p class="foot-note">보내는 내용: 선택한 종류 · 입력한 글 · 닉네임 · 앱 버전 · 기기 정보</p>';
  }
  function sendFeedback() {
    var f = ui.feedback;
    if (!f || f.sending) return;
    var msg = String(f.message || '').trim();
    if (!msg) { toast('내용을 입력해 주세요'); return; }
    if (!cloudReady() || navigator.onLine === false) { toast('오프라인이에요 · 연결되면 다시 보내 주세요'); return; }
    f.sending = true;
    updateSheet(feedbackSheetHTML());
    ensureCloudId();
    var payload = {
      message: msg, category: f.category || 'bug',
      userId: state.me ? state.me.userId : null, nickname: state.me ? state.me.name : null,
      appVersion: CL.APP_VERSION, userAgent: (navigator.userAgent || '').slice(0, 300)
    };
    CL.submitFeedback(payload).then(function () {
      ui.feedback = null;
      closeSheet();
      toast('접수했어요 · 확인 후 반영할게요');
    }, function () {
      if (ui.feedback) { ui.feedback.sending = false; updateSheet(feedbackSheetHTML()); }
      toast('보내지 못했어요 · 잠시 후 다시 시도해 주세요');
    });
  }

  /* ───────── 초대 ───────── */
  function appBaseUrl() {
    var base = (location.origin && location.origin !== 'null')
      ? (location.origin + location.pathname.replace(/index\.html$/, ''))
      : 'https://usverse.kr/';
    return base.replace(/\/?$/, '/');
  }
  function inviteUrl() {
    if (!state.me) return '';
    var me = ensureCloudId() || state.me;
    /* 친구 코드(USV-####)가 있으면 짧은 링크 https://usverse.kr/?c=USV-#### 로 초대한다 */
    if (me.friendCode && /^USV-[0-9]{4}$/.test(String(me.friendCode))) {
      return appBaseUrl() + '?c=' + encodeURIComponent(me.friendCode);
    }
    return appBaseUrl() + '?invite=' + S.encodeInvite(state.me) + (me.userId ? '&uid=' + encodeURIComponent(me.userId) : '');
  }
  function showInviteSheet(inv) {
    if (inv.code) {
      openSheet('<div class="sheet-handle"></div>' +
        '<div class="sheet-head"><h2>친구 코드 초대</h2><button class="icon-btn" data-action="invite-dismiss" aria-label="닫기">✕</button></div>' +
        '<div class="badge-center"><span class="pill-badge">사주 정보 비공개 연결</span></div>' +
        '<p class="sheet-desc" style="text-align:center;margin-top:10px">친구 코드 <b>' + esc(inv.code) + '</b>님과 친구가 될까요?<br>수락하면 서로의 어스에 자동으로 나타나요.</p>' +
        '<div class="sheet-actions"><button class="ghost-btn" data-action="invite-dismiss">나중에</button><button class="primary-btn" data-action="invite-accept">친구 추가</button></div>' +
        '<p class="foot-note">친구 추가를 누르면 서로의 어스에 자동으로 나타나요 · 클라우드 동기화</p>');
      return;
    }
    var online = !!inv.uid;
    openSheet('<div class="sheet-handle"></div>' +
      '<div class="sheet-head"><h2>' + esc(inv.n) + '님의 초대</h2><button class="icon-btn" data-action="invite-dismiss" aria-label="닫기">✕</button></div>' +
      '<div class="invite-preview"><div class="invite-char">' + charSVG(inv.c, 'happy', inv.k) + '</div></div>' +
      '<div class="badge-center"><span class="pill-badge">사주 정보 비공개 연결</span></div>' +
      '<p class="sheet-desc" style="text-align:center;margin-top:10px">사주 기운만 암호처럼 담겨 있어요.<br>생일·시간은 보이지 않아요.</p>' +
      '<div class="sheet-actions"><button class="ghost-btn" data-action="invite-dismiss">나중에</button><button class="primary-btn" data-action="invite-accept">친구 추가</button></div>' +
      '<p class="foot-note">' + (online ? '친구 추가를 누르면 서로의 어스에 자동으로 나타나요 · 클라우드 동기화' : '오프라인 초대 · 이 기기에만 저장돼요') + '</p>');
  }
  function acceptInvite() {
    var inv = ui.pendingInvite;
    if (!inv) return;
    if (inv.code) {
      var codeStr = inv.code;
      ui.pendingInvite = null;
      cleanInviteUrl();
      closeSheet();
      ui.screen = 'us'; ui.usTab = 'daily';
      state.settings.screen = 'us'; state.settings.usTab = 'daily';
      if (state.friends.some(function (f) { return f.friendCode === codeStr; })) {
        saveState();
        render();
        window.scrollTo(0, 0);
        toast('이미 친구 목록에 있어요');
        return;
      }
      saveState();
      render();
      window.scrollTo(0, 0);
      if (!cloudReady() || navigator.onLine === false) {
        state.cloud.pendingAccepts = state.cloud.pendingAccepts || [];
        if (state.cloud.pendingAccepts.indexOf(codeStr) === -1) state.cloud.pendingAccepts.push(codeStr);
        saveState();
        toast('연결되면 친구로 이어져요 · 잠시 후 다시 시도해 주세요');
        return;
      }
      cloudAcceptCodeFlow(codeStr);
      return;
    }
    var uidStr = inv.uid || '';
    ui.pendingInvite = null;
    cleanInviteUrl();
    closeSheet();
    ui.screen = 'us'; ui.usTab = 'daily';
    state.settings.screen = 'us'; state.settings.usTab = 'daily';

    if (!uidStr || !cloudReady() || navigator.onLine === false) {
      var exists = state.friends.some(function (f) {
        return f.source === 'invite' && f.name === inv.n && f.ch === inv.c && f.pillar === inv.d;
      });
      if (exists) toast('이미 추가된 친구예요');
      else {
        state.friends.push({
          id: uidStr ? ('usv_' + uidStr) : uid(), uid: uidStr || undefined, name: inv.n, ch: inv.c, color: inv.k, source: 'invite',
          pillar: inv.d, yearBranch: inv.y, zodiac: inv.y, mbti: inv.m || '', addedAt: Date.now()
        });
        toast(inv.n + '님을 친구로 추가했어요');
      }
      saveState();
      render();
      window.scrollTo(0, 0);
      return;
    }

    // 온라인: 내 프로필을 올린 뒤 양방향 친구 수락 RPC — 서로의 어스에 자동으로 나타난다
    render();
    window.scrollTo(0, 0);
    cloudAcceptFlow(inv, uidStr);
  }
  function dismissInvite() {
    ui.pendingInvite = null;
    cleanInviteUrl();
    closeSheet();
  }
  function cleanInviteUrl() {
    try {
      var u = new URL(location.href);
      u.searchParams.delete('invite');
      u.searchParams.delete('uid');
      u.searchParams.delete('c');
      history.replaceState(null, '', u.pathname + (u.search || '') + (u.hash || ''));
    } catch (e) { /* ignore */ }
  }
  function initInviteFromUrl() {
    try {
      var params = new URLSearchParams(location.search);
      var code = params.get('invite');
      var rawC = params.get('c');
      var uid = params.get('uid') || '';
      if (!code && !rawC && !uid) return;
      if (code) {
        var inv = S.decodeInvite(code);
        if (!inv) { cleanInviteUrl(); return; }
        inv.uid = uid;
        ui.pendingInvite = inv;
        return;
      }
      // 짧은 초대 링크 ?c=USV-#### — 공개 조회 RPC 없이 코드로 바로 양방향 친구 수락
      if (rawC) {
        var fc = normalizeFriendCode(rawC);
        if (!fc) { cleanInviteUrl(); return; }
        ui.pendingInvite = { code: fc };
        return;
      }
      // uid 만 있는 초대 링크: 공개 카드로 미리보기를 만든다
      if (cloudReady() && navigator.onLine !== false) {
        CL.getPublicCard(uid).then(function (card) {
          if (!card || !card.user_id) { cleanInviteUrl(); return; }
          ui.pendingInvite = {
            v: 1, n: String(card.nickname || '').slice(0, 20), c: /^[A-Z]$/.test(card.char_code || '') ? card.char_code : DEFAULT_CH,
            k: normalizeHex(card.color), d: typeof card.day_pillar_idx === 'number' ? card.day_pillar_idx : 0,
            y: typeof card.zodiac === 'number' ? card.zodiac : 0, m: M.isValid(card.mbti) ? card.mbti : '', uid: card.user_id
          };
          if (state.onboarded && state.me) showInviteSheet(ui.pendingInvite);
          else if (ui.onb) render();
        }, function () { /* 오프라인 등 */ });
      }
    } catch (e) { /* ignore */ }
  }

  /* ───────── 복사 ───────── */
  function copyText(txt) {
    return new Promise(function (resolve) {
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(txt).then(function () { resolve(true); }, function () { resolve(fallbackCopy(txt)); });
      } else {
        resolve(fallbackCopy(txt));
      }
    });
  }
  function fallbackCopy(txt) {
    try {
      var ta = document.createElement('textarea');
      ta.value = txt;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }

  /* ───────── 확인 시트 ───────── */
  function confirmSheet(title, desc, action, dataAttrs, dangerLabel) {
    var attrs = Object.keys(dataAttrs || {}).map(function (k) { return 'data-' + k + '="' + esc(dataAttrs[k]) + '"'; }).join(' ');
    openSheet('<div class="sheet-handle"></div>' +
      '<div class="sheet-head"><h2>' + esc(title) + '</h2><button class="icon-btn" data-action="sheet-close" aria-label="닫기">✕</button></div>' +
      '<p class="sheet-desc">' + esc(desc) + '</p>' +
      '<div class="sheet-actions"><button class="ghost-btn" data-action="sheet-close">취소</button><button class="danger-btn" data-action="' + action + '" ' + attrs + '>' + esc(dangerLabel || '지우기') + '</button></div>');
  }

  /* ───────── 렌더 ───────── */
  function renderScreen() {
    var view = $('#view');
    if (!state.me) { view.innerHTML = ''; return; }
    if (ui.screen === 'main') view.innerHTML = mainHTML();
    else if (ui.screen === 'us') view.innerHTML = usHTML();
    else if (ui.screen === 'log') view.innerHTML = logHTML();
    else view.innerHTML = settingsHTML();
  }

  function render() {
    applyTheme();
    renderTopbar();
    var onbEl = $('#onboarding');
    var needsOnb = !state.onboarded || !state.me || !state.me.birthDate;
    var promoFoot = $('#promo-foot');
    if (promoFoot) promoFoot.hidden = needsOnb;
    if (needsOnb) {
      if (!ui.onb) initOnb();
      $('#view').innerHTML = '';
      onbEl.hidden = false;
      onbEl.innerHTML = onboardingHTML();
      restoreStaticIcons();
      return;
    }
    onbEl.hidden = true;
    onbEl.innerHTML = '';
    applyCharacterIcon(state.me.ch, state.me.color);
    renderScreen();
    syncDrawer();
  }

  /* ───────── 액션 ───────── */
  function handleAction(action, el) {
    switch (action) {
      case 'open-drawer': openDrawer(); break;
      case 'close-drawer': closeDrawer(); break;
      case 'nav': {
        var s = el.dataset.screen;
        closeDrawer();
        if (s === 'log') { ui.logDraftMood = undefined; ui.logDraftNote = undefined; ui.logMonth = null; }
        if (s === 'us') { ui.usTab = 'daily'; state.settings.usTab = 'daily'; ui.friendHint = ''; ui.friendHintKind = ''; }
        if (s === 'settings') ui.settingsDraft = Object.assign({}, state.me);
        ui.screen = s;
        state.settings.screen = s;
        saveState();
        render();
        window.scrollTo(0, 0);
        break;
      }
      case 'toggle-theme': {
        state.settings.theme = state.settings.theme === 'dark' ? 'light' : 'dark';
        saveState();
        applyTheme();
        if (ui.screen === 'settings') renderScreen();
        syncDrawer();
        break;
      }
      case 'bell': openBellSheet(); break;
      case 'install-close': closeSheet(); break;
      case 'install-today':
        state.settings.installSnoozeUntil = Date.now() + 24 * 60 * 60 * 1000;
        saveState();
        closeSheet();
        toast('오늘은 다시 띄우지 않을게요');
        break;
      case 'install-never':
        state.settings.installNever = true;
        saveState();
        closeSheet();
        toast('다시 띄우지 않을게요');
        break;
      case 'install-cta':
      case 'install-accept': {
        var ip = deferredInstall;
        if (!ip) {
          /* 네이티브 설치 창이 없는 환경(인앱·iOS·PC 등): 주소를 복사하고 인라인 설치 안내를 펼친다 */
          copyText(appBaseUrl()).then(function (ok) {
            var sh = $('#sheet');
            var hintEl = sh ? sh.querySelector('[data-install-hint]') : null;
            if (hintEl) hintEl.hidden = false;
            toast(ok ? '주소를 복사했어요 · Chrome/Safari에서 열어 주세요' : '주소를 복사하지 못했어요 · 주소창 주소를 이용해 주세요');
          });
          break;
        }
        deferredInstall = null;
        try { ip.prompt(); } catch (e) { /* ignore */ }
        var choice = ip.userChoice;
        if (choice && choice.then) {
          choice.then(function (res) {
            if (res && res.outcome === 'accepted') { state.settings.installNever = true; saveState(); }
            else { state.settings.installSnoozeUntil = Date.now() + 24 * 60 * 60 * 1000; saveState(); }
          }).catch(function () { /* ignore */ });
        }
        closeSheet();
        break;
      }
      case 'bell-go-log': {
        closeSheet();
        ui.logDraftMood = undefined; ui.logDraftNote = undefined; ui.logMonth = null;
        ui.screen = 'log'; state.settings.screen = 'log'; saveState();
        render(); window.scrollTo(0, 0);
        break;
      }
      case 'time-clear': {
        var tt = el.dataset.target;
        if (tt === 'onb' && ui.onb) ui.onb.birthTime = '';
        else if (tt === 'settings' && ui.settingsDraft) ui.settingsDraft.birthTime = '';
        var ti = $('[data-field="' + tt + '.birthTime"]');
        if (ti) { ti.value = ''; ti.classList.remove('invalid'); }
        showTimeHint(tt, false);
        if (ti && ti.focus) { try { ti.focus(); } catch (e) { /* ignore */ } }
        break;
      }
      case 'toggle-ring':
        state.settings.ring = !state.settings.ring;
        saveState();
        renderScreen();
        break;
      case 'open-fortune': openFortuneSheet(); break;
      case 'sheet-close': closeSheet(); break;
      case 'us-tab':
        ui.usTab = el.dataset.tab;
        state.settings.usTab = ui.usTab;
        ui.multi = false; ui.selected = [];
        ui.friendHint = ''; ui.friendHintKind = '';
        saveState();
        renderScreen();
        break;
      case 'toggle-multi':
        ui.multi = !ui.multi; ui.selected = [];
        renderScreen();
        break;
      case 'compat-card': {
        var id = el.dataset.id;
        var f = state.friends.filter(function (x) { return x.id === id; })[0];
        if (!f) break;
        if (ui.multi) {
          var idx = ui.selected.indexOf(id);
          if (idx !== -1) ui.selected.splice(idx, 1);
          else if (ui.selected.length >= 5) { toast('최대 5명까지 선택할 수 있어요 (나 포함 6명)'); break; }
          else ui.selected.push(id);
          renderScreen();
        } else {
          var r = S.pairCompatibility(state.me, f, todayStr());
          openSheet(compatDetailHTML(r, f));
        }
        break;
      }
      case 'save-card': saveStoryCard(el); break;
      case 'share-card': shareStoryCard(el); break;
      case 'group-view': {
        var picked = state.friends.filter(function (x) { return ui.selected.indexOf(x.id) !== -1; });
        if (picked.length < 2) { toast('2명 이상 선택해 주세요'); break; }
        var grp = S.groupChemistry(state.me, picked, todayStr());
        openSheet(groupSheetHTML(grp));
        break;
      }
      case 'open-manual': openManualSheet(); break;
      case 'manual-ch':
        ui.manual.ch = el.dataset.ch;
        updateSheet(manualSheetHTML());
        break;
      case 'manual-color':
        ui.manual.color = normalizeHex(el.dataset.hex);
        updateSheet(manualSheetHTML());
        break;
      case 'manual-random':
        ui.manual.ch = randomChar();
        ui.manual.color = randomPalette();
        updateSheet(manualSheetHTML());
        break;
      case 'manual-save': saveManual(); break;
      case 'ask-delete-friend': {
        var df = state.friends.filter(function (x) { return x.id === el.dataset.id; })[0];
        if (!df) break;
        if (df.uid) confirmSheet(df.name + '님을 지울까요?', '친구 목록에서 지워지고, 서로의 목록에서도 사라져요.', 'delete-friend-yes', { id: df.id }, '지우기');
        else confirmSheet(df.name + '님을 지울까요?', '이 기기에서만 지워져요.', 'delete-friend-yes', { id: df.id }, '지우기');
        break;
      }
      case 'delete-friend-yes': {
        var gone = state.friends.filter(function (x) { return x.id === el.dataset.id; })[0];
        state.friends = state.friends.filter(function (x) { return x.id !== el.dataset.id; });
        ui.selected = ui.selected.filter(function (x) { return x !== el.dataset.id; });
        saveState();
        closeSheet();
        renderScreen();
        toast('삭제했어요');
        if (gone && gone.uid) cloudRemoveFriend(gone.uid);
        break;
      }
      case 'copy-invite':
        copyText(inviteUrl()).then(function (ok) {
          toast(ok ? '초대 링크를 복사했어요' : '복사하지 못했어요 — 길게 눌러 복사해 주세요');
        });
        break;
      case 'copy-friend-code':
        copyText(state.me.friendCode || '').then(function (ok) {
          toast(ok ? '친구 코드를 복사했어요' : '복사하지 못했어요');
        });
        break;
      case 'add-friend-code': addFriendByCode(); break;
      case 'cloud-refresh': {
        if (cloudState.syncing) break;
        cloudSync({ manual: true }).then(cloudSummaryToast);
        break;
      }
      case 'open-feedback': openFeedbackSheet(); break;
      case 'feedback-cat':
        if (ui.feedback) {
          ui.feedback.category = el.dataset.cat || 'bug';
          updateSheet(feedbackSheetHTML());
        }
        break;
      case 'feedback-send': sendFeedback(); break;
      case 'mbti-filter':
        ui.mbtiFilter = el.dataset.grade;
        renderScreen();
        break;
      case 'set-mbti':
        state.me.mbti = el.dataset.type;
        saveState();
        ui.settingsDraft = null;
        renderScreen();
        toast(state.me.mbti + ' 저장했어요');
        break;
      case 'mbti-detail': openMbtiDetail(el.dataset.type); break;
      case 'cal-prev': {
        var lm = ui.logMonth || { y: S.parseDateStr(todayStr()).y, m: S.parseDateStr(todayStr()).m };
        var pm = lm.m === 1 ? 12 : lm.m - 1;
        ui.logMonth = { y: lm.m === 1 ? lm.y - 1 : lm.y, m: pm };
        renderScreen();
        break;
      }
      case 'cal-next': {
        var ln = ui.logMonth || { y: S.parseDateStr(todayStr()).y, m: S.parseDateStr(todayStr()).m };
        var nm = ln.m === 12 ? 1 : ln.m + 1;
        ui.logMonth = { y: ln.m === 12 ? ln.y + 1 : ln.y, m: nm };
        renderScreen();
        break;
      }
      case 'pick-mood':
        ui.logDraftMood = el.dataset.mood;
        renderScreen();
        break;
      case 'save-log': saveLog(); break;
      case 'view-log': openLogView(el.dataset.date); break;
      case 'ask-delete-log':
        confirmSheet('이 기록을 지울까요?', S.dateLabel(el.dataset.date) + '의 기분과 한 줄이 사라져요.', 'delete-log-yes', { date: el.dataset.date }, '지우기');
        break;
      case 'delete-log-yes': {
        var dd = el.dataset.date;
        delete state.logs[dd];
        saveState();
        ui.logDraftMood = undefined; ui.logDraftNote = undefined;
        closeSheet();
        render();
        toast('삭제했어요');
        cloudDeleteLog(dd);
        break;
      }
      case 'ob-ch':
        ui.onb.ch = el.dataset.ch;
        refreshPicker($('#onboarding'), ui.onb, 'happy');
        break;
      case 'ob-color':
        ui.onb.color = normalizeHex(el.dataset.hex);
        refreshPicker($('#onboarding'), ui.onb, 'happy');
        break;
      case 'ob-random':
        ui.onb.ch = randomChar();
        ui.onb.color = randomPalette();
        refreshPicker($('#onboarding'), ui.onb, 'happy');
        break;
      case 'ob-start': startOnboarding(); break;
      case 'settings-ch':
        ui.settingsDraft.ch = el.dataset.ch;
        refreshPicker($('#view'), ui.settingsDraft, 'basic');
        break;
      case 'settings-color':
        ui.settingsDraft.color = normalizeHex(el.dataset.hex);
        refreshPicker($('#view'), ui.settingsDraft, 'basic');
        break;
      case 'settings-save': saveSettings(); break;
      case 'save-icon': {
        var ic = ui.settingsDraft || state.me;
        if (ic && downloadCharacterIcon(ic.ch, ic.color)) toast('아이콘 PNG를 저장했어요');
        else toast('아이콘을 만들지 못했어요');
        break;
      }
      case 'reset-ask':
        confirmSheet('모든 데이터를 지울까요?', '캐릭터·친구·기록이 모두 사라지고 처음 화면으로 돌아가요.', 'reset-yes', {}, '초기화');
        break;
      case 'reset-yes': {
        var theme = state.settings.theme;
        state = defaultState();
        state.settings.theme = theme;
        ui.screen = 'main';
        ui.usTab = 'daily';
        ui.settingsDraft = null;
        ui.multi = false; ui.selected = [];
        ui.logDraftMood = undefined; ui.logDraftNote = undefined; ui.logMonth = null;
        ui.onb = null;
        saveState();
        closeSheet();
        render();
        window.scrollTo(0, 0);
        toast('초기화했어요');
        break;
      }
      case 'invite-accept': acceptInvite(); break;
      case 'invite-dismiss': dismissInvite(); break;
      case 'noop': break;
      default: break;
    }
  }

  function shareCardLink() {
    var me = state.me || {};
    if (me.friendCode && /^USV-[0-9]{4}$/.test(String(me.friendCode))) {
      return appBaseUrl() + '?c=' + encodeURIComponent(me.friendCode);
    }
    return appBaseUrl();
  }

  function storyCardModel(el) {
    var SH = window.USVERSE_SHARE;
    if (!SH || !SH.models) return null;
    var kind = el.dataset.kind;
    var t = todayStr();
    var theme = (state.settings && state.settings.theme) || 'light';
    var model = null;
    if (kind === 'daily') {
      var f = state.friends.filter(function (x) { return x.id === el.dataset.id; })[0];
      if (f) model = SH.models.daily({ me: state.me, friend: f, result: S.pairCompatibility(state.me, f, t), dateStr: t, theme: theme });
    } else if (kind === 'mbti') {
      var target = el.dataset.target;
      var my = state.me && state.me.mbti;
      if (M.isValid(my) && M.isValid(target)) {
        var dp = S.dayPillar(t);
        model = SH.models.mbti({ me: state.me, myType: my, targetType: target, info: M.breakdown(my, target, t, dp), dateStr: t, theme: theme });
      }
    } else if (kind === 'group') {
      var ids = String(el.dataset.ids || '').split(',').filter(Boolean);
      var picked = state.friends.filter(function (x) { return ids.indexOf(x.id) !== -1; });
      if (picked.length >= 2) model = SH.models.group({ me: state.me, friends: picked, group: S.groupChemistry(state.me, picked, t), dateStr: t, theme: theme });
    }
    if (model) {
      /* 공유 문구 안에 링크를 직접 넣는다 — 안드로이드 X·카톡·스레드는 files 와 함께면 url 필드를 무시한다 */
      var link = shareCardLink();
      model.shareUrl = link;
      model.shareText = (model.shareText || '오늘 너랑 나 몇 점?') + '\n' + link;
    }
    return model;
  }

  function runStoryCard(el, action) {
    var SH = window.USVERSE_SHARE;
    if (!SH || !SH[action]) { toast('스토리 카드를 만들 수 없어요'); return; }
    if (!el || el.disabled) return;
    var model = storyCardModel(el);
    if (!model) { toast('결과를 찾지 못했어요'); return; }
    el.disabled = true;
    SH[action](model).then(function (mode) {
      if (action === 'save') {
        if (mode === 'saved') toast('카드를 저장했어요 (다운로드·갤러리에서 확인)');
      } else {
        if (mode === 'download') toast('공유를 지원하지 않아 다운로드로 저장했어요');
        /* share: 공유 창에서 처리 · cancelled: 조용히 무시 */
      }
    }, function () {
      toast('스토리 카드를 만들지 못했어요');
    }).then(function () {
      el.disabled = false;
    });
  }

  function saveStoryCard(el) { runStoryCard(el, 'save'); }
  function shareStoryCard(el) { runStoryCard(el, 'share'); }

  function saveManual() {
    var m = ui.manual;
    var name = (m.name || '').trim();
    if (!name) { toast('닉네임을 입력해 주세요'); return; }
    var f = { id: uid(), name: name, ch: m.ch || DEFAULT_CH, color: normalizeHex(m.color), source: 'manual', addedAt: Date.now() };
    if (m.birthDate && S.parseDateStr(m.birthDate)) {
      f.birthDate = m.birthDate;
      var zb = zodiacFromBirth(m.birthDate);
      if (zb) f.zodiac = zb.index;
    }
    if (M.isValid(m.mbti)) f.mbti = m.mbti;
    state.friends.push(f);
    saveState();
    ui.manual = null;
    closeSheet();
    if (ui.screen !== 'us') { ui.screen = 'us'; state.settings.screen = 'us'; }
    ui.usTab = 'daily'; state.settings.usTab = 'daily';
    ui.multi = false; ui.selected = [];
    saveState();
    render();
    toast(name + '님을 등록했어요');
  }

  /* ───────── 이벤트 ───────── */
  function onFieldInput(el, evtType) {
    var field = el.dataset && el.dataset.field;
    if (!field) return false;
    var val = el.value;
    if (field === 'onb.name') {
      ui.onb.name = val;
      var p = $('#ob-name-preview'); if (p) p.textContent = val || '이름 없음';
    } else if (field === 'onb.birthDate') ui.onb.birthDate = val;
    else if (field === 'onb.birthTime') {
      if (evtType === 'change') {
        var nbt = normalizeBirthTime(val);
        if (nbt === null) { el.classList.add('invalid'); showTimeHint('onb', true); return true; }
        ui.onb.birthTime = nbt; if (el.value !== nbt) el.value = nbt; el.classList.remove('invalid'); showTimeHint('onb', false);
      } else {
        var aft = autoFormatTime(val);
        ui.onb.birthTime = aft; if (el.value !== aft) el.value = aft; el.classList.remove('invalid'); showTimeHint('onb', false);
      }
    } else if (field === 'onb.mbti') ui.onb.mbti = val;
    else if (field === 'onb.color') {
      ui.onb.color = normalizeHex(val);
      refreshPicker($('#onboarding'), ui.onb, 'happy');
    } else if (field === 'settings.name') {
      ui.settingsDraft.name = val;
      var sp = $('[data-preview-name]'); if (sp) sp.textContent = val || '닉네임';
    } else if (field === 'settings.birthDate') ui.settingsDraft.birthDate = val;
    else if (field === 'settings.birthTime') {
      if (evtType === 'change') {
        var nbt2 = normalizeBirthTime(val);
        if (nbt2 === null) { el.classList.add('invalid'); showTimeHint('settings', true); return true; }
        ui.settingsDraft.birthTime = nbt2; if (el.value !== nbt2) el.value = nbt2; el.classList.remove('invalid'); showTimeHint('settings', false);
      } else {
        var aft2 = autoFormatTime(val);
        ui.settingsDraft.birthTime = aft2; if (el.value !== aft2) el.value = aft2; el.classList.remove('invalid'); showTimeHint('settings', false);
      }
    } else if (field === 'settings.mbti') ui.settingsDraft.mbti = val;
    else if (field === 'settings.color') {
      ui.settingsDraft.color = normalizeHex(val);
      refreshPicker($('#view'), ui.settingsDraft, 'basic');
    } else if (field === 'manual.name') ui.manual.name = val;
    else if (field === 'manual.birthDate') { ui.manual.birthDate = val; syncManualZodiac(); }
    else if (field === 'manual.mbti') ui.manual.mbti = val;
    else if (field === 'logNote') ui.logDraftNote = val;
    else if (field === 'friend.code') {
      ui.friendCodeInput = val;
      if (evtType === 'change') {
        var nfc = normalizeFriendCode(val);
        if (nfc) { el.value = nfc; ui.friendCodeInput = nfc; }
      } else if (ui.friendHintKind === 'err') {
        /* 다시 입력하기 시작하면 오류 표시를 지운다 */
        ui.friendHint = ''; ui.friendHintKind = '';
        el.classList.remove('invalid');
        var fh = $('[data-friend-add-hint]');
        if (fh) { fh.className = 'friend-add-hint'; fh.textContent = FRIEND_ADD_HINT; }
      }
    }
    else if (field === 'feedback.message') { if (ui.feedback) ui.feedback.message = val; }
    else return false;
    return true;
  }

  document.addEventListener('click', function (e) {
    if (e.target && (e.target.id === 'drawer-overlay')) { closeDrawer(); return; }
    if (e.target && (e.target.id === 'sheet-overlay')) { closeSheet(); return; }
    var el = e.target && e.target.closest ? e.target.closest('[data-action]') : null;
    if (!el) return;
    handleAction(el.dataset.action, el);
  });

  document.addEventListener('input', function (e) {
    if (e.target && e.target.dataset && e.target.dataset.field) onFieldInput(e.target, 'input');
  });
  document.addEventListener('change', function (e) {
    if (e.target && e.target.dataset && e.target.dataset.field) onFieldInput(e.target, 'change');
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (ui.sheetOpen) closeSheet();
      else if (ui.drawerOpen) closeDrawer();
    } else if (e.key === 'Enter' && e.target && e.target.dataset && e.target.dataset.field === 'friend.code') {
      e.preventDefault();
      addFriendByCode();
    }
  });

  /* ───────── 시작 ───────── */
  function init() {
    var seoIntro = document.getElementById('seo-intro');
    if (seoIntro) seoIntro.remove();
    captureIconOriginals();
    initInviteFromUrl();
    /* 어스에 들어오면 항상 매일 궁합(가운데 탭)을 기본으로 보여준다 */
    if (ui.screen === 'us') { ui.usTab = 'daily'; state.settings.usTab = 'daily'; }
    render();
    if (state.onboarded && state.me && ui.pendingInvite) showInviteSheet(ui.pendingInvite);
    else if (state.onboarded && state.me) setTimeout(maybeShowInstallPrompt, 650);
    registerSW();
    scheduleCloudSync();
  }

  function scheduleCloudSync() {
    if (!state.onboarded || !state.me || !cloudReady()) return;
    setTimeout(function () { cloudSync({}); }, 450);
    window.addEventListener('online', function () { cloudSync({}); });
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible' && Date.now() - (state.cloud.lastSyncAt || 0) > 60000) cloudSync({});
    });
  }

  function registerSW() {
    if (!('serviceWorker' in navigator)) return;
    if (!(location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) return;
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () { /* offline/PWA 미지원 환경 무시 */ });
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
