// 保安の箱庭（ホーム）。背景の絵と、押せる場所（設備）を同じ座標（絵の左上0%〜右下100%）で重ねる。
// 背景は縦長4:5。絵は切り取らずに全体を表示するので、押せる場所は絵と一緒に拡大・縮小され、ずれない。
// 文字や札は絵に焼き込まず、画面側で重ねる。
//
// 役割分担：技術蔵＝まとめノート（トラブル・試験方法・資料）。点検予定・点検記録・異常履歴・対応記録は SOLVIA が持つ。
// → 点検や記録の入口は「SOLVIAで開く」ボタンにする（連携できるまでは「準備中」）。
(function () {
  // box: 設備の範囲 [左, 上, 右, 下]（%）。chip: 札の置き場所。walk: 作業員が立つ手前の歩ける場所（作業員が動けるようになったら使う）
  // docs: その設備で見たい資料の種類（資料の category と合わせる）。solvia: SOLVIA が持つ記録
  var EQUIP = [
    { id: 'pv', name: '太陽光', icon: 'pv', field: 'pv', box: [9, 23, 60, 40], chip: 'center', walk: [35, 44],
      docs: [['spec', '設備情報'], ['drawing', '図面']], solvia: ['点検記録'] },
    { id: 'comm', name: '通信', icon: 'comm', field: 'comm', box: [80, 16, 91, 38], chip: 'center', walk: [80, 36],
      docs: [['setting', '通信設定']], solvia: ['通信異常の記録'], note: '復旧手順は、下の項目（トラブル）の手順書にまとめます。' },
    { id: 'board', name: '分電盤', icon: 'board', field: 'board', box: [7, 43, 16, 59], chip: 'bottom', walk: [11, 63],
      docs: [['drawing', '結線図'], ['protection', '保護装置']], solvia: ['点検記録'] },
    { id: 'battery', name: '蓄電池', icon: 'battery', field: 'battery', box: [16, 47, 63, 67], chip: 'center', walk: [40, 74],
      docs: [['spec', '仕様書'], ['manual', '取扱説明書']], solvia: ['点検記録'] },
    { id: 'pcs', name: 'PCS', icon: 'pcs', field: 'pcs', box: [70, 38, 88, 67], chip: 'center', walk: [79, 71],
      docs: [['manual', '取扱説明書']], solvia: ['異常履歴', '対応記録'] },
    // 作業員は背景の絵に描かれている人物（動く作業員は、人物のない背景と作業員の絵がそろってから）
    { id: 'worker', name: '作業員', icon: 'meter', field: 'test', box: [39, 72, 51, 84], chip: 'bottom', walk: [47, 80],
      docs: [], solvia: ['今日の点検予定'], open: '試験方法の一覧を開く', note: '作業案内は、試験方法の各項目の手順書です。' },
    // フェンスの外の白い箱は「道具置き場」。基本の構成はキュービクルのない蓄電所なので、キュービクルはホーム下の「一般」の棚から開く
    { id: 'tools', name: '道具置き場', icon: 'toolbox', link: '#tools', box: [71, 88, 95, 99], chip: 'center', walk: [83, 81],
      docs: [], solvia: [], open: '道具を選ぶ', note: '' }
  ];
  // 場面で使う道具を置く場所（空いている砂利の所。左・まん中・右）
  var SLOTS = [[14, 70, 28, 79], [56, 70, 71, 80], [79, 69, 93, 80]];
  var PROP_OF = { megger: 'megger', elb: 'elbtester', relay: 'tester' }; // ほかの道具は、敷物の上に道具の絵を置く形
  var NOTE_OF = {
    megger: '「絶縁よい／わるい」を選んで「測る」を押すと、値がだんだん上がって落ち着く理由が分かります。使い方の順番は、道具のページのアニメで見られます。',
    elb: '感度と試験の電流を選んで「試験する」を押すと、切れる・切れないが分かります。値はどれも見本です。',
    relay: '部品を押すと役目が出ます。下の「やってみる」で、限時の試験の順番を試せます（順番を間違えると止まって教えます）。',
    earth: 'Pの位置を動かすと、置く場所で読みが変わる理由が分かります。値は見本です。',
    clamp: 'はさみ方を選ぶと、漏れ電流の測り方が分かります。'
  };
  var SHORT = { app: 'スマホ', thermo: 'サーモ', irthermo: '放射温度計', elb: '漏電試験', relay: '継電器', earth: '接地抵抗', megger: 'メガ' }; // 箱庭の札は短く
  var REL_OF = { megger: ['insulation-test'], elb: ['elb-trip-test'], relay: ['ocr-relay', 'dgr-relay'] };
  var current = EQUIP;
  // opts：{ site：この現場の設備, tools：置く道具の id（最大3つ） }
  function equipFor(scene, opts) {
    opts = opts || {};
    var site = opts.site || {};
    var list = EQUIP.filter(function (e) { return !(e.id === 'pv' && site.pv === false); });
    (opts.tools || []).slice(0, SLOTS.length).forEach(function (tid, i) {
      var t = window.GK_TOOLS && window.GK_TOOLS.find(tid);
      if (!t) return;
      var zk = window.GK_ZUKAN_TOOL ? window.GK_ZUKAN_TOOL(tid) : [];
      list.push({ id: 'tool-' + tid, name: SHORT[tid] || t.name, icon: t.icon, prop: PROP_OF[tid] || 'generic', box: SLOTS[i], chip: i === 1 ? 'top tool' : 'bottom tool',
        walk: [(SLOTS[i][0] + SLOTS[i][2]) / 2, SLOTS[i][3] - 3], fig: zk.length ? zk[0].id : null, toolSheet: !zk.length,
        figTitle: t.name + '（' + t.full + '）', figNote: NOTE_OF[tid] || '', rel: REL_OF[tid] || [], tool: tid, docs: [], solvia: [], scene: scene });
    });
    current = list;
    return list;
  }
  // 敷物の上に道具の絵（24×24の絵を大きくして置く）
  function genericProp(icon) {
    return '<svg viewBox="0 0 100 90" aria-hidden="true"><ellipse cx="50" cy="82" rx="42" ry="6" fill="rgba(0,0,0,.28)"/>' +
      '<rect x="8" y="34" width="84" height="46" rx="8" fill="#9aa6b1" stroke="#5f6b75"/><rect x="12" y="38" width="76" height="38" rx="6" fill="#c9d1d8"/>' +
      '<svg x="14" y="-2" width="72" height="80" viewBox="0 0 24 24">' + ((window.GK_ICONS || {})[icon] || '') + '</svg></svg>';
  }

  // 絵の上に重ねる小物（模型風）。継電器試験器は一般的な形で、メーカーの実物をまねない
  var PROPS = {
    // 絶縁抵抗計：黄色い箱に表示とつまみ、赤と黒の線
    megger: '<svg viewBox="0 0 100 90" aria-hidden="true">' +
      '<ellipse cx="50" cy="82" rx="44" ry="6" fill="rgba(0,0,0,.28)"/>' +
      '<rect x="16" y="10" width="64" height="66" rx="9" fill="#f2c230" stroke="#7a5a10" stroke-width="1.4"/>' +
      '<rect x="22" y="16" width="52" height="56" rx="6" fill="#2b2f36"/>' +
      '<rect x="27" y="21" width="42" height="16" rx="2" fill="#cfe3c4"/><text x="64" y="33" text-anchor="end" fill="#1e2a1a" font-size="10" font-family="monospace">52.3</text>' +
      '<circle cx="48" cy="52" r="9" fill="#5a616b" stroke="#0d0f12"/><rect x="46.6" y="44" width="2.8" height="8" rx="1.4" fill="#f6f8fa"/>' +
      '<rect x="27" y="63" width="18" height="6" rx="2" fill="#d8453a"/>' +
      '<circle cx="80" cy="30" r="3.4" fill="#d8453a"/><circle cx="80" cy="44" r="3.4" fill="#24272c"/>' +
      '<path d="M83 30 C96 34 96 52 88 60 C82 66 86 74 94 72" fill="none" stroke="#d8453a" stroke-width="2.4" stroke-linecap="round"/>' +
      '<path d="M83 44 C92 50 92 66 84 74" fill="none" stroke="#24272c" stroke-width="2.4" stroke-linecap="round"/>' +
      '</svg>',
    // 漏電ブレーカーの試験器：灰色の箱に表示と感度のつまみ、線
    elbtester: '<svg viewBox="0 0 100 90" aria-hidden="true">' +
      '<ellipse cx="50" cy="82" rx="44" ry="6" fill="rgba(0,0,0,.28)"/>' +
      '<rect x="10" y="18" width="70" height="56" rx="7" fill="#e3e9ee" stroke="#5f6b75" stroke-width="1.4"/>' +
      '<rect x="16" y="24" width="40" height="16" rx="2" fill="#0b2f57"/><text x="52" y="36" text-anchor="end" fill="#5cd2ff" font-size="9" font-family="monospace">30mA</text>' +
      '<circle cx="68" cy="32" r="6" fill="#3a3f45"/><line x1="68" y1="32" x2="71" y2="28" stroke="#f6f8fa" stroke-width="1.4"/>' +
      '<rect x="16" y="48" width="18" height="10" rx="2" fill="#4be08a"/><rect x="38" y="48" width="18" height="10" rx="2" fill="#ffd23c"/>' +
      '<circle cx="68" cy="56" r="5" fill="#d23c2f"/>' +
      '<path d="M80 40 C94 44 96 58 88 66 C82 72 86 80 94 78" fill="none" stroke="#d8453a" stroke-width="2.4" stroke-linecap="round"/>' +
      '<path d="M80 52 C90 58 90 72 82 80" fill="none" stroke="#2f9e44" stroke-width="2.4" stroke-linecap="round"/>' +
      '</svg>',
    tester: '<svg viewBox="0 0 120 96" aria-hidden="true">' +
      '<ellipse cx="60" cy="88" rx="54" ry="7" fill="rgba(0,0,0,.28)"/>' +
      '<rect x="18" y="2" width="84" height="30" rx="5" fill="#3a4450" stroke="#1e252c"/>' +
      '<rect x="24" y="7" width="72" height="20" rx="3" fill="#4a5562"/>' +
      '<rect x="12" y="28" width="96" height="40" rx="5" fill="#d6dbe0" stroke="#6f7d88"/>' +
      '<rect x="18" y="33" width="40" height="20" rx="2" fill="#f4f1e6" stroke="#2b3440" stroke-width=".8"/>' +
      '<path d="M22 50 A16 16 0 0 1 54 50" fill="none" stroke="#2b3440" stroke-width=".8"/><line x1="38" y1="51" x2="47" y2="40" stroke="#e5604f" stroke-width="1.4"/>' +
      '<rect x="64" y="33" width="38" height="11" rx="2" fill="#10202c"/><text x="83" y="41.5" text-anchor="middle" fill="#ff7a5c" font-size="8" font-family="monospace">2.800</text>' +
      '<circle cx="28" cy="60" r="4.5" fill="#2b3440"/><circle cx="46" cy="60" r="6" fill="#1a1f26"/><line x1="46" y1="60" x2="42" y2="56" stroke="#f0efec" stroke-width="1.2"/>' +
      '<rect x="66" y="50" width="14" height="10" rx="2" fill="#d23c2f"/><rect x="86" y="50" width="14" height="10" rx="2" fill="#2e9b5c"/>' +
      '<rect x="12" y="66" width="96" height="16" rx="4" fill="#aeb6be" stroke="#6f7d88"/>' +
      '<rect x="20" y="70" width="80" height="2" fill="#8d99a7"/>' +
      '<path d="M104 72 C116 74 118 84 108 88 C100 91 96 86 102 82" fill="none" stroke="#d8453a" stroke-width="2.4" stroke-linecap="round"/>' +
      '<path d="M106 76 C120 80 120 92 110 93" fill="none" stroke="#24272c" stroke-width="2.4" stroke-linecap="round"/>' +
      '</svg>'
  };

  // 設備の状態（工具箱＝点検予定、黄色いランプ＝要対応 など）。SOLVIAに登録されたデータと結び付けてから出す。
  // 演出のために作らない。今はデータがないので何も出さない。
  function statusOf(/* equipId */) { return []; }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  // 場面ごとの背景の絵。絵がそろったら足す（配置は同じ絵にする。押せる場所はそのまま使える）
  var BG = { '': 'img/hakoniwa.webp', daily: 'img/hakoniwa.webp' };
  var SCENE_LABEL = { '': '日常の見回り', daily: '日常の見回り', annual: '年次点検（停電）', build: '竣工検査', trouble: 'トラブル対応' };
  function sceneHtml(scene, opts) {
    scene = scene || '';
    return '<section class="hako" aria-label="保安の箱庭">' +
      '<div class="hako-stage">' +
      '<span class="hako-scene s-' + (scene || 'daily') + '">' + SCENE_LABEL[scene] + (BG[scene] ? '' : '（絵は準備中）') + '</span>' +
      '<img class="hako-bg" src="' + (BG[scene] || BG['']) + '" width="1122" height="1402" alt="低圧の蓄電所の現場の絵。蓄電池4台、PCS、通信ポール、分電盤、フェンスの外に道具置き場。絵には太陽光パネルも描かれている（パネルなしの現場では押せない）。">' +
      equipFor(scene, opts).filter(function (e) { return e.prop; }).map(function (e) {
        var b = e.box;
        return '<span class="hako-prop" style="left:' + b[0] + '%;top:' + b[1] + '%;width:' + (b[2] - b[0]) + '%">' + (e.prop === 'generic' ? genericProp(e.icon) : PROPS[e.prop]) + '</span>';
      }).join('') +
      current.map(function (e) {
        var b = e.box, cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2;
        var style = 'left:' + cx + '%;top:' + cy + '%;width:max(48px,' + (b[2] - b[0]) + '%);height:max(48px,' + (b[3] - b[1]) + '%)';
        return '<button type="button" class="hako-spot chip-' + e.chip + '" data-equip="' + e.id + '" style="' + style + '" aria-label="' + esc(e.name) + (e.fig ? 'のしくみと操作を開く' : e.toolSheet ? 'の使い方を開く' : 'の資料とまとめを開く') + '" aria-haspopup="dialog">' +
          '<span class="hako-chip">' + esc(e.name) + '<span aria-hidden="true">›</span></span>' +
          '</button>';
      }).join('') +
      '</div>' +
      '<p class="hako-hint">設備を押すと、その設備のまとめと資料が開きます</p>' +
      '</section>';
  }

  function sheetHtml(e, ctx) {
    var I = window.GK_ICONS;
    if (e.toolSheet) {
      var t = window.GK_TOOLS.find(e.tool), u = t.use[e.scene];
      return '<div class="sheet-head"><svg class="eq" viewBox="0 0 24 24" aria-hidden="true">' + (I[t.icon] || '') + '</svg><h2 id="sheet-title">' + esc(t.name) + '</h2>' +
        '<button type="button" class="icon-btn sheet-close" data-sheet-close aria-label="閉じる"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg></button></div>' +
        '<section class="sheet-sec"><h3>何を測る</h3><p class="sheet-note" style="margin-top:0">' + esc(t.full) + '：' + esc(t.measures) + '</p>' +
        (u ? '<h3 style="margin-top:10px">この場面での使い方</h3><p class="sheet-note" style="margin-top:0">' + esc(u[0]) + '</p>' : '') +
        (t.dc ? '<p class="sheet-note warn-text">直流に使えるか（要確認）：' + esc(t.dc) + '</p>' : '') +
        (t.cautions.length ? '<ul class="sheet-list">' + t.cautions.map(function (c) { return '<li><span class="sheet-off" style="border-style:solid;color:var(--warn)">' + esc(c) + '</span></li>'; }).join('') + '</ul>' : '') + '</section>' +
        '<section class="sheet-sec">' + (window.GK_TOOLS.animKey(t) ? '<a class="sheet-main" href="#howto-' + t.id + '">使い方を動きで見る<span class="sheet-count">' + window.GK_ANIM[window.GK_TOOLS.animKey(t)].scenes.length + '場面</span></a>' : '') +
        '<a class="sheet-main" href="#tool-' + t.id + '">道具置き場で開く<span class="sheet-count">' + esc(t.full) + '</span></a></section>';
    }
    if (e.fig) {
      var rel = ctx.items ? ctx.items().filter(function (it) { return (e.rel || []).indexOf(it.id) >= 0; }) : [];
      var tl = e.tool && window.GK_TOOLS ? window.GK_TOOLS.find(e.tool) : null;
      return '<div class="sheet-head"><svg class="eq" viewBox="0 0 24 24" aria-hidden="true">' + (I[e.icon] || '') + '</svg>' +
        '<h2 id="sheet-title">' + esc(e.figTitle || e.name) + '</h2>' +
        '<button type="button" class="icon-btn sheet-close" data-sheet-close aria-label="閉じる">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg></button></div>' +
        '<section class="sheet-sec"><p class="sheet-note" style="margin-top:0">' + esc(e.figNote || '') + '</p>' +
        '<div id="sheet-fig"><div class="fig" data-fig-root><div class="fig-body"></div></div></div></section>' +
        '<section class="sheet-sec"><h3>つながり</h3><ul class="sheet-list">' +
        '<li><a href="#zukan-' + e.fig + '"><span>しくみ図鑑で開く</span><span class="chev" aria-hidden="true">›</span></a></li>' +
        (tl ? '<li><a href="#tool-' + tl.id + '"><span><small>道具置き場</small>' + esc(tl.name) + '（' + esc(tl.full) + '）</span><span class="chev" aria-hidden="true">›</span></a></li>' : '') +
        rel.map(function (it) { return '<li><a href="#item-' + it.id + '"><span><small>まとめ</small>' + esc(it.name) + '</span><span class="chev" aria-hidden="true">›</span></a></li>'; }).join('') +
        '</ul></section>';
    }
    var html = '<div class="sheet-head"><svg class="eq" viewBox="0 0 24 24" aria-hidden="true">' + (I[e.icon] || '') + '</svg>' +
      '<h2 id="sheet-title">' + esc(e.name) + '</h2>' +
      '<button type="button" class="icon-btn sheet-close" data-sheet-close aria-label="閉じる">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg></button></div>';

    // 設備のツリー（自社の蓄電所）。設備のページには、操作・トラブル・試験の項目と道具・練習問題・資料がまとまっている
    var nid = window.GK_TREE && window.GK_TREE.HAKO[e.id], nd = nid && window.GK_TREE.find(nid);
    if (nd) {
      var nn = ctx.items ? ctx.items().filter(function (it) { return (it.nodes || []).some(function (x) { return window.GK_TREE.below(nid).indexOf(x) >= 0; }); }).length : 0;
      html += '<section class="sheet-sec"><h3>設備のページ</h3><a class="sheet-main" href="#node-' + nid + '">' + esc(window.GK_TREE.short(nd)) + 'の設備のページを開く<span class="sheet-count">' + nn + '件</span></a>' +
        '<p class="sheet-note">' + esc(nd.role) + '</p></section>';
    }

    // まとめ（技術蔵）
    var items = [], link, linkLabel;
    if (e.link) {
      html += '<section class="sheet-sec"><h3>道具</h3><a class="sheet-main" href="' + e.link + '">' + esc(e.open) + '<span class="sheet-count">' + window.GK_TOOLS.TOOLS.length + '種類</span></a>' +
        '<ul class="sheet-tools">' + window.GK_TOOLS.main().map(function (t) {
          return '<li><a href="#tool-' + t.id + '"><svg class="eq" viewBox="0 0 24 24" aria-hidden="true">' + (I[t.icon] || '') + '</svg><span>' + esc(t.name) + '</span></a></li>';
        }).join('') + '</ul></section>';
      return html;
    }
    if (e.shelf) {
      var s = ctx.shelf(e.shelf);
      link = '#shelf-' + e.shelf;
      linkLabel = s.name + '（' + s.role + '）の棚を開く';
      ctx.fieldsOf(e.shelf).forEach(function (f) { items = items.concat(ctx.itemsOf(f.id)); });
    } else {
      var f = ctx.field(e.field);
      link = '#field-' + e.field;
      linkLabel = e.open || (f.name + 'のまとめを開く');
      items = ctx.itemsOf(e.field);
    }
    html += '<section class="sheet-sec"><h3>まとめ</h3>' +
      '<a class="sheet-main" href="' + link + '">' + esc(linkLabel) + '<span class="sheet-count">' + items.length + '件</span></a>';
    if (items.length) {
      html += '<ul class="sheet-list">' + items.slice(0, 4).map(function (it) {
        return '<li><a href="#item-' + it.id + '"><span>' + esc(it.name) + '</span>' + ctx.badge(it) + '</a></li>';
      }).join('') + '</ul>';
    } else {
      html += '<p class="sheet-empty">まだ項目はありません（項目の追加は第2段階）。</p>';
    }
    var note = e.id === 'tools' ? window.GK_TOOLS.SCENES.map(function (x) { return x.name; }).join('・') + '、の場面で選べます。' : e.note; // 場面の名前は1か所（store.js）から
    if (note) html += '<p class="sheet-note">' + esc(note) + '</p>';
    html += '</section>';

    // 資料（技術蔵）
    if (e.docs.length) {
      var key = e.field || e.shelf;
      html += '<section class="sheet-sec"><h3>資料</h3><ul class="sheet-list">' + e.docs.map(function (d) {
        var hit = ctx.docs().filter(function (x) { return x.equip === key && x.category === d[0]; });
        if (hit.length) {
          return hit.map(function (x) {
            return '<li><a href="#doc-' + x.id + '"><span><small>' + esc(d[1]) + '</small>' + esc(x.name) + '</span><span class="chev" aria-hidden="true">›</span></a></li>';
          }).join('');
        }
        return '<li><span class="sheet-off"><span>' + esc(d[1]) + '</span><span class="tag">未登録</span></span></li>';
      }).join('') + '</ul><p class="sheet-note">資料の登録は第2段階でできるようになります。</p></section>';
    }

    // 点検・記録（SOLVIA）
    html += '<section class="sheet-sec"><h3>点検・記録 <small>SOLVIA</small></h3><ul class="sheet-list">' + e.solvia.map(function (label) {
      return '<li><span class="sheet-off"><span>' + esc(label) + '</span><span class="tag">SOLVIAで開く・準備中</span></span></li>';
    }).join('') + '</ul></section>';
    return html;
  }

  window.GK_HAKONIWA = {
    EQUIP: EQUIP,
    equipFor: equipFor,
    sceneHtml: sceneHtml,
    // ctx: app.js の道具（field, shelf, itemsOf, fieldsOf, docs, badge）
    bind: function (root, ctx) {
      var sheet = document.getElementById('sheet');
      var last = null, figP = null;
      function dropFig() { if (figP) { figP.destroy(); figP = null; } }
      function close() {
        dropFig();
        sheet.hidden = true;
        root.querySelectorAll('.hako-spot.on').forEach(function (b) { b.classList.remove('on'); b.setAttribute('aria-expanded', 'false'); });
        if (last) { last.focus(); last = null; }
      }
      function open(btn) {
        var e = current.filter(function (x) { return x.id === btn.getAttribute('data-equip'); })[0];
        root.querySelectorAll('.hako-spot.on').forEach(function (b) { b.classList.remove('on'); });
        btn.classList.add('on'); btn.setAttribute('aria-expanded', 'true');
        last = btn;
        dropFig();
        sheet.querySelector('.sheet-body').innerHTML = sheetHtml(e, ctx) +
          (e.fig || e.toolSheet ? '<div class="sheet-foot"><button type="button" class="btn" data-sheet-close>閉じて箱庭に戻る</button></div>' : '');
        // 図や道具の板は画面いっぱいに広げる（設備のまとめの板は下から出る形のまま）
        sheet.classList.toggle('full', !!(e.fig || e.toolSheet));
        sheet.querySelector('.sheet-panel').scrollTop = 0;
        sheet.hidden = false;
        if (e.fig && window.GK_FIGS.zukan) {
          var tab = window.GK_FIGS.zukan.tabs.filter(function (t) { return t.id === e.fig; })[0];
          figP = window.GK_FIG_PLAYER.mount(sheet.querySelector('#sheet-fig [data-fig-root]'), { title: e.name, tabs: [tab] });
        }
        sheet.querySelector('[data-sheet-close]').focus();
        // ここで、作業員を e.walk へ動かす（作業員の絵がそろってから）。押しただけでは点検済みにしない。
      }
      root.addEventListener('click', function (ev) {
        var b = ev.target.closest('[data-equip]');
        if (b) open(b);
      });
      sheet.onclick = function (ev) {
        if (ev.target === sheet || ev.target.closest('[data-sheet-close]')) close();
        else if (ev.target.closest('a')) { last = null; dropFig(); sheet.hidden = true; }
      };
      sheet.onkeydown = function (ev) { if (ev.key === 'Escape') close(); };
      return {
        close: function () { last = null; dropFig(); sheet.hidden = true; },
        // 文字のボタンから開く（絵の中の同じ設備を選んだ形にする）
        openById: function (id, from) {
          var b = root.querySelector('[data-equip="' + id + '"]');
          if (b) { open(b); if (from) last = from; }
        }
      };
    }
  };
})();
