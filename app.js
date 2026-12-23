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
      settings: { theme: 'light', ring: true, screen: 'main', usTab: 'daily' }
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
    sheetOpen: false,
    drawerOpen: false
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
    if (kind === 'smile') return '<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="16" fill="#FFEFA3"/>' + dot(11.6, 14.8) + dot(20.4, 14.8) + '<path d="M12.2 19q3.8 3.3 7.6 0" ' + st + '/></svg>';
    if (kind === 'neutral') return '<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="16" fill="#C7E5FF"/>' + dot(11.6, 15) + dot(20.4, 15) + '<path d="M12.6 20h6.8" ' + st + '/></svg>';
    return '<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="16" fill="#DDD0FF"/><path d="M10.6 15.4q2.2 1.9 4.4 0" ' + st + '/><path d="M17 15.4q2.2 1.9 4.4 0" ' + st + '/><path d="M13.6 20q2.4 1.5 4.8 0" ' + st + '/></svg>';
  }

  /* ───────── 오비트 링 ───────── */
  function polar(cx, cy, r, deg) {
    var rad = (deg - 90) * Math.PI / 180;
    return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
  }
  function orbitRingSVG(score) {
    var cx = 150, cy = 150, r = 118;
    var cols = ['#FFA79B', '#F3D98B', '#A9CFF7', '#B7C5FA', '#D9C3F4'];
    var segs = [[6, 60], [68, 122], [130, 184], [192, 246], [254, 308]];
    function arc(a0, a1) {
      var p0 = polar(cx, cy, r, a0), p1 = polar(cx, cy, r, a1);
      return 'M' + p0.x.toFixed(1) + ' ' + p0.y.toFixed(1) + 'A' + r + ' ' + r + ' 0 0 1 ' + p1.x.toFixed(1) + ' ' + p1.y.toFixed(1);
    }
    var ka = 6 + (Math.max(0, Math.min(100, score)) / 100) * 302;
    var kp = polar(cx, cy, r, ka);
    return '<svg class="orbit-svg" viewBox="0 0 300 300" aria-hidden="true">' +
      segs.map(function (s, i) { return '<path d="' + arc(s[0], s[1]) + '" fill="none" stroke="' + cols[i] + '" stroke-width="13" stroke-linecap="round"/>'; }).join('') +
      '<circle cx="' + kp.x.toFixed(1) + '" cy="' + kp.y.toFixed(1) + '" r="9.5" fill="var(--bg)" stroke="var(--ink)" stroke-width="2"/>' +
      '</svg>';
  }
  function activeBadgeOf(mood) {
    if (mood === 'happy') return 'happy';
    if (mood === 'ok') return 'ok';
    if (mood === 'basic') return 'basic';
    return 'gloomy';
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
  function openSheet(html) {
    var sheet = $('#sheet'), ov = $('#sheet-overlay');
    sheet.innerHTML = html;
    sheet.hidden = false;
    ov.hidden = false;
    document.body.classList.add('lock');
    ui.sheetOpen = true;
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
    var logged = !!state.logs[todayStr()];
    $('#topbar').innerHTML =
      '<button class="icon-btn" data-action="open-drawer" aria-label="메뉴">' +
        '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>' +
      '</button>' +
      '<span class="brand">usverse</span>' +
      '<button class="icon-btn bell-btn" data-action="bell" aria-label="오늘 기록 알림">' +
        '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 16.5V11a6 6 0 1 1 12 0v5.5l1.6 1.9H4.4z"/><path d="M10 20.3a2.1 2.1 0 0 0 4 0"/></svg>' +
        (logged ? '' : '<span class="bell-dot"></span>') +
      '</button>';
  }

  /* ───────── 메인 ───────── */
  function ticksSVG() {
    return '<svg class="wd-ticks" viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 11L5.5 5M7 11L9.5 5.5M11 10.5L12.5 7.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>';
  }
  function weekStripHTML(t) {
    var p = S.parseDateStr(t);
    var dow = p.date.getDay();
    var sun = new Date(p.y, p.m - 1, p.d - dow);
    var h = '';
    for (var i = 0; i < 7; i++) {
      var d = new Date(sun.getFullYear(), sun.getMonth(), sun.getDate() + i);
      var ds = S.dateStrFromDate(d);
      var isToday = ds === t;
      var log = state.logs[ds];
      h += '<div class="wd-col ' + (isToday ? 'is-today' : '') + '">' +
        '<span class="wd-label">' + S.WEEKDAYS[i] + '</span>' +
        '<span class="wd-num">' + d.getDate() + (isToday ? ticksSVG() : '') + '</span>' +
        (log ? '<span class="wd-stamp">' + charSVG(state.me.ch, log.mood, state.me.color) + '</span>'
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
    var ab = activeBadgeOf(mood);
    var badges = ring
      ? '<div class="orbit-badge badge-top ' + (ab === 'happy' ? 'is-active' : '') + '">' + faceSVG('happy') + '</div>' +
        '<div class="orbit-badge badge-left ' + (ab === 'ok' ? 'is-active' : '') + '">' + faceSVG('smile') + '</div>' +
        '<div class="orbit-badge badge-right ' + (ab === 'basic' ? 'is-active' : '') + '">' + faceSVG('neutral') + '</div>' +
        '<div class="orbit-badge badge-bottom ' + (ab === 'gloomy' ? 'is-active' : '') + '">' + faceSVG('sleepy') + '</div>'
      : '';
    return '<div class="date-head">' + S.dateLabel(t) + '</div>' +
      '<div class="week-strip">' + weekStripHTML(t) + '</div>' +
      '<div class="hero ' + (ring ? 'ring-on' : '') + '" style="--hero-color:' + normalizeHex(me.color) + '">' +
        '<button class="ring-toggle" data-action="toggle-ring" aria-label="오비트 링 전환">' + (ring ? '◎ 링' : '○ 링') + '</button>' +
        (ring ? '<div class="orbit">' + orbitRingSVG(f.score) + badges + '</div>' : '') +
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

  /* ───────── 어스 ───────── */
  function usHTML() {
    var tabs = [['daily', '매일 궁합'], ['friends', '친구 관리'], ['mbti', 'MBTI 궁합']];
    var body = ui.usTab === 'daily' ? usDailyHTML() : ui.usTab === 'friends' ? usFriendsHTML() : usMbtiHTML();
    return '<h1 class="page-title">어스</h1>' +
      '<p class="page-sub">오늘 우리 사이</p>' +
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
          : '<div class="foot-note">함께 볼 친구를 2~5명 골라줘 (나 포함 최대 6명)</div>') + '</div>'
      : '';
    return '<div class="sec-head">' +
        '<h2>오늘의 궁합 <span class="sub">' + S.shortDateLabel(t) + '</span></h2>' +
        '<button class="chip-btn ' + (ui.multi ? 'on' : '') + '" data-action="toggle-multi">' + (ui.multi ? '모임 끄기' : '2~6인 모임 케미') + '</button>' +
      '</div>' +
      (ui.multi ? '<p class="foot-note" style="margin:-4px 0 10px;text-align:left">같이 볼 친구를 2~5명 골라줘.</p>' : '') +
      cards + bar;
  }

  function usFriendsHTML() {
    var url = inviteUrl();
    var list = state.friends;
    var listHTML = list.length ? list.map(function (f) {
      var meta = [f.source === 'invite' ? '초대 연결' : '직접 등록'];
      if (f.mbti) meta.push(f.mbti);
      if (f.birthDate) meta.push('사주');
      else if (typeof f.pillar === 'number') meta.push('사주');
      else if (typeof f.zodiac === 'number') meta.push(S.ZODIAC[f.zodiac] + '띠');
      return '<div class="friend-row">' +
        '<span class="mini-char">' + charSVG(f.ch, 'basic', f.color) + '</span>' +
        '<span class="fr-info"><span class="fr-name">' + esc(f.name) + ' <i class="tag ' + (f.source === 'invite' ? 'invite' : '') + '">' + (f.source === 'invite' ? '친구' : '직접 등록') + '</i></span><span class="fr-sub">' + esc(meta.join(' · ')) + '</span></span>' +
        '<button class="fr-del" data-action="ask-delete-friend" data-id="' + esc(f.id) + '" aria-label="지우기">' +
          '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>' +
        '</button></div>';
    }).join('') : '<p class="desc">아직 등록한 친구가 없어요.</p>';
    return '<div class="card">' +
        '<h3>초대 링크로 친구 맺기 <span class="tag">사주 정보 비공개 연결</span></h3>' +
        '<p class="desc">링크를 보내면 서로의 생일·시간은 보이지 않고, 사주 기운만 비공개로 연결돼요.</p>' +
        '<div class="invite-link-box"><code>' + esc(url) + '</code><button class="copy-btn" data-action="copy-invite">복사</button></div>' +
        '<p class="foot-note" style="text-align:left;margin-top:6px">MVP · 이 기기에만 저장돼요(서버 없음). 다른 기기와 자동 동기화되지 않아요.</p>' +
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
        '<h3>내 MBTI를 고르면 16유형 궁합이 매일 갱신돼요</h3>' +
        '<p class="desc">아무것도 안 해도 날마다 점수가 새로 바뀌어요.</p>' +
        '<div class="pick-grid">' + M.TYPES.map(function (tp) {
          return '<button class="mbti-chip" data-action="set-mbti" data-type="' + tp + '">' + tp + '</button>';
        }).join('') + '</div></div>';
    }
    var rank = M.dailyRank(my, t);
    var filtered = rank.filter(function (x) { return ui.mbtiFilter === '전체' || x.grade === ui.mbtiFilter; });
    var rows = filtered.map(function (x) {
      return '<button class="mbti-row ' + (x.score === rank[0].score ? 'top1' : '') + '" data-action="mbti-detail" data-type="' + x.type + '">' +
        '<span class="mbti-type">' + x.type + '</span>' +
        '<span class="mbti-info"><span class="mbti-name">' + x.name + '</span><span class="mbti-line">' + x.line + '</span></span>' +
        '<span class="mbti-score"><b>' + x.score + '</b><small>' + x.verdict + '</small></span>' +
      '</button>';
    }).join('');
    var pills = ['전체', '최고', '보통', '주의'].map(function (p) {
      return '<button class="' + (ui.mbtiFilter === p ? 'on' : '') + '" data-action="mbti-filter" data-grade="' + p + '">' + p + '</button>';
    }).join('');
    return '<div class="sec-head">' +
        '<h2>오늘의 MBTI 궁합 <span class="sub">' + S.shortDateLabel(t) + '</span></h2>' +
        '<span class="pill-badge">나 ' + my + '</span>' +
      '</div>' +
      '<p class="foot-note" style="margin:-4px 0 12px;text-align:left">매일 자동 갱신 · 아무것도 안 해도 돼요</p>' +
      '<div class="filter-pills">' + pills + '</div>' +
      (rows || '<div class="empty-box"><p>이 등급은 오늘 없어요.</p></div>') +
      '<div class="foot-note">MBTI는 재미로 보는 참고용 · 같은 날은 항상 같은 결과</div>';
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
    var s = M.score(my, target, todayStr());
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
      '<div class="chip-row"><span class="chip">' + target + ' · ' + M.NAMES[target] + '</span><span class="chip">' + M.line(my, target) + '</span></div>' +
      '<div class="kv-list">' + dims.map(function (d) { return '<div class="kv"><span>' + d[0] + '</span><b>' + d[1] + '</b></div>'; }).join('') + '</div>' +
      '<p class="foot-note">매일 자동 갱신 · 재미로 보는 참고용</p>');
  }

  /* ───────── 직접 등록 ───────── */
  function openManualSheet() {
    ui.manual = { name: '', ch: randomChar(), color: randomPalette(), birthDate: '', zodiac: '', mbti: '' };
    var html = manualSheetHTML();
    if (ui.sheetOpen) updateSheet(html); else openSheet(html);
  }
  function manualSheetHTML() {
    var m = ui.manual;
    var chBtns = CHARS.map(function (c) {
      return '<button class="ch-btn ' + (m.ch === c ? 'on' : '') + '" data-action="manual-ch" data-ch="' + c + '">' + c + '</button>';
    }).join('');
    var swBtns = PALETTE.map(function (c) {
      return '<button class="sw ' + (String(m.color).toUpperCase() === c.hex ? 'on' : '') + '" data-action="manual-color" data-hex="' + c.hex + '" style="background:' + c.hex + '" aria-label="' + c.name + '" title="' + c.name + '"></button>';
    }).join('');
    var zOpts = '<option value="">모름</option>' + S.ZODIAC.map(function (z, i) {
      return '<option value="' + i + '" ' + (String(m.zodiac) === String(i) ? 'selected' : '') + '>' + z + '띠</option>';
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
      '<div class="form-row"><label>생년월일 (선택)</label><input class="text-input" type="date" data-field="manual.birthDate" value="' + (m.birthDate || '') + '" min="1920-01-01" max="2026-12-31"></div>' +
      '<div class="form-grid-2">' +
        '<div class="form-row"><label>띠 (선택)</label><select class="select-input" data-field="manual.zodiac">' + zOpts + '</select></div>' +
        '<div class="form-row"><label>MBTI (선택)</label><select class="select-input" data-field="manual.mbti">' + mOpts + '</select></div>' +
      '</div>' +
      '<button class="primary-btn" data-action="manual-save">저장</button>' +
      '<p class="foot-note">혼자만 보기 · 이 기기에만 저장 · 언제든 지울 수 있어요</p>';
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
      cells += '<button class="cal-cell ' + (log ? 'has-log' : '') + ' ' + (isToday ? 'is-today' : '') + '" ' + (log ? 'data-action="view-log" ' : '') + 'data-date="' + ds + '" ' + (log ? '' : 'tabindex="-1"') + '>' +
        '<span class="cal-num">' + d + '</span>' +
        (log ? '<span class="cal-char">' + charSVG(state.me.ch, log.mood, state.me.color) + '</span>' : '') +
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
    if (!mood) { toast('오늘 기분을 먼저 골라줘'); return; }
    var note = (ui.logDraftNote !== undefined ? ui.logDraftNote : (tlog ? tlog.note : '') || '').trim().slice(0, 60);
    state.logs[t] = { mood: mood, note: note, savedAt: Date.now() };
    saveState();
    ui.logDraftMood = undefined;
    ui.logDraftNote = undefined;
    render();
    toast('오늘 기록 완료!');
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
        '<div class="form-grid-2">' +
          '<div class="form-row"><label>생년월일 <span class="req">*</span></label><input class="text-input" type="date" data-field="settings.birthDate" value="' + (d.birthDate || '') + '" min="1920-01-01" max="2026-12-31"></div>' +
          '<div class="form-row"><label>태어난 시간 (선택)</label><input class="text-input" type="time" data-field="settings.birthTime" value="' + (d.birthTime || '') + '"></div>' +
        '</div>' +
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
        '<h3>내 비공개 초대 링크</h3>' +
        '<p class="desc">친구에게 보내면 서로의 사주 정보 없이 비공개로 연결돼요.</p>' +
        '<div class="invite-link-box"><code>' + esc(inviteUrl()) + '</code><button class="copy-btn" data-action="copy-invite">복사</button></div>' +
      '</div>' +
      '<div class="card"><div class="setting-row"><span class="sr-label">' + moon + ' 다크 모드</span><button class="switch" data-action="toggle-theme" role="switch" aria-checked="' + (state.settings.theme === 'dark') + '" aria-label="다크 모드"><span class="switch-knob"></span></button></div></div>' +
      '<div class="card"><h3>데이터</h3><p class="desc">캐릭터·친구·기록이 이 기기에서 모두 지워져요.</p><button class="ghost-btn" data-action="reset-ask" style="margin-top:10px">모든 데이터 초기화</button></div>' +
      '<p class="foot-note">usverse · 재미로 보는 참고용 궁합</p>';
  }

  function saveSettings() {
    var d = ui.settingsDraft;
    var name = (d.name || '').trim();
    if (!name) { toast('닉네임을 넣어줘'); return; }
    if (!S.parseDateStr(d.birthDate)) { toast('생년월일을 넣어줘'); return; }
    state.me = {
      name: name,
      ch: d.ch || DEFAULT_CH,
      color: normalizeHex(d.color),
      birthDate: d.birthDate,
      birthTime: d.birthTime || '',
      mbti: M.isValid(d.mbti) ? d.mbti : ''
    };
    saveState();
    ui.settingsDraft = Object.assign({}, state.me);
    render();
    toast('저장했어!');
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
      '<div class="form-sec"><h3>태어난 시간 <em>선택</em></h3><input class="text-input" type="time" data-field="onb.birthTime" value="' + (o.birthTime || '') + '"></div>' +
      '<div class="form-sec"><h3>MBTI <em>선택</em></h3><select class="select-input" data-field="onb.mbti">' + mbtiOpts + '</select></div>' +
      '<button class="primary-btn" data-action="ob-start">시작하기</button>' +
      '<p class="foot-note">모든 정보는 이 기기에만 저장돼요 · 언제든 설정에서 바꿀 수 있어요</p>' +
      '</div>';
  }
  function startOnboarding() {
    var o = ui.onb;
    var name = (o.name || '').trim();
    if (!name) { toast('닉네임을 넣어줘'); focusField('onb.name'); return; }
    if (!S.parseDateStr(o.birthDate)) { toast('생년월일을 넣어줘'); focusField('onb.birthDate'); return; }
    state.me = {
      name: name,
      ch: o.ch || DEFAULT_CH,
      color: normalizeHex(o.color),
      birthDate: o.birthDate,
      birthTime: o.birthTime || '',
      mbti: M.isValid(o.mbti) ? o.mbti : ''
    };
    state.onboarded = true;
    state.settings.screen = 'main';
    ui.screen = 'main';
    saveState();
    ui.onb = null;
    render();
    toast(name + '님, 어서 와!');
    if (ui.pendingInvite) showInviteSheet(ui.pendingInvite);
  }
  function focusField(field) {
    var el = $('[data-field="' + field + '"]');
    if (el && el.focus) { try { el.focus(); } catch (e) { /* ignore */ } }
  }

  /* ───────── 초대 ───────── */
  function inviteUrl() {
    if (!state.me) return '';
    var base = (location.origin && location.origin !== 'null')
      ? (location.origin + location.pathname.replace(/index\.html$/, ''))
      : 'https://jiguland.github.io/usverse/';
    base = base.replace(/\/?$/, '/');
    return base + '?invite=' + S.encodeInvite(state.me);
  }
  function showInviteSheet(inv) {
    openSheet('<div class="sheet-handle"></div>' +
      '<div class="sheet-head"><h2>' + esc(inv.n) + '님의 초대</h2><button class="icon-btn" data-action="invite-dismiss" aria-label="닫기">✕</button></div>' +
      '<div class="invite-preview"><div class="invite-char">' + charSVG(inv.c, 'happy', inv.k) + '</div></div>' +
      '<div class="badge-center"><span class="pill-badge">사주 정보 비공개 연결</span></div>' +
      '<p class="sheet-desc" style="text-align:center;margin-top:10px">사주 기운만 암호처럼 담겨 있어요.<br>생일·시간은 보이지 않아요.</p>' +
      '<div class="sheet-actions"><button class="ghost-btn" data-action="invite-dismiss">나중에</button><button class="primary-btn" data-action="invite-accept">친구 추가</button></div>' +
      '<p class="foot-note">MVP · 이 기기에만 저장돼요. 다른 기기와 자동 동기화되지 않아요.</p>');
  }
  function acceptInvite() {
    var inv = ui.pendingInvite;
    if (!inv) return;
    var exists = state.friends.some(function (f) {
      return f.source === 'invite' && f.name === inv.n && f.ch === inv.c && f.pillar === inv.d;
    });
    if (exists) {
      toast('이미 추가된 친구야');
    } else {
      state.friends.push({
        id: uid(), name: inv.n, ch: inv.c, color: inv.k, source: 'invite',
        pillar: inv.d, yearBranch: inv.y, mbti: inv.m || '', addedAt: Date.now()
      });
      saveState();
      toast(inv.n + '님 친구 추가 완료!');
    }
    ui.pendingInvite = null;
    cleanInviteUrl();
    closeSheet();
    ui.screen = 'us'; ui.usTab = 'daily';
    state.settings.screen = 'us'; state.settings.usTab = 'daily';
    saveState();
    render();
    window.scrollTo(0, 0);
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
      history.replaceState(null, '', u.pathname + (u.search || '') + (u.hash || ''));
    } catch (e) { /* ignore */ }
  }
  function initInviteFromUrl() {
    try {
      var params = new URLSearchParams(location.search);
      var code = params.get('invite');
      if (!code) return;
      var inv = S.decodeInvite(code);
      if (!inv) { cleanInviteUrl(); return; }
      ui.pendingInvite = inv;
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
      case 'bell': {
        if (!state.logs[todayStr()]) {
          ui.logDraftMood = undefined; ui.logDraftNote = undefined; ui.logMonth = null;
          ui.screen = 'log'; state.settings.screen = 'log'; saveState();
          render(); window.scrollTo(0, 0);
          toast('오늘 기분을 남겨봐');
        } else {
          toast('오늘 기록 완료!');
        }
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
          else if (ui.selected.length >= 5) { toast('최대 5명까지 고를 수 있어 (나 포함 6명)'); break; }
          else ui.selected.push(id);
          renderScreen();
        } else {
          var r = S.pairCompatibility(state.me, f, todayStr());
          openSheet(compatDetailHTML(r, f));
        }
        break;
      }
      case 'group-view': {
        var picked = state.friends.filter(function (x) { return ui.selected.indexOf(x.id) !== -1; });
        if (picked.length < 2) { toast('2명 이상 골라줘'); break; }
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
        confirmSheet(df.name + '님을 지울까요?', '이 기기에서만 지워져요.', 'delete-friend-yes', { id: df.id }, '지우기');
        break;
      }
      case 'delete-friend-yes': {
        state.friends = state.friends.filter(function (x) { return x.id !== el.dataset.id; });
        ui.selected = ui.selected.filter(function (x) { return x !== el.dataset.id; });
        saveState();
        closeSheet();
        renderScreen();
        toast('지웠어');
        break;
      }
      case 'copy-invite':
        copyText(inviteUrl()).then(function (ok) {
          toast(ok ? '초대 링크 복사!' : '복사 실패 — 길게 눌러 복사해줘');
        });
        break;
      case 'mbti-filter':
        ui.mbtiFilter = el.dataset.grade;
        renderScreen();
        break;
      case 'set-mbti':
        state.me.mbti = el.dataset.type;
        saveState();
        ui.settingsDraft = null;
        renderScreen();
        toast(state.me.mbti + ' 저장!');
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
        toast('지웠어');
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
        if (ic && downloadCharacterIcon(ic.ch, ic.color)) toast('아이콘 PNG 저장!');
        else toast('아이콘을 만들 수 없어');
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
        toast('초기화 완료');
        break;
      }
      case 'invite-accept': acceptInvite(); break;
      case 'invite-dismiss': dismissInvite(); break;
      case 'noop': break;
      default: break;
    }
  }

  function saveManual() {
    var m = ui.manual;
    var name = (m.name || '').trim();
    if (!name) { toast('닉네임을 넣어줘'); return; }
    var f = { id: uid(), name: name, ch: m.ch || DEFAULT_CH, color: normalizeHex(m.color), source: 'manual', addedAt: Date.now() };
    if (m.birthDate && S.parseDateStr(m.birthDate)) f.birthDate = m.birthDate;
    else if (m.zodiac !== '' && m.zodiac != null) f.zodiac = Number(m.zodiac);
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
    toast(name + ' 등록 완료!');
  }

  /* ───────── 이벤트 ───────── */
  function onFieldInput(el) {
    var field = el.dataset && el.dataset.field;
    if (!field) return false;
    var val = el.value;
    if (field === 'onb.name') {
      ui.onb.name = val;
      var p = $('#ob-name-preview'); if (p) p.textContent = val || '이름 없음';
    } else if (field === 'onb.birthDate') ui.onb.birthDate = val;
    else if (field === 'onb.birthTime') ui.onb.birthTime = val;
    else if (field === 'onb.mbti') ui.onb.mbti = val;
    else if (field === 'onb.color') {
      ui.onb.color = normalizeHex(val);
      refreshPicker($('#onboarding'), ui.onb, 'happy');
    } else if (field === 'settings.name') {
      ui.settingsDraft.name = val;
      var sp = $('[data-preview-name]'); if (sp) sp.textContent = val || '닉네임';
    } else if (field === 'settings.birthDate') ui.settingsDraft.birthDate = val;
    else if (field === 'settings.birthTime') ui.settingsDraft.birthTime = val;
    else if (field === 'settings.mbti') ui.settingsDraft.mbti = val;
    else if (field === 'settings.color') {
      ui.settingsDraft.color = normalizeHex(val);
      refreshPicker($('#view'), ui.settingsDraft, 'basic');
    } else if (field === 'manual.name') ui.manual.name = val;
    else if (field === 'manual.birthDate') ui.manual.birthDate = val;
    else if (field === 'manual.zodiac') ui.manual.zodiac = val;
    else if (field === 'manual.mbti') ui.manual.mbti = val;
    else if (field === 'logNote') ui.logDraftNote = val;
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
    if (e.target && e.target.dataset && e.target.dataset.field) onFieldInput(e.target);
  });
  document.addEventListener('change', function (e) {
    if (e.target && e.target.dataset && e.target.dataset.field) onFieldInput(e.target);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (ui.sheetOpen) closeSheet();
      else if (ui.drawerOpen) closeDrawer();
    }
  });

  /* ───────── 시작 ───────── */
  function init() {
    captureIconOriginals();
    initInviteFromUrl();
    render();
    if (state.onboarded && state.me && ui.pendingInvite) showInviteSheet(ui.pendingInvite);
    registerSW();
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
