// 「動きで見る」（模型風の絵・SVG）。測定器の使い方や手順を、場面ごとに動かして見せる。
// 絵は線と形で描くので、拡大しても粗くならない。
// 登録：window.GK_ANIM[名前] = {
//   title, svg（絵の部品）, setup(svg)（最初に1回）, scenes:[{ title, text, dur, update(svg, t) }],
//   items: { 項目id: { 手順id: 場面の番号 } }   … 手順書から、その場面へ飛ぶ
// }
// t は場面の中の進み具合（0〜1）。動きを減らす設定では、自動で動かさず各場面の最後の形を出す。
(function () {
  window.GK_ANIM = window.GK_ANIM || {};

  function ease(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function lerpPt(a, b, k) { return [lerp(a[0], b[0], k), lerp(a[1], b[1], k)]; }
  // t のうち [a, b] の間を 0〜1 にする
  function span(t, a, b) { return ease((t - a) / (b - a)); }

  window.GK_ANIM_UTIL = { ease: ease, lerp: lerp, lerpPt: lerpPt, span: span };

  // ある項目で使うアニメを探す（データに書かなくても、登録側の items から見つける）
  window.GK_ANIM_FOR = function (itemId) {
    var keys = Object.keys(window.GK_ANIM);
    for (var i = 0; i < keys.length; i++) {
      var a = window.GK_ANIM[keys[i]];
      if (a.items && a.items[itemId]) return { key: keys[i], anim: a, steps: a.items[itemId] };
    }
    return null;
  };

  window.GK_ANIM_PLAYER = {
    html: function (anim, label) {
      return '<div class="anim" data-anim-root>' +
        '<div class="anim-stage" role="img" aria-label="' + label + '"></div>' +
        '<p class="motion-cap" data-motion-cap aria-live="polite"></p>' +
        '<div class="motion-ctrl"><button type="button" class="btn" data-motion="prev" aria-label="前の場面">◀ 前</button>' +
        '<button type="button" class="btn play" data-motion="play">一時停止</button>' +
        '<button type="button" class="btn" data-motion="next" aria-label="次の場面">次 ▶</button></div>' +
        '<div class="motion-dots" data-motion-dots></div></div>';
    },
    mount: function (root, anim, opts) {
      opts = opts || {};
      var stage = root.querySelector('.anim-stage');
      stage.innerHTML = anim.svg;
      var svg = stage.querySelector('svg');
      if (anim.setup) anim.setup(svg);
      var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      var idx = opts.start || 0, t = reduce ? 1 : 0, playing = !reduce, last = 0, raf = 0;
      var cap = root.querySelector('[data-motion-cap]');
      var dots = root.querySelector('[data-motion-dots]');
      var playBtn = root.querySelector('[data-motion="play"]');

      function caption() {
        var sc = anim.scenes[idx];
        cap.innerHTML = '<span class="motion-step">' + (idx + 1) + ' / ' + anim.scenes.length + '</span>' +
          (opts.stepLabel && opts.stepLabel(idx) ? '<span class="motion-step alt">' + opts.stepLabel(idx) + '</span>' : '') +
          '<b>' + sc.title + '</b><span class="motion-text">' + sc.text + '</span>';
        dots.innerHTML = anim.scenes.map(function (_, i) {
          return '<button type="button" class="motion-dot' + (i === idx ? ' on' : '') + '" data-motion-go="' + i + '" aria-label="場面' + (i + 1) + '"></button>';
        }).join('');
        playBtn.textContent = playing ? '一時停止' : '再生';
        playBtn.setAttribute('aria-pressed', playing ? 'true' : 'false');
      }
      function draw() { anim.scenes[idx].update(svg, Math.min(1, t)); }
      function go(i, keep) {
        idx = (i + anim.scenes.length) % anim.scenes.length;
        t = playing || keep ? 0 : 1;
        caption(); draw();
      }
      function tick(now) {
        raf = requestAnimationFrame(tick);
        if (!playing) { last = now; return; }
        var dt = last ? (now - last) : 0; last = now;
        t += dt / anim.scenes[idx].dur;
        if (t >= 1.3) { go(idx + 1, true); return; } // 少し止めてから次へ
        draw();
      }
      function onClick(e) {
        var b = e.target.closest('[data-motion],[data-motion-go]');
        if (!b) return;
        var g = b.getAttribute('data-motion-go');
        if (g != null) { go(Number(g)); return; }
        var a = b.getAttribute('data-motion');
        if (a === 'play') { playing = !playing; if (playing && t >= 1) t = 0; caption(); }
        else if (a === 'prev') go(idx - 1);
        else if (a === 'next') go(idx + 1);
      }
      root.addEventListener('click', onClick);
      caption(); draw();
      raf = requestAnimationFrame(tick);
      return {
        goTo: function (i) { playing = !reduce; go(i, true); },
        destroy: function () { cancelAnimationFrame(raf); root.removeEventListener('click', onClick); }
      };
    }
  };
})();

// ---- 道具のアニメ用の部品（js/anim-tools-*.js で使う） ----
// 絵の大きさはどれも 360×260。部品の id は「アニメごとの頭文字-名前」にする。
(function () {
  var U = window.GK_ANIM_UTIL;
  function a2(n) { return Math.round(n * 10) / 10; }
  var K = {
    $: function (svg, id) { return svg.querySelector('#' + id); },
    defs: function (p) {
      return '<defs><filter id="' + p + '-sh" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#000" flood-opacity=".35"/></filter>' +
        '<linearGradient id="' + p + '-pn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef2f5"/><stop offset="1" stop-color="#cfd8df"/></linearGradient>' +
        '<radialGradient id="' + p + '-kn" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#5a616b"/><stop offset="1" stop-color="#1e2228"/></radialGradient></defs>';
    },
    bench: '<rect x="0" y="0" width="360" height="260" fill="#173246"/><rect x="0" y="222" width="360" height="38" fill="#122838"/>',
    // 明るい箱（盤・機器）
    panel: function (p, x, y, w, h, label) {
      return '<g filter="url(#' + p + '-sh)"><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="6" fill="url(#' + p + '-pn)" stroke="#8d99a7"/></g>' +
        (label ? '<text x="' + (x + w / 2) + '" y="' + (y + 15) + '" text-anchor="middle" font-size="10" fill="#5c6e7b">' + label + '</text>' : '');
    },
    // 測定器の体（色つきの外側＋黒い面）
    body: function (p, x, y, w, h, c1, c2, edge) {
      return '<linearGradient id="' + p + '-bd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c1 + '"/><stop offset="1" stop-color="' + c2 + '"/></linearGradient>' +
        '<g filter="url(#' + p + '-sh)"><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="14" fill="url(#' + p + '-bd)" stroke="' + edge + '" stroke-width="2"/></g>' +
        '<rect x="' + (x + 10) + '" y="' + (y + 10) + '" width="' + (w - 20) + '" height="' + (h - 20) + '" rx="9" fill="#2b2f36"/>';
    },
    // 表示（大きい数字＝p-lcd、単位＝p-unit、下の小さい字＝p-sub）
    lcd: function (p, x, y, w, h, big) {
      return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="5" fill="#cfe3c4" stroke="#7e9a72"/>' +
        '<text id="' + p + '-lcd" x="' + (x + w - 10) + '" y="' + (y + h * 0.66) + '" text-anchor="end" font-size="' + (big || 24) + '" font-weight="700" fill="#1e2a1a" font-family="ui-monospace, Menlo, monospace"></text>' +
        '<text id="' + p + '-unit" x="' + (x + w - 6) + '" y="' + (y + 12) + '" text-anchor="end" font-size="10" font-weight="700" fill="#1e2a1a"></text>' +
        '<text id="' + p + '-sub" x="' + (x + 6) + '" y="' + (y + h - 5) + '" font-size="9.5" fill="#1e2a1a"></text>';
    },
    // つまみ（目盛りつき）。ticks：[['OFF', 角度(上が0・右回り)], …]
    knob: function (p, cx, cy, r, ticks) {
      var s = '';
      ticks.forEach(function (tk) {
        var a = tk[1] * Math.PI / 180, sn = Math.sin(a), cs = Math.cos(a);
        s += '<line x1="' + a2(cx + sn * (r + 3)) + '" y1="' + a2(cy - cs * (r + 3)) + '" x2="' + a2(cx + sn * (r + 7)) + '" y2="' + a2(cy - cs * (r + 7)) + '" stroke="#f6f8fa" stroke-width="1.6"/>' +
          '<text x="' + a2(cx + sn * (r + 17)) + '" y="' + a2(cy - cs * (r + 15) + 3.5) + '" text-anchor="middle" font-size="9.5" font-weight="700" fill="' + (tk[0] === 'OFF' ? '#9fb3c1' : '#f6f8fa') + '">' + tk[0] + '</text>';
      });
      return s + '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="url(#' + p + '-kn)" stroke="#0d0f12" stroke-width="2"/>' +
        '<g id="' + p + '-knob"><rect x="' + (cx - 3) + '" y="' + (cy - r + 3) + '" width="6" height="' + (r - 5) + '" rx="3" fill="#f6f8fa"/></g>';
    },
    turn: function (svg, p, deg, cx, cy) { K.$(svg, p + '-knob').setAttribute('transform', 'rotate(' + deg + ' ' + cx + ' ' + cy + ')'); },
    // 棒の先（先端が 0,0）
    probe: function (id, color, edge) {
      return '<g id="' + id + '"><rect x="-3" y="-30" width="6" height="22" rx="2" fill="' + color + '" stroke="' + edge + '"/><rect x="-1.2" y="-9" width="2.4" height="9" fill="#c3ccd6"/></g>';
    },
    // わにぐち（先端が 0,0）
    clip: function (id, color) {
      return '<g id="' + id + '"><path d="M-10 -26h20l-3 18h-14Z" fill="' + color + '" stroke="#0d0f12" stroke-width=".8"/><path d="M-6 -8 0 2 6 -8" fill="none" stroke="#c3ccd6" stroke-width="2.4"/></g>';
    },
    // 端子から先までの線（先の上 26 の所につなぐ）
    lead: function (a, b, sag) {
      sag = sag == null ? 60 : sag;
      return 'M' + a2(a[0]) + ' ' + a2(a[1]) + ' C' + a2(a[0] + 40) + ' ' + a2(a[1] + sag) + ' ' + a2(b[0] - 30) + ' ' + a2(b[1] + 30) + ' ' + a2(b[0]) + ' ' + a2(b[1] - 26);
    },
    ring: function (p) { return '<circle id="' + p + '-ring" r="18" fill="none" stroke="#e6c063" stroke-width="3" opacity="0"/>'; },
    ok: function (p) { return '<g id="' + p + '-ok" opacity="0"><circle r="9" fill="#4be08a"/><path d="M-4.5 0l3 3 6-6.5" fill="none" stroke="#0f2232" stroke-width="2.4"/></g>'; },
    ng: function (p) { return '<g id="' + p + '-ng" opacity="0"><circle r="9" fill="#ef7a6a"/><path d="M-4 -4l8 8M4 -4l-8 8" stroke="#0f2232" stroke-width="2.4"/></g>'; },
    // 吹き出し（p-tag）。中の文字は p-tagt
    tag: function (p) { return '<g id="' + p + '-tag" opacity="0"><rect id="' + p + '-tagr" rx="7" height="24" fill="#0f2232" stroke="#e6c063" stroke-width="1.6"/><text id="' + p + '-tagt" y="16.5" font-size="12" font-weight="700" fill="#eef2f4"></text></g>'; },
    // 流れる点（p-flow）
    flow: function (id, color) { return '<path id="' + id + '" fill="none" stroke="' + (color || '#ffe066') + '" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="3 9" opacity="0"/>'; },
    txt: function (svg, id, s) { var e = K.$(svg, id); if (e) e.textContent = s == null ? '' : s; },
    show: function (svg, id, on) { var e = K.$(svg, id); if (e) e.setAttribute('opacity', on === true ? 1 : on === false || !on ? 0 : on); },
    move: function (svg, id, pt, rot, sc) {
      var e = K.$(svg, id); if (!e) return;
      e.setAttribute('transform', 'translate(' + a2(pt[0]) + ' ' + a2(pt[1]) + ')' + (rot ? ' rotate(' + a2(rot) + ')' : '') + (sc ? ' scale(' + sc + ')' : ''));
    },
    ringAt: function (svg, p, pt, r) {
      var e = K.$(svg, p + '-ring');
      if (!pt) { e.setAttribute('opacity', 0); return; }
      e.setAttribute('cx', pt[0]); e.setAttribute('cy', pt[1]); e.setAttribute('r', r || 18); e.setAttribute('opacity', 1);
    },
    markAt: function (svg, id, pt) { if (!pt) { K.show(svg, id, false); return; } K.move(svg, id, pt); K.show(svg, id, true); },
    // 吹き出しを出す。pt は左上。warn で赤い縁
    tagAt: function (svg, p, pt, text, warn) {
      var g = K.$(svg, p + '-tag');
      if (!pt) { g.setAttribute('opacity', 0); return; }
      var w = Math.max(40, text.length * 12.4 + 18);
      if (pt[0] + w > 356) pt = [356 - w, pt[1]];
      K.$(svg, p + '-tagr').setAttribute('width', w);
      K.$(svg, p + '-tagr').setAttribute('stroke', warn ? '#ef7a6a' : '#e6c063');
      var t = K.$(svg, p + '-tagt'); t.textContent = text; t.setAttribute('x', 9);
      g.setAttribute('transform', 'translate(' + a2(pt[0]) + ' ' + a2(pt[1]) + ')'); g.setAttribute('opacity', 1);
    },
    flowOn: function (svg, id, d, on, t) {
      var e = K.$(svg, id); if (!e) return;
      if (d) e.setAttribute('d', d);
      e.setAttribute('opacity', on ? 1 : 0);
      e.setAttribute('stroke-dashoffset', String(-(t || 0) * 120));
    },
    // 数字が少しずつ上がる（落ち着くまで）
    count: function (t, a, b, v, digits) { var k = U.span(t, a, b); return (v * k + Math.sin(k * Math.PI) * v * 0.08).toFixed(digits == null ? 1 : digits); },
    span: U.span, lerp: U.lerp, lerpPt: U.lerpPt
  };
  window.GK_ANIM_KIT = K;
})();
