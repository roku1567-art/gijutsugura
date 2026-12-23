// 機器パック（型番ごとの計測器の中身）。パックは端末の中だけに置く（公開のリポジトリに入れない）。docs/design-device-pack.md
// アプリ側に置くのは「器」だけ：15の欄の名前と並び・3つの見せ方・札・練習の種類。パックは中身だけを持つ。
// 本人の確認状態と当社運用は、パックの外（data.packNotes）に置く。新しい版のパックを読み込んでも消えない。
// 読み込んだ文章は、すべて esc で文字にして出す（そのまま画面に差し込まない）。
(function () {
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  // 15の欄（⑩練習は drills に持つ）
  var SECTIONS = [
    { key: 'parts', no: '①', name: 'ボタン・ダイヤル・端子' },
    { key: 'display', no: '②', name: '表示・記号の意味' },
    { key: 'modes', no: '③', name: '測り方（モードごと）' },
    { key: 'leads', no: '④', name: 'リード線のつなぎ方' },
    { key: 'precheck', no: '⑤', name: '使う前の点検' },
    { key: 'range', no: '⑥', name: '測れる範囲・使う条件' },
    { key: 'safety', no: '⑦', name: 'してはいけないこと・安全の注意' },
    { key: 'errors', no: '⑧', name: 'エラー表示と対処' },
    { key: 'site', no: '⑨', name: '低圧の蓄電所での使い方' },
    { key: 'principle', no: '⑪', name: '測るしくみ' },
    { key: 'premise', no: '⑫', name: '測る前の条件・使ってよいか' },
    { key: 'judge', no: '⑬', name: '結果の見方・判定' },
    { key: 'after', no: '⑭', name: '終わったあとの処置・戻ったかの確認' },
    { key: 'upkeep', no: '⑮', name: '維持管理（校正・電池・リード線・保管・故障）' }
  ];
  var SEC = {}; SECTIONS.forEach(function (s) { SEC[s.key] = s; });
  // 3つの見せ方。並びは「その場面で先に見るもの」から
  var MODES = [
    { id: 'field', name: '現場確認', keys: ['premise', 'safety', 'precheck', 'leads', 'modes', 'judge', 'after', 'errors', 'range', 'site'], open: ['safety'] },
    { id: 'learn', name: '学習', keys: ['principle', 'parts', 'display', 'modes', 'leads', 'range', 'upkeep'], open: [] },
    { id: 'train', name: '訓練', keys: [], open: [] }
  ];
  var BASIS = { maker: 'メーカー', law: '法令・基準', general: '一般技術', company: '当社運用' };
  var STATE = { unchecked: '未確認', device: '実機確認済み', approved: '承認済み' };

  // パックを確かめる（読み込む前）。足りない所は、理由の言葉で返す
  function check(p) {
    var bad = [];
    if (!p || typeof p !== 'object') return ['ファイルの中身が読めません'];
    if (p.format !== 'gk-pack') bad.push('機器パックの形ではありません（format が gk-pack ではない）');
    if (!p.id || !/^[a-z0-9-]{3,60}$/.test(p.id)) bad.push('id がない、または使えない文字がある');
    if (!p.name) bad.push('型番の名前（name）がない');
    if (!p.sections || typeof p.sections !== 'object') bad.push('欄（sections）がない');
    else Object.keys(p.sections).forEach(function (k) {
      if (!SEC[k]) bad.push('知らない欄：' + k);
      else if (!Array.isArray(p.sections[k])) bad.push('欄 ' + k + ' が一覧になっていない');
    });
    (p.drills || []).forEach(function (d, i) { if (['order', 'choice', 'amida'].indexOf(d.type) < 0) bad.push('練習 ' + (i + 1) + ' の種類が分からない：' + d.type); });
    return bad;
  }

  function srcText(e, p) {
    if (!e.src) return '';
    var d = e.src.doc || ((p.madeFrom || [])[0] || {}).doc || '';
    return d + (e.src.edition ? '（' + e.src.edition + '）' : '') + (e.src.page ? ' p.' + e.src.page : '');
  }
  function keyOf(sec, e, i) { return e.id || (sec + '/' + i); }

  function entryHtml(p, notes, sec, e, i) {
    var k = keyOf(sec, e, i), n = notes[k] || {}, st = n.state || 'unchecked';
    var basis = e.basis || 'maker';
    var h = '<li class="pk-e" data-pk-key="' + esc(k) + '"><div class="pk-e-head"><b>' + esc(e.title || '') + '</b>' +
      '<span class="pk-badges"><span class="pk-basis b-' + esc(basis) + '">' + esc(BASIS[basis] || basis) + (basis === 'maker' && e.src && e.src.page ? ' p.' + esc(e.src.page) : '') + '</span>' +
      '<span class="pk-state s-' + esc(st) + '">' + esc(STATE[st]) + '</span></span></div>';
    if (e.body) h += '<p class="pk-body">' + esc(e.body) + '</p>';
    if (e.steps && e.steps.length) h += '<ol class="pk-steps">' + e.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>';
    if (e.note) h += '<p class="pk-note">' + esc(e.note) + '</p>';
    var src = srcText(e, p);
    h += '<details class="pk-more"><summary>根拠・確認・当社運用</summary>' +
      '<p class="pk-src">' + (src ? '根拠：' + esc(src) : '根拠：' + esc(BASIS[basis] || basis)) + '</p>' +
      '<div class="ed-seg" role="group" aria-label="確認状態">' + Object.keys(STATE).map(function (s) {
        return '<button type="button" class="freq-btn' + (s === st ? ' on' : '') + '" data-pk-state="' + s + '" aria-pressed="' + (s === st) + '">' + STATE[s] + '</button>';
      }).join('') + '</div>' +
      '<label class="pk-co"><span>当社運用（会社で正式に決めたこと。なければ空のまま）</span><textarea rows="2" data-pk-company>' + esc(n.company || '') + '</textarea></label>' +
      (n.checkedOn ? '<p class="pk-src">確認状態を変えた日：' + esc(n.checkedOn) + '</p>' : '') + '</details>';
    h += n.company ? '<p class="pk-company"><span class="pk-basis b-company">当社運用</span>' + esc(n.company) + '</p>' : '';
    return h + '</li>';
  }

  function sectionHtml(p, notes, key, open) {
    var s = SEC[key], list = (p.sections || {})[key] || [];
    var unset = !list.length;
    return '<details class="sec pk-sec"' + (open && !unset ? ' open' : '') + '><summary><span class="sec-title">' + s.no + ' ' + esc(s.name) + '</span>' +
      '<span class="count' + (unset ? ' zero' : '') + '">' + (unset ? '未作成' : list.length + '件') + '</span><span class="sec-chev" aria-hidden="true"></span></summary><div class="sec-body">' +
      (unset ? '<p class="muted">この欄はまだありません（根拠の資料で確かめてから作ります）。</p>' : '<ul class="pk-list">' + list.map(function (e, i) { return entryHtml(p, notes, key, e, i); }).join('') + '</ul>') +
      '</div></details>';
  }

  // 型番のページ。ctx：{ notes, docs, tool, mode, crumbs, owned }
  function pageHtml(p, ctx) {
    var mode = MODES.filter(function (m) { return m.id === ctx.mode; })[0] || MODES[0];
    var html = '<header class="page-head"><p class="page-kicker">機器パック' + (ctx.tool ? ' ・ ' + esc(ctx.tool.full) : '') + '</p><h1>' + esc(p.name) + '</h1>' +
      '<p class="page-note">' + esc([p.maker, p.kind].filter(Boolean).join(' ・ ')) + '</p></header>';
    html += '<nav class="lt-bar pk-modes" aria-label="見せ方">' + MODES.map(function (m) {
      return '<a class="lt-tab' + (m.id === mode.id ? ' on' : '') + '" href="#pack-' + esc(p.id) + '~' + m.id + '"' + (m.id === mode.id ? ' aria-current="page"' : '') + '>' + m.name + '</a>';
    }).join('') + '</nav>';
    if (mode.id === 'field') html += '<p class="pk-warn">作業手順書・取扱説明書の代わりではありません。迷ったら原本と会社の手順で確かめます。</p>';
    if (mode.id === 'train') {
      var ds = p.drills || [];
      html += ds.length ? '<div class="item-list">' + ds.map(function (d, i) {
        var kind = { order: '並べる', choice: '選ぶ', amida: 'あみだ' }[d.type];
        return '<a class="item-row" href="#pack-' + esc(p.id) + '~train~' + i + '"><span class="item-main"><span class="item-name">' + esc(d.title || kind) + '</span><span class="item-sum">' + kind + (d.type === 'choice' ? '・' + (d.questions || []).length + '問' : '') + '</span></span><span class="chev" aria-hidden="true">›</span></a>';
      }).join('') + '</div>' : '<p class="muted">このパックには、まだ練習がありません。</p>';
    } else {
      html += mode.keys.map(function (k) { return sectionHtml(p, ctx.notes, k, mode.open.indexOf(k) >= 0); }).join('');
    }
    // 原本（資料）と、パックの出どころ
    html += '<h2 class="group-title">根拠・記録</h2><section class="panel"><h2>このパックの元にした資料</h2><ul class="points">' + (p.madeFrom || []).map(function (m) {
      return '<li>' + esc(m.doc) + (m.edition ? '（' + esc(m.edition) + '）' : '') + (m.date ? ' ' + esc(m.date) : '') + '</li>';
    }).join('') + '</ul><p class="muted small">パックの版：' + esc(p.packVersion || '—') + '。説明書の文章・図は写さず、技術的な事実を自分の言葉でまとめています。</p>' +
      '<h3 class="sub-h">原本（この端末の資料）</h3>' + (ctx.linkedDocs.length ? '<ul class="sources">' + ctx.linkedDocs.map(function (d) {
        return '<li><a class="source" href="#doc-' + esc(d.id) + '"><span class="doc-kind">' + esc(d.kind) + '</span><span class="doc-name">' + esc(d.name) + '</span></a></li>';
      }).join('') + '</ul>' : '<p class="muted small">まだつないでいません。</p>') +
      (ctx.docs.length ? '<label class="ed-field"><span class="ed-label">資料をつなぐ</span><select data-pk-doc><option value="">選ぶ</option>' + ctx.docs.map(function (d) {
        return '<option value="' + esc(d.id) + '">' + esc(d.name) + '</option>';
      }).join('') + '</select></label>' : '<p class="muted small">PDFは「追加」の資料から、この端末に入れられます。</p>') +
      '<h3 class="sub-h">手持ちの機器</h3><label class="ed-field"><span class="ed-label">管理ID（SOLVIAの測定器台帳と合わせる。製造番号・校正日は SOLVIA で持つ）</span><input data-pk-ledger value="' + esc(ctx.owned.ledgerId || '') + '" autocomplete="off"></label></section>';
    if (ctx.tool) html += '<a class="btn more-link" href="#tool-' + esc(ctx.tool.id) + '">道具置き場「' + esc(ctx.tool.name) + '」へ</a>';
    return html;
  }

  // 練習：選ぶ（記号当て・ボタンの役目当てなど）
  function choiceHtml(p, d, st) {
    var qs = d.questions || [];
    return '<div class="pk-quiz">' + qs.map(function (q, i) {
      var a = st[i];
      var h = '<section class="lsec pk-q"><p class="pk-qtext"><span class="am-no on">' + (i + 1) + '</span>' + esc(q.q) + '</p><div class="lchoices">' +
        q.choices.map(function (c, j) {
          var cls = a == null ? '' : j === q.answer ? ' good' : j === a ? ' bad' : '';
          return '<button type="button" class="pk-choice' + cls + '" data-pk-q="' + i + '" data-v="' + j + '"' + (a != null ? ' disabled' : '') + '>' + esc(c) + '</button>';
        }).join('') + '<button type="button" class="pk-choice pk-dunno" data-pk-q="' + i + '" data-v="-1"' + (a != null ? ' disabled' : '') + '>分からない：答えを見る</button></div>';
      if (a != null) h += '<p class="pk-ans ' + (a === q.answer || a === -1 ? 'good' : 'again') + '">' + (a === q.answer ? 'そのとおり。' : a === -1 ? '答え：' + esc(q.choices[q.answer]) + '。' : 'ちがいます。答え：' + esc(q.choices[q.answer]) + '。') +
        esc(q.why || '') + (q.src ? '<small>根拠：' + esc(srcText({ src: q.src }, p)) + '</small>' : '') + '</p>';
      return h + '</section>';
    }).join('') + '</div>';
  }

  // 新しく来たパックの中身を、そのまま置き換える前に、何が変わるかの短い説明
  function diff(oldP, newP) {
    if (!oldP) return '新しく入れます。';
    return '同じ id のパックがあります（今：' + (oldP.packVersion || '版なし') + ' → 新：' + (newP.packVersion || '版なし') + '）。置き換えても、確認状態と当社運用は残ります。';
  }

  // 公開のアプリで器を確かめるための、架空の見本パック（メーカー名・型番なし）
  var SAMPLE = {
    format: 'gk-pack', formatVersion: 1, id: 'sample-megger', tool: 'megger',
    name: '見本の絶縁抵抗計（架空）', maker: '架空', kind: '絶縁抵抗計', packVersion: '見本',
    madeFrom: [{ doc: '架空の説明書', edition: '見本', date: '' }],
    sections: {
      parts: [{ id: 'p1', title: '回すつまみ（架空）', body: '測る電圧を選ぶ。これは器を確かめるための架空の中身です。', basis: 'maker', src: { page: '1' } }],
      precheck: [
        { id: 'c1', title: '線のきずを見る', body: '架空の例。', basis: 'general' },
        { id: 'c2', title: '電池の残りを見る', body: '架空の例。', basis: 'general' }
      ],
      safety: [{ id: 's1', title: '電気の来ている所では測らない', body: '架空の例。実物は説明書で確かめる。', basis: 'general' }],
      principle: [{ id: 'r1', title: '電圧をかけて、流れた電流から抵抗を求める', body: '一般の考え方（架空の見本パック）。', basis: 'general' }]
    },
    drills: [
      { type: 'order', title: '使う前の点検を並べる（架空）', lead: '架空の見本。', steps: [[1, '線のきずを見る', '目で見る所から。'], [1, '電池の残りを見る', '同じ段。'], [2, '線をつないで0になるか', '動くかを確かめる。']] },
      { type: 'choice', title: '表示の意味（架空）', questions: [{ q: '架空の記号「○」の意味は？', choices: ['電池が少ない', '測っている'], answer: 1, why: '架空の見本の問題です。' }] }
    ]
  };

  window.GK_PACKS = { SECTIONS: SECTIONS, MODES: MODES, BASIS: BASIS, STATE: STATE, check: check, pageHtml: pageHtml, choiceHtml: choiceHtml, diff: diff, srcText: srcText, SAMPLE: SAMPLE };
})();
