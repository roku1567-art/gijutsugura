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
