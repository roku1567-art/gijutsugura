// 技術蔵：画面の行き来と、まとめページの表示。
var GK_APP_VERSION = '1.22';
// 画面のアドレス：#home / #shelf-<棚> / #field-<分野> / #item-<項目> / #docs / #docs-add(-<項目>) / #doc-<資料> / #search / #add / #config
(function () {
  var data = window.GK_STORE.load();
  var ICON = window.GK_ICONS;
  var GROUP_NAME = { proc: '操作・手順', trouble: '設備別のトラブル', test: '試験方法' };
  var STATUS = {
    checked: { label: '確認済み', cls: 'ok' },
    'needs-check': { label: '要確認', cls: 'warn' }
  };
  var checks = {}; // 手順のチェック（画面を開いている間だけ覚える）
  // いま選んでいる場面（竣工・年次・日常・トラブル。空＝すべて）。この端末に覚える
  var SCENE_KEY = 'gijutsugura.scene';
  var curScene = '';
  try { curScene = localStorage.getItem(SCENE_KEY) || ''; } catch (e) {}
  if (!window.GK_SCENE_NAME[curScene]) curScene = '';
  function inScene(it) { return !curScene || (it.scenes || []).indexOf(curScene) >= 0; }
  function sceneChips(it) {
    return (it.scenes || []).map(function (x) { return '<span class="mark-scene s-' + x + '">' + window.GK_SCENE_NAME[x] + '</span>'; }).join('');
  }
  function scenePicker(label) {
    return '<div class="scene-pick" role="group" aria-label="' + label + '">' +
      [{ id: '', name: 'すべて' }].concat(window.GK_SCENES).map(function (x) {
        var on = curScene === x.id;
        return '<button type="button" class="scene-btn' + (x.id ? ' s-' + x.id : '') + (on ? ' on' : '') + '" data-scene-set="' + x.id + '" aria-pressed="' + on + '">' + x.name + '</button>';
      }).join('') + '</div>';
  }
  // 箱庭に置く道具：場面の計画に出てくる道具のうち、決めた順で3つ
  function hakoOpts() {
    var site = data.site || window.GK_SITE_DEFAULT();
    if (!curScene) return { site: site, tools: [] };
    var plan = window.GK_PLAN_BUILD(curScene, site);
    return { site: site, tools: (window.GK_PLAN_PROPS[curScene] || []).filter(function (t) { return plan.tools.indexOf(t) >= 0; }).slice(0, 3) };
  }
  function sceneBanner() {
    if (!curScene) return '';
    return '<p class="scene-banner"><span>「<b>' + window.GK_SCENE_NAME[curScene] + '</b>」の場面の項目だけを出しています</span><button type="button" class="btn" data-scene-set="">すべて出す</button></p>';
  }

  var view = document.getElementById('view');
  var menu = document.getElementById('menu');

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function icon(key, cls) {
    return '<svg class="' + (cls || 'eq') + '" viewBox="0 0 24 24" aria-hidden="true">' + (ICON[key] || '') + '</svg>';
  }
  function byOrder(a, b) { return a.order - b.order; }
  function shelf(id) { return data.shelves.filter(function (s) { return s.id === id; })[0]; }
  function field(id) { return data.fields.filter(function (f) { return f.id === id; })[0]; }
  function item(id) { return data.items.filter(function (i) { return i.id === id; })[0]; }
  function doc(id) { return data.docs.filter(function (d) { return d.id === id; })[0]; }
  function fieldsOf(shelfId, group) {
    return data.fields.filter(function (f) { return f.shelf === shelfId && (!group || f.group === group); }).sort(byOrder);
  }
  var FREQ_ORDER = { high: 0, mid: 1, '': 2, low: 3 };
  function itemsOf(fieldId) {
    return data.items.filter(function (i) { return i.field === fieldId; }).map(function (it, n) { return { it: it, n: n }; })
      .sort(function (a, b) { return (FREQ_ORDER[a.it.freq || ''] - FREQ_ORDER[b.it.freq || '']) || (a.n - b.n); })
      .map(function (x) { return x.it; });
  }
  // 小さな印：社内の記録から作った項目／よく起きる度合い
  function marks(it) {
    return sceneChips(it) + (it.internal ? '<span class="mark-internal">社内の記録</span>' : '') +
      (it.freq ? '<span class="mark-freq f-' + it.freq + '">' + window.GK_FREQ[it.freq] + '</span>' : '');
  }
  function itemCountOfShelf(shelfId) {
    return fieldsOf(shelfId).reduce(function (n, f) { return n + itemsOf(f.id).length; }, 0);
  }
  function fmtDate(iso) {
    if (!iso) return '—';
    var p = iso.slice(0, 10).split('-');
    return p[0] + '年' + Number(p[1]) + '月' + Number(p[2]) + '日';
  }
  function crumbs(list) {
    return '<nav class="crumbs" aria-label="現在の場所">' + list.map(function (c, i) {
      var last = i === list.length - 1;
      return last ? '<span aria-current="page">' + esc(c[0]) + '</span>' : '<a href="' + c[1] + '">' + esc(c[0]) + '</a>';
    }).join('<span class="sep" aria-hidden="true">›</span>') + '</nav>';
  }
  // 札は軸ごとに分ける（設計思想：1つの記号に複数の意味を持たせない）
  //  中身：下書き／確認済み／見出しだけ  ・ 出典：確定／一部確定／未確認／記録なし ・ 現場との照合：照合済み／未照合（日常の棚だけ）
  //  色の役目：緑＝済んでいる、黄＝気を付ける、灰＝まだ手を付けていない（気付かせる必要は小さい）
  function axes(it) {
    var content = it.stub && !(it.summary || []).length ? { label: '見出しだけ', cls: 'gray' } :
      it.status === 'checked' ? { label: '確認済み', cls: 'ok' } : { label: it.sample ? '下書き（見本）' : '下書き', cls: 'warn' };
    var tc = { '確定': 0, '一般': 0, '未確認': 0 }, vOk = 0, vNo = 0;
    (it.topics || []).forEach(function (t) { tc[t.status in tc ? t.status : '未確認'] += 1; });
    (it.values || []).forEach(function (v) { var empty = !String(v.value || '').replace(/[（）()]|空欄/g, '').trim(); if (v.checkedOn && !empty) vOk += 1; else vNo += 1; });
    var ok = tc['確定'] + vOk, all = ok + tc['一般'] + tc['未確認'] + vNo, parts = [];
    if (it.topics && it.topics.length) parts.push('話題：確定' + tc['確定'] + '・一般' + tc['一般'] + '・未確認' + tc['未確認']);
    if (vOk + vNo) parts.push('数値：確かめた' + vOk + '・未確認' + vNo);
    var source = !all ? { label: '記録なし', cls: 'gray' } : ok === all ? { label: '確定', cls: 'ok' } : ok ? { label: '一部確定', cls: 'warn' } : { label: '未確認', cls: 'warn' };
    source.detail = parts.join('／');
    var f = field(it.field), site = f && f.shelf === 'daily' ? (it.siteCheck === 'done' ? { label: '照合済み', cls: 'ok' } : { label: '未照合', cls: 'gray' }) : null;
    return { content: content, source: source, site: site };
  }
  // 一覧の札：中身と出典の2つだけ（大まかに見る）
  function badge(it) {
    if (!it || typeof it !== 'object') { var s0 = STATUS[it] || STATUS['needs-check']; return '<span class="badge ' + s0.cls + '">' + s0.label + '</span>'; }
    var a = axes(it);
    return '<span class="badges"><span class="badge ' + a.content.cls + '">' + a.content.label + '</span>' +
      '<span class="badge ' + a.source.cls + '" title="出典">出典 ' + a.source.label + '</span></span>';
  }
  // まとめページの札：3つの軸を、名前つきで並べる。見方は畳んでおく
  function axesRow(it) {
    var a = axes(it);
    function chip(name, x) { return '<span class="axis"><small>' + name + '</small><span class="badge ' + x.cls + '">' + x.label + '</span></span>'; }
    return '<div class="axes">' + chip('中身', a.content) + chip('出典', a.source) + (a.site ? chip('現場との照合', a.site) : '') + '</div>' +
      (a.source.detail ? '<p class="axes-detail">' + esc(a.source.detail) + '</p>' : '') +
      (it.draftNote ? '<p class="axes-note">' + esc(String(it.draftNote).replace(/^下書き：/, '')) + '</p>' :
        it.sample && it.status !== 'checked' ? '<p class="axes-note">アプリに入っている見本の文章です。現場で使う前に確かめて、書き換えてください。</p>' : '') +
      '<details class="axes-help"><summary>札の見方</summary><ul>' +
      '<li><b>中身</b>：下書き＝まだ本人が確かめていない（見本＝アプリに入っている文章）／確認済み＝本人が中身を確かめた／見出しだけ＝中身がまだない</li>' +
      '<li><b>出典</b>：話題と大事な数値の、出典の確かさ。確定＝公式の原文で確かめた／一部確定＝確かめていないものが残る／未確認＝まだ1つも確かめていない／記録なし＝話題も数値もない</li>' +
      (a.site ? '<li><b>現場との照合</b>：この現場（自社の蓄電所）のやり方・設備と照らし合わせたか</li>' : '') +
      '<li>色：緑＝済んでいる／黄＝気を付ける／灰＝まだ手を付けていない</li></ul></details>';
  }
  // 外へのリンク・写真は http(s) と画像データだけ通す（読み込んだ文章に危ないアドレスが入っていても動かない）
  function safeUrl(u, img) {
    u = String(u || '').trim();
    if (/^https?:\/\//i.test(u)) return u;
    if (img && /^data:image\/(png|jpe?g|webp|gif);/i.test(u)) return u;
    return '';
  }
  function later(text) {
    return '<p class="later"><span class="later-tag">準備中</span>' + esc(text) + '</p>';
  }

  // ---- 最近見た・★（第2段階）----
  // k：'item' 項目 / 'doc' 資料。消した記録は出さない（記録は残しておき、表示のときに外す）
  function recOf(k, id) { return k === 'item' ? item(id) : doc(id); }
  function noteSeen(k, id) {
    data.recent = (data.recent || []).filter(function (r) { return !(r.k === k && r.id === id); });
    data.recent.unshift({ k: k, id: id, at: new Date().toISOString() });
    data.recent = data.recent.slice(0, 8);
    window.GK_STORE.save(data);
  }
  function isStar(k, id) { return (data.stars || []).some(function (r) { return r.k === k && r.id === id; }); }
  function starBtn(k, id) {
    var on = isStar(k, id);
    return '<button type="button" class="btn star-btn' + (on ? ' on' : '') + '" data-star="' + k + ':' + esc(id) + '" aria-pressed="' + on + '">' + (on ? '★ よく使う' : '☆ よく使うに入れる') + '</button>';
  }
  function quickRow(r) {
    var x = recOf(r.k, r.id); if (!x) return '';
    if (r.k === 'item') { var f = field(x.field); return '<a class="item-row" href="#item-' + esc(x.id) + '"><span class="item-main"><span class="item-name">' + esc(x.name) + '</span><span class="item-sum">' + esc(f ? shelf(f.shelf).name + ' ・ ' + f.name : '') + '</span></span></a>'; }
    return '<a class="item-row" href="#doc-' + esc(x.id) + '"><span class="item-main"><span class="item-name"><span class="doc-kind' + (x.kind === '写真' ? ' photo' : '') + '">' + esc(x.kind) + '</span> ' + esc(x.name) + '</span><span class="item-sum">資料</span></span></a>';
  }
  function quickHtml() {
    var st = (data.stars || []).filter(function (r) { return recOf(r.k, r.id); });
    var rc = (data.recent || []).filter(function (r) { return recOf(r.k, r.id) && !isStar(r.k, r.id); }).slice(0, 4);
    if (!st.length && !rc.length) return '';
    return '<section class="quick" aria-label="よく使う・最近見た">' +
      (st.length ? '<h2 class="group-title">★ よく使う</h2><div class="item-list">' + st.map(quickRow).join('') + '</div>' : '') +
      (rc.length ? '<h2 class="group-title">最近見た</h2><div class="item-list">' + rc.map(quickRow).join('') + '</div>' : '') + '</section>';
  }

  // ---- ホーム ----
  function renderHome() {
    var daily = shelf('daily'), general = shelf('general');
    var dailyFields = fieldsOf('daily');
    var html = '';
    html += '<h1 class="sr-only">技術蔵 ホーム</h1>' + searchForm('home-q', '') + quickHtml() +
      '<section class="scene-home" aria-label="場面"><h2 class="scene-h">いまの場面</h2>' + scenePicker('いまの場面') +
      (curScene ? '<p class="scene-note">' + esc(window.GK_SCENES.filter(function (x) { return x.id === curScene; })[0].note) + '</p>' : '') + '</section>' +
      window.GK_HAKONIWA.sceneHtml(curScene, hakoOpts());
    // 絵を探さなくても選べるように、設備を文字のボタンでも出す（暗い所・手袋・急ぐとき）
    html += '<nav class="equip-list" aria-label="設備の一覧">' + window.GK_HAKONIWA.equipFor(curScene, hakoOpts()).map(function (e) {
      return '<button type="button" class="equip-btn" data-equip-open="' + e.id + '">' + icon(e.icon) + '<span>' + esc(e.name) + '</span></button>';
    }).join('') + '</nav>';
    if (curScene) {
      var pl = window.GK_PLAN_BUILD(curScene, data.site || window.GK_SITE_DEFAULT());
      html += '<section class="scene-list"><h2 class="group-title">「' + window.GK_SCENE_NAME[curScene] + '」の流れ（' + pl.steps.length + '工程）</h2>' +
        '<ol class="flow-mini">' + pl.steps.slice(0, 5).map(function (st) { return '<li>' + esc(st.title) + '</li>'; }).join('') + (pl.steps.length > 5 ? '<li class="more">ほか' + (pl.steps.length - 5) + '工程</li>' : '') + '</ol>' +
        '<a class="btn primary more-link" href="#plan">この現場の計画を組み立てる（流れ・持ち物）</a></section>';
      var sItems = data.items.filter(inScene).sort(function (a, b) { return (FREQ_ORDER[a.freq || ''] - FREQ_ORDER[b.freq || '']); });
      html += '<section class="scene-list"><h2 class="group-title">「' + window.GK_SCENE_NAME[curScene] + '」で使う項目（' + sItems.length + '件）</h2>' +
        (sItems.length ? '<div class="item-list">' + sItems.slice(0, 6).map(function (it) {
          var f = field(it.field);
          return '<a class="item-row" href="#item-' + it.id + '"><span class="item-main"><span class="item-name">' + esc(it.name) + '</span><span class="item-sum">' + esc(shelf(f.shelf).name + ' ・ ' + f.name) + '</span></span>' + badge(it) + '</a>';
        }).join('') + '</div>' : '<p class="muted">まだありません。項目のページで場面の印を付けると、ここに出ます。</p>') +
        (sItems.length > 6 ? '<a class="btn more-link" href="#scene-' + curScene + '">すべて見る（' + sItems.length + '件）</a>' : '') +
        '<a class="btn more-link" href="#tools-' + curScene + '">「' + window.GK_SCENE_NAME[curScene] + '」の道具を見る</a></section>';
    }
    html += '<nav class="home-links" aria-label="道具と図鑑">' +
      '<a class="home-link" href="#tools">' + icon('toolbox') + '<span><b>道具置き場</b><small>測定器を場面で選ぶ</small></span></a>' +
      '<a class="home-link" href="#zukan">' + icon('meter') + '<span><b>しくみ図鑑</b><small>電気の動きを絵で見る</small></span></a>' +
      '<a class="home-link wide" href="#node-site">' + icon('battery') + '<span><b>設備から探す</b><small>蓄電所のツリー：系統との境 → ダウントランス → PCS → 蓄電池 …</small></span></a>' +
      '<a class="home-link wide" href="#learn">' + icon('comm') + '<span><b>保安の練習</b><small>出力ゼロの手がかり集め・通信断の調査・判断室（仮想の教材）</small></span></a>' +
      '<a class="home-link wide" href="#howto">' + icon('tester') + '<span><b>使い方を動きで見る</b><small>道具ごとの使い方を、動く絵で順に（一覧）</small></span></a></nav>';

    html += '<section class="shelf-block">' +
      '<a class="shelf-head" href="#shelf-daily"><span class="shelf-name">' + esc(daily.name) + '</span>' +
      '<span class="role main">' + esc(daily.role) + '</span><span class="shelf-note">' + esc(daily.note) + '</span><span class="chev" aria-hidden="true">›</span></a>' +
      '<div class="tiles">' + dailyFields.map(function (f) {
        var n = itemsOf(f.id).length;
        return '<a class="tile" href="#field-' + f.id + '">' + icon(f.icon) + '<span class="tile-name">' + esc(f.name) + '</span>' +
          '<span class="tile-count">' + n + '</span></a>';
      }).join('') + '</div></section>';

    html += '<a class="shelf-head solo" href="#shelf-general"><span class="shelf-name">' + esc(general.name) + '</span>' +
      '<span class="role">' + esc(general.role) + '</span><span class="shelf-note">' + esc(general.note) + '</span><span class="chev" aria-hidden="true">›</span></a>';

    html += '<div class="stats">' +
      '<a class="stat" href="#shelf-daily"><span class="stat-label">項目</span><span class="stat-num">' + data.items.length + '</span><span class="stat-unit">件</span></a>' +
      '<a class="stat" href="#docs"><span class="stat-label">資料</span><span class="stat-num">' + data.docs.length + '</span><span class="stat-unit">冊</span></a>' +
      '</div>';
    html += '<p class="foot">この端末に保存 ・ AI 未接続</p>';
    view.innerHTML = html;
    hako = window.GK_HAKONIWA.bind(view.querySelector('.hako'), {
      shelf: shelf, field: field, fieldsOf: fieldsOf, itemsOf: itemsOf, badge: badge, items: function () { return data.items; },
      docs: function () { return data.docs; }
    });
  }
  var hako = null;

  // ---- 棚（日常／一般） ----
  function renderShelf(id) {
    var s = shelf(id);
    if (!s) return renderMissing();
    var html = crumbs([['ホーム', '#home'], [s.name, '']]);
    html += '<header class="page-head"><h1>' + esc(s.name) + '<span class="role' + (s.role === 'メイン' ? ' main' : '') + '">' + esc(s.role) + '</span></h1>' +
      '<p class="page-note">' + esc(s.note) + '</p></header>';
    html += sceneBanner();
    ['proc', 'trouble', 'test'].forEach(function (g) {
      var list = fieldsOf(id, g);
      if (!list.length) return;
      html += '<h2 class="group-title">' + GROUP_NAME[g] + '</h2><div class="field-list">' + list.map(function (f) {
        var n = itemsOf(f.id).filter(inScene).length;
        return '<a class="field-row" href="#field-' + f.id + '">' + icon(f.icon) + '<span class="field-name">' + esc(f.name) + '</span>' +
          '<span class="count' + (n ? '' : ' zero') + '">' + n + '件</span><span class="chev" aria-hidden="true">›</span></a>';
      }).join('') + '</div>';
    });
    if (!itemCountOfShelf(id)) html += '<p class="empty-note">まだ項目はありません。項目の追加は第2段階でできるようになります。</p>';
    view.innerHTML = html;
  }

  // ---- 項目一覧 ----
  function renderField(id) {
    var f = field(id);
    if (!f) return renderMissing();
    var s = shelf(f.shelf);
    var all = itemsOf(id), list = all.filter(inScene);
    var html = crumbs([['ホーム', '#home'], [s.name, '#shelf-' + s.id], [f.name, '']]);
    html += '<header class="page-head with-icon">' + icon(f.icon, 'eq big') + '<div><p class="page-kicker">' + esc(s.name) + ' ・ ' + GROUP_NAME[f.group] + '</p><h1>' + esc(f.name) + '</h1></div></header>';
    if (f.group === 'test' || f.id === 'relay') html += '<a class="zukan-banner" href="#zukan"><b>しくみ図鑑</b><span>メガ・接地抵抗計・クランプ・試験器などのしくみを、絵と動きで見る</span><span class="chev" aria-hidden="true">›</span></a>';
    if (f.id === 'comm' && window.GK_ANIM['comm-basic']) html += '<a class="zukan-banner" href="#howto-comm-basic"><b>通信のしくみを動きで見る</b><span>ハブ・ルーター・IPアドレス、SIM、現場の全体図（監視・アグリゲーター）</span><span class="chev" aria-hidden="true">›</span></a>';
    if (list.some(function (x) { return x.freq; })) html += '<p class="hint">よく起きる度合いが「多い」項目から順に並べています。</p>';
    html += sceneBanner();
    html += '<a class="btn more-link add-link" href="#add-' + f.id + '">＋ この分野に項目を追加</a>';
    var fdocs = data.docs.filter(function (d) { return d.equip === f.id; });
    if (fdocs.length) html += '<details class="sec"><summary><span class="sec-title">この分野の資料</span><span class="sec-count">' + fdocs.length + '</span><span class="sec-chev" aria-hidden="true"></span></summary><div class="sec-body"><ul class="sources">' + fdocs.map(docRow).join('') + '</ul></div></details>';
    if (!list.length && all.length) {
      html += '<div class="empty"><p>「' + window.GK_SCENE_NAME[curScene] + '」の場面の項目は、この分野にはありません（全部で' + all.length + '件）。</p></div>';
    } else if (!list.length) {
      html += '<div class="empty"><p>この分野にはまだ項目がありません。</p>' + later('「追加」から項目を作れるようになります（第2段階）。') + '</div>';
    } else {
      html += '<div class="item-list">' + list.map(function (it) {
        return '<a class="item-row" href="#item-' + it.id + '"><span class="item-main"><span class="item-name">' + esc(it.name) + '</span>' +
          '<span class="item-sum">' + esc(it.summary[0] || (it.stub ? '見出しだけ（中身はまだ）' : '')) + '</span>' +
          '<span class="item-marks">' + marks(it) + '</span></span>' + badge(it) + '</a>';
      }).join('') + '</div>';
    }
    view.innerHTML = html;
  }

  // ---- まとめページ ----
  function section(key, title, count, body, open) {
    return '<details class="sec" data-sec="' + key + '"' + (open ? ' open' : '') + '><summary><span class="sec-title">' + title + '</span>' +
      (count != null ? '<span class="sec-count">' + count + '</span>' : '') + '<span class="sec-chev" aria-hidden="true"></span></summary>' +
      '<div class="sec-body">' + body + '</div></details>';
  }

  // ---- 書き直し（第2段階） ----
  var editId = null, saveTimer = null;
  function touch(it) { it.edited = true; it.updated = todayStr(); if (it.summary.length || it.steps.length) it.stub = false; }
  function editorRoot() { return view.querySelector('[data-editor]'); }
  function flushEdit() {
    clearTimeout(saveTimer); saveTimer = null;
    var it = editId && item(editId), root = editorRoot();
    if (!it || !root) return;
    window.GK_EDITOR.read(root, it); touch(it); window.GK_STORE.save(data);
    var st = document.getElementById('ed-saved');
    if (st) { var d = new Date(); st.textContent = '保存しました ' + d.getHours() + ':' + ('0' + d.getMinutes()).slice(-2); st.classList.add('ok-text'); }
  }
  function renderEditor(it) {
    var f = field(it.field), s = shelf(f.shelf);
    var fl = [];
    data.shelves.slice().sort(byOrder).forEach(function (sh) { fieldsOf(sh.id).forEach(function (x) { fl.push({ id: x.id, name: x.name, shelfName: sh.name }); }); });
    view.innerHTML = crumbs([[s.name, '#shelf-' + s.id], [f.name, '#field-' + f.id], [it.name, '']]) +
      '<header class="item-head"><h1>' + esc(it.name) + '</h1></header>' +
      window.GK_EDITOR.html(it, { tree: window.GK_TREE, isDaily: (field(it.field) || {}).shelf === 'daily', fields: fl, tools: window.GK_TOOLS.TOOLS.map(function (t) { return { id: t.id, name: t.name }; }), docs: data.docs.map(function (d) { return { id: d.id, name: d.name }; }) });
  }
  // 見本の絵・あみだ（コード側の物）。書き直した見本にも出す
  // 絵で見る：切り替えの札
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-leadtab]'); if (!t) return;
    var box = t.closest('[data-leadtabs]'), n = t.getAttribute('data-leadtab');
    [].forEach.call(box.querySelectorAll('[data-leadtab]'), function (b) { var on = b === t; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    [].forEach.call(box.querySelectorAll('.lt-pane'), function (p) { p.hidden = p.id !== 'lt-p' + n; });
  });
  var seedFigMap = null;
  function seedOf(id) {
    if (!seedFigMap) { seedFigMap = {}; window.GK_SEED().items.forEach(function (x) { seedFigMap[x.id] = { leadFigs: x.leadFigs || null, amida: x.amida || null }; }); }
    return seedFigMap[id] || {};
  }
  function seedLeadFigs(id) { return seedOf(id).leadFigs || null; }
  function renderItem(id) {
    var it = item(id);
    if (!it) return renderMissing();
    if (editId === id) return renderEditor(it);
    var f = field(it.field), s = shelf(f.shelf);
    var html = crumbs([[s.name, '#shelf-' + s.id], [f.name, '#field-' + f.id], [it.name, '']]);
    noteSeen('item', it.id);
    html += '<header class="item-head"><div class="item-title"><h1>' + esc(it.name) + '</h1><button type="button" class="btn edit-btn" data-edit-start>✎ 書き直す</button></div>' +
      '<div class="star-row">' + starBtn('item', it.id) + '</div>' +
      placeRow(it) + axesRow(it) +
      '</header>';

    // 階層（設計思想②）：
    //  1 見えている：題・札・要点・絵で見る ／ いつも開いている：始める前に・安全の注意（安全に関わるので畳まない）
    //  2〜4 畳む：手順書（操作・手順の項目だけ最初から開く）・知っておくこと（題と札だけ。押すと本文）・道具・確かめるところ・数値・動きで見る・事例
    //  5 根拠・記録：元資料・AIアドバイス・メモ・この項目の情報（場面・別名・更新日）
    // 中身が空の区切りは出さない
    var shown = 0;
    function add(part) { if (part) { html += part; shown += 1; } }
    function list(arr) { return '<ul class="points">' + arr.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul>'; }
    var safety = it.safety || [], toolList = it.toolList || [], checksList = it.checks || [];

    // 絵（設計思想 ① 絵から入る）。書き直した見本にも、見本の絵を出す（絵はコード側にあり、文章ではないため）
    var lf = it.leadFigs || (it.origin === 'sample' ? seedLeadFigs(it.id) : null);
    var am = it.amida || (it.origin === 'sample' ? seedOf(it.id).amida : null);
    // 絵とあみだが2つ以上なら、切り替えの札で1つずつ見せる（設計思想 ② 一度に見る量を減らす）
    var panes = [];
    (lf && window.GK_LEADFIG ? lf : []).forEach(function (k) { var f = window.GK_LEADFIG.FIGS[k]; if (f) panes.push([f.title, window.GK_LEADFIG.html([k])]); });
    if (am && window.GK_AMIDA && window.GK_AMIDA.FLOWS[am]) panes.push([window.GK_AMIDA.FLOWS[am].title.replace(/^あみだで考える：/, 'あみだ：'), window.GK_AMIDA.html(am)]);
    if (panes.length === 1) add(panes[0][1]);
    else if (panes.length > 1) {
      add('<section class="lead-tabs" data-leadtabs><p class="aliases-label">絵で見る（' + panes.length + 'つ。押すと切り替わります）</p><div class="lt-bar" role="tablist">' + panes.map(function (pn, i) {
        return '<button type="button" role="tab" class="lt-tab' + (i ? '' : ' on') + '" id="lt-t' + i + '" aria-controls="lt-p' + i + '" aria-selected="' + !i + '" data-leadtab="' + i + '">' + esc(pn[0]) + '</button>';
      }).join('') + '</div>' + panes.map(function (pn, i) {
        return '<div class="lt-pane" role="tabpanel" id="lt-p' + i + '" aria-labelledby="lt-t' + i + '"' + (i ? ' hidden' : '') + '>' + pn[1] + '</div>';
      }).join('') + '</section>');
    }
    if (it.summary.length) add('<section class="lead" aria-label="要点">' + list(it.summary) + '</section>');
    if (window.GK_ZUKAN_FOR(it).length) add('<p class="aliases lead-pics"><span class="aliases-label">絵で見る</span>' + zukanChips(window.GK_ZUKAN_FOR(it)) + '</p>');
    // 始める前に（前提・許可）：たたまずに出す
    if ((it.pre || []).length) add('<section class="pre-box" aria-labelledby="pre-h"><h2 id="pre-h">始める前に（前提・許可）</h2>' + list(it.pre) + '</section>');

    // 安全の注意：たたまずに、いつも開いた形で出す
    if (safety.length) {
      add('<section class="safety-box" aria-labelledby="safety-h"><h2 id="safety-h"><span class="caution-mark" aria-hidden="true">!</span>安全の注意</h2>' +
        '<ul>' + safety.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul></section>');
    }

    // 知っておくこと：1つずつ「確定／一般／未確認」の札と、出典・確かめた日を出す
    if ((it.topics || []).length) {
      var TCLS = { '確定': 'ok', '一般': 'gen', '未確認': 'warn' };
      add(section('topics', '知っておくこと', it.topics.length, '<ul class="topics">' + it.topics.map(function (t) {
        return '<li class="topic"><details><summary class="topic-h"><span class="tstat tstat-' + (TCLS[t.status] || 'warn') + '">' + esc(t.status || '未確認') + '</span><b>' + esc(t.title) + '</b></summary>' +
          '<p>' + esc(t.body) + '</p><p class="topic-src">出典：' + esc(t.source || '（なし）') +
          (t.sourceDate ? '／公表・版：' + esc(t.sourceDate) : '') + '／確かめた日：' + esc(t.checkedOn || '未確認') + '</p></details></li>';
      }).join('') + '</ul><p class="muted small">確定＝公式の原文で確かめた／一般＝一般的な考え方（原文は未確認）／未確認＝確かめるまで決まりや値として使わない</p>', false));
    }
    // 道具・測定器：道具置き場とつなぐ
    var linked = (it.tools || []).map(function (tid) { return window.GK_TOOLS.find(tid); }).filter(Boolean);
    if (linked.length || toolList.length) {
      add(section('tools', '道具・測定器', linked.length + toolList.length,
        (linked.length ? '<ul class="tool-links">' + linked.map(function (t) {
          return '<li><a href="#tool-' + t.id + '">' + icon(t.icon) + '<span><b>' + esc(t.name) + '</b><small>' + esc(t.full) + '</small></span>' +
            (t.dc ? '<span class="tool-dc"><b>直流</b>要確認</span>' : '') + '<span class="chev" aria-hidden="true">›</span></a></li>';
        }).join('') + '</ul>' : '') +
        (toolList.length ? '<div class="table-wrap"><table class="values"><thead><tr><th>道具</th><th>何に使うか</th><th>場面</th></tr></thead><tbody>' + toolList.map(function (t) {
          return '<tr><td>' + esc(t.name) + '</td><td>' + esc(t.use) + '</td><td class="src">' + esc(t.scene || '') +
            (t.basis ? '<span class="basis ' + (t.basis.indexOf('推測') >= 0 ? 'guess' : 'doc') + '">' + esc(t.basis) + '</span>' : '') + '</td></tr>';
        }).join('') + '</tbody></table></div>' : ''), false));
    }

    // 手順書
    var A = window.GK_ANIM_FOR(it.id);
    if (it.steps.length) add(section('steps', '手順書', it.steps.length, stepsHtml(it, A, 'chk-'), f.group === 'proc'));

    // 確かめるところ
    if (checksList.length) add(section('checks', '確かめるところ', checksList.length, list(checksList), false));

    // 大事な数値
    if (it.values.length) {
      var table = '<div class="table-wrap"><table class="values"><thead><tr><th>項目</th><th>値</th><th>出どころ</th></tr></thead><tbody>' +
        it.values.map(function (v) {
          return '<tr><td>' + esc(v.name) + '</td><td class="num' + (String(v.value).length > 8 ? ' long' : '') + '"><b>' + esc(v.value) + '</b> <span class="unit">' + esc(v.unit) + '</span></td>' +
            '<td class="src">' + (v.kind ? '<span class="kind' + (v.kind === '社内の記録' ? ' internal' : '') + '">' + esc(v.kind) + '</span>' + (v.kindNote ? '<small class="kind-note">（' + esc(v.kindNote) + '）</small>' : '') : '') + esc(v.source) + (v.article && String(v.source).indexOf(v.article) < 0 ? ' ' + esc(v.article) : '') +
            (v.checkedOn ? '<span class="checked-on">確かめた日 ' + fmtDate(v.checkedOn) + '</span>' : '<span class="basis guess">要確認</span>') + '</td></tr>';
        }).join('') + '</tbody></table></div>' +
        (it.valuesNote ? '<p class="caution"><span class="caution-mark" aria-hidden="true">!</span>' + esc(it.valuesNote) + '</p>' : '') +
        '<p class="hint">「要確認」は、条文や資料でまだ確かめていない値です。</p>';
      add(section('values', '大事な数値', it.values.length, table, false));
    }

    // 動きで見る（試験方法のページで、アニメがあるときだけ）
    var FIG = window.GK_FIG_FOR(it);
    if (FIG && window.GK_FIGS[FIG]) {
      var fg = window.GK_FIGS[FIG];
      add(section(A ? 'fig' : 'motion', A ? 'しくみを動きで見る' : '動きで見る', fg.tabs.length + 'つ', '<p class="fig-sub">' + esc(fg.sub || '') + '</p><div id="item-fig">' + window.GK_FIG_PLAYER.html(fg) + '</div>', false));
    }
    var motion = !A && !FIG && f.group === 'test' && it.motion && window.GK_MOTION && window.GK_MOTION[it.motion];
    if (A) {
      add(section('motion', FIG ? '試験の結線と操作を動きで見る' : '動きで見る', null, '<div id="item-anim">' + window.GK_ANIM_PLAYER.html(A.anim, esc(A.anim.title) + 'のアニメ') + '</div>' +
        '<p class="hint">' + esc(A.anim.title) + '。手順書の「▶ 動きで見る」から、その場面に飛べます。表示の数値と電圧は例です。</p>', false));
    }
    if (motion) {
      add(section('motion', '動きで見る', null,
        '<div class="motion" id="motion">' +
          '<div class="motion-stage"><canvas class="pixel" aria-label="' + esc(it.name) + 'のドット絵アニメ"></canvas></div>' +
          '<p class="motion-cap" data-motion-cap aria-live="polite"></p>' +
          '<div class="motion-ctrl"><button type="button" class="btn" data-motion="prev" aria-label="前の場面">◀ 前</button>' +
          '<button type="button" class="btn play" data-motion="play">一時停止</button>' +
          '<button type="button" class="btn" data-motion="next" aria-label="次の場面">次 ▶</button></div>' +
          '<div class="motion-dots" data-motion-dots></div>' +
          '<p class="hint">試作：見た目を決めるための1場面です。手順書のチェック欄はそのまま使えます。</p>' +
        '</div>', false));
    }

    // 過去事例
    if (it.cases.length) {
      add(section('cases', '過去事例', it.cases.length, it.cases.map(function (c) {
        return '<article class="case"><dl>' +
          '<dt>起きたこと</dt><dd>' + esc(c.what) + '</dd>' +
          (c.cause ? '<dt>原因</dt><dd>' + esc(c.cause) + '</dd>' : '') +
          (c.action ? '<dt>対策</dt><dd>' + esc(c.action) + '</dd>' : '') +
          '<dt>出どころ</dt><dd>' + (safeUrl(c.url) ? '<a href="' + esc(safeUrl(c.url)) + '" target="_blank" rel="noopener noreferrer">' + esc(c.url) + '</a>' : (c.url ? esc(c.url) : '<span class="muted">なし</span>')) + '</dd>' +
          '</dl>' + (c.checkedOn ? '<p class="when">調べた日 ' + fmtDate(c.checkedOn) + '</p>' : '') + '</article>';
      }).join(''), false));
    }

    // AIアドバイス
    if (it.ai.length) {
      add(section('ai', 'AIアドバイス', it.ai.length, it.ai.map(function (a) {
        return '<div class="qa"><p class="q">' + esc(a.q) + '</p><p class="a">' + esc(a.a) + '</p><p class="when">' + fmtDate(a.date) + '</p></div>';
      }).join(''), false));
    }

    // 5 根拠・記録
    html += '<h2 class="group-title layer-title">根拠・記録</h2>';
    // 元資料（資料の記録につながっていれば開ける）
    if (!it.sources.length) add(section('sources', '元資料', 0, '<p class="muted">まだつながっている資料はありません。「✎ 書き直す」の「元資料」からつなげます。</p><a class="btn more-link" href="#docs-add-' + esc(it.id) + '">＋ 資料を登録してつなぐ</a>', false));
    else {
      add(section('sources', '元資料', it.sources.length, '<ul class="sources">' + it.sources.map(function (r) {
        var d = r.doc && doc(r.doc);
        var inner = '<span class="doc-kind">' + esc(d ? d.kind : '資料') + '</span><span class="doc-name">' + esc(d ? d.name : (r.text || '見つからない資料')) + '</span>' +
          (r.pages ? '<span class="doc-page">' + esc(r.pages) + (/ページ|シート|^\d/.test(r.pages) && !/ページ|シート/.test(r.pages) ? 'ページ' : '') + '</span>' : '');
        return '<li>' + (d ? '<a class="source" href="#doc-' + esc(d.id) + '">' + inner + '</a>' : '<span class="source">' + inner + '</span>') + '</li>';
      }).join('') + '</ul>', false));
    }

    // メモ
    if (it.memo) add(section('memo', 'メモ', null, '<p class="memo">' + esc(it.memo) + '</p>', false));
    // この項目の情報（場面・よく起きる度合い・別名・更新日）：選ぶ・直すためのもので、読むときにはふだん要らない
    html += section('info', 'この項目の情報', null,
      '<div class="meta">' + (it.internal ? '<span class="mark-internal">社内の記録</span>' : '') + '<span class="updated">最終更新 ' + fmtDate(it.updated) + '</span></div>' +
      '<div class="freq-pick scene-item" role="group" aria-label="場面"><span class="aliases-label">場面</span>' + window.GK_SCENES.map(function (x) {
        var on = (it.scenes || []).indexOf(x.id) >= 0;
        return '<button type="button" class="freq-btn s-' + x.id + (on ? ' on' : '') + '" data-item-scene="' + x.id + '" aria-pressed="' + on + '">' + x.name + '</button>';
      }).join('') + '</div>' +
      (f.group === 'trouble' && !it.testItem ? '<div class="freq-pick" role="group" aria-label="よく起きる度合い"><span class="aliases-label">よく起きる度合い</span>' +
        [['high', '多い'], ['mid', 'ふつう'], ['low', '少ない'], ['', '未設定']].map(function (o) {
          return '<button type="button" class="freq-btn' + ((it.freq || '') === o[0] ? ' on' : '') + '" data-freq="' + o[0] + '" aria-pressed="' + ((it.freq || '') === o[0]) + '">' + o[1] + '</button>';
        }).join('') + '</div>' : '') +
      (it.aliases.length ? '<p class="aliases"><span class="aliases-label">別名</span>' + it.aliases.map(function (a) { return '<span class="alias">' + esc(a) + '</span>'; }).join('') + '</p>' : ''), false);

    if (!shown) html += '<div class="empty"><p>まだ中身がありません（見出しだけの項目です）。</p>' + later('中身の書き込みは第2段階でできるようになります。まとめ集の読み込みでも入れられます（設定）。') + '</div>';
    else html += '<p class="hint">中身のない区切りは表示していません。</p>';

    html += '<p class="address">このページのアドレス：<code>#item-' + esc(it.id) + '</code></p>';
    view.innerHTML = html;
    mountMotion(it);
    if (FIG) mountFig(document.getElementById('item-fig'), FIG, {
      extra: { stepsTab: function (el) {
        el.innerHTML = '<p class="fig-lead">まとめページの「手順書」と同じ中身です。チェックはどちらで付けても同じです。</p>' + stepsHtml(it, null, 'fchk-') +
          (it.safety && it.safety.length ? '<div class="safety-box"><h2><span class="caution-mark" aria-hidden="true">!</span>安全のポイント</h2><ul>' + it.safety.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>' : '');
      } }
    });
    mountAnim(document.getElementById('item-anim'), A && A.anim, A && function (sceneIdx) {
      var id = Object.keys(A.steps).filter(function (k) { return A.steps[k] === sceneIdx; })[0];
      var n = id ? it.steps.map(function (x) { return x.id; }).indexOf(id) : -1;
      return n < 0 ? '' : '手順' + (n + 1);
    });
  }
  // 手順書（チェック欄つき）。同じ手順が2か所に出ても、チェックは同じものとして扱う（data-check が同じ）
  function stepsHtml(it, A, idp) {
    return '<ol class="steps">' + it.steps.map(function (st, i) {
      var sceneNo = A && A.steps[st.id];
      var key = it.id + ':' + st.id;
      return '<li class="step' + (checks[key] ? ' done' : '') + '">' +
        '<label class="step-check"><input type="checkbox" id="' + idp + esc(key.replace(':', '-')) + '" data-check="' + esc(key) + '"' + (checks[key] ? ' checked' : '') + '>' +
        '<span class="step-no">' + (i + 1) + '</span></label>' +
        '<div class="step-body"><p class="step-text">' + ((st.scenes || []).length ? st.scenes.map(function (x) { return '<span class="mark-scene s-' + x + '">' + window.GK_SCENE_NAME[x] + 'のみ</span> '; }).join('') : '') + esc(st.text) + '</p>' +
        (st.caution ? '<p class="caution"><span class="caution-mark" aria-hidden="true">!</span>' + esc(st.caution) + '</p>' : '') +
        (sceneNo != null ? '<button type="button" class="step-anim" data-anim-go="' + sceneNo + '">▶ 動きで見る</button>' : '') +
        (safeUrl(st.photo, true) ? '<img class="step-photo" src="' + esc(safeUrl(st.photo, true)) + '" alt="手順' + (i + 1) + 'の写真">' : '<p class="photo-none">写真なし</p>') +
        '</div></li>';
    }).join('') + '</ol><p class="hint">チェックは画面を開いている間だけ残ります。並べ替えは第2段階で。</p>';
  }
  // 触って動かす図（js/figs.js）
  var figPlayer = null;
  function stopFig() { if (figPlayer) { figPlayer.destroy(); figPlayer = null; } }
  function mountFig(box, figKey, opts) {
    stopFig();
    if (!box || !window.GK_FIGS[figKey]) return;
    figPlayer = window.GK_FIG_PLAYER.mount(box.querySelector('[data-fig-root]'), window.GK_FIGS[figKey], opts || {});
  }
  function zukanChips(list) {
    return list.map(function (z) { return '<a class="alias tool-link zukan-link" href="#zukan-' + z.id + '">' + esc(z.name) + '</a>'; }).join('');
  }
  var animPlayer = null;
  function stopAnim() { if (animPlayer) { animPlayer.destroy(); animPlayer = null; } }
  function mountAnim(box, anim, stepLabel) {
    stopAnim();
    if (!box || !anim) return;
    animPlayer = window.GK_ANIM_PLAYER.mount(box.querySelector('[data-anim-root]'), anim, { stepLabel: stepLabel });
  }

  var player = null;
  function stopMotion() { if (player) { player.destroy(); player = null; } }
  function mountMotion(it) {
    var root = document.getElementById('motion');
    if (!root) return;
    var sec = root.closest('details');
    var start = function () {
      stopMotion();
      if (!sec.open) return;
      player = window.GK_PLAYER.mount(root, window.GK_MOTION[it.motion], {
        stepLabel: function (stepId) {
          var n = it.steps.map(function (x) { return x.id; }).indexOf(stepId);
          return n < 0 ? '' : '手順' + (n + 1);
        }
      });
    };
    sec.addEventListener('toggle', start);
    start();
  }

  // ---- 資料（第2段階）----
  // 記録（名前・種類・つながり）は data.docs、ファイル本体は GK_FILES（この端末の中だけ）。
  var DOC_CATS = [['manual', '取扱説明書'], ['drawing', '図面・結線図'], ['spec', '仕様・設備情報'], ['setting', '通信の設定'], ['protection', '保護装置'], ['photo', '現場の写真'], ['other', 'そのほか']];
  function catName(c) { var x = DOC_CATS.filter(function (k) { return k[0] === c; })[0]; return x ? x[1] : 'そのほか'; }
  var blobUrls = [];
  function freeBlobs() { blobUrls.forEach(function (u) { URL.revokeObjectURL(u); }); blobUrls = []; }
  function fmtSize(n) { return n == null ? '' : n < 1024 * 1024 ? Math.max(1, Math.round(n / 1024)) + 'KB' : (n / 1024 / 1024).toFixed(1) + 'MB'; }
  function fieldOptions(sel, empty) {
    var h = empty ? '<option value="">' + esc(empty) + '</option>' : '';
    data.shelves.slice().sort(byOrder).forEach(function (sh) {
      h += '<optgroup label="' + esc(sh.name) + '">' + fieldsOf(sh.id).map(function (f) { return '<option value="' + esc(f.id) + '"' + (f.id === sel ? ' selected' : '') + '>' + esc(f.name) + '</option>'; }).join('') + '</optgroup>';
    });
    return h;
  }
  function itemOptions(sel, skip) {
    var h = '<option value="">（項目を選ぶ）</option>';
    data.shelves.slice().sort(byOrder).forEach(function (sh) {
      fieldsOf(sh.id).forEach(function (f) {
        var its = itemsOf(f.id).filter(function (it) { return !skip || skip.indexOf(it.id) < 0; });
        if (its.length) h += '<optgroup label="' + esc(sh.name + ' → ' + f.name) + '">' + its.map(function (it) { return '<option value="' + esc(it.id) + '"' + (it.id === sel ? ' selected' : '') + '>' + esc(it.name) + '</option>'; }).join('') + '</optgroup>';
      });
    });
    return h;
  }
  function docMetaForm(d) {
    return '<div class="ed-field"><label for="dm-name">資料の名前</label><input id="dm-name" name="name" required value="' + esc(d.name || '') + '"></div>' +
      '<div class="ed-field"><label for="dm-cat">種類</label><select id="dm-cat" name="category">' + DOC_CATS.map(function (c) { return '<option value="' + c[0] + '"' + (c[0] === (d.category || 'manual') ? ' selected' : '') + '>' + c[1] + '</option>'; }).join('') + '</select></div>' +
      '<div class="ed-field"><label for="dm-equip">どの設備・分野の資料か</label><select id="dm-equip" name="equip">' + fieldOptions(d.equip, '（決めない）') + '</select></div>' +
      '<div class="ed-field"><label for="dm-tool">どの道具の資料か（道具の説明書など）</label><select id="dm-tool" name="tool"><option value="">（道具ではない）</option>' + window.GK_TOOLS.TOOLS.map(function (t) { return '<option value="' + t.id + '"' + (t.id === d.tool ? ' selected' : '') + '>' + esc(t.name) + '</option>'; }).join('') + '</select></div>' +
      '<div class="ed-field"><label for="dm-note">メモ（なくてよい）</label><textarea id="dm-note" name="note" rows="2">' + esc(d.note || '') + '</textarea></div>';
  }
  function readDocMeta(form, d) {
    var g = function (n) { return form.elements[n] ? form.elements[n].value : ''; };
    d.name = g('name').trim() || d.name || '名前のない資料';
    d.category = g('category'); d.equip = g('equip'); d.tool = g('tool'); d.note = g('note');
  }
  function usedBy(id) { return data.items.filter(function (it) { return (it.sources || []).some(function (r) { return r.doc === id; }); }); }
  function docRow(d) {
    return '<li><a class="source" href="#doc-' + esc(d.id) + '"><span class="doc-kind' + (d.kind === '写真' ? ' photo' : '') + '">' + esc(d.kind) + '</span><span class="doc-name">' + esc(d.name) + '</span>' +
      (d.file ? '<span class="doc-page">' + fmtSize(d.file.size) + '</span>' : '<span class="doc-page muted">ファイルなし</span>') + '</a></li>';
  }
  function renderDocs() {
    var html = crumbs([['ホーム', '#home'], ['資料', '']]);
    html += '<header class="page-head"><h1>資料</h1><p class="page-note">取扱説明書・図面・写真を、この端末の中に置いて、項目とつなぎます。どこにも送りません。</p></header>';
    html += '<a class="btn primary more-link" href="#docs-add">＋ 資料を登録（PDF・写真）</a>';
    if (!data.docs.length) html += '<div class="empty"><p>まだ資料はありません。</p></div>';
    DOC_CATS.forEach(function (c) {
      var ds = data.docs.filter(function (d) { return (DOC_CATS.some(function (k) { return k[0] === d.category; }) ? d.category : 'other') === c[0]; });
      if (ds.length) html += '<section class="panel"><h2>' + c[1] + ' <small class="muted">' + ds.length + '</small></h2><ul class="sources">' + ds.map(docRow).join('') + '</ul></section>';
    });
    html += '<p class="muted small" id="doc-usage"></p>';
    view.innerHTML = html;
    showUsage();
  }
  function showUsage() {
    window.GK_FILES.usage().then(function (u) {
      var el = document.getElementById('doc-usage');
      if (el && u && u.usage != null) el.textContent = 'この端末で使っている量の目安：' + fmtSize(u.usage) + (u.quota ? '（使える量の目安 ' + fmtSize(u.quota) + '）' : '');
    });
  }
  function renderDocAdd(forItem) {
    var it = forItem && item(forItem);
    var html = crumbs([['ホーム', '#home'], ['資料', '#docs'], ['登録', '']]);
    html += '<header class="page-head"><h1>資料を登録</h1><p class="page-note">PDF か写真を選びます。ファイルはこの端末の中だけに置き、どこにも送りません。</p></header>';
    if (it) html += '<p class="hint">登録したら「' + esc(it.name) + '」につなぎます。</p>';
    html += '<section class="panel"><form class="add-form" data-doc-add' + (it ? ' data-for-item="' + esc(it.id) + '"' : '') + '>' +
      '<div class="ed-field"><label for="dm-file">ファイル（PDF・写真）</label><input id="dm-file" name="file" type="file" accept="application/pdf,image/*" required></div>' +
      '<p class="muted small" id="dm-fileinfo"></p>' +
      docMetaForm({ category: 'manual', equip: it ? it.field : '' }) +
      (it ? '<div class="ed-field"><label for="dm-pages">ページ（なくてよい。例 12〜15）</label><input id="dm-pages" name="pages"></div>' : '') +
      '<div class="btn-row"><button type="submit" class="btn primary">登録する</button><a class="btn" href="' + (it ? '#item-' + esc(it.id) : '#docs') + '">やめる</a></div>' +
      '<p class="warn-text small" id="dm-err" role="alert"></p></form></section>';
    html += '<p class="muted small">会社の資料は、この端末の中だけに置きます。書き出し（控え）のファイルにも、資料のファイル本体は入りません。</p>';
    view.innerHTML = html;
  }
  function renderDoc(id) {
    var d = doc(id);
    if (!d) return renderMissing();
    var used = usedBy(id), f = d.equip && field(d.equip), tl = d.tool && window.GK_TOOLS.find(d.tool);
    var html = crumbs([['ホーム', '#home'], ['資料', '#docs'], [d.name, '']]);
    html += '<header class="page-head"><p class="page-kicker">資料 ・ ' + esc(catName(d.category)) + ' ・ ' + esc(d.kind) + '</p><h1>' + esc(d.name) + '</h1>' +
      '<p class="page-note">登録日 ' + fmtDate(d.added) + (d.file ? ' ・ ' + fmtSize(d.file.size) : '') + '</p><div class="star-row">' + starBtn('doc', d.id) + '</div></header>';
    noteSeen('doc', d.id);
    html += '<div class="doc-viewer" id="doc-viewer">' + (d.file ? '<p class="muted">読み込んでいます…</p>' : '<p>ファイル本体はまだ登録されていません。</p><div class="btn-row"><label class="btn primary file-btn" for="doc-file">ファイルを選んで入れる</label><input class="sr-only" type="file" id="doc-file" accept="application/pdf,image/*"></div>') + '</div>';
    if (d.note) html += '<p class="memo">' + esc(d.note) + '</p>';
    html += '<dl class="kv doc-meta"><dt>設備・分野</dt><dd>' + (f ? '<a href="#field-' + esc(f.id) + '">' + esc(f.name) + '</a>' : '—') + '</dd><dt>道具</dt><dd>' + (tl ? '<a href="#tool-' + esc(tl.id) + '">' + esc(tl.name) + '</a>' : '—') + '</dd></dl>';
    // つながっている項目
    html += '<section class="panel"><h2>この資料を使っている項目</h2>' + (used.length ? '<ul class="doc-links">' + used.map(function (it) {
      var r = it.sources.filter(function (x) { return x.doc === id; })[0];
      return '<li><a class="item-row" href="#item-' + esc(it.id) + '"><span class="item-main"><span class="item-name">' + esc(it.name) + '</span>' + (r.pages ? '<span class="item-sum">' + esc(r.pages) + '</span>' : '') + '</span></a>' +
        '<button type="button" class="btn small" data-doc-unlink="' + esc(it.id) + '" aria-label="' + esc(it.name) + 'とのつながりを外す">外す</button></li>';
    }).join('') + '</ul>' : '<p class="muted">まだつながっていません。</p>') +
      '<form class="doc-link-form" data-doc-link><label for="dl-item">項目とつなぐ</label><select id="dl-item" name="linkitem">' + itemOptions('', used.map(function (x) { return x.id; })) + '</select>' +
      '<label for="dl-pages">ページ（なくてよい）</label><input id="dl-pages" name="pages" placeholder="例 12〜15"><button type="submit" class="btn">つなぐ</button></form></section>';
    // 書き直し・差し替え・消す
    html += '<details class="sec"><summary><span class="sec-title">名前・種類を書き直す</span><span class="sec-chev" aria-hidden="true"></span></summary><div class="sec-body"><form class="add-form" data-doc-meta>' + docMetaForm(d) +
      '<div class="btn-row"><button type="submit" class="btn primary">保存する</button></div></form>' +
      (d.file ? '<div class="btn-row"><label class="btn file-btn" for="doc-file">ファイルを差し替える</label><input class="sr-only" type="file" id="doc-file" accept="application/pdf,image/*"></div>' : '') +
      '</div></details>';
    html += '<section class="panel"><h2>この資料を消す</h2><p class="muted">ファイルも、項目とのつながりも消えます。ごみ箱には入らず、戻せません。</p><div class="btn-row" id="doc-del-row"><button type="button" class="btn danger" data-doc-del>消す</button></div></section>';
    view.innerHTML = html;
    if (d.file) showDocFile(d);
  }
  function showDocFile(d) {
    window.GK_FILES.get(d.file.key).then(function (blob) {
      var box = document.getElementById('doc-viewer');
      if (!box || location.hash !== '#doc-' + d.id) return;
      if (!blob) { box.innerHTML = '<p class="warn-text">ファイル本体が見つかりません（この端末のデータが消えたかもしれません）。「ファイルを差し替える」から入れ直してください。</p>'; return; }
      var url = URL.createObjectURL(blob); blobUrls.push(url);
      var isImg = /^image\//.test(blob.type || d.file.type);
      var canShare = navigator.canShare && navigator.share && (function () { try { return navigator.canShare({ files: [new File([blob], d.file.name || 'file', { type: blob.type })] }); } catch (e) { return false; } })();
      box.innerHTML = (isImg ? '<a href="' + url + '" target="_blank" rel="noopener"><img class="doc-img" src="' + url + '" alt="' + esc(d.name) + '"></a>'
        : '<iframe class="doc-pdf" src="' + url + '" title="' + esc(d.name) + '"></iframe><p class="muted small">ページが全部出ないときは「大きく開く」を押してください。</p>') +
        '<div class="btn-row"><a class="btn primary" href="' + url + '" target="_blank" rel="noopener">大きく開く</a>' +
        (canShare ? '<button type="button" class="btn" data-doc-share>ほかのアプリで開く</button>' : '') + '</div>';
      if (canShare) box.querySelector('[data-doc-share]').onclick = function () {
        navigator.share({ files: [new File([blob], d.file.name || (d.name + (isImg ? '.jpg' : '.pdf')), { type: blob.type })], title: d.name }).catch(function () {});
      };
    }).catch(function () {
      var box = document.getElementById('doc-viewer');
      if (box) box.innerHTML = '<p class="warn-text">この端末では、ファイルを置く場所が使えません（プライベートブラウズなど）。</p>';
    });
  }
  // ファイルを置いて、資料の記録に書く
  function storeDocFile(d, file) {
    return window.GK_FILES.shrink(file).then(function (blob) {
      var key = 'f-' + d.id + '-' + Date.now().toString(36), old = d.file && d.file.key;
      return window.GK_FILES.put(key, blob).then(function () {
        d.file = { key: key, type: blob.type || file.type, size: blob.size, name: file.name || '' };
        d.kind = /pdf/i.test(d.file.type) ? 'PDF' : '写真';
        d.edited = true;
        window.GK_STORE.save(data);
        if (old) window.GK_FILES.del(old).catch(function () {});
      });
    });
  }

  // ---- 検索・追加・設定（第2段階で中身を作る） ----
  // 検索：項目名・別名・まとめの中身・道具。ひらがな／カタカナ、全角／半角、大文字／小文字の違いは同じに見る
  var lastQuery = '';
  function norm(t) {
    return String(t || '').normalize('NFKC').toLowerCase().replace(/[\u30a1-\u30f6]/g, function (c) {
      return String.fromCharCode(c.charCodeAt(0) - 0x60);
    }).replace(/\s+/g, '');
  }
  function searchForm(id, q) {
    return '<form class="search" role="search" data-search>' +
      '<label class="sr-only" for="' + id + '">項目・道具を探す</label>' +
      '<input id="' + id + '" type="search" enterkeyhint="search" autocomplete="off" placeholder="探す（例：パワコン、メガ、漏電）" value="' + esc(q) + '">' +
      '<button type="submit" class="search-go" aria-label="探す"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="m15.2 15.2 5 5" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg></button>' +
      '</form>';
  }
  function searchAll(q) {
    var n = norm(q);
    if (!n) return [];
    var out = [];
    data.items.forEach(function (it) {
      var head = norm([it.name].concat(it.aliases).join(' '));
      var body = norm([].concat(it.summary, it.pre || [], (it.topics || []).map(function (t) { return t.title + t.body; }),
        it.steps.map(function (x) { return x.text + x.caution; }),
        it.values.map(function (v) { return v.name + v.value + v.source; }),
        it.cases.map(function (c) { return c.what + c.cause + c.action; }), it.memo).join(' '));
      if (head.indexOf(n) >= 0) out.push({ score: 2, it: it });
      else if (body.indexOf(n) >= 0) out.push({ score: 1, it: it });
    });
    window.GK_TOOLS.TOOLS.forEach(function (t) {
      if (norm(t.name + t.full + t.measures).indexOf(n) >= 0) out.push({ score: 1.5, tool: t });
    });
    (data.packs || []).forEach(function (p) {
      var head = norm([p.name, p.maker, p.kind].join(' '));
      var body = norm(Object.keys(p.sections || {}).map(function (k) { return (p.sections[k] || []).map(function (e) { return (e.title || '') + (e.body || '') + (e.steps || []).join(''); }).join(' '); }).join(' '));
      if (head.indexOf(n) >= 0) out.push({ score: 1.8, pack: p }); else if (body.indexOf(n) >= 0) out.push({ score: 0.9, pack: p });
    });
    return out.sort(function (a, b) { return b.score - a.score; });
  }
  function renderSearch() {
    var res = searchAll(lastQuery);
    var html = '<header class="page-head"><h1>検索</h1></header>' + searchForm('search-q', lastQuery);
    if (!lastQuery) {
      html += '<p class="muted">項目名・別名・まとめの中身・道具から探します。ひらがなでもカタカナでも見つかります。</p>';
    } else if (!res.length) {
      html += '<div class="empty"><p>「' + esc(lastQuery) + '」は見つかりませんでした。</p><p class="muted">別の言い方（例：パワコン → PCS）でも試してください。</p></div>';
    } else {
      html += '<p class="muted">' + res.length + '件</p><div class="item-list">' + res.map(function (r) {
        if (r.pack) return '<a class="item-row" href="#pack-' + esc(r.pack.id) + '"><span class="item-main"><span class="item-name">' + esc(r.pack.name) + '</span><span class="item-sum">機器パック ・ ' + esc([r.pack.maker, r.pack.kind].filter(Boolean).join(' ・ ')) + '</span></span></a>';
        if (r.tool) return '<a class="item-row" href="#tool-' + r.tool.id + '"><span class="item-main"><span class="item-name">' + esc(r.tool.name) + '</span><span class="item-sum">道具 ・ ' + esc(r.tool.full) + '</span></span></a>';
        var f = field(r.it.field);
        return '<a class="item-row" href="#item-' + r.it.id + '"><span class="item-main"><span class="item-name">' + esc(r.it.name) + '</span><span class="item-sum">' + esc(shelf(f.shelf).name + ' ・ ' + f.name) + '</span>' +
          '<span class="item-marks">' + marks(r.it) + '</span></span>' + badge(r.it) + '</a>';
      }).join('') + '</div>';
    }
    view.innerHTML = html;
    if (!lastQuery) { var inp = document.getElementById('search-q'); if (inp) inp.focus(); }
  }
  function renderAdd(pre) {
    var opts = '';
    data.shelves.slice().sort(byOrder).forEach(function (sh) {
      opts += '<optgroup label="' + esc(sh.name) + '">' + fieldsOf(sh.id).map(function (x) { return '<option value="' + esc(x.id) + '"' + (x.id === pre ? ' selected' : '') + '>' + esc(sh.name + ' → ' + x.name) + '</option>'; }).join('') + '</optgroup>';
    });
    view.innerHTML = '<header class="page-head"><h1>追加</h1></header>' +
      '<section class="panel"><h2>項目を追加</h2><form class="add-form" data-add-item>' +
      '<div class="ed-field"><label for="add-field">棚・分野</label><select id="add-field">' + opts + '</select></div>' +
      '<div class="ed-field"><label for="add-name">項目の名前</label><input id="add-name" required placeholder="例：PCSの過温度での停止" autocomplete="off"></div>' +
      '<div class="btn-row"><button type="submit" class="btn primary">作って書き直す</button></div>' +
      '<p id="add-msg" class="warn-text" role="status"></p></form></section>' +
      '<section class="panel"><h2>資料を追加</h2><p class="muted">PDF・写真の登録は、このあと作ります。</p></section>' +
      '<section class="panel"><h2>まとめ集から入れる</h2><p class="muted">まとめ集（Markdown）を読み込むと、まとめて項目を作れます。</p><a class="btn more-link" href="#config">設定の「まとめ集を読み込む」へ</a></section>';
  }
  function renderConfig() {
    var persistent = window.GK_STORE.isPersistent();
    var html = '<header class="page-head"><h1>設定</h1></header>';
    html += '<section class="panel"><h2>保存</h2><dl class="kv">' +
      '<dt>保存場所</dt><dd>' + (persistent ? 'この端末（電波がなくても見られます）' : '<span class="warn-text">この端末に保存できません。画面を閉じると消えます。</span>') + '</dd>' +
      '<dt>項目</dt><dd>' + data.items.length + '件</dd>' +
      '<dt>資料</dt><dd>' + data.docs.length + '冊</dd>' +
      '<dt>最後に保存</dt><dd>' + (data.savedAt ? fmtDate(data.savedAt) : '—') + '</dd>' +
      '<dt>消さない設定</dt><dd id="persist-state">確かめています…</dd>' +
      '</dl><div class="btn-row"><button type="button" class="btn" data-persist>消さないよう、もう一度頼む</button></div>' +
      '<p class="muted small">「許可」されていないと、空き容量が少ないときなどにブラウザが消すことがあります。iPhoneでは、ホーム画面に置いて使うと許可されやすくなります。</p></section>';
    html += '<section class="panel"><h2>資料</h2><p class="muted">PDF・写真の登録と一覧は「資料」のページで。</p><a class="btn more-link" href="#docs">資料のページへ（' + data.docs.length + '冊）</a><p class="muted small" id="doc-usage"></p></section>';
    // まとめ集の読み込み（この端末の中だけに入る）
    var backup = readBackup();
    html += '<section class="panel" id="import-panel"><h2>まとめ集を読み込む</h2>' +
      '<p>まとめ集（「## 日常 → 通信 → 項目名」の形の文章）を、項目に変えて入れます。入るのは<b>この端末の中だけ</b>です。</p>' +
      '<p class="muted">項目の下に「- 設備：PCS › 直流側、蓄電池」の行があると、その設備の枝に付けます。見つからない言葉は付けずにメモに残します。</p>' +
      '<div class="btn-row"><label class="btn file-btn" for="import-file">ファイルを選ぶ</label>' +
      '<input class="sr-only" type="file" id="import-file" accept=".md,.txt,.markdown,text/plain,text/markdown"></div>' +
      '<details class="paste"><summary>文章を貼り付けて読み込む</summary>' +
      '<label class="sr-only" for="import-text">まとめ集の文章</label><textarea id="import-text" rows="6" placeholder="ここにまとめ集を貼り付け"></textarea>' +
      '<div class="btn-row"><button type="button" class="btn" data-import="read">読み取る</button></div></details>' +
      '<div id="import-preview" aria-live="polite"></div>' +
      (backup ? '<div class="btn-row"><button type="button" class="btn" data-import="undo">読み込む前に戻す（' + fmtDate(backup.at) + 'の控え）</button></div>' : '') +
      '</section>';
    var tr = data.trash || [];
    html += '<section class="panel" id="trash"><h2>ごみ箱（30日で消えます）</h2>' + (tr.length ? '<ul class="sheet-list">' + tr.map(function (t, i) {
      var left = Math.max(0, 30 - Math.floor((Date.now() - new Date(t.at).getTime()) / 86400000));
      return '<li class="trash-row"><span><b>' + esc(t.item.name) + '</b><small>消した日 ' + fmtDate(t.at) + '・あと' + left + '日</small></span>' +
        '<span class="btn-row" id="tr-row-' + i + '"><button type="button" class="btn" data-trash-restore="' + i + '">戻す</button><button type="button" class="btn danger" data-trash-del="' + i + '">すぐ消す</button></span></li>';
    }).join('') + '</ul>' : '<p class="muted">空です。</p>') + '</section>';
    var mb = window.GK_STORE.migrateBackup();
    if (mb) html += '<section class="panel"><h2>データの形を新しくする前の控え</h2><p class="muted">アプリの更新でデータの形を版' + mb.fromVersion + 'から新しくしたとき、前のデータを控えました（' + fmtDate(mb.at) + '）。困ったときだけ戻してください。</p>' +
      '<div class="btn-row" id="mig-row"><button type="button" class="btn" data-mig="ask">控えに戻す</button></div></section>';
    html += '<section class="panel"><h2>書き出す（控えを取る）</h2><p class="muted">全体を1つのファイルにします（資料のファイル本体＝PDF・写真は入りません）。会社の情報（現場名・型番など）も全部入るので、保存先に気をつけてください（人と共有する場所に置かない）。</p>' +
      '<div class="btn-row" id="export-row"><button type="button" class="btn" data-export>書き出す</button></div>' +
      '<h3 class="sub-h">控えから戻す</h3><p class="muted small">書き出したファイルを読み込んで、その時の状態に戻します。今のデータは戻す前に1つ控えておきます。資料のファイル本体（PDF・写真）は、控えに入っていないので変わりません。</p>' +
      '<div class="btn-row"><label class="btn file-btn" for="restore-file">控えのファイルを選ぶ</label><input class="sr-only" type="file" id="restore-file" accept=".json,application/json"></div><div id="restore-row" aria-live="polite"></div></section>';
    var packs = data.packs || [];
    html += '<section class="panel" id="pack-panel"><h2>機器パック（型番ごとの中身）</h2><p class="muted">計測器の型番ごとの中身（ボタン・表示・手順・安全など）を、この端末の中に入れます。どこにも送りません。書き出しの控えには入ります。</p>' +
      (packs.length ? '<ul class="trash-list">' + packs.map(function (p) {
        return '<li class="trash-row"><span><a href="#pack-' + esc(p.id) + '"><b>' + esc(p.name) + '</b></a><small>' + esc([p.maker, p.kind, '版 ' + (p.packVersion || '—')].filter(Boolean).join(' ・ ')) + '</small></span>' +
          '<span class="btn-row" id="pk-row-' + esc(p.id) + '"><button type="button" class="btn" data-pack-export="' + esc(p.id) + '">書き出す</button><button type="button" class="btn danger" data-pack-del="' + esc(p.id) + '">外す</button></span></li>';
      }).join('') + '</ul>' : '<p class="muted">まだ入っていません。</p>') +
      '<div class="btn-row"><label class="btn file-btn" for="pack-file">機器パックを読み込む</label><input class="sr-only" type="file" id="pack-file" accept=".json,application/json">' +
      (packs.some(function (p) { return p.id === 'sample-megger'; }) ? '' : '<button type="button" class="btn" data-pack-sample>見本のパックで試す</button>') + '</div><div id="pack-msg" aria-live="polite"></div></section>';
    html += '<section class="panel"><h2>保安の練習の記録</h2><p class="muted">答え合わせの記録（' + ((data.learn || {}).answers || []).length + '回）を消します。</p><div class="btn-row"><button type="button" class="btn" data-learn-clear>練習の記録を消す</button></div></section>';
    html += '<section class="panel"><h2>最近見た</h2><p class="muted">ホームの「最近見た」の記録（' + (data.recent || []).length + '件）を消します。★はそのまま残ります。</p><div class="btn-row"><button type="button" class="btn" data-recent-clear>最近見たを消す</button></div></section>';
    html += '<section class="panel"><h2>見本データに戻す</h2><p class="muted">この端末の内容を消して、最初の見本2件に戻します。</p>' +
      '<div class="btn-row" id="reset-row"><button type="button" class="btn danger" data-reset="ask">見本データに戻す</button></div></section>';
    html += '<p class="foot">技術蔵 版 ' + GK_APP_VERSION + ' ・ データの形 ' + data.version + ' ・ 見本 ' + data.seedVersion + '</p>';
    view.innerHTML = html;
    showPersist(window.GK_STORE.persistState());
    showUsage();
  }
  var PERSIST_TEXT = {
    granted: '<span class="ok-text">許可されています</span>',
    denied: '<span class="warn-text">許可されていません</span>',
    unsupported: '<span class="warn-text">このブラウザは対応していません</span>'
  };
  function showPersist(promise) {
    promise.then(function (st) { var el = document.getElementById('persist-state'); if (el) el.innerHTML = PERSIST_TEXT[st]; });
  }
  // ---- 計画づくり ----
  var planChecks = {}; // 保存していない計画のチェック（画面を開いている間だけ）
  function planStepHtml(st, i, checked, key) {
    var links = [];
    (st.tools || []).forEach(function (tid) { var t = window.GK_TOOLS.find(tid); if (t) links.push('<a class="alias tool-link" href="#tool-' + tid + '">' + esc(t.name) + '</a>'); });
    data.items.filter(function (it) { return (st.items || []).indexOf(it.id) >= 0 || (st.names || []).some(function (n) { return it.name.indexOf(n) === 0; }); })
      .forEach(function (it) { links.push('<a class="alias zukan-link" href="#item-' + it.id + '">' + esc(it.name) + '</a>'); });
    return '<li class="step' + (checked ? ' done' : '') + '">' +
      '<label class="step-check"><input type="checkbox" data-plan-check="' + esc(key) + '"' + (checked ? ' checked' : '') + '><span class="step-no">' + (i + 1) + '</span></label>' +
      '<div class="step-body"><p class="step-text"><b>' + esc(st.title) + '</b><br>' + esc(st.detail) + '</p>' +
      (st.caution ? '<p class="caution"><span class="caution-mark" aria-hidden="true">!</span>' + esc(st.caution) + '</p>' : '') +
      (links.length ? '<p class="aliases">' + links.join('') + '</p>' : '') + '</div></li>';
  }
  function packHtml(tools, checks, prefix) {
    return '<div class="pack">' + tools.map(function (tid) {
      var t = window.GK_TOOLS.find(tid); if (!t) return '';
      var key = prefix + 'tool:' + tid, on = !!checks[key];
      return '<label class="pack-item' + (on ? ' on' : '') + '"><input type="checkbox" data-plan-check="' + esc(key) + '"' + (on ? ' checked' : '') + '>' + icon(t.icon) + '<span>' + esc(t.name) + '</span></label>';
    }).join('') + '</div>';
  }
  function renderPlan() {
    var site = data.site || (data.site = window.GK_SITE_DEFAULT());
    var html = crumbs([['ホーム', '#home'], ['計画づくり', '']]) +
      '<header class="page-head"><h1>計画づくり</h1><p class="page-note">場面とこの現場の設備を選ぶと、作業の流れと持ち物ができます。</p></header>' +
      '<section class="panel"><h2>1. 場面</h2>' + scenePicker('計画の場面') + '</section>' +
      '<section class="panel"><h2>2. この現場の設備</h2><div class="site-pick">' + window.GK_SITE_EQUIP.map(function (e) {
        var on = !!site[e.id];
        return '<button type="button" class="site-btn' + (on ? ' on' : '') + '" data-site-eq="' + e.id + '" aria-pressed="' + on + '">' + icon(e.icon) + '<span>' + esc(e.name) + '</span></button>';
      }).join('') + '</div><p class="hint">基本はパネルなしの低圧の蓄電所です。選んだ設備は、箱庭に置く道具と押せる設備にも使います（今の箱庭の絵にはパネルが描かれていますが、パネルなしのときは押せません）。</p></section>';
    if (!curScene) {
      html += '<div class="empty"><p>場面（竣工・年次・日常・トラブル）を選んでください。</p></div>';
    } else {
      var pl = window.GK_PLAN_BUILD(curScene, site), nm = window.GK_SCENE_NAME[curScene];
      html += '<section class="panel"><h2>3. 「' + nm + '」の流れ（' + pl.steps.length + '工程）</h2><ol class="steps">' +
        pl.steps.map(function (st, i) { var k = curScene + ':' + st.id; return planStepHtml(st, i, planChecks[k], k); }).join('') + '</ol>' +
        '<p class="hint">流れは一般的な見本です（要確認）。保安規程や現場の決まりに合わせて直してください。</p></section>' +
        '<section class="panel"><h2>4. 持ち物（' + pl.tools.length + '点）</h2>' + packHtml(pl.tools, planChecks, curScene + ':') + '</section>' +
        '<div class="btn-row"><button type="button" class="btn primary" data-plan-save>この計画を保存する</button></div>';
    }
    var saved = (data.plans || []).slice().reverse();
    if (saved.length) {
      html += '<section class="panel"><h2>保存した計画</h2><div class="item-list">' + saved.map(function (pp) {
        var n = pp.steps.filter(function (st) { return pp.checks[st.id]; }).length;
        return '<a class="item-row" href="#myplan-' + pp.id + '"><span class="item-main"><span class="item-name">' + esc(pp.title) + '</span><span class="item-sum">' + n + ' / ' + pp.steps.length + ' 工程すみ</span></span><span class="mark-scene s-' + pp.scene + '">' + window.GK_SCENE_NAME[pp.scene] + '</span></a>';
      }).join('') + '</div></section>';
    }
    view.innerHTML = html;
  }
  // 保存した計画（第2段階：書き直し・見積もり・天気・比べる値・連絡先）
  var planEditId = null, planTimer = null;
  var CONTACT_KINDS = ['電力会社', 'アグリゲーター', 'メーカーの窓口', '社内', 'そのほか'];
  function planOf(id) { return (data.plans || []).filter(function (x) { return x.id === id; })[0]; }
  function planFill(pp) { // 古い計画にも欄をそろえる
    var ex = window.GK_PLAN_EXTRAS(pp.scene, pp.steps || []);
    if (!pp.est) pp.est = ex.est; if (pp.weather == null) pp.weather = ex.weather; if (!pp.compare) pp.compare = ex.compare;
    return pp;
  }
  function telHref(t) { var n = String(t || '').replace(/[^0-9+]/g, ''); return n ? 'tel:' + n : ''; }
  function contactsHtml(pp) {
    var cs = data.contacts || [];
    if (!cs.length) return '<p class="muted">連絡先はまだありません。</p><a class="btn more-link" href="#contacts">連絡先を入れる</a>';
    return '<ul class="contact-list">' + CONTACT_KINDS.map(function (k) {
      return cs.filter(function (c) { return (CONTACT_KINDS.indexOf(c.kind) >= 0 ? c.kind : 'そのほか') === k; }).map(function (c) {
        var key = 'c:' + c.id, on = pp && !!pp.checks[key], th = telHref(c.tel);
        return '<li class="contact' + (on ? ' on' : '') + '">' + (pp ? '<label class="contact-check"><input type="checkbox" data-plan-check="my:' + esc(pp.id) + ':' + esc(key) + '"' + (on ? ' checked' : '') + '><span>連絡した</span></label>' : '') +
          '<span class="contact-main"><span class="contact-kind">' + esc(c.kind) + '</span><b>' + esc(c.name) + '</b>' + (c.note ? '<small>' + esc(c.note) + '</small>' : '') + '</span>' +
          (th ? '<a class="btn contact-tel" href="' + esc(th) + '">' + esc(c.tel) + '</a>' : '') + '</li>';
      }).join('');
    }).join('') + '</ul>' + (pp ? '<a class="btn more-link" href="#contacts">連絡先を足す・直す</a>' : '');
  }
  function renderMyPlan(id) {
    var pp = planOf(id);
    if (!pp) return renderMissing();
    planFill(pp);
    if (planEditId === id) return renderPlanEditor(pp);
    var n = pp.steps.filter(function (st) { return pp.checks[st.id]; }).length, e = pp.est;
    var estRows = [['所要時間の目安', e.time], ['人数', e.people], ['停電する時間', e.outage]].filter(function (r) { return r[1]; });
    view.innerHTML = crumbs([['ホーム', '#home'], ['計画づくり', '#plan'], [pp.title, '']]) +
      '<header class="page-head"><p class="page-kicker">保存した計画 ・ ' + window.GK_SCENE_NAME[pp.scene] + (pp.date ? ' ・ ' + fmtDate(pp.date) : '') + '</p><div class="item-title"><h1>' + esc(pp.title) + '</h1><button type="button" class="btn edit-btn" data-plan-edit>✎ 書き直す</button></div>' +
      '<p class="page-note">設備：' + esc(window.GK_SITE_EQUIP.filter(function (x) { return pp.site[x.id]; }).map(function (x) { return x.name; }).join('・')) + '</p></header>' +
      '<p class="plan-progress"><b>' + n + ' / ' + pp.steps.length + '</b> 工程すみ（チェックはこの端末に保存されます）</p>' +
      '<section class="panel"><h2>見積もり</h2>' + (estRows.length ? '<dl class="kv">' + estRows.map(function (r) { return '<dt>' + r[0] + '</dt><dd>' + esc(r[1]) + '</dd>'; }).join('') + '</dl>' : '<p class="muted">まだ入っていません。「✎ 書き直す」から、所要時間・人数・停電する時間を入れられます。</p>') + '</section>' +
      (pp.weather ? '<section class="panel"><h2>天気の条件</h2><p class="caution"><span class="caution-mark" aria-hidden="true">!</span>' + esc(pp.weather) + '</p></section>' : '') +
      '<section class="panel"><h2>連絡先</h2>' + contactsHtml(pp) + '</section>' +
      '<section class="panel"><h2>流れ</h2><ol class="steps">' + pp.steps.map(function (st, i) { return planStepHtml(st, i, pp.checks[st.id], 'my:' + pp.id + ':' + st.id); }).join('') + '</ol></section>' +
      '<section class="panel"><h2>持ち物</h2>' + packHtml(pp.tools, pp.checks, 'my:' + pp.id + ':') + '</section>' +
      (pp.compare.length ? '<section class="panel"><h2>竣工・前回と比べる値</h2><p class="muted small">値そのものは SOLVIA の点検記録で見ます。ここは「何を比べるか」の一覧です。</p><table class="cmp-table"><thead><tr><th>比べる値</th><th>どこを</th><th>単位</th></tr></thead><tbody>' +
        pp.compare.map(function (c) { return '<tr><td>' + esc(c.name) + '</td><td>' + esc(c.where) + '</td><td>' + esc(c.unit) + '</td></tr>'; }).join('') + '</tbody></table></section>' : '') +
      '<div class="btn-row" id="plan-del-row"><button type="button" class="btn danger" data-plan-del="ask">この計画を消す</button></div>';
  }
  function renderPlanEditor(pp) {
    var e = pp.est;
    function inp(f, label, val, ph, type) { return '<div class="ed-field"><label for="pe-' + f.replace('.', '-') + '">' + label + '</label><input id="pe-' + f.replace('.', '-') + '" data-pf="' + f + '"' + (type ? ' type="' + type + '"' : '') + ' value="' + esc(val || '') + '"' + (ph ? ' placeholder="' + esc(ph) + '"' : '') + '></div>'; }
    function b(act, i, text, cls, label) { return '<button type="button" class="btn ' + (cls || '') + '" data-pe="' + act + '"' + (i != null ? ' data-i="' + i + '"' : '') + (label ? ' aria-label="' + label + '"' : '') + '>' + text + '</button>'; }
    view.innerHTML = crumbs([['ホーム', '#home'], ['計画づくり', '#plan'], [pp.title, '']]) +
      '<div class="ed-bar" role="status"><b>書き直し中</b><span id="ed-saved" class="ed-saved">入力すると自動で保存します</span>' + b('done', null, '終える', 'primary') + '</div>' +
      '<div class="ed" data-plan-editor>' +
      '<section class="panel"><h2>基本</h2>' + inp('title', '計画の名前', pp.title) + inp('date', '予定日', pp.date, '', 'date') + '</section>' +
      '<section class="panel"><h2>見積もり</h2>' + inp('est.time', '所要時間の目安', e.time, '例 半日') + inp('est.people', '人数', e.people, '例 2人') + inp('est.outage', '停電する時間', e.outage, '例 9時〜12時') + '</section>' +
      '<section class="panel"><h2>天気の条件</h2><div class="ed-field"><label for="pe-weather">雨のとき延期するか など</label><textarea id="pe-weather" data-pf="weather" rows="3">' + esc(pp.weather) + '</textarea></div></section>' +
      '<section class="panel"><h2>流れ</h2><ol class="ed-rows">' + pp.steps.map(function (st, i) {
        return '<li class="ed-row" data-pstep-i="' + i + '"><div class="ed-rowhead"><b>' + (i + 1) + '</b><span class="ed-move">' +
          b('step-up', i, '↑', '', (i + 1) + '番目を上へ') + b('step-down', i, '↓', '', (i + 1) + '番目を下へ') + b('step-del', i, '消す', 'danger', (i + 1) + '番目を消す') + '</span></div>' +
          '<label>工程の名前<input data-psf="title" value="' + esc(st.title) + '"></label>' +
          '<label>中身<textarea data-psf="detail" rows="2">' + esc(st.detail) + '</textarea></label>' +
          '<label>注意（なければ空）<input data-psf="caution" value="' + esc(st.caution || '') + '"></label></li>';
      }).join('') + '</ol>' + b('step-add', null, '＋ 工程を足す') + '</section>' +
      '<section class="panel"><h2>竣工・前回と比べる値</h2><p class="muted small">値そのものは SOLVIA の点検記録で見ます。ここは「何を比べるか」だけを書きます。</p><div class="ed-rows">' + pp.compare.map(function (c, i) {
        return '<div class="ed-row" data-pcmp-i="' + i + '"><div class="ed-rowhead"><b>' + (i + 1) + '</b><span class="ed-move">' + b('cmp-del', i, '消す', 'danger', '比べる値' + (i + 1) + 'を消す') + '</span></div>' +
          '<div class="ed-grid"><label class="wide">比べる値<input data-pcf="name" value="' + esc(c.name) + '"></label><label>どこを<input data-pcf="where" value="' + esc(c.where) + '"></label><label>単位<input data-pcf="unit" value="' + esc(c.unit) + '"></label></div></div>';
      }).join('') + '</div>' + b('cmp-add', null, '＋ 比べる値を足す') + '</section>' +
      '<div class="btn-row">' + b('done', null, '書き直しを終える', 'primary') + '</div></div>';
  }
  function readPlanEditor(pp) {
    var root = view.querySelector('[data-plan-editor]'); if (!root) return;
    root.querySelectorAll('[data-pf]').forEach(function (el) {
      var f = el.getAttribute('data-pf'), v = el.value;
      if (f.indexOf('est.') === 0) pp.est[f.slice(4)] = v; else if (f === 'title') { if (v.trim()) pp.title = v.trim(); } else pp[f] = v;
    });
    root.querySelectorAll('[data-pstep-i]').forEach(function (row) {
      var st = pp.steps[+row.getAttribute('data-pstep-i')]; if (!st) return;
      row.querySelectorAll('[data-psf]').forEach(function (el) { st[el.getAttribute('data-psf')] = el.value; });
    });
    root.querySelectorAll('[data-pcmp-i]').forEach(function (row) {
      var c = pp.compare[+row.getAttribute('data-pcmp-i')]; if (!c) return;
      row.querySelectorAll('[data-pcf]').forEach(function (el) { c[el.getAttribute('data-pcf')] = el.value; });
    });
  }
  function flushPlanEdit() {
    clearTimeout(planTimer); planTimer = null;
    var pp = planEditId && planOf(planEditId); if (!pp) return;
    readPlanEditor(pp); window.GK_STORE.save(data);
    var st = document.getElementById('ed-saved');
    if (st) { var d = new Date(); st.textContent = '保存しました ' + d.getHours() + ':' + ('0' + d.getMinutes()).slice(-2); st.classList.add('ok-text'); }
  }
  // ---- 連絡先 ----
  function renderContacts() {
    var cs = data.contacts || [];
    function form(c, attr) {
      return '<form class="add-form" ' + attr + '><div class="ed-field"><label>種類<select name="kind">' + CONTACT_KINDS.map(function (k) { return '<option' + (c.kind === k ? ' selected' : '') + '>' + k + '</option>'; }).join('') + '</select></label></div>' +
        '<div class="ed-field"><label>名前（会社・窓口など）<input name="cname" required value="' + esc(c.name || '') + '"></label></div>' +
        '<div class="ed-field"><label>電話<input name="tel" type="tel" inputmode="tel" value="' + esc(c.tel || '') + '"></label></div>' +
        '<div class="ed-field"><label>メモ（受付の時間など）<input name="note" value="' + esc(c.note || '') + '"></label></div>' +
        '<div class="btn-row"><button type="submit" class="btn primary">' + (c.id ? '保存する' : '足す') + '</button></div></form>';
    }
    var html = crumbs([['ホーム', '#home'], ['連絡先', '']]) +
      '<header class="page-head"><h1>連絡先</h1><p class="page-note">電力会社・アグリゲーター・メーカーの窓口など。計画のページで「連絡した」に印を付けられます。</p></header>' +
      '<p class="sample-note">会社の情報です。この端末の中だけに置きます。「書き出す」の控えには入るので、控えの置き場所に気をつけてください。</p>';
    html += '<section class="panel"><h2>一覧（' + cs.length + '件）</h2>' + (cs.length ? contactsHtml(null) : '<p class="muted">まだありません。</p>') + '</section>';
    if (cs.length) html += '<section class="panel"><h2>書き直す・消す</h2>' + cs.map(function (c) {
      return '<details class="sec"><summary><span class="sec-title">' + esc(c.kind + '：' + c.name) + '</span><span class="sec-chev" aria-hidden="true"></span></summary><div class="sec-body">' + form(c, 'data-contact-save="' + esc(c.id) + '"') +
        '<div class="btn-row" data-contact-delrow="' + esc(c.id) + '"><button type="button" class="btn danger" data-contact-del="' + esc(c.id) + '">消す</button></div></div></details>';
    }).join('') + '</section>';
    html += '<section class="panel"><h2>連絡先を足す</h2>' + form({ kind: '電力会社' }, 'data-contact-save=""') + '</section>';
    view.innerHTML = html;
  }
  // ---- 場面ごとの一覧 ----
  function renderScene(id) {
    var sc = window.GK_SCENES.filter(function (x) { return x.id === id; })[0];
    if (!sc) return renderMissing();
    var items = data.items.filter(function (it) { return (it.scenes || []).indexOf(id) >= 0; });
    var html = crumbs([['ホーム', '#home'], [sc.name, '']]) + '<header class="page-head"><p class="page-kicker">場面</p><h1>' + esc(sc.name) + '</h1><p class="page-note">' + esc(sc.note) + '</p></header>';
    data.shelves.slice().sort(byOrder).forEach(function (sh) {
      fieldsOf(sh.id).forEach(function (f) {
        var li = itemsOf(f.id).filter(function (it) { return items.indexOf(it) >= 0; });
        if (!li.length) return;
        html += '<h2 class="group-title">' + esc(sh.name + ' ・ ' + f.name) + '</h2><div class="item-list">' + li.map(function (it) {
          return '<a class="item-row" href="#item-' + it.id + '"><span class="item-main"><span class="item-name">' + esc(it.name) + '</span><span class="item-marks">' + marks(it) + '</span></span>' + badge(it) + '</a>';
        }).join('') + '</div>';
      });
    });
    if (!items.length) html += '<div class="empty"><p>まだありません。項目のページで場面の印を付けると、ここに出ます。</p></div>';
    html += '<a class="btn more-link" href="#tools-' + id + '">「' + esc(sc.name) + '」の道具を見る</a>';
    view.innerHTML = html;
  }
  // ---- しくみ図鑑 ----
  // ---- 使い方を動きで見る（道具ごとのアニメの一覧と、大きく見るページ） ----
  // 一覧の並び：道具ごとに本体のアニメ、続けて追加のアニメ（extra:true・tool が同じもの）
  // 道具ではない「しくみ」の動き。field＝つながる分野
  var TOPICS = { comm: { id: 'comm', name: '通信のしくみ', field: 'comm', topic: true } };
  function howtoEntries() {
    var out = [], A = window.GK_ANIM;
    window.GK_TOOLS.TOOLS.forEach(function (t) {
      var k = window.GK_TOOLS.animKey(t);
      if (k) out.push({ id: t.id, key: k, tool: t, name: t.name, sub: t.full });
      Object.keys(A).forEach(function (x) { if (A[x].extra && A[x].tool === t.id) out.push({ id: x, key: x, tool: t, name: A[x].short || A[x].title, sub: t.name + 'の詳しい使い方', extra: true }); });
    });
    Object.keys(TOPICS).forEach(function (tp) {
      Object.keys(A).forEach(function (x) { if (A[x].topic === tp) out.push({ id: x, key: x, tool: TOPICS[tp], name: A[x].short || A[x].title, sub: TOPICS[tp].name, topic: tp }); });
    });
    return out;
  }
  function renderHowtoList() {
    var list = howtoEntries();
    view.innerHTML = crumbs([['ホーム', '#home'], ['使い方を動きで見る', '']]) +
      '<header class="page-head"><h1>使い方を動きで見る</h1><p class="page-note">道具の使い方と、通信などのしくみを、動く絵で順に見ます。カードを押すと大きく開きます。</p></header>' +
      '<p class="sample-note">道具はメーカーを特定しない一般的な形です。表示の数値・電圧・時間は例です。本当の値と判定は、説明書と各項目で確かめてください。</p>' +
      '<div class="howto-grid">' + list.map(function (en, j) {
        var k = en.key, a = window.GK_ANIM[k], prevE = list[j - 1];
        var head = en.topic && (!prevE || prevE.topic !== en.topic) ? '<h2 class="howto-group">しくみを動きで見る：' + esc(en.tool.name) + '</h2>' : (j === 0 ? '<h2 class="howto-group">道具の使い方</h2>' : '');
        return head + '<a class="howto-card' + (en.extra ? ' extra' : '') + '" href="#howto-' + en.id + '"><span class="howto-thumb" data-thumb="' + k + '" aria-hidden="true"></span>' +
          '<span class="howto-body"><b>' + esc(en.name) + '</b><small>' + esc(en.sub) + '・' + a.scenes.length + '場面</small>' +
          '<ol class="howto-steps">' + a.scenes.map(function (sc) { return '<li>' + esc(sc.title) + '</li>'; }).join('') + '</ol></span></a>';
      }).join('') + '</div>';
    // 小さい絵：代表の場面（3つ目）の最後の形
    view.querySelectorAll('[data-thumb]').forEach(function (el) {
      var a = window.GK_ANIM[el.getAttribute('data-thumb')];
      el.innerHTML = a.svg;
      var svg = el.querySelector('svg');
      try { if (a.setup) a.setup(svg); a.scenes[a.thumb != null ? a.thumb : Math.min(2, a.scenes.length - 1)].update(svg, 1); } catch (er) {}
    });
  }
  function renderHowto(id) {
    var list = howtoEntries(), i = list.map(function (x) { return x.id; }).indexOf(id);
    if (i < 0) return renderMissing();
    var en = list[i], t = en.tool, a = window.GK_ANIM[en.key], prev = list[(i - 1 + list.length) % list.length], next = list[(i + 1) % list.length];
    var more = list.filter(function (x) { return x.tool === t && x !== en; });
    view.innerHTML = crumbs([['ホーム', '#home'], ['使い方を動きで見る', '#howto'], [en.name, '']]) +
      '<header class="page-head"><p class="page-kicker">使い方を動きで見る ・ ' + (i + 1) + ' / ' + list.length + '</p><h1>' + esc(a.title) + '</h1></header>' +
      (t.dc ? '<p class="sample-note warn-text">直流に使えるか（要確認）：' + esc(t.dc) + '</p>' : '') +
      '<section class="panel" data-sec="motion"><div id="howto-anim">' + window.GK_ANIM_PLAYER.html(a, esc(t.name) + (en.topic ? 'のアニメ' : 'の使い方のアニメ')) + '</div>' +
      '<p class="hint">' + (en.topic ? '分かりやすくした模型の図です。住所（IPアドレス）などの数字は例です。この現場の本当のつながり方は、図面と担当に確かめてください。' : a.extra ? '結線は分かりやすくした模型の図です。本物の端子の名前・配置は、機種の説明書と図面で確かめてください。数値はすべて例です。' : '道具はメーカーを特定しない一般的な形です。表示の数値・電圧・時間は例です。') + '</p></section>' +
      '<section class="panel"><h2>手順の一覧</h2><p class="muted">押すと、その場面から動きます。</p><ol class="howto-list">' + a.scenes.map(function (sc, j) {
        return '<li><button type="button" class="howto-go" data-anim-go="' + j + '"><span class="howto-no">' + (j + 1) + '</span><span><b>' + esc(sc.title) + '</b><small>' + esc(sc.text) + '</small></span></button></li>';
      }).join('') + '</ol></section>' +
      (more.length ? '<section class="panel"><h2>' + esc(t.name) + (en.topic ? 'の、ほかの章' : 'の、ほかの動き') + '</h2><div class="item-list">' + more.map(function (x) {
        return '<a class="item-row" href="#howto-' + x.id + '"><span class="item-main"><span class="item-name">' + esc(x.name) + '</span><span class="item-sum">' + window.GK_ANIM[x.key].scenes.length + '場面</span></span></a>';
      }).join('') + '</div></section>' : '') +
      (en.topic ? '<a class="zukan-banner" href="#field-' + t.field + '"><b>' + esc(field(t.field) ? field(t.field).name : t.name) + 'の項目</b><span>困ったときの手順・資料を見る</span><span class="chev" aria-hidden="true">›</span></a>'
        : '<a class="zukan-banner" href="#tool-' + t.id + '"><b>道具置き場</b><span>' + esc(t.name) + 'の安全の注意・使う項目・資料を見る</span><span class="chev" aria-hidden="true">›</span></a>') +
      '<nav class="howto-nav" aria-label="ほかの道具"><a class="btn" href="#howto-' + prev.id + '">‹ ' + esc(prev.name) + '</a><a class="btn" href="#howto">一覧</a><a class="btn" href="#howto-' + next.id + '">' + esc(next.name) + ' ›</a></nav>';
    mountAnim(document.getElementById('howto-anim'), a);
  }
  function renderZukanList() {
    view.innerHTML = crumbs([['ホーム', '#home'], ['しくみ図鑑', '']]) +
      '<header class="page-head"><h1>しくみ図鑑</h1><p class="page-note">目に見えない電気の動きを、絵と動きで見ます。つまみやボタンを触ってみてください。</p></header>' +
      '<div class="zukan-grid">' + window.GK_ZUKAN.map(function (z) {
        return '<a class="zukan-card" href="#zukan-' + z.id + '"><b>' + esc(z.name) + '</b><span>' + esc(z.desc) + '</span></a>';
      }).join('') + '</div>' +
      '<p class="hint">図の数値は、しくみを見せるための見本です。本物の基準値は、各項目の「大事な数値」で確かめてください。</p>';
  }
  function renderZukan(id) {
    var z = window.GK_ZUKAN.filter(function (x) { return x.id === id; })[0];
    if (!z) return renderMissing();
    // 画面いっぱいで見せる（上の帯と下のメニューを隠す）。閉じると開く前の画面へ
    view.innerHTML = '<header class="zk-head"><p class="page-kicker">しくみ図鑑</p><h1 id="zukan-h">' + esc(z.name) + '</h1>' +
      '<button type="button" class="icon-btn zk-close" data-zukan-close aria-label="閉じる"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg></button></header>' +
      '<div id="zukan-fig" class="fig-card">' + window.GK_FIG_PLAYER.html(window.GK_FIGS.zukan, id) + '</div>' +
      '<div id="zukan-rel"></div>' +
      '<div class="sheet-foot"><button type="button" class="btn" data-zukan-close>閉じる</button></div>';
    function rel(zz) {
      var items = data.items.filter(function (it) { return window.GK_ZUKAN_FOR(it).indexOf(zz) >= 0; });
      var tl = window.GK_TOOLS.TOOLS.filter(function (t) { return (zz.tools || []).indexOf(t.id) >= 0; });
      document.getElementById('zukan-rel').innerHTML = (items.length || tl.length) ? '<section class="panel"><h2>つながっている項目・道具</h2><div class="item-list">' +
        items.map(function (it) { return '<a class="item-row" href="#item-' + it.id + '"><span class="item-main"><span class="item-name">' + esc(it.name) + '</span></span>' + badge(it) + '</a>'; }).join('') +
        tl.map(function (t) { return '<a class="item-row" href="#tool-' + t.id + '"><span class="item-main"><span class="item-name">' + esc(t.name) + '</span><span class="item-sum">道具 ・ ' + esc(t.full) + '</span></span></a>'; }).join('') +
        '</div></section>' : '';
    }
    rel(z);
    mountFig(document.getElementById('zukan-fig'), 'zukan', {
      start: id,
      onTab: function (tid) {
        var zz = window.GK_ZUKAN.filter(function (x) { return x.id === tid; })[0];
        document.getElementById('zukan-h').textContent = zz.name;
        rel(zz);
        if (location.hash !== '#zukan-' + tid) { try { history.replaceState(null, '', '#zukan-' + tid); } catch (e) {} }
      }
    });
  }
  function toolCtx() {
    return { items: function () { return data.items; }, docs: function () { return data.docs; }, packs: function () { return data.packs || []; }, badge: badge, crumbs: crumbs };
  }
  // ---- 保安の練習（仮想の教材）----
  // ---- 設備のツリー（js/tree.js）----
  // 設備の中の場所：項目が付いている枝ごとに「蓄電所 › PCS › 直流側」を出す。押すとその枝へ（下から上へたどる道）
  function placeRow(it) {
    var T = window.GK_TREE, ns = (it.nodes || []).filter(function (n) { return T.find(n); });
    if (!ns.length) return '';
    // 根（蓄電所（全体））は毎回くり返さず、見出しの「蓄電所の中」から1回だけたどれるようにする
    return '<div class="place"><a class="aliases-label place-root" href="#node-site">設備の中の場所（蓄電所）</a>' + ns.map(function (n) {
      var pp = T.path(n); if (pp.length > 1) pp = pp.slice(1);
      return '<span class="place-path">' + pp.map(function (x) { return '<a href="#node-' + x.id + '">' + esc(x.name) + '</a>'; }).join('<span class="sep" aria-hidden="true">›</span>') + '</span>';
    }).join('') + '</div>';
  }
  var NODE_GROUPS = [['proc', '操作・手順'], ['trouble', 'トラブル'], ['test', '試験・測定']];
  function renderNode(id) {
    var T = window.GK_TREE, n = T.find(id);
    if (!n) return renderMissing();
    var p = T.path(id), kids = T.children(id), root = !n.parent;
    // 根は自分の枝だけ。ほかの枝は、自分と下の枝ぜんぶの項目を集める
    var ids = root ? [id] : T.below(id);
    var its = data.items.filter(function (it) { return (it.nodes || []).some(function (x) { return ids.indexOf(x) >= 0; }); });
    function countBelow(cid) { var b = T.below(cid); return data.items.filter(function (it) { return (it.nodes || []).some(function (x) { return b.indexOf(x) >= 0; }); }).length; }
    var html = crumbs([['ホーム', '#home']].concat(p.map(function (x, i) { return [x.name, i === p.length - 1 ? '' : '#node-' + x.id]; })));
    // 1 絵と役割
    html += '<header class="page-head"><p class="page-kicker">設備のツリー</p><h1>' + esc(n.name) + '</h1><p class="page-note">' + esc(n.role) + '</p>' +
      (n.confirm ? '<p class="axes-note">要確認：' + esc(n.confirm) + '</p>' : '') + '</header>';
    var pic = n.area && window.GK_DRILL ? window.GK_DRILL.zoom(n.area) : (root && window.GK_DRILL ? '<img class="node-pic" src="' + window.GK_DRILL.TOWN.img + '" alt="蓄電所の全体の絵">' : '');
    if (pic) html += '<figure class="node-fig">' + pic + '<figcaption>練習の町の絵（見立て。台数・配線は演出）</figcaption></figure>';
    // 2 上の枝・下の枝
    if (n.parent) { var up = T.find(n.parent); html += '<a class="node-up" href="#node-' + up.id + '">↑ 上の枝：' + esc(up.name) + '</a>'; }
    if (kids.length) html += '<h2 class="group-title">下の枝</h2><div class="field-list">' + kids.map(function (k) {
      var c = countBelow(k.id);
      return '<a class="field-row" href="#node-' + k.id + '"><span class="field-name">' + esc(k.name) + (k.confirm ? ' <span class="basis guess">要確認</span>' : '') + '</span>' +
        '<span class="count' + (c ? '' : ' zero') + '">' + c + '件</span><span class="chev" aria-hidden="true">›</span></a>';
    }).join('') + '</div>';
    // 3 この設備の項目（種類ごと）。下の枝から来た項目には、どの枝かを添える
    html += '<h2 class="group-title">' + (root ? '全体に関わる項目' : 'この設備の項目') + '</h2>';
    if (!its.length) html += '<p class="muted">まだ付いている項目はありません。</p>';
    NODE_GROUPS.forEach(function (g) {
      var li = its.filter(function (it) { return (field(it.field) || {}).group === g[0]; });
      if (!li.length) return;
      html += '<h3 class="sub-h">' + g[1] + '</h3><div class="item-list">' + li.map(function (it) {
        var from = root ? [] : (it.nodes || []).filter(function (x) { return ids.indexOf(x) >= 0 && x !== id; }).map(function (x) { return T.find(x).name; });
        var sum = from.length && (it.nodes || []).indexOf(id) < 0 ? '下の枝：' + from.join('・') : (it.summary[0] || '');
        return '<a class="item-row" href="#item-' + it.id + '"><span class="item-main"><span class="item-name">' + esc(it.name) + '</span><span class="item-sum">' + esc(sum) + '</span></span>' + badge(it) + '</a>';
      }).join('') + '</div>';
    });
    // 使う道具（項目から集める）・練習問題・資料
    var tids = [];
    its.forEach(function (it) { (it.tools || []).forEach(function (t) { if (tids.indexOf(t) < 0) tids.push(t); }); });
    var tools = tids.map(function (t) { return window.GK_TOOLS.find(t); }).filter(Boolean);
    if (tools.length) html += '<h2 class="group-title">使う道具</h2><p class="aliases">' + tools.map(function (t) { return '<a class="alias tool-link" href="#tool-' + t.id + '">' + esc(t.name) + '</a>'; }).join('') + '</p>';
    var qs = T.drillsOf(ids).map(function (q) {
      var dq = window.GK_DRILL && window.GK_DRILL.find(q), lq = !dq && window.GK_LEARN && window.GK_LEARN.find(q);
      var title = dq ? dq.p.title : lq ? lq.title : '';
      return title ? '<a class="item-row" href="#learn-' + q + '"><span class="item-main"><span class="item-name">' + esc(title) + '</span></span><span class="chev" aria-hidden="true">›</span></a>' : '';
    }).filter(Boolean);
    if (qs.length) html += '<h2 class="group-title">練習問題</h2><div class="item-list">' + qs.join('') + '</div>';
    var ds = data.docs.filter(function (d) { var e = T.DOC_EQUIP[d.equip]; return e && ids.indexOf(e) >= 0; });
    if (ds.length) html += '<h2 class="group-title">資料</h2><ul class="sources">' + ds.map(function (d) {
      return '<li><a class="source" href="#doc-' + esc(d.id) + '"><span class="doc-kind">' + esc(d.kind) + '</span><span class="doc-name">' + esc(d.name) + '</span></a></li>';
    }).join('') + '</ul>';
    html += '<p class="address">このページのアドレス：<code>#node-' + esc(n.id) + '</code>' + (n.solvia ? '（SOLVIAの設備の分け方：' + esc(n.solvia) + '）' : '') + '</p>';
    view.innerHTML = html;
  }

  function renderLearnList() {
    view.innerHTML = crumbs([['ホーム', '#home'], ['保安の練習', '']]) + window.GK_LEARN.listHtml((data.learn || {}).answers);
  }
  function renderLearn(id) {
    var ctx = {
      contacts: function () { return data.contacts || []; },
      save: function (rec) {
        data.learn = data.learn || { answers: [] };
        data.learn.answers.push(rec);
        data.learn.answers = data.learn.answers.slice(-300);
        window.GK_STORE.save(data);
      }
    };
    var dx = window.GK_DRILL && window.GK_DRILL.find(id); // 町で手がかりを集める問題
    if (dx) {
      view.innerHTML = crumbs([['ホーム', '#home'], ['保安の練習', '#learn'], [dx.p.title, '']]) + window.GK_DRILL.caseHtml(dx);
      window.GK_DRILL.bind(view, dx, ctx);
      return;
    }
    var am = /^amida-/.test(id) && window.GK_AMIDA && window.GK_AMIDA.FLOWS[id.slice(6)]; // あみだだけのページ
    if (am) {
      var amItem = item(am.item);
      view.innerHTML = crumbs([['ホーム', '#home'], ['保安の練習', '#learn'], [am.title.replace(/^あみだで考える：/, ''), '']]) + window.GK_AMIDA.html(id.slice(6)) +
        (amItem ? '<div class="btn-row"><a class="btn" href="#item-' + esc(amItem.id) + '">まとめページ「' + esc(amItem.name) + '」へ</a><a class="btn" href="#learn">練習の一覧へ</a></div>' : '');
      return;
    }
    var ox = window.GK_ORDER && window.GK_ORDER.find(id); // 使う前の点検を並べる
    if (ox) {
      view.innerHTML = crumbs([['ホーム', '#home'], ['保安の練習', '#learn'], [ox.title, '']]) + window.GK_ORDER.caseHtml(ox);
      window.GK_ORDER.bind(view, ox, ctx);
      return;
    }
    var c = window.GK_LEARN.find(id);
    if (!c) return renderMissing();
    view.innerHTML = crumbs([['ホーム', '#home'], ['保安の練習', '#learn'], [c.title, '']]) + window.GK_LEARN.caseHtml(c);
    window.GK_LEARN.bind(view, c, ctx);
  }
  // ---- 機器パック（js/packs.js）。#pack-<id>~<見せ方>~<練習の番号> ----
  function packOf(id) { return (data.packs || []).filter(function (p) { return p.id === id; })[0]; }
  function packNotes(id) {
    data.packNotes = data.packNotes || {};
    var n = data.packNotes[id] = data.packNotes[id] || {};
    n.entries = n.entries || {}; n.docs = n.docs || []; if (n.ledgerId == null) n.ledgerId = '';
    return n;
  }
  var packQuiz = null;
  function renderPack(raw) {
    var parts = raw.split('~'), p = packOf(parts[0]), mode = parts[1] || 'field';
    if (!p) return renderMissing();
    var n = packNotes(p.id), tool = p.tool && window.GK_TOOLS.find(p.tool);
    var base = [['ホーム', '#home']].concat(tool ? [['道具置き場', '#tools'], [tool.name, '#tool-' + tool.id]] : []);
    if (mode === 'train' && parts[2] != null) {
      var di = +parts[2], d = (p.drills || [])[di];
      if (!d) return renderMissing();
      var cr = crumbs(base.concat([[p.name, '#pack-' + p.id + '~train'], [d.title || '練習', '']]));
      var lctx = { contacts: function () { return data.contacts || []; }, save: function (rec) {
        data.learn = data.learn || { answers: [] }; data.learn.answers.push(rec); data.learn.answers = data.learn.answers.slice(-300); window.GK_STORE.save(data);
      } };
      if (d.type === 'order') {
        var x = { id: 'pack-' + p.id + '-' + di, title: d.title || '使う前の点検を並べる', set: { tool: p.id, lead: d.lead || '', steps: d.steps || [],
          note: '順番は、このパックの根拠（' + ((p.madeFrom || [])[0] || {}).doc + '）にもとづく案です。原本でも確かめます。', back: ['#pack-' + p.id + '~train', 'このパックの練習へ'] } };
        view.innerHTML = cr + window.GK_ORDER.caseHtml(x);
        window.GK_ORDER.bind(view, x, lctx);
      } else if (d.type === 'choice') {
        packQuiz = { pid: p.id, di: di, st: {} };
        view.innerHTML = cr + '<header class="page-head"><h1 class="lh1">' + esc(d.title || '選ぶ') + '</h1>' + (d.lead ? '<p class="page-note">' + esc(d.lead) + '</p>' : '') + '</header>' +
          '<p class="ltag">速さは見ません。「分からない：答えを見る」も正しい動きです。</p><div id="pk-quiz">' + window.GK_PACKS.choiceHtml(p, d, packQuiz.st) + '</div>' +
          '<div class="btn-row"><a class="btn" href="#pack-' + esc(p.id) + '~train">このパックの練習へ</a></div>';
      } else if (d.type === 'amida' && d.flow && window.GK_AMIDA) {
        var key = 'pack:' + p.id + ':' + di;
        window.GK_AMIDA.FLOWS[key] = d.flow;
        view.innerHTML = cr + window.GK_AMIDA.html(key) + '<div class="btn-row"><a class="btn" href="#pack-' + esc(p.id) + '~train">このパックの練習へ</a></div>';
      } else renderMissing();
      return;
    }
    var linked = n.docs.map(function (id) { return data.docs.filter(function (d) { return d.id === id; })[0]; }).filter(Boolean);
    view.innerHTML = crumbs(base.concat([[p.name, '']])) + window.GK_PACKS.pageHtml(p, {
      notes: n.entries, mode: mode, tool: tool, linkedDocs: linked, owned: { ledgerId: n.ledgerId },
      docs: data.docs.filter(function (d) { return n.docs.indexOf(d.id) < 0; })
    });
  }
  function downloadJson(obj, name) {
    var blob = new Blob([JSON.stringify(obj, null, 1)], { type: 'application/json' });
    var url = URL.createObjectURL(blob), link = document.createElement('a');
    link.href = url; link.download = name;
    document.body.appendChild(link); link.click(); link.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
  }
  var pendingPack = null, pendingRestore = null;
  function readJsonFile(file, done) {
    var fr = new FileReader();
    fr.onload = function () { var o = null; try { o = JSON.parse(String(fr.result)); } catch (er) { o = null; } done(o, file.size); };
    fr.readAsText(file);
  }
  view.addEventListener('change', function (e) {
    if (e.target.id === 'pack-file' && e.target.files[0]) {
      readJsonFile(e.target.files[0], function (o, size) {
        var msg = document.getElementById('pack-msg'), bad = window.GK_PACKS.check(o);
        if (size > 2 * 1024 * 1024) bad.push('ファイルが大きすぎます（2MB まで）');
        if (bad.length) { pendingPack = null; msg.innerHTML = '<p class="warn-text">読み込めません：</p><ul class="points">' + bad.map(function (b) { return '<li>' + esc(b) + '</li>'; }).join('') + '</ul>'; return; }
        pendingPack = o;
        msg.innerHTML = '<p><b>' + esc(o.name) + '</b>（' + esc([o.maker, o.kind].filter(Boolean).join(' ・ ')) + '）：' + esc(window.GK_PACKS.diff(packOf(o.id), o)) + '</p>' +
          '<div class="btn-row"><button type="button" class="btn primary" data-pack-add>入れる</button><button type="button" class="btn" data-pack-cancel>やめる</button></div>';
      });
      e.target.value = '';
    }
    if (e.target.id === 'restore-file' && e.target.files[0]) {
      readJsonFile(e.target.files[0], function (o) {
        var row = document.getElementById('restore-row');
        if (!o || o.format !== 'gijutsugura' || !Array.isArray(o.items)) { pendingRestore = null; row.innerHTML = '<p class="warn-text">技術蔵の控えのファイルではありません。</p>'; return; }
        pendingRestore = o;
        row.innerHTML = '<p class="warn-text"><b>今のデータを、この控えの状態に置き換えます。</b>控えの日時：' + esc(o.savedAt ? fmtDate(o.savedAt) : '不明') + '・項目 ' + o.items.length + '件・機器パック ' + (o.packs || []).length + 'つ。今のデータは戻す前に1つ控えておきます。</p>' +
          '<div class="btn-row"><button type="button" class="btn danger" data-restore="yes">置き換える</button><button type="button" class="btn" data-restore="no">やめる</button></div>';
      });
      e.target.value = '';
    }
    var ds = e.target.closest('[data-pk-doc]');
    if (ds && ds.value) { var pid = location.hash.slice(6).split('~')[0]; packNotes(pid).docs.push(ds.value); window.GK_STORE.save(data); route(); }
  });
  view.addEventListener('input', function (e) {
    var pid = location.hash.slice(6).split('~')[0];
    if (e.target.matches('[data-pk-company]')) {
      var k = e.target.closest('[data-pk-key]').getAttribute('data-pk-key'), en = packNotes(pid).entries;
      en[k] = en[k] || {}; en[k].company = e.target.value; window.GK_STORE.save(data);
    } else if (e.target.matches('[data-pk-ledger]')) { packNotes(pid).ledgerId = e.target.value; window.GK_STORE.save(data); }
  });
  view.addEventListener('click', function (e) {
    if (e.target.closest('[data-pack-sample]')) { data.packs = data.packs || []; data.packs.push(JSON.parse(JSON.stringify(window.GK_PACKS.SAMPLE))); window.GK_STORE.save(data); renderConfig(); location.hash = '#pack-sample-megger'; return; }
    if (e.target.closest('[data-pack-add]') && pendingPack) {
      data.packs = (data.packs || []).filter(function (p) { return p.id !== pendingPack.id; }); data.packs.push(pendingPack);
      var id = pendingPack.id; pendingPack = null; window.GK_STORE.save(data); location.hash = '#pack-' + id; return;
    }
    if (e.target.closest('[data-pack-cancel]')) { pendingPack = null; document.getElementById('pack-msg').innerHTML = ''; return; }
    var pe = e.target.closest('[data-pack-export]');
    if (pe) { var px = packOf(pe.getAttribute('data-pack-export')); if (px) downloadJson(px, 'pack-' + px.id + '.json'); return; }
    var pd = e.target.closest('[data-pack-del]');
    if (pd) {
      var did = pd.getAttribute('data-pack-del'), row = document.getElementById('pk-row-' + did);
      if (pd.getAttribute('data-sure') !== 'yes') { row.innerHTML = '<span class="confirm-text">外しますか？（確認状態・当社運用は残ります）</span><button type="button" class="btn danger" data-pack-del="' + esc(did) + '" data-sure="yes">外す</button><button type="button" class="btn" data-pack-keep>やめる</button>'; return; }
      data.packs = (data.packs || []).filter(function (p) { return p.id !== did; }); window.GK_STORE.save(data); renderConfig(); return;
    }
    if (e.target.closest('[data-pack-keep]')) { renderConfig(); return; }
    var rs = e.target.closest('[data-restore]');
    if (rs) {
      if (rs.getAttribute('data-restore') === 'yes' && pendingRestore) {
        try { data = window.GK_STORE.replace(pendingRestore); pendingRestore = null; renderConfig(); var r2 = document.getElementById('restore-row'); if (r2) r2.innerHTML = '<p class="ok-text">控えの状態に戻しました。</p>'; }
        catch (er) { document.getElementById('restore-row').innerHTML = '<p class="warn-text">' + esc(er.message) + '</p>'; }
      } else { pendingRestore = null; document.getElementById('restore-row').innerHTML = ''; }
      return;
    }
    var sb = e.target.closest('[data-pk-state]');
    if (sb) {
      var li = sb.closest('[data-pk-key]'), k2 = li.getAttribute('data-pk-key'), pid2 = location.hash.slice(6).split('~')[0], en2 = packNotes(pid2).entries, v = sb.getAttribute('data-pk-state');
      en2[k2] = en2[k2] || {}; en2[k2].state = v; en2[k2].checkedOn = todayStr(); window.GK_STORE.save(data);
      [].forEach.call(li.querySelectorAll('[data-pk-state]'), function (b) { var on = b === sb; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
      var badgeEl = li.querySelector('.pk-state'); badgeEl.className = 'pk-state s-' + v; badgeEl.textContent = window.GK_PACKS.STATE[v];
      return;
    }
    var qb = e.target.closest('[data-pk-q]');
    if (qb && packQuiz) {
      var qp = packOf(packQuiz.pid), qd = qp && qp.drills[packQuiz.di], qi = +qb.getAttribute('data-pk-q'), qv = +qb.getAttribute('data-v');
      if (!qd || packQuiz.st[qi] != null) return;
      packQuiz.st[qi] = qv;
      var q = qd.questions[qi];
      lctxSave({ q: 'pack-' + qp.id + '-' + packQuiz.di + '-' + qi, at: new Date().toISOString(), ok: qv === q.answer || qv === -1, how: qv === -1 ? 'look' : 'pick', tags: [] });
      document.getElementById('pk-quiz').innerHTML = window.GK_PACKS.choiceHtml(qp, qd, packQuiz.st);
    }
  });
  function lctxSave(rec) { data.learn = data.learn || { answers: [] }; data.learn.answers.push(rec); data.learn.answers = data.learn.answers.slice(-300); window.GK_STORE.save(data); }

  function renderMissing() {
    view.innerHTML = '<div class="empty"><p>このページは見つかりませんでした。</p><p><a href="#home">ホームへ戻る</a></p></div>';
  }

  // ---- 画面の切り替え ----
  var prevHash = '#home', curHash = '';
  function route() {
    var h = (location.hash || '').replace(/^#/, '');
    var cur = '#' + (h || 'home');
    navStack = navStack || [];
    if (navStack.length > 1 && navStack[navStack.length - 2] === cur) navStack.pop(); else if (navStack[navStack.length - 1] !== cur) navStack.push(cur);
    document.getElementById('back-btn').hidden = cur === '#home';
    if (editId) { flushEdit(); if (h !== 'item-' + editId) editId = null; }
    if (planEditId) { flushPlanEdit(); if (h !== 'myplan-' + planEditId) planEditId = null; }
    if (curHash && curHash.indexOf('#zukan-') !== 0 && curHash !== '#' + h) prevHash = curHash;
    curHash = '#' + h;
    document.body.classList.toggle('immersive', /^zukan-./.test(h));
    var tab = 'book';
    closeMenu();
    stopMotion();
    stopAnim();
    stopFig();
    freeBlobs();
    if (hako) { hako.close(); hako = null; }
    if (!h || h === 'home') renderHome();
    else if (h === 'search') { renderSearch(); tab = 'search'; }
    else if (h === 'add') { renderAdd(); tab = 'add'; }
    else if (/^add-/.test(h)) { renderAdd(h.slice(4)); tab = 'add'; }
    else if (h === 'config') { renderConfig(); tab = 'config'; }
    else if (h === 'tools') view.innerHTML = window.GK_TOOLS.listHtml(toolCtx(), curScene || 'all');
    else if (h === 'zukan') renderZukanList();
    else if (h === 'howto') renderHowtoList();
    else if (h === 'plan') renderPlan();
    else if (h === 'docs') renderDocs();
    else if (h === 'contacts') renderContacts();
    else if (h === 'learn') renderLearnList();
    else if (/^docs-add/.test(h)) { renderDocAdd(h.slice(9)); }
    else {
      var i = h.indexOf('-'), kind = h.slice(0, i), id = h.slice(i + 1);
      if (kind === 'shelf') renderShelf(id);
      else if (kind === 'field') renderField(id);
      else if (kind === 'item') renderItem(id);
      else if (kind === 'doc') renderDoc(id);
      else if (kind === 'tools') view.innerHTML = window.GK_TOOLS.listHtml(toolCtx(), id);
      else if (kind === 'zukan') renderZukan(id);
      else if (kind === 'howto') renderHowto(id);
      else if (kind === 'scene') renderScene(id);
      else if (kind === 'myplan') renderMyPlan(id);
      else if (kind === 'learn') renderLearn(id);
      else if (kind === 'node') renderNode(id);
      else if (kind === 'pack') renderPack(id);
      else if (kind === 'tool' && window.GK_TOOLS.find(id)) {
        var tl = window.GK_TOOLS.find(id);
        view.innerHTML = window.GK_TOOLS.pageHtml(tl, toolCtx());
        var tak = window.GK_TOOLS.animKey(tl);
        mountAnim(document.getElementById('tool-anim'), tak && window.GK_ANIM[tak]);
      }
      else renderMissing();
    }
    document.querySelectorAll('.tabbar a').forEach(function (a) {
      if (a.dataset.tab === tab) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    window.scrollTo(0, 0);
  }

  // 戻る：アプリの中で前に見たページへ。なければ一つ上（パンくずの最後のリンク）か、ホームへ
  var navStack = [];
  document.getElementById('back-btn').addEventListener('click', function () {
    if (navStack.length > 1) { history.back(); return; }
    var up = view.querySelectorAll('.crumbs a'), last = up.length ? up[up.length - 1].getAttribute('href') : '#home';
    navStack = []; location.hash = last;
  });
  function openMenu() { menu.hidden = false; document.getElementById('menu-btn').setAttribute('aria-expanded', 'true'); }
  function closeMenu() { menu.hidden = true; document.getElementById('menu-btn').setAttribute('aria-expanded', 'false'); }

  document.getElementById('menu-btn').addEventListener('click', function () { menu.hidden ? openMenu() : closeMenu(); });
  menu.addEventListener('click', function (e) { if (e.target === menu || e.target.closest('a')) closeMenu(); });

  function onEditInput(e) {
    if (!editId || !e.target.closest('[data-editor]')) return;
    var st = document.getElementById('ed-saved'); if (st) { st.textContent = '保存しています…'; st.classList.remove('ok-text'); }
    clearTimeout(saveTimer); saveTimer = setTimeout(flushEdit, 500);
  }
  view.addEventListener('input', onEditInput);
  function onPlanInput(e) {
    if (!planEditId || !e.target.closest('[data-plan-editor]')) return;
    var st = document.getElementById('ed-saved'); if (st) { st.textContent = '保存しています…'; st.classList.remove('ok-text'); }
    clearTimeout(planTimer); planTimer = setTimeout(flushPlanEdit, 500);
  }
  view.addEventListener('input', onPlanInput);
  // 資料：ファイルを選んだとき
  view.addEventListener('change', function (e) {
    if (e.target.id === 'dm-file' && e.target.files[0]) {
      var fl = e.target.files[0], nm = document.getElementById('dm-name'), info = document.getElementById('dm-fileinfo');
      if (nm && !nm.value.trim()) nm.value = fl.name.replace(/\.[^.]+$/, '');
      if (/^image\//.test(fl.type)) { var cat = document.getElementById('dm-cat'); if (cat && cat.value === 'manual') cat.value = 'photo'; }
      if (info) info.textContent = fl.name + ' ・ ' + fmtSize(fl.size) + (/^image\//.test(fl.type) ? '（写真は小さくして置きます）' : '');
      return;
    }
    if (e.target.id === 'doc-file' && e.target.files[0]) {
      var d = doc((location.hash || '').replace(/^#doc-/, ''));
      if (!d) return;
      var box = document.getElementById('doc-viewer'); if (box) box.innerHTML = '<p class="muted">置いています…</p>';
      storeDocFile(d, e.target.files[0]).then(function () { renderDoc(d.id); }).catch(function () {
        if (box) box.innerHTML = '<p class="warn-text">この端末に置けませんでした。空き容量か、ブラウザの設定を確かめてください。</p>';
      });
    }
  });
  view.addEventListener('change', function (e) {
    if (editId && e.target.closest('[data-editor]')) { onEditInput(e); return; }
    if (planEditId && e.target.closest('[data-plan-editor]')) { onPlanInput(e); return; }
    var pk = e.target.getAttribute('data-plan-check');
    if (pk) {
      var on = e.target.checked, m = pk.match(/^my:([^:]+):(.+)$/);
      if (m) { // 保存した計画：この端末に残す
        var pp = (data.plans || []).filter(function (x) { return x.id === m[1]; })[0];
        if (pp) { pp.checks[m[2]] = on; window.GK_STORE.save(data); }
        if (!/^tool:/.test(m[2])) { var pr = view.querySelector('.plan-progress b'); if (pr && pp) pr.textContent = pp.steps.filter(function (st) { return pp.checks[st.id]; }).length + ' / ' + pp.steps.length; }
      } else planChecks[pk] = on;
      var row = e.target.closest('.step, .pack-item'); if (row) row.classList.toggle(row.classList.contains('step') ? 'done' : 'on', on);
      return;
    }
    var key = e.target.getAttribute('data-check');
    if (!key) return;
    checks[key] = e.target.checked;
    view.querySelectorAll('[data-check]').forEach(function (b) {
      if (b.getAttribute('data-check') !== key) return;
      b.checked = e.target.checked; b.closest('.step').classList.toggle('done', e.target.checked);
    });
  });
  // ---- まとめ集の読み込み ----
  var BACKUP_KEY = 'gijutsugura.before-import';
  var pending = null;
  function readBackup() {
    try { var b = localStorage.getItem(BACKUP_KEY); return b ? JSON.parse(b) : null; } catch (e) { return null; }
  }
  function todayStr() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function previewImport(text) {
    var box = document.getElementById('import-preview');
    var parsed = window.GK_IMPORT.parse(text);
    var pl = window.GK_IMPORT.plan(data, parsed);
    if (!pl.create.length && !pl.merge.length && !pl.conflict.length) {
      pending = null;
      box.innerHTML = '<p class="warn-text">読み取れる項目がありませんでした。「## 日常 → 分野 → 項目名」の形か確かめてください。</p>';
      return;
    }
    pending = { parsed: parsed, plan: pl };
    function names(list) {
      return '<ul class="import-list">' + list.map(function (e) {
        var nd = (e.nodes || []).map(function (id) { var n = window.GK_TREE.find(id); return n ? window.GK_TREE.short(n) : id; });
        return '<li>' + esc(e.path.shelf + ' → ' + e.path.field + ' → ' + e.path.name) +
          (nd.length ? '<br><small>設備：' + esc(nd.join('・')) + '</small>' : '') +
          ((e.nodeUnknown || []).length ? '<br><small class="warn-text">設備の枝が見つからない言葉：' + esc(e.nodeUnknown.join('・')) + '（メモに残します）</small>' : '') + '</li>';
      }).join('') + '</ul>';
    }
    box.innerHTML = '<div class="import-box"><h3>読み込む前の確認</h3>' +
      '<dl class="kv"><dt>新しい項目</dt><dd>' + pl.create.length + '件' + (pl.create.some(function (e) { return e.internal; }) ? '（社内の記録を含む）' : '') + '</dd><dt>足す項目</dt><dd>' + pl.merge.length + '件（今ある項目に足す）</dd><dt>新しい資料</dt><dd>' + pl.docs.length + '件（ファイルは未登録・未整理）</dd></dl>' +
      (pl.create.length ? '<details><summary>新しい項目を見る</summary>' + names(pl.create) + '</details>' : '') +
      (pl.merge.length ? '<details><summary>足す項目を見る</summary>' + names(pl.merge) + '</details>' : '') +
      (pl.conflict.length ? '<div class="conflicts"><h4>同じ設備に同じ名前の項目があります（' + pl.conflict.length + '件）</h4><p class="muted">上書きはしません。それぞれ選んでください。</p>' +
        pl.conflict.map(function (e, i) {
          var nm = 'cf-' + i;
          return '<fieldset class="conflict"><legend>' + esc(e.path.field + ' → ' + e.path.name) + '</legend>' +
            [['skip', '読み込まない'], ['add', '今の項目に足す（重なる中身は入れない）'], ['new', '別の項目として入れる']].map(function (o) {
              return '<label><input type="radio" name="' + nm + '" value="' + o[0] + '" data-conflict="' + i + '"' + (o[0] === 'skip' ? ' checked' : '') + '> ' + o[1] + '</label>';
            }).join('') + '</fieldset>';
        }).join('') + '</div>' : '') +
      (pl.unknown.length ? '<p class="warn-text">分野が分からない項目は「未整理」に入れます：' + esc(pl.unknown.join('、')) + '</p>' : '') +
      (pl.skipped.length ? '<p class="muted">読み飛ばした見出し：' + esc(pl.skipped.join('、')) + '</p>' : '') +
      '<p class="muted">入れた項目はすべて「要確認」になります。読み込む前の状態は控えとして残し、あとで戻せます。</p>' +
      '<div class="btn-row"><button type="button" class="btn primary" data-import="apply">読み込む</button><button type="button" class="btn" data-import="cancel">やめる</button></div></div>';
  }
  view.addEventListener('change', function (e) {
    if (e.target.id !== 'import-file' || !e.target.files[0]) return;
    var fr = new FileReader();
    fr.onload = function () { previewImport(String(fr.result)); };
    fr.readAsText(e.target.files[0]);
  });
  view.addEventListener('click', function (e) {
    var b = e.target.closest('[data-import]');
    if (b) {
      var a = b.getAttribute('data-import');
      if (a === 'read') previewImport(document.getElementById('import-text').value);
      else if (a === 'cancel') { pending = null; document.getElementById('import-preview').innerHTML = ''; }
      else if (a === 'apply' && pending) {
        try { localStorage.setItem(BACKUP_KEY, JSON.stringify({ at: new Date().toISOString(), data: data })); } catch (err) {}
        document.querySelectorAll('[data-conflict]:checked').forEach(function (rb) { pending.plan.conflict[Number(rb.getAttribute('data-conflict'))].choice = rb.value; });
        var cf = pending.plan.conflict;
        var nNew = pending.plan.create.length + cf.filter(function (e) { return e.choice === 'new'; }).length;
        var nAdd = pending.plan.merge.length + cf.filter(function (e) { return e.choice === 'add'; }).length;
        var touched = pending.plan.create.concat(pending.plan.merge, cf.filter(function (e) { return e.choice === 'add'; })).map(function (x) { return x.path.name; });
        window.GK_IMPORT.apply(data, pending.parsed, pending.plan, todayStr());
        window.GK_STORE.save(data);
        pending = null;
        renderConfig();
        document.getElementById('import-preview').innerHTML = '<div class="import-box done"><p class="ok-text"><b>読み込みました</b>：新しい項目' + nNew + '件・足した項目' + nAdd + '件</p>' +
          '<ul class="import-list">' + touched.concat(cf.filter(function (e) { return e.choice === 'new'; }).map(function (e) { return e.path.name; })).map(function (nm) {
            var it = data.items.filter(function (x) { return x.name === nm; })[0];
            return it ? '<li><a href="#item-' + it.id + '">' + esc(nm) + '</a></li>' : '';
          }).join('') + '</ul></div>';
      } else if (a === 'undo') {
        var bk = readBackup();
        if (bk) { data = bk.data; window.GK_STORE.save(data); try { localStorage.removeItem(BACKUP_KEY); } catch (err) {} renderConfig(); }
      }
      return;
    }
    var ex = e.target.closest('[data-export]');
    if (ex && ex.getAttribute('data-export') !== 'yes') {
      var nIn = data.items.filter(function (x) { return x.internal; }).length;
      if (nIn) {
        document.getElementById('export-row').innerHTML = '<p class="warn-text export-warn"><b>会社の情報を含みます</b>：社内の記録から作った項目が' + nIn + '件あります。書き出したファイルは、人と共有する場所や個人のクラウドに置かないでください。</p>' +
          '<button type="button" class="btn primary" data-export="yes">わかったので書き出す</button><button type="button" class="btn" data-export-cancel>やめる</button>';
        return;
      }
    }
    if (e.target.closest('[data-export-cancel]')) { renderConfig(); return; }
    if (ex) {
      var out = Object.assign({ _注意: 'このファイルには、技術蔵のデータがすべて入っています（社内の記録・現場名・型番などの会社の情報を含むことがあります）。人と共有する場所や個人のクラウドに置かないでください。' }, data);
      var blob = new Blob([JSON.stringify(out, null, 1)], { type: 'application/json' });
      var url = URL.createObjectURL(blob), link = document.createElement('a');
      link.href = url; link.download = 'gijutsugura-' + todayStr() + '.json';
      document.body.appendChild(link); link.click(); link.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
    }
  });

  view.addEventListener('submit', function (e) {
    // 連絡先を足す・書き直す
    var cf = e.target.closest('[data-contact-save]');
    if (cf) {
      e.preventDefault();
      var cidv = cf.getAttribute('data-contact-save'), g = function (n) { return cf.elements[n].value.trim(); };
      if (!g('cname')) return;
      data.contacts = data.contacts || [];
      var c = cidv ? data.contacts.filter(function (x) { return x.id === cidv; })[0] : null;
      if (!c) { c = { id: 'c' + Date.now().toString(36) }; data.contacts.push(c); }
      c.kind = g('kind'); c.name = g('cname'); c.tel = g('tel'); c.note = g('note');
      window.GK_STORE.save(data); renderContacts(); return;
    }
    // 資料を登録
    var dfm = e.target.closest('[data-doc-add]');
    if (dfm) {
      e.preventDefault();
      var fl = dfm.elements.file.files[0], err = document.getElementById('dm-err');
      if (!fl) { err.textContent = 'ファイルを選んでください。'; return; }
      if (!/pdf|image\//i.test(fl.type) && !/\.(pdf|jpe?g|png|heic|webp)$/i.test(fl.name)) { err.textContent = 'PDF か写真を選んでください。'; return; }
      var nd = { id: 'd' + Date.now().toString(36), name: '', kind: 'PDF', category: 'manual', equip: '', tool: '', note: '', file: null, added: todayStr(), origin: 'user', edited: true };
      readDocMeta(dfm, nd);
      var forIt = dfm.getAttribute('data-for-item'), pg = dfm.elements.pages ? dfm.elements.pages.value.trim() : '';
      dfm.querySelector('[type=submit]').disabled = true; err.textContent = '';
      storeDocFile(nd, fl).then(function () {
        data.docs.push(nd);
        var li = forIt && item(forIt);
        if (li) { li.sources = li.sources || []; li.sources.push({ doc: nd.id, pages: pg }); touch(li); }
        window.GK_STORE.save(data);
        location.hash = li ? '#item-' + li.id : '#doc-' + nd.id;
      }).catch(function () {
        dfm.querySelector('[type=submit]').disabled = false;
        err.textContent = 'この端末に置けませんでした。空き容量か、ブラウザの設定（プライベートブラウズ）を確かめてください。';
      });
      return;
    }
    // 資料と項目をつなぐ
    var dlf = e.target.closest('[data-doc-link]');
    if (dlf) {
      e.preventDefault();
      var lit = item(dlf.elements.linkitem.value), did = (location.hash || '').replace(/^#doc-/, '');
      if (!lit || !doc(did)) return;
      lit.sources = lit.sources || [];
      if (!lit.sources.some(function (r) { return r.doc === did; })) lit.sources.push({ doc: did, pages: dlf.elements.pages.value.trim() });
      touch(lit); window.GK_STORE.save(data); renderDoc(did);
      return;
    }
    // 資料の名前・種類を書き直す
    var dmf = e.target.closest('[data-doc-meta]');
    if (dmf) {
      e.preventDefault();
      var md = doc((location.hash || '').replace(/^#doc-/, ''));
      if (!md) return;
      readDocMeta(dmf, md); md.edited = true; window.GK_STORE.save(data); renderDoc(md.id);
      return;
    }
    var af = e.target.closest('[data-add-item]');
    if (af) {
      e.preventDefault();
      var nm = document.getElementById('add-name').value.trim(), fid = document.getElementById('add-field').value;
      if (!nm) { document.getElementById('add-msg').textContent = '項目の名前を入れてください。'; return; }
      if (data.items.some(function (x) { return x.field === fid && x.name === nm; })) { document.getElementById('add-msg').textContent = 'この分野に同じ名前の項目があります。別の名前にしてください。'; return; }
      var grp = (field(fid) || {}).group;
      var nit = { id: 'u' + Date.now().toString(36), field: fid, name: nm, aliases: [], tools: [], safety: [], toolList: [], checks: [], summary: [], steps: [], values: [], valuesNote: '',
        ai: [], cases: [], sources: [], memo: '', nodes: [], status: 'needs-check', updated: todayStr(), origin: 'user', edited: true, internal: false, freq: '', scenes: grp === 'trouble' ? ['trouble'] : [] };
      data.items.push(nit); window.GK_STORE.save(data);
      editId = nit.id; location.hash = '#item-' + nit.id;
      return;
    }
    var f = e.target.closest('[data-search]');
    if (!f) return;
    e.preventDefault();
    lastQuery = f.querySelector('input').value.trim();
    if (location.hash === '#search') renderSearch(); else location.hash = '#search';
  });
  view.addEventListener('click', function (e) {
    if (e.target.closest('[data-zukan-close]')) { location.hash = prevHash && prevHash.indexOf('#zukan-') !== 0 ? prevHash : '#zukan'; return; }
    var se = e.target.closest('[data-site-eq]');
    if (se) {
      data.site = data.site || window.GK_SITE_DEFAULT();
      var k = se.getAttribute('data-site-eq'); data.site[k] = !data.site[k]; window.GK_STORE.save(data);
      var yy = window.scrollY; route(); window.scrollTo(0, yy); return;
    }
    if (e.target.closest('[data-plan-save]') && curScene) {
      var pl = window.GK_PLAN_BUILD(curScene, data.site), id = 'p' + Date.now().toString(36), checks = {};
      pl.steps.forEach(function (st) { if (planChecks[curScene + ':' + st.id]) checks[st.id] = true; });
      pl.tools.forEach(function (t) { if (planChecks[curScene + ':tool:' + t]) checks['tool:' + t] = true; });
      data.plans = data.plans || [];
      var psteps = JSON.parse(JSON.stringify(pl.steps));
      psteps.forEach(function (st) { // 名前の頭でつながる項目も、項目の id で持つ（SOLVIA に渡すとき用）
        st.items = (st.items || []).slice();
        data.items.forEach(function (it) { if ((st.names || []).some(function (n) { return it.name.indexOf(n) === 0; }) && st.items.indexOf(it.id) < 0) st.items.push(it.id); });
      });
      var ex = window.GK_PLAN_EXTRAS(curScene, psteps);
      data.plans.push({ id: id, scene: curScene, title: window.GK_SCENE_NAME[curScene] + 'の計画 ' + todayStr(), date: todayStr(),
        site: JSON.parse(JSON.stringify(data.site)), steps: psteps, tools: pl.tools.slice(), checks: checks, est: ex.est, weather: ex.weather, compare: ex.compare });
      window.GK_STORE.save(data); location.hash = '#myplan-' + id; return;
    }
    if (e.target.closest('[data-plan-edit]')) { planEditId = (location.hash || '').replace(/^#myplan-/, ''); route(); return; }
    var pe = e.target.closest('[data-pe]');
    if (pe && planEditId) {
      var ppe = planOf(planEditId), pa = pe.getAttribute('data-pe'), pi = +pe.getAttribute('data-i');
      if (!ppe) return;
      readPlanEditor(ppe);
      if (pa === 'done') { window.GK_STORE.save(data); planEditId = null; route(); return; }
      var pfocus = null;
      if (pa === 'step-add') { ppe.steps.push({ id: 'u' + Date.now().toString(36), title: '', detail: '', caution: '' }); pfocus = '[data-pstep-i="' + (ppe.steps.length - 1) + '"] [data-psf="title"]'; }
      else if (pa === 'step-up' && pi > 0) { ppe.steps.splice(pi - 1, 0, ppe.steps.splice(pi, 1)[0]); pfocus = '[data-pstep-i="' + (pi - 1) + '"] [data-pe="step-up"]'; }
      else if (pa === 'step-down' && pi < ppe.steps.length - 1) { ppe.steps.splice(pi + 1, 0, ppe.steps.splice(pi, 1)[0]); pfocus = '[data-pstep-i="' + (pi + 1) + '"] [data-pe="step-down"]'; }
      else if (pa === 'step-del') { var gone = ppe.steps.splice(pi, 1)[0]; if (gone) delete ppe.checks[gone.id]; }
      else if (pa === 'cmp-add') { ppe.compare.push({ name: '', where: '', unit: '' }); pfocus = '[data-pcmp-i="' + (ppe.compare.length - 1) + '"] [data-pcf="name"]'; }
      else if (pa === 'cmp-del') ppe.compare.splice(pi, 1);
      window.GK_STORE.save(data);
      var py = window.scrollY; renderPlanEditor(ppe); window.scrollTo(0, py);
      var ps = document.getElementById('ed-saved'); if (ps) { ps.textContent = '保存しました'; ps.classList.add('ok-text'); }
      if (pfocus) { var pf = view.querySelector(pfocus); if (pf) pf.focus(); }
      return;
    }
    var cdel = e.target.closest('[data-contact-del]');
    if (cdel) {
      var cid = cdel.getAttribute('data-contact-del');
      if (!cdel.hasAttribute('data-yes')) { cdel.closest('[data-contact-delrow]').innerHTML = '<span class="confirm-text">消しますか？</span><button type="button" class="btn danger" data-contact-del="' + esc(cid) + '" data-yes>消す</button><button type="button" class="btn" data-contact-no>やめる</button>'; return; }
      data.contacts = (data.contacts || []).filter(function (c) { return c.id !== cid; });
      (data.plans || []).forEach(function (pp) { delete pp.checks['c:' + cid]; });
      window.GK_STORE.save(data); renderContacts(); return;
    }
    if (e.target.closest('[data-contact-no]')) { renderContacts(); return; }
    var pd = e.target.closest('[data-plan-del]');
    if (pd) {
      var step = pd.getAttribute('data-plan-del'), pid = (location.hash || '').replace(/^#myplan-/, '');
      if (step === 'ask') document.getElementById('plan-del-row').innerHTML = '<span class="confirm-text">本当に消しますか？</span><button type="button" class="btn danger" data-plan-del="yes">消す</button><button type="button" class="btn" data-plan-del="no">やめる</button>';
      else if (step === 'yes') { data.plans = data.plans.filter(function (x) { return x.id !== pid; }); window.GK_STORE.save(data); location.hash = '#plan'; }
      else renderMyPlan(pid);
      return;
    }
    if (e.target.closest('[data-edit-start]')) { editId = (location.hash || '').replace(/^#item-/, ''); route(); return; }
    var ed = e.target.closest('[data-ed]');
    if (ed && editId) {
      var it = item(editId), act = ed.getAttribute('data-ed'), i = +ed.getAttribute('data-i'), root = editorRoot();
      if (!it) return;
      if (act === 'done') { flushEdit(); it.sources = (it.sources || []).filter(function (r) { return r.doc || r.text; }); window.GK_STORE.save(data); editId = null; route(); return; }
      if (act === 'trash-ask') { document.getElementById('ed-trash-row').innerHTML = '<span class="confirm-text">ごみ箱に入れますか？</span><button type="button" class="btn danger" data-ed="trash-yes">入れる</button><button type="button" class="btn" data-ed="trash-no">やめる</button>'; return; }
      if (act === 'trash-no') { document.getElementById('ed-trash-row').innerHTML = '<button type="button" class="btn danger" data-ed="trash-ask">ごみ箱に入れる</button>'; return; }
      window.GK_EDITOR.read(root, it);
      if (act === 'trash-yes') {
        data.trash = data.trash || [];
        data.trash.push({ item: it, at: new Date().toISOString() });
        data.items = data.items.filter(function (x) { return x !== it; });
        if (it.origin === 'sample' && data.removedSamples.indexOf(it.id) < 0) data.removedSamples.push(it.id); // 見本の更新で生き返らせない
        var fid = it.field; editId = null; window.GK_STORE.save(data); location.hash = '#field-' + fid; return;
      }
      var focusSel = null;
      if (act === 'step-add') { it.steps.push({ id: 'e' + Date.now().toString(36), text: '', caution: '', photo: null }); focusSel = '#ed-st' + (it.steps.length - 1); }
      else if (act === 'step-up' && i > 0) { it.steps.splice(i - 1, 0, it.steps.splice(i, 1)[0]); focusSel = '[data-step-i="' + (i - 1) + '"] [data-ed="step-up"]'; }
      else if (act === 'step-down' && i < it.steps.length - 1) { it.steps.splice(i + 1, 0, it.steps.splice(i, 1)[0]); focusSel = '[data-step-i="' + (i + 1) + '"] [data-ed="step-down"]'; }
      else if (act === 'step-del') it.steps.splice(i, 1);
      else if (act === 'val-add') { it.values.push({ name: '', value: '', unit: '', kind: '', kindNote: '', article: '', source: '', checkedOn: null }); focusSel = '[data-val-i="' + (it.values.length - 1) + '"] [data-vf="name"]'; }
      else if (act === 'val-del') it.values.splice(i, 1);
      else if (act === 'case-add') { it.cases.push({ what: '', cause: '', action: '', url: '', checkedOn: todayStr() }); focusSel = '[data-case-i="' + (it.cases.length - 1) + '"] [data-cf="what"]'; }
      else if (act === 'case-del') it.cases.splice(i, 1);
      else if (act === 'src-add') { it.sources = it.sources || []; it.sources.push({ doc: '', pages: '' }); focusSel = '[data-src-i="' + (it.sources.length - 1) + '"] [data-rf="doc"]'; }
      else if (act === 'src-del') it.sources.splice(i, 1);
      else if (act === 'status') it.status = ed.getAttribute('data-v');
      else if (act === 'site') it.siteCheck = ed.getAttribute('data-v');
      else if (act === 'node') { var nv = ed.getAttribute('data-v'); it.nodes = it.nodes || []; var at3 = it.nodes.indexOf(nv); if (at3 >= 0) it.nodes.splice(at3, 1); else it.nodes.push(nv); }
      else if (act === 'tool') { var tv = ed.getAttribute('data-v'); it.tools = it.tools || []; var at2 = it.tools.indexOf(tv); if (at2 >= 0) it.tools.splice(at2, 1); else it.tools.push(tv); }
      touch(it); window.GK_STORE.save(data);
      var y = window.scrollY; renderEditor(it); window.scrollTo(0, y);
      var st2 = document.getElementById('ed-saved'); if (st2) { st2.textContent = '保存しました'; st2.classList.add('ok-text'); }
      if (focusSel) { var fe = view.querySelector(focusSel); if (fe) fe.focus(); }
      return;
    }
    var trr = e.target.closest('[data-trash-restore]');
    if (trr) {
      var ti = +trr.getAttribute('data-trash-restore'), t = data.trash[ti];
      if (t) {
        if (data.items.some(function (x) { return x.id === t.item.id; })) t.item.id = t.item.id + '-r' + Date.now().toString(36);
        if (!field(t.item.field)) t.item.field = data.fields[0].id; // 分野がなくなっていたら最初の分野へ
        data.items.push(t.item); data.trash.splice(ti, 1);
        data.removedSamples = (data.removedSamples || []).filter(function (x) { return x !== t.item.id; });
        window.GK_STORE.save(data); location.hash = '#item-' + t.item.id;
      }
      return;
    }
    var trd = e.target.closest('[data-trash-del]');
    if (trd) {
      var di = trd.getAttribute('data-trash-del');
      if (di === 'no') { renderConfig(); return; }
      if (/:yes$/.test(di)) { data.trash.splice(parseInt(di, 10), 1); window.GK_STORE.save(data); renderConfig(); return; }
      document.getElementById('tr-row-' + di).innerHTML = '<span class="confirm-text">もう戻せません。消しますか？</span><button type="button" class="btn danger" data-trash-del="' + di + ':yes">消す</button><button type="button" class="btn" data-trash-del="no">やめる</button>';
      return;
    }
    var mg = e.target.closest('[data-mig]');
    if (mg) {
      var ms = mg.getAttribute('data-mig');
      if (ms === 'ask') document.getElementById('mig-row').innerHTML = '<span class="confirm-text">今のデータを捨てて、控えに戻しますか？</span><button type="button" class="btn danger" data-mig="yes">戻す</button><button type="button" class="btn" data-mig="no">やめる</button>';
      else if (ms === 'yes') { if (window.GK_STORE.restoreMigrateBackup()) { location.reload(); } }
      else renderConfig();
      return;
    }
    var ss = e.target.closest('[data-scene-set]');
    if (ss) {
      curScene = ss.getAttribute('data-scene-set');
      try { if (curScene) localStorage.setItem(SCENE_KEY, curScene); else localStorage.removeItem(SCENE_KEY); } catch (err) {}
      var y = window.scrollY; route(); window.scrollTo(0, y);
      return;
    }
    var isb = e.target.closest('[data-item-scene]');
    if (isb) {
      var cit = item((location.hash || '').replace(/^#item-/, ''));
      if (cit) {
        var sid = isb.getAttribute('data-item-scene'); cit.scenes = cit.scenes || [];
        var at = cit.scenes.indexOf(sid);
        if (at >= 0) cit.scenes.splice(at, 1); else cit.scenes.push(sid);
        cit.scenes.sort(function (a, b) { return ['build', 'annual', 'daily', 'trouble'].indexOf(a) - ['build', 'annual', 'daily', 'trouble'].indexOf(b); });
        cit.edited = true; cit.updated = todayStr(); window.GK_STORE.save(data);
        var on = at < 0; isb.classList.toggle('on', on); isb.setAttribute('aria-pressed', on);
        var note = document.getElementById('save-note'); if (note) note.remove();
        isb.parentNode.insertAdjacentHTML('beforeend', '<span id="save-note" class="ok-text small-note" role="status">保存しました</span>');
      }
      return;
    }
    var fb = e.target.closest('[data-freq]');
    if (fb) {
      var cur = item((location.hash || '').replace(/^#item-/, ''));
      if (cur) {
        cur.freq = fb.getAttribute('data-freq'); cur.edited = true; cur.updated = todayStr();
        window.GK_STORE.save(data);
        document.querySelectorAll('[data-freq]').forEach(function (b) { var on = b === fb; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
        var bar = document.getElementById('save-note'); if (bar) bar.remove();
        fb.parentNode.insertAdjacentHTML('beforeend', '<span id="save-note" class="ok-text small-note" role="status">保存しました</span>');
      }
      return;
    }
    var ab = e.target.closest('[data-anim-go]');
    if (ab && animPlayer) {
      var sec = document.querySelector('[data-sec="motion"]');
      if (sec) { sec.open = true; sec.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
      animPlayer.goTo(Number(ab.getAttribute('data-anim-go')));
      return;
    }
    var eb = e.target.closest('[data-equip-open]');
    if (eb && hako) { hako.openById(eb.getAttribute('data-equip-open'), eb); return; }
    var sb = e.target.closest('[data-star]');
    if (sb) {
      var sp = sb.getAttribute('data-star'), sk = sp.slice(0, sp.indexOf(':')), sid = sp.slice(sp.indexOf(':') + 1);
      data.stars = data.stars || [];
      if (isStar(sk, sid)) data.stars = data.stars.filter(function (r) { return !(r.k === sk && r.id === sid); });
      else data.stars.push({ k: sk, id: sid });
      window.GK_STORE.save(data);
      sb.outerHTML = starBtn(sk, sid);
      var nb = view.querySelector('[data-star="' + sp.replace(/"/g, '') + '"]'); if (nb) nb.focus();
      return;
    }
    if (e.target.closest('[data-learn-clear]')) { data.learn = { answers: [] }; window.GK_STORE.save(data); renderConfig(); return; }
    if (e.target.closest('[data-recent-clear]')) { data.recent = []; window.GK_STORE.save(data); renderConfig(); return; }
    var dul = e.target.closest('[data-doc-unlink]');
    if (dul) {
      var uid = (location.hash || '').replace(/^#doc-/, ''), uit = item(dul.getAttribute('data-doc-unlink'));
      if (uit) { uit.sources = uit.sources.filter(function (r) { return r.doc !== uid; }); touch(uit); window.GK_STORE.save(data); }
      renderDoc(uid); return;
    }
    var ddl = e.target.closest('[data-doc-del]');
    if (ddl) {
      var xid = (location.hash || '').replace(/^#doc-/, ''), xd = doc(xid), st3 = ddl.getAttribute('data-doc-del');
      if (!xd) return;
      if (!st3) { document.getElementById('doc-del-row').innerHTML = '<span class="confirm-text">本当に消しますか？戻せません。</span><button type="button" class="btn danger" data-doc-del="yes">消す</button><button type="button" class="btn" data-doc-del="no">やめる</button>'; return; }
      if (st3 === 'no') { renderDoc(xid); return; }
      if (xd.file) window.GK_FILES.del(xd.file.key).catch(function () {});
      data.items.forEach(function (it) { if ((it.sources || []).some(function (r) { return r.doc === xid; })) { it.sources = it.sources.filter(function (r) { return r.doc !== xid; }); touch(it); } });
      data.docs = data.docs.filter(function (d) { return d !== xd; });
      if (xd.origin === 'sample' && data.removedSamples.indexOf(xd.id) < 0) data.removedSamples.push(xd.id);
      window.GK_STORE.save(data); location.hash = '#docs'; return;
    }
    if (e.target.closest('[data-persist]')) { showPersist(window.GK_STORE.requestPersist()); return; }
    var b = e.target.closest('[data-reset]');
    if (!b) return;
    var row = document.getElementById('reset-row');
    var step = b.getAttribute('data-reset');
    if (step === 'ask') {
      row.innerHTML = '<span class="confirm-text">本当に戻しますか？</span><button type="button" class="btn danger" data-reset="yes">戻す</button><button type="button" class="btn" data-reset="no">やめる</button>';
    } else if (step === 'yes') {
      data.docs.forEach(function (d) { if (d.file) window.GK_FILES.del(d.file.key).catch(function () {}); });
      data = window.GK_STORE.reset(); checks = {}; renderConfig();
      document.getElementById('reset-row').insertAdjacentHTML('beforeend', '<span class="done-text">見本データに戻しました</span>');
    } else renderConfig();
  });

  var mts = document.getElementById('menu-tool-scenes');
  if (mts) mts.textContent = window.GK_TOOLS.SCENES.map(function (x) { return x.name; }).join('・');
  window.addEventListener('hashchange', route);
  route();

  // 電波がなくても開けるように（対応しているブラウザだけ）
  // 新しい版が届いたら知らせる（古い画面が残り続けないように）
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    try {
      navigator.serviceWorker.register('sw.js', { scope: './' }).then(function (reg) {
        reg.addEventListener('updatefound', function () {
          var w = reg.installing;
          if (!w) return;
          w.addEventListener('statechange', function () {
            if (w.state === 'installed' && navigator.serviceWorker.controller) showUpdate();
          });
        });
      }).catch(function () {});
    } catch (e) {}
  }
  function showUpdate() {
    var bar = document.getElementById('update-bar');
    if (!bar) return;
    bar.hidden = false;
    bar.querySelector('button').onclick = function () { location.reload(); };
  }
  // ブラウザに「消さないで」と頼む（初回）
  window.GK_STORE.requestPersist();
})();
