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

  var THEMES = {
    light: {
      dark: false,
      bg: '#FFFDF9', bgSoft: '#FAF6F0', surface: '#FFFFFF',
      ink: '#2A2724', inkSoft: '#5E574F', muted: '#9C958C',
      line: '#E8E1D7', accent: '#3E6BE8', accentSoft: '#E4EBFF',
      peach: '#FBE5DC', good: '#4FA978',
      charOutline: '#222222', charMouth: '#FFFFFF', charEye: '#222222'
    },
    dark: {
      dark: true,
      bg: '#1B1B20', bgSoft: '#17171B', surface: '#25252D',
      ink: '#F2EFEA', inkSoft: '#CFC9C1', muted: '#96908A',
      line: '#363640', accent: '#8AA4FF', accentSoft: '#2B3557',
      peach: '#3A3538', good: '#7ACB9B',
      charOutline: '#F2EFEA', charMouth: '#FFFFFF', charEye: '#222222'
    }
  };

  function themeOf(v) { return v === 'dark' ? THEMES.dark : THEMES.light; }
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

  function drawSpacedText(ctx, text, cx, y, spacing) {
    var chars = String(text || '').split('');
    var widths = chars.map(function (c) { return ctx.measureText(c).width; });
    var total = widths.reduce(function (a, b) { return a + b; }, 0) + spacing * Math.max(0, chars.length - 1);
    var x = cx - total / 2;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    for (var i = 0; i < chars.length; i++) {
      ctx.fillText(chars[i], x, y);
      x += widths[i] + spacing;
    }
  }

  function fitFont(ctx, text, maxW, startFs, minFs, weight, family) {
    var fs = startFs;
    while (fs > minFs) {
      ctx.font = weight + ' ' + fs + 'px ' + family;
      if (ctx.measureText(text).width <= maxW) break;
      fs -= 2;
    }
    ctx.font = weight + ' ' + fs + 'px ' + family;
    return fs;
  }

  function drawSparkle(ctx, x, y, r, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.quadraticCurveTo(x + r * 0.18, y - r * 0.18, x + r, y);
    ctx.quadraticCurveTo(x + r * 0.18, y + r * 0.18, x, y + r);
    ctx.quadraticCurveTo(x - r * 0.18, y + r * 0.18, x - r, y);
    ctx.quadraticCurveTo(x - r * 0.18, y - r * 0.18, x, y - r);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawBackdrop(ctx, th) {
    ctx.fillStyle = th.bg;
    ctx.fillRect(0, 0, W, H);

    var g1 = ctx.createRadialGradient(900, 310, 0, 900, 310, 760);
    g1.addColorStop(0, hexToRgba(th.accent, th.dark ? 0.13 : 0.075));
    g1.addColorStop(1, hexToRgba(th.accent, 0));
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, W, H);

    var g2 = ctx.createRadialGradient(150, 1600, 0, 150, 1600, 620);
    g2.addColorStop(0, hexToRgba(th.peach, th.dark ? 0.32 : 0.50));
    g2.addColorStop(1, hexToRgba(th.peach, 0));
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, W, H);

    drawSparkle(ctx, 118, 118, 13, hexToRgba(th.accent, 0.55));
    drawSparkle(ctx, 958, 212, 9, hexToRgba(th.ink, 0.22));
    drawSparkle(ctx, 128, 884, 8, hexToRgba(th.ink, 0.18));
    drawSparkle(ctx, 958, 1518, 11, hexToRgba(th.accent, 0.38));
  }

  function dateLabelOf(dateStr) {
    var S = root.USVERSE_SAJU;
    if (S && typeof S.dateLabel === 'function') {
      var s = S.dateLabel(dateStr);
      if (s) return s;
    }
    var m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String(dateStr || ''));
    return m ? (+m[2]) + '월 ' + (+m[3]) + '일' : '';
  }

  function drawHeader(ctx, model, th) {
    ctx.fillStyle = th.ink;
    ctx.font = '400 68px ' + FONT_DISPLAY;
    drawSpacedText(ctx, 'usverse', W / 2, 146, 11);

    ctx.fillStyle = th.muted;
    ctx.font = '500 30px ' + FONT_BODY;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(dateLabelOf(model.dateStr), W / 2, 210);

    var label = String(model.label || '오늘의 궁합');
    ctx.font = '600 28px ' + FONT_BODY;
    var tw = ctx.measureText(label).width;
    var dot = 9, gap = 12;
    var pillW = tw + dot + gap + 76;
    var pillH = 60, pillY = 240;
    roundRect(ctx, W / 2 - pillW / 2, pillY, pillW, pillH, 30);
    ctx.fillStyle = th.accentSoft;
    ctx.fill();
    ctx.strokeStyle = hexToRgba(th.accent, th.dark ? 0.30 : 0.18);
    ctx.lineWidth = 1.5;
    ctx.stroke();

    var contentW = dot + gap + tw;
    var startX = W / 2 - contentW / 2;
    ctx.fillStyle = th.accent;
    ctx.beginPath();
    ctx.arc(startX + dot / 2, pillY + pillH / 2, dot / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, startX + dot + gap, pillY + pillH / 2 + 1);
  }

  function drawOrbit(ctx, cx, cy, rx, ry, th) {
    var rot = -0.065;
    ctx.save();
    ctx.lineCap = 'round';

    ctx.strokeStyle = hexToRgba(th.ink, th.dark ? 0.23 : 0.14);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, rot, 0, Math.PI * 2);
    ctx.stroke();

    ctx.setLineDash([4, 19]);
    ctx.strokeStyle = hexToRgba(th.ink, th.dark ? 0.20 : 0.12);
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx * 0.84, ry * 0.84, rot, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    var a0 = Math.PI * 0.86, a1 = Math.PI * 1.48;
    ctx.strokeStyle = hexToRgba(th.accent, th.dark ? 0.90 : 0.76);
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, rot, a0, a1);
    ctx.stroke();

    var cosR = Math.cos(rot), sinR = Math.sin(rot);
    var ex = Math.cos(a1) * rx, ey = Math.sin(a1) * ry;
    var px = cx + ex * cosR - ey * sinR;
    var py = cy + ex * sinR + ey * cosR;
    ctx.fillStyle = th.accent;
    ctx.beginPath();
    ctx.arc(px, py, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = th.bg;
    ctx.beginPath();
    ctx.arc(px, py, 3.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawHalo(ctx, cx, cy, r, color, th) {
    var g = ctx.createRadialGradient(cx, cy, r * 0.05, cx, cy, r);
    g.addColorStop(0, hexToRgba(color, th.dark ? 0.27 : 0.36));
    g.addColorStop(0.62, hexToRgba(color, th.dark ? 0.10 : 0.13));
    g.addColorStop(1, hexToRgba(color, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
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

  function drawPersonLabel(ctx, cx, baseY, person, maxW, nameFs, subFs, th) {
    var name = String(person.name || '');
    fitFont(ctx, name, maxW, nameFs, 20, '600', FONT_BODY);
    ctx.fillStyle = th.ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(name, cx, baseY);
    if (person.sub) {
      fitFont(ctx, person.sub, maxW, subFs, 17, '500', FONT_BODY);
      ctx.fillStyle = person.role === 'me' ? th.accent : th.muted;
      ctx.fillText(person.sub, cx, baseY + Math.round(subFs * 1.42));
    }
  }

  function drawPairHero(ctx, model, th) {
    var me = model.people[0], other = model.people[1];
    var cy = 637, size = 400, leftX = 310, rightX = 770;
    drawOrbit(ctx, 540, 634, 462, 262, th);
    drawHalo(ctx, leftX, cy, 286, me.color, th);
    drawHalo(ctx, rightX, cy, 286, other.color, th);
    drawCharacter(ctx, me, leftX, cy + 4, size, th);
    drawCharacter(ctx, other, rightX, cy + 4, size, th);

    ctx.fillStyle = th.muted;
    ctx.font = '400 46px ' + FONT_DISPLAY;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.globalAlpha = 0.78;
    ctx.fillText('×', 540, cy + 12);
    ctx.globalAlpha = 1;

    drawPersonLabel(ctx, leftX, 907, me, 400, 42, 28, th);
    drawPersonLabel(ctx, rightX, 907, other, 400, 42, 28, th);
  }

  function drawGroupHero(ctx, model, th) {
    var people = model.people || [];
    var n = people.length;
    if (n <= 4) {
      var size = n === 2 ? 370 : n === 3 ? 310 : 230;
      var gap = n === 2 ? 390 : n === 3 ? 315 : 240;
      var cy = 658;
      var startX = W / 2 - gap * (n - 1) / 2;
      drawOrbit(ctx, 540, 655, 470, 248, th);
      for (var i = 0; i < n; i++) {
        var p = people[i], cx = startX + gap * i;
        drawHalo(ctx, cx, cy, size * 0.64, p.color, th);
        drawCharacter(ctx, p, cx, cy + 2, size, th);
        var nameFs = n === 4 ? 34 : n === 3 ? 38 : 40;
        drawPersonLabel(ctx, cx, cy + size / 2 + 56, p, gap - 16, nameFs, n === 4 ? 24 : 26, th);
      }
      return;
    }

    /* 5~6인: 두 줄(3+2 / 3+3)로 정돈 */
    var rows = n === 5 ? [3, 2] : [3, 3];
    var rowY = [512, 772];
    var rowGap = 310, small = 205;
    drawOrbit(ctx, 540, 642, 474, 318, th);
    var idx = 0;
    for (var r = 0; r < rows.length; r++) {
      var count = rows[r];
      var rx0 = W / 2 - rowGap * (count - 1) / 2;
      for (var j = 0; j < count; j++) {
        var person = people[idx++];
        var x = rx0 + rowGap * j;
        drawHalo(ctx, x, rowY[r], small * 0.66, person.color, th);
        drawCharacter(ctx, person, x, rowY[r] + 2, small, th);
        drawPersonLabel(ctx, x, rowY[r] + small / 2 + 50, person, rowGap - 20, 32, 23, th);
      }
    }
  }

  function drawScore(ctx, model, th) {
    var score = String(model.score);
    var baseY = 1200;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';

    ctx.font = '400 250px ' + FONT_DISPLAY;
    var sw = ctx.measureText(score).width;
    ctx.font = '500 58px ' + FONT_DISPLAY;
    var jw = ctx.measureText('점').width;
    var gap = 12;
    var total = sw + gap + jw;
    var startX = W / 2 - total / 2;

    ctx.font = '400 250px ' + FONT_DISPLAY;
    ctx.fillStyle = th.ink;
    ctx.fillText(score, startX, baseY);
    ctx.font = '500 58px ' + FONT_DISPLAY;
    ctx.fillStyle = th.muted;
    ctx.fillText('점', startX + sw + gap, baseY - 10);
  }

  function drawSummary(ctx, model, th) {
    var title = String(model.title || '');
    fitFont(ctx, title, 900, 70, 44, '400', FONT_DISPLAY);
    ctx.fillStyle = th.ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(title, W / 2, 1318);

    ctx.strokeStyle = th.accent;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(512, 1354);
    ctx.lineTo(568, 1354);
    ctx.stroke();

    var lines = (model.summary || []).slice(0, 3);
    var y0 = 1420, lineH = 60, maxW = 880;
    lines.forEach(function (line, i) {
      var txt = String(line || '');
      fitFont(ctx, txt, maxW, 36, 26, '500', FONT_BODY);
      ctx.fillStyle = th.inkSoft;
      ctx.fillText(txt, W / 2, y0 + i * lineH);
    });
  }

  function drawFooter(ctx, th) {
    var y = 1690;
    ctx.strokeStyle = th.line;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(132, y);
    ctx.lineTo(518, y);
    ctx.moveTo(562, y);
    ctx.lineTo(948, y);
    ctx.stroke();
    drawSparkle(ctx, 540, y, 11, th.accent);

    ctx.fillStyle = th.ink;
    ctx.font = '400 48px ' + FONT_DISPLAY;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('오늘 너랑 나 몇 점?', W / 2, 1776);

    ctx.fillStyle = th.inkSoft;
    ctx.font = '500 30px ' + FONT_BODY;
    drawSpacedText(ctx, 'jiguland.github.io/usverse', W / 2, 1840, 1.1);
  }

  function drawCard(ctx, model) {
    var th = themeOf(model.theme);
    drawBackdrop(ctx, th);
    drawHeader(ctx, model, th);
    if (model.kind === 'group') drawGroupHero(ctx, model, th);
    else drawPairHero(ctx, model, th);
    drawScore(ctx, model, th);
    drawSummary(ctx, model, th);
    drawFooter(ctx, th);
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
      waits.push(root.document.fonts.load('400 64px "Gowun Dodum"'));
      waits.push(root.document.fonts.load('600 40px "Pretendard Variable"'));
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
    setTimeout(function () {
      if (a.parentNode) a.parentNode.removeChild(a);
      try { URL.revokeObjectURL(url); } catch (e) { /* ignore */ }
    }, 4000);
    return Promise.resolve();
  }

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
        return root.navigator.share({
          files: [file],
          title: 'usverse · ' + (model.label || '오늘의 궁합'),
          text: '오늘 너랑 나 몇 점?'
        }).then(function () { return 'share'; }, function (err) {
          if (err && err.name === 'AbortError') return 'cancelled';
          return downloadBlob(blob, filename).then(function () { return 'download'; });
        });
      }
      return downloadBlob(blob, filename).then(function () { return 'download'; });
    });
  }

  /* ───────── 카드 모델 (화면 데이터 → 카드 데이터) ───────── */
  function dailyModel(o) {
    var r = o.result || {};
    return {
      kind: 'daily',
      theme: o.theme,
      dateStr: o.dateStr,
      label: '매일 궁합',
      people: [
        { role: 'me', name: o.me.name, ch: o.me.ch, color: o.me.color, sub: '나' },
        { role: 'other', name: o.friend.name, ch: o.friend.ch, color: o.friend.color, sub: '상대' }
      ],
      score: r.score,
      title: r.verdict,
      summary: [
        r.synergy,
        r.detailLine,
        '추천 ' + r.action + ' · 조심 ' + r.caution
      ],
      filename: 'usverse-story-daily-' + o.dateStr + '.png'
    };
  }

  function mbtiModel(o) {
    var M = root.USVERSE_MBTI;
    var myType = o.myType;
    var target = o.targetType;
    var info = o.info || {};
    var d = info.delta || 0;
    var deltaTxt = (d > 0 ? '+' : '') + d;
    var targetName = (M && M.NAMES && M.NAMES[target]) || '상대 유형';
    var line = (M && M.line) ? M.line(myType, target) : '';
    var tip = (M && M.dailyTip) ? M.dailyTip(myType, target, o.dateStr) : '';
    var title = (M && M.verdict) ? M.verdict(info.score) : '';
    return {
      kind: 'mbti',
      theme: o.theme,
      dateStr: o.dateStr,
      label: 'MBTI 궁합',
      people: [
        { role: 'me', name: o.me.name, ch: o.me.ch, color: o.me.color, sub: myType },
        { role: 'other', name: target, ch: typeChar(target), color: typeColor(target), sub: targetName }
      ],
      score: info.score,
      title: title,
      summary: [
        info.reason,
        line + ' · ' + tip,
        '기본 궁합 ' + info.baseScore + ' · 오늘 보정 ' + deltaTxt
      ],
      filename: 'usverse-story-mbti-' + myType + '-' + target + '-' + o.dateStr + '.png'
    };
  }

  function groupModel(o) {
    var grp = o.group || {};
    var people = (grp.members || []).map(function (m, i) {
      return { role: i === 0 ? 'me' : 'other', name: m.name, ch: m.ch, color: m.color, sub: i === 0 ? '나' : '' };
    });
    var best = grp.best;
    var bestTxt = best ? ('최고의 짝 ' + best.a.name + ' × ' + best.b.name + ' · ' + best.score + '점') : '';
    return {
      kind: 'group',
      theme: o.theme,
      dateStr: o.dateStr,
      label: '모임 케미 · ' + people.length + '인',
      people: people,
      score: grp.score,
      title: grp.verdict,
      summary: [
        bestTxt,
        '오늘 포인트 · ' + grp.action,
        '조심할 점 · ' + grp.caution
      ],
      filename: 'usverse-story-group-' + people.length + '-' + o.dateStr + '.png'
    };
  }

  root.USVERSE_SHARE = {
    W: W, H: H,
    buildCanvas: buildCanvas,
    renderBlob: renderBlob,
    renderDataUrl: renderDataUrl,
    share: share,
    models: { daily: dailyModel, mbti: mbtiModel, group: groupModel }
  };
})(typeof window !== 'undefined' ? window : this);
