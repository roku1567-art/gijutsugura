// まとめページの最初に置く絵（設計思想 ① 絵から入る）。項目の leadFigs: ['cal-ladder', ...] で出す。
// どれも一般の考え方の図。日付・周期は「例」。本当の周期・数え始めは要確認（推測で決めない）。
(function () {
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  // ---- トレーサビリティの階段：手元の計測器から、国の標準までさかのぼる ----
  var LADDER = [
    { id: 'nat', name: '国の標準', who: '国の研究所が持つ、いちばん上の基準', cmp: '—（ここが一番上）', doc: '' },
    { id: 'lab', name: '校正事業者の標準', who: '登録を受けた校正事業者などが持つ標準器', cmp: '国の標準と比べてある', doc: 'トレーサビリティ体系図に、この段が書いてある' },
    { id: 'mfr', name: 'メーカーの標準器', who: 'メーカーや校正をする所が、手元の計測器と比べるのに使う器具', cmp: '校正事業者の標準と比べてある', doc: 'トレーサビリティ体系図に、この段が書いてある' },
    { id: 'mine', name: '手元の計測器', who: '現場で使う絶縁抵抗計・接地抵抗計など。製造番号で1台ずつ区別する', cmp: 'メーカーの標準器と比べた（＝校正）', doc: '校正証明書（または検査成績書）に、製造番号・比べた結果・日付が書いてある' }
  ];
  function ladderHtml(sel) {
    var cur = LADDER.filter(function (s) { return s.id === sel; })[0] || LADDER[3];
    var h = '<div class="cf-ladder" role="list">';
    LADDER.forEach(function (s, i) {
      h += '<button type="button" role="listitem" class="cf-step' + (s.id === cur.id ? ' on' : '') + '" data-calfig="ladder" data-v="' + s.id + '" aria-pressed="' + (s.id === cur.id) + '" style="margin-left:' + (i * 7) + '%">' +
        '<span class="cf-step-no">' + (i + 1) + '</span>' + esc(s.name) + '</button>';
      if (i < LADDER.length - 1) h += '<span class="cf-link" aria-hidden="true" style="margin-left:' + (i * 7 + 10) + '%">↓ 比べる</span>';
    });
    h += '</div><div class="cf-detail" aria-live="polite"><b>' + esc(cur.name) + '</b><p>' + esc(cur.who) + '</p>' +
      '<dl class="kv"><dt>何と比べたか</dt><dd>' + esc(cur.cmp) + '</dd>' + (cur.doc ? '<dt>書類</dt><dd>' + esc(cur.doc) + '</dd>' : '') + '</dl></div>';
    return h;
  }

  // ---- 校正の時間の線：期限をどの日から数えるかで、期限がずれる ----
  // 例の日付（架空）。周期は「例：1年」。本当の周期・数え始めは要確認
  var TL = { insp: [2026, 3, 1], deliv: [2026, 4, 15], use: [2026, 5, 15] };
  function fmt(d) { return d[0] + '年' + d[1] + '月' + d[2] + '日'; }
  function plusYear(d) { return [d[0] + 1, d[1], d[2]]; }
  function days(d) { return Date.UTC(d[0], d[1] - 1, d[2]) / 864e5; }
  function timelineHtml(from) {
    from = from === 'deliv' ? 'deliv' : 'insp';
    var start = TL[from], end = plusYear(start), other = plusYear(TL[from === 'insp' ? 'deliv' : 'insp']);
    // 1年の線をそのまま描くと、始めの日付が重なる。途中の1年を省いて、始めと終わりを大きく見せる
    var a0 = days(TL.insp) - 12, a1 = days(TL.use) + 14, b0 = days(plusYear(TL.insp)) - 14, b1 = days(plusYear(TL.deliv)) + 12;
    function x(d) {
      var v = days(d);
      return +(v <= a1 ? 4 + (v - a0) / (a1 - a0) * 36 : 60 + (v - b0) / (b1 - b0) * 36).toFixed(1);
    }
    var marks = [
      ['insp', TL.insp, '検査日', 'メーカーが出荷前に検査した日（書類の日付）'],
      ['deliv', TL.deliv, '納品日', '手元に届いた日'],
      ['use', TL.use, '使い始め', '現場で初めて使った日']
    ];
    var h = '<div class="cf-seg" role="group" aria-label="期限を数え始める日"><span class="cf-seg-label">期限を数え始める日</span>' +
      [['insp', '検査日から'], ['deliv', '納品日から']].map(function (o) {
        return '<button type="button" class="freq-btn' + (from === o[0] ? ' on' : '') + '" data-calfig="tl" data-v="' + o[0] + '" aria-pressed="' + (from === o[0]) + '">' + o[1] + '</button>';
      }).join('') + '</div>';
    h += '<div class="cf-tl" aria-hidden="true"><div class="cf-tl-line"></div>' +
      '<div class="cf-tl-span" style="left:' + x(start) + '%;width:' + (x(end) - x(start)) + '%"></div>' +
      '<span class="cf-tl-break">≈ 約1年 ≈</span>' +
      '<div class="cf-tl-gap" style="left:' + Math.min(x(end), x(other)) + '%;width:' + Math.abs(x(other) - x(end)) + '%"></div>' +
      marks.map(function (m, i) {
        return '<span class="cf-tl-dot' + (m[0] === from ? ' on' : '') + '" style="left:' + x(m[1]) + '%"></span><span class="cf-tl-lab up' + i + '" style="left:' + x(m[1]) + '%">' + m[2] + '</span>';
      }).join('') +
      '<span class="cf-tl-dot end" style="left:' + x(end) + '%"></span><span class="cf-tl-lab end" style="left:' + x(end) + '%">期限</span></div>';
    var gap = Math.abs(days(other) - days(end));
    h += '<ul class="cf-tl-list">' + marks.map(function (m) { return '<li><b>' + m[2] + '</b> ' + fmt(m[1]) + '<small>' + esc(m[3]) + '</small></li>'; }).join('') +
      '<li class="cf-end"><b>期限</b> ' + fmt(end) + '<small>' + (from === 'insp' ? '検査日' : '納品日') + 'から、例の周期（1年）で数えた日</small></li></ul>' +
      '<p class="cf-say">数え始めを変えると、期限が <b>' + gap + '日</b> ずれます（黄色の部分）。' +
      (from === 'insp' ? '検査日から数えると、届いてからの使える期間は短くなります。' : '納品日から数えてよいかは、メーカーの案内と社内の決まりで確かめます。') + '</p>';
    return h;
  }

  // ---- ずれと許される範囲：校正は「ずれ」を数値で残す。検査は「範囲に入るか」で合否を決める ----
  // 例の値（標準 100・許される範囲 ±5）。本当の範囲は、機器ごとの仕様・書類で要確認
  var TOL = { ref: 100, tol: 5, lo: 88, hi: 112 };
  function tolView(v) {
    v = Math.max(TOL.lo, Math.min(TOL.hi, Math.round(+v || TOL.ref)));
    var d = v - TOL.ref, ok = Math.abs(d) <= TOL.tol;
    function x(n) { return ((n - TOL.lo) / (TOL.hi - TOL.lo) * 100).toFixed(1); }
    return '<div class="cf-tol" aria-hidden="true"><div class="cf-tol-line"></div>' +
      '<div class="cf-tol-band" style="left:' + x(TOL.ref - TOL.tol) + '%;width:' + (x(TOL.ref + TOL.tol) - x(TOL.ref - TOL.tol)) + '%"></div>' +
      '<span class="cf-tol-ref" style="left:' + x(TOL.ref) + '%"></span><span class="cf-tol-lab ref" style="left:' + x(TOL.ref) + '%">標準 ' + TOL.ref + '</span>' +
      '<span class="cf-tol-gap" style="left:' + x(Math.min(v, TOL.ref)) + '%;width:' + Math.abs(x(v) - x(TOL.ref)) + '%"></span>' +
      '<span class="cf-tol-mark ' + (ok ? 'ok' : 'ng') + '" style="left:' + x(v) + '%"></span><span class="cf-tol-lab val" style="left:' + x(v) + '%">表示 ' + v + '</span>' +
      '<span class="cf-tol-lab lo" style="left:' + x(TOL.ref - TOL.tol) + '%">' + (TOL.ref - TOL.tol) + '</span><span class="cf-tol-lab hi" style="left:' + x(TOL.ref + TOL.tol) + '%">' + (TOL.ref + TOL.tol) + '</span></div>' +
      '<div class="cf-tol-two">' +
      '<div class="cf-tol-card"><b>校正（ずれを測る）</b><p class="cf-tol-big">ずれ ' + (d > 0 ? '＋' : d < 0 ? '−' : '±') + Math.abs(d) + '</p><small>表示 ' + v + ' − 標準 ' + TOL.ref + '。ずれの大きさを数値で残す。合否はここでは決めない</small></div>' +
      '<div class="cf-tol-card ' + (ok ? 'ok' : 'ng') + '"><b>検査（範囲に入るか）</b><p class="cf-tol-big">' + (ok ? '範囲の中' : '範囲の外') + '</p><small>許される範囲 ' + (TOL.ref - TOL.tol) + '〜' + (TOL.ref + TOL.tol) + '（緑の帯）に入るかで、合否を決める</small></div></div>' +
      '<p class="cf-say">' + (ok ? (Math.abs(d) >= TOL.tol - 1 ? '範囲の中でも、ふちに近い。ずれの数値が残っていれば、前の校正より大きくなっていないかを比べられる。' : 'ずれは小さく、範囲の中。') :
        '範囲の外。使う前の点検（電池・0の確認など）では、このずれは分からない。だから定期の校正で測る。') + '</p>';
  }
  function tolHtml() {
    return '<div class="cf-seg" role="group" aria-label="例を選ぶ"><span class="cf-seg-label">例を選ぶ（下の棒でも動かせます）</span>' +
      [[102, '小さいずれ'], [105, 'ふち'], [108, 'はみ出す']].map(function (o) {
        return '<button type="button" class="freq-btn" data-caltol="' + o[0] + '">' + o[1] + '</button>';
      }).join('') + '</div>' +
      '<label class="cf-tol-slider"><span class="sr-only">表示の値</span><input type="range" min="' + TOL.lo + '" max="' + TOL.hi + '" step="1" value="102" data-caltol-range></label>' +
      '<div class="cf-tol-view" aria-live="polite">' + tolView(102) + '</div>';
  }

  var FIGS = {
    'cal-ladder': {
      title: 'トレーサビリティの階段',
      lead: '手元の計測器が正しいと言えるのは、上の段の標準と順に比べてあるから。段を押すと、何と比べたか・どの書類に書いてあるかが出ます。',
      tag: '一般の考え方（要確認）',
      html: function () { return ladderHtml('mine'); },
      act: function (v) { return ladderHtml(v); }
    },
    'cal-timeline': {
      title: '校正の時間の線',
      lead: '新品の書類の日付（検査日）と、届いた日（納品日）は違います。どちらから数えるかで、期限が変わります。',
      tag: '例の日付・例の周期（本当の周期・数え始めは要確認）',
      html: function () { return timelineHtml('insp'); },
      act: function (v) { return timelineHtml(v); }
    },
    'cal-tolerance': {
      title: 'ずれと許される範囲',
      lead: '同じ計測器を標準と比べても、校正と検査では見るところが違います。表示の値を動かして、比べてみてください。',
      tag: '例の値（標準100・許される範囲±5）。本当の範囲は、機器ごとの仕様・校正の書類で要確認',
      html: tolHtml
    }
  };
  var KEY = { ladder: 'cal-ladder', tl: 'cal-timeline' };

  window.GK_LEADFIG = {
    FIGS: FIGS,
    html: function (keys) {
      keys = (keys || []).filter(function (k) { return FIGS[k]; });
      if (!keys.length) return '';
      return '<section class="leadfig" aria-label="絵で見る">' + keys.map(function (k) {
        var f = FIGS[k];
        return '<div class="cf" data-cf="' + k + '"><h2 class="cf-title">' + esc(f.title) + '</h2><p class="cf-lead">' + esc(f.lead) + '</p>' +
          '<div class="cf-body">' + f.html() + '</div><p class="cf-tag">' + esc(f.tag) + '</p></div>';
      }).join('') + '</section>';
    }
  };
  // ずれの棒：動かしている間は、棒はそのままで、下の絵と言葉だけ描き直す
  function tolSet(box, v) {
    box.querySelector('.cf-tol-view').innerHTML = tolView(v);
    var r = box.querySelector('[data-caltol-range]'); if (r && +r.value !== +v) r.value = v;
    [].forEach.call(box.querySelectorAll('[data-caltol]'), function (b) { var on = +b.getAttribute('data-caltol') === +v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  }
  document.addEventListener('input', function (e) {
    if (!e.target.matches || !e.target.matches('[data-caltol-range]')) return;
    tolSet(e.target.closest('[data-cf]'), e.target.value);
  });
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-caltol]');
    if (b) tolSet(b.closest('[data-cf]'), b.getAttribute('data-caltol'));
  });
  // 押したときは、その絵の中だけ描き直す（ページ全体は描き直さない）
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-calfig]');
    if (!b) return;
    var k = KEY[b.getAttribute('data-calfig')], box = b.closest('[data-cf]');
    if (!k || !box) return;
    box.querySelector('.cf-body').innerHTML = FIGS[k].act(b.getAttribute('data-v'));
    var again = box.querySelector('[data-calfig][data-v="' + b.getAttribute('data-v') + '"]');
    if (again) again.focus();
  });
})();
