// 第2段階：項目を画面で書き直す（入力は自動で保存）。
// 入力欄の中身は、画面に出すときに必ず esc で文字にする（読み込んだ文章や入力をそのまま差し込まない）。
// 形：data-f＝項目の欄、data-sf／data-vf／data-cf＝手順・数値・過去事例の行の欄。行の番号は data-i。
(function () {
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function lines(arr) { return esc((arr || []).join('\n')); }
  function area(f, label, val, rows, hint) {
    var id = 'ed-' + f;
    return '<div class="ed-field"><label for="' + id + '">' + label + '</label>' + (hint ? '<small>' + hint + '</small>' : '') +
      '<textarea id="' + id + '" data-f="' + f + '" rows="' + (rows || 3) + '">' + val + '</textarea></div>';
  }
  function btn(act, i, text, cls, label) {
    return '<button type="button" class="btn ' + (cls || '') + '" data-ed="' + act + '"' + (i != null ? ' data-i="' + i + '"' : '') + (label ? ' aria-label="' + label + '"' : '') + '>' + text + '</button>';
  }

  // 設備の枝を選ぶ。上の枝ごとに1行。いくつ選んでもよい（同じ項目を2つ以上の枝に付けられる）
  function nodePick(it, T) {
    var on = it.nodes || [];
    function chip(n, label) {
      var o = on.indexOf(n.id) >= 0;
      return '<button type="button" class="freq-btn' + (o ? ' on' : '') + '" data-ed="node" data-v="' + esc(n.id) + '" aria-pressed="' + o + '">' + esc(label) + '</button>';
    }
    var root = T.NODES.filter(function (n) { return !n.parent; })[0];
    return '<div class="ed-field"><span class="ed-label">設備の枝（どの設備の話か。いくつ選んでもよい）</span>' +
      '<small>選ぶと、その設備のページに出ます。蓄電所の設備でない話（パネル・高圧・計測器）は選ばなくてよい</small>' +
      '<div class="ed-tree"><div class="ed-chips">' + chip(root, '蓄電所（全体）') + '</div>' +
      T.children(root.id).map(function (top) {
        return '<div class="ed-chips ed-branch">' + chip(top, T.short(top)) + T.children(top.id).map(function (c) { return chip(c, '› ' + T.short(c)); }).join('') + '</div>';
      }).join('') + '</div></div>';
  }

  window.GK_EDITOR = {
    // ctx：{ fields：[{id,name,shelfName}], tools：[{id,name}] }
    html: function (it, ctx) {
      var h = '<div class="ed-bar" role="status"><b>書き直し中</b><span id="ed-saved" class="ed-saved">入力すると自動で保存します</span>' + btn('done', null, '終える', 'primary') + '</div>';
      h += '<div class="ed" data-editor>';
      // 基本
      h += '<section class="panel"><h2>基本</h2>' +
        '<div class="ed-field"><label for="ed-name">項目の名前</label><input id="ed-name" data-f="name" value="' + esc(it.name) + '"></div>' +
        '<div class="ed-field"><label for="ed-aliases">別名（検索用。「、」で区切る）</label><input id="ed-aliases" data-f="aliases" value="' + esc((it.aliases || []).join('、')) + '"></div>' +
        '<div class="ed-field"><label for="ed-field">棚・分野</label><select id="ed-field" data-f="field">' + ctx.fields.map(function (f) {
          return '<option value="' + esc(f.id) + '"' + (f.id === it.field ? ' selected' : '') + '>' + esc(f.shelfName + ' → ' + f.name) + '</option>';
        }).join('') + '</select></div>' +
        '<div class="ed-field"><span class="ed-label">中身（本人が確かめたか）</span><div class="ed-seg">' +
        '<button type="button" class="freq-btn' + (it.status === 'checked' ? ' on' : '') + '" data-ed="status" data-v="checked" aria-pressed="' + (it.status === 'checked') + '">確認済み</button>' +
        '<button type="button" class="freq-btn' + (it.status !== 'checked' ? ' on' : '') + '" data-ed="status" data-v="needs-check" aria-pressed="' + (it.status !== 'checked') + '">下書き</button></div></div>' +
        (ctx.isDaily ? '<div class="ed-field"><span class="ed-label">現場との照合（この現場のやり方・設備と照らし合わせたか）</span><div class="ed-seg">' +
        '<button type="button" class="freq-btn' + (it.siteCheck === 'done' ? ' on' : '') + '" data-ed="site" data-v="done" aria-pressed="' + (it.siteCheck === 'done') + '">照合済み</button>' +
        '<button type="button" class="freq-btn' + (it.siteCheck !== 'done' ? ' on' : '') + '" data-ed="site" data-v="" aria-pressed="' + (it.siteCheck !== 'done') + '">未照合</button></div></div>' : '') +
        '<div class="ed-field"><span class="ed-label">使う道具</span><div class="ed-chips">' + ctx.tools.map(function (t) {
          var on = (it.tools || []).indexOf(t.id) >= 0;
          return '<button type="button" class="freq-btn' + (on ? ' on' : '') + '" data-ed="tool" data-v="' + t.id + '" aria-pressed="' + on + '">' + esc(t.name) + '</button>';
        }).join('') + '</div></div>' + (ctx.tree ? nodePick(it, ctx.tree) : '') + '</section>';
      // 文章の区切り
      h += '<section class="panel"><h2>要点・安全の注意・確かめるところ</h2>' +
        area('summary', '要点', lines(it.summary), 3, '1行に1つ。3行くらい') +
        area('safety', '安全の注意', lines(it.safety), 3, '1行に1つ。まとめページでいつも開いて出ます') +
        area('checks', '確かめるところ', lines(it.checks), 3, '1行に1つ') + '</section>';
      // 手順書
      h += '<section class="panel"><h2>手順書</h2><ol class="ed-rows">' + (it.steps || []).map(function (st, i, a) {
        return '<li class="ed-row" data-step-i="' + i + '"><div class="ed-rowhead"><b>手順' + (i + 1) + '</b><span class="ed-move">' +
          btn('step-up', i, '↑', '', '手順' + (i + 1) + 'を上へ') + btn('step-down', i, '↓', '', '手順' + (i + 1) + 'を下へ') + btn('step-del', i, '消す', 'danger', '手順' + (i + 1) + 'を消す') + '</span></div>' +
          '<label class="sr-only" for="ed-st' + i + '">手順' + (i + 1) + 'の中身</label><textarea id="ed-st' + i + '" data-sf="text" rows="2">' + esc(st.text) + '</textarea>' +
          '<label class="ed-sub" for="ed-sc' + i + '">注意（なければ空）</label><input id="ed-sc' + i + '" data-sf="caution" value="' + esc(st.caution) + '"></li>';
      }).join('') + '</ol>' + btn('step-add', null, '＋ 手順を足す') + '</section>';
      // 大事な数値
      h += '<section class="panel"><h2>大事な数値</h2><div class="ed-rows">' + (it.values || []).map(function (v, i) {
        return '<div class="ed-row" data-val-i="' + i + '"><div class="ed-rowhead"><b>' + (i + 1) + '</b><span class="ed-move">' + btn('val-del', i, '消す', 'danger', '数値' + (i + 1) + 'を消す') + '</span></div>' +
          '<div class="ed-grid">' +
          '<label>項目<input data-vf="name" value="' + esc(v.name) + '"></label>' +
          '<label>値<input data-vf="value" value="' + esc(v.value) + '"></label>' +
          '<label>単位<input data-vf="unit" value="' + esc(v.unit) + '"></label>' +
          '<label>種類<select data-vf="kind"><option value=""' + (!v.kind ? ' selected' : '') + '>（未選択）</option>' + window.GK_KINDS.map(function (k) { return '<option' + (v.kind === k ? ' selected' : '') + '>' + esc(k) + '</option>'; }).join('') +
          (v.kind && window.GK_KINDS.indexOf(v.kind) < 0 ? '<option selected>' + esc(v.kind) + '</option>' : '') + '</select></label>' +
          '<label>条の番号<input data-vf="article" value="' + esc(v.article) + '"></label>' +
          '<label>確かめた日<input type="date" data-vf="checkedOn" value="' + esc(v.checkedOn || '') + '"></label>' +
          '<label class="wide">出どころ<input data-vf="source" value="' + esc(v.source) + '"></label></div></div>';
      }).join('') + '</div>' + btn('val-add', null, '＋ 数値を足す') + '<p class="hint">確かめた日を入れると「要確認」の印が外れます。</p></section>';
      // 過去事例
      h += '<section class="panel"><h2>過去事例</h2><div class="ed-rows">' + (it.cases || []).map(function (cs, i) {
        return '<div class="ed-row" data-case-i="' + i + '"><div class="ed-rowhead"><b>' + (i + 1) + '</b><span class="ed-move">' + btn('case-del', i, '消す', 'danger', '事例' + (i + 1) + 'を消す') + '</span></div>' +
          '<label>起きたこと<textarea data-cf="what" rows="2">' + esc(cs.what) + '</textarea></label>' +
          '<label>原因<textarea data-cf="cause" rows="2">' + esc(cs.cause) + '</textarea></label>' +
          '<label>対策<textarea data-cf="action" rows="2">' + esc(cs.action) + '</textarea></label>' +
          '<div class="ed-grid"><label class="wide">出どころのリンク（https://…）<input data-cf="url" inputmode="url" value="' + esc(cs.url) + '"></label>' +
          '<label>調べた日<input type="date" data-cf="checkedOn" value="' + esc(cs.checkedOn || '') + '"></label></div></div>';
      }).join('') + '</div>' + btn('case-add', null, '＋ 事例を足す') + '</section>';
      // 元資料（資料のページで登録した PDF・写真とつなぐ）
      h += '<section class="panel"><h2>元資料</h2><div class="ed-rows">' + (it.sources || []).map(function (r, i) {
        return '<div class="ed-row" data-src-i="' + i + '"><div class="ed-rowhead"><b>' + (i + 1) + '</b><span class="ed-move">' + btn('src-del', i, '外す', 'danger', '元資料' + (i + 1) + 'を外す') + '</span></div>' +
          '<div class="ed-grid"><label class="wide">資料<select data-rf="doc"><option value="">（選ぶ）</option>' + (ctx.docs || []).map(function (d) {
            return '<option value="' + esc(d.id) + '"' + (d.id === r.doc ? ' selected' : '') + '>' + esc(d.name) + '</option>';
          }).join('') + (r.doc && !(ctx.docs || []).some(function (d) { return d.id === r.doc; }) ? '<option value="' + esc(r.doc) + '" selected>（見つからない資料）</option>' : '') + '</select></label>' +
          '<label class="wide">ページ（なくてよい）<input data-rf="pages" value="' + esc(r.pages || '') + '" placeholder="例 12〜15"></label></div>' +
          (!r.doc && r.text ? '<p class="muted small">もとの書き方：' + esc(r.text) + '</p>' : '') + '</div>';
      }).join('') + '</div><div class="btn-row">' + btn('src-add', null, '＋ 資料をつなぐ') +
        '<a class="btn" href="#docs-add-' + esc(it.id) + '">新しい資料を登録してつなぐ</a></div></section>';
      // メモ
      h += '<section class="panel"><h2>メモ</h2>' + area('memo', 'メモ', esc(it.memo || ''), 4) + '</section>';
      // ごみ箱
      h += '<section class="panel"><h2>この項目を消す</h2><p class="muted">ごみ箱に入れます。30日のあいだは設定から戻せます。</p><div class="btn-row" id="ed-trash-row">' + btn('trash-ask', null, 'ごみ箱に入れる', 'danger') + '</div></section>';
      h += '<div class="btn-row">' + btn('done', null, '書き直しを終える', 'primary') + '</div></div>';
      return h;
    },
    // 入力欄の中身を、項目に書き戻す
    read: function (root, it) {
      function v(sel) { var e = root.querySelector(sel); return e ? e.value : null; }
      function ls(sel) { var t = v(sel); return t == null ? null : t.split(/\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
      var name = v('[data-f="name"]'); if (name != null && name.trim()) it.name = name.trim();
      var al = v('[data-f="aliases"]'); if (al != null) it.aliases = al.split(/[、,，]/).map(function (x) { return x.trim(); }).filter(Boolean);
      var fd = v('[data-f="field"]'); if (fd) it.field = fd;
      ['summary', 'safety', 'checks'].forEach(function (k) { var l = ls('[data-f="' + k + '"]'); if (l) it[k] = l; });
      var memo = v('[data-f="memo"]'); if (memo != null) it.memo = memo;
      root.querySelectorAll('[data-step-i]').forEach(function (row) {
        var st = it.steps[+row.getAttribute('data-step-i')]; if (!st) return;
        st.text = row.querySelector('[data-sf="text"]').value; st.caution = row.querySelector('[data-sf="caution"]').value;
      });
      root.querySelectorAll('[data-val-i]').forEach(function (row) {
        var x = it.values[+row.getAttribute('data-val-i')]; if (!x) return;
        row.querySelectorAll('[data-vf]').forEach(function (e) { var k = e.getAttribute('data-vf'); x[k] = k === 'checkedOn' ? (e.value || null) : e.value; });
      });
      root.querySelectorAll('[data-src-i]').forEach(function (row) {
        var x = it.sources[+row.getAttribute('data-src-i')]; if (!x) return;
        x.doc = row.querySelector('[data-rf="doc"]').value || x.doc || ''; x.pages = row.querySelector('[data-rf="pages"]').value;
      });
      root.querySelectorAll('[data-case-i]').forEach(function (row) {
        var x = it.cases[+row.getAttribute('data-case-i')]; if (!x) return;
        row.querySelectorAll('[data-cf]').forEach(function (e) { var k = e.getAttribute('data-cf'); x[k] = k === 'checkedOn' ? (e.value || null) : e.value; });
      });
    }
  };
})();
