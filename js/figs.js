// 「動きで見る」の、触って動かす図（タブ・つまみ・ボタンのある図）。
// 場面を順に流す js/anim.js と違い、つまみやボタンで自分で動かす。
// 登録：window.GK_FIGS[名前] = { title, tag, sub, tabs:[{ id, name, render(el, ctx) → 片付けの関数 }], items:[項目id], names:[項目名] }
//  - render は el の中に絵とボタンを作る。中の文字はすべてこのコードに書いた決まった文字だけ（読み込んだ文章は入れない）
//  - id は el の中だけで探す（ctx.$）。同時に開くタブは1つだけ
//  - 動きを減らす設定（ctx.reduce）のときは、アニメなしで結果だけ出す
//  - 数値はどれも「見本」。本物の基準値は、まとめページの「大事な数値」に要確認のまま置く
(function () {
  window.GK_FIGS = window.GK_FIGS || {};
  var NS = 'http://www.w3.org/2000/svg';

  function ctxFor(el, extra) {
    var timers = [], rafs = [];
    var ctx = {
      reduce: !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches),
      $: function (id) { return el.querySelector('#' + id); },
      mk: function (tag, attrs) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); return e; },
      // 片付けのときに止めるタイマーと動き
      later: function (ms, f) { var t = setTimeout(f, ctx.reduce ? 0 : ms); timers.push(t); return t; },
      clearLater: function () { timers.forEach(clearTimeout); timers = []; },
      loop: function (f) { // 毎フレーム f(dt秒)。false を返すと止まる
        var last = performance.now(), id;
        function step(now) { var dt = Math.min(0.05, (now - last) / 1000); last = now; if (f(dt) !== false) { id = requestAnimationFrame(step); rafs.push(id); } }
        id = requestAnimationFrame(step); rafs.push(id);
      },
      stopAll: function () { timers.forEach(clearTimeout); rafs.forEach(cancelAnimationFrame); timers = []; rafs = []; }
    };
    for (var k in extra || {}) ctx[k] = extra[k];
    return ctx;
  }

  window.GK_FIG_FOR = function (it) {
    var keys = Object.keys(window.GK_FIGS);
    for (var i = 0; i < keys.length; i++) {
      var f = window.GK_FIGS[keys[i]];
      if ((f.items || []).indexOf(it.id) >= 0 || (f.names || []).indexOf(it.name) >= 0) return keys[i];
    }
    return it.fig || null;
  };

  window.GK_FIG_PLAYER = {
    html: function (fig, start) {
      return '<div class="fig" data-fig-root>' +
        '<p class="fig-banner"><span class="fig-sample">学習用モデル</span>この図はしくみの説明です。値・角度・時間は見本で、基準値ではありません。</p>' +
        '<div class="fig-tabs" role="tablist">' + fig.tabs.map(function (t, i) {
          var on = start ? t.id === start : i === 0;
          return '<button type="button" role="tab" aria-selected="' + on + '" data-fig-tab="' + t.id + '"' + (on ? ' class="on"' : '') + '>' + t.name + '</button>';
        }).join('') + '</div><div class="fig-body" role="tabpanel"></div></div>';
    },
    // opts: { start: タブid, extra: ctx に足す物（手順のタブ用など）, onTab(id) }
    mount: function (root, fig, opts) {
      opts = opts || {};
      var body = root.querySelector('.fig-body'), cleanup = null, ctx = null;
      function show(id) {
        if (cleanup) { try { cleanup(); } catch (e) {} }
        if (ctx) ctx.stopAll();
        var tab = fig.tabs.filter(function (t) { return t.id === id; })[0] || fig.tabs[0];
        root.querySelectorAll('[data-fig-tab]').forEach(function (b) {
          var on = b.getAttribute('data-fig-tab') === tab.id;
          b.classList.toggle('on', on); b.setAttribute('aria-selected', on);
        });
        body.innerHTML = '';
        ctx = ctxFor(body, opts.extra);
        cleanup = tab.render(body, ctx) || null;
        if (opts.onTab) opts.onTab(tab.id);
      }
      function onClick(e) { var b = e.target.closest('[data-fig-tab]'); if (b && root.contains(b)) show(b.getAttribute('data-fig-tab')); }
      root.addEventListener('click', onClick);
      show(opts.start || fig.tabs[0].id);
      return {
        show: show,
        destroy: function () { root.removeEventListener('click', onClick); if (cleanup) try { cleanup(); } catch (e) {} if (ctx) ctx.stopAll(); }
      };
    }
  };
})();
