// 設備のツリー（設計思想③：ツリーで関係を整理する）。自社の低圧の蓄電所を、電気の通り道の順に並べる。
// ■ 枝の id は一度決めたら変えない（アドレス #node-<id> になり、SOLVIA からも開けるようにするため）。
// ■ 項目は items[].nodes に枝の id を入れて付ける（いくつ付けてもよい）。逆の道（枝 → 項目）は記録せず、毎回数える。
// ■ area＝練習の町の絵の建物（js/drill.js の TOWN.areas の id）。絵は見立てで、台数・配線は演出。
// ■ solvia＝SOLVIA の設備の分け方（パネル類 pv・PCS pcs・蓄電池 battery・分電盤 board・通信 comm）との対応。ない枝は空。
// ■ confirm＝まだ確かめていないこと（要確認）。確かめたら消す。
(function () {
  var NODES = [
    { id: 'site', parent: null, name: '蓄電所（全体）', role: '低圧の系統用蓄電所。パネル・キュービクルはない。電気は 1号柱 → ダウントランス → PCS → 蓄電池 の順に通る', area: '', solvia: '' },
    { id: 'grid', parent: 'site', name: '系統との境', role: '電力会社の線（系統）とつながる所。充電のときはここから入り、放電のときはここから出る', area: 'kanjo', solvia: '',
      confirm: '責任の境目（どこまでが自社か）' },
    { id: 'pole', parent: 'grid', name: '1号柱（引込み）', role: '電力会社の低圧の線から、構内へ電気を引き込む柱', area: 'kanjo', solvia: '' },
    { id: 'kanjo-box', parent: 'grid', name: 'ブレーカーの箱・メーターの箱', role: '構内の入口のブレーカーと、出し入れした電気を数えるメーター', area: 'kanjo', solvia: '' },
    { id: 'trans', parent: 'site', name: 'ダウントランス', role: 'PCSの電圧を、系統に合う電圧に変える変圧器（台の上）', area: 'trans', solvia: '',
      confirm: '何Vから何Vか・持ち主' },
    { id: 'pcs', parent: 'site', name: 'PCS', role: '電池の直流と系統の交流を変える装置。EMSの指令を受けて充電・放電する（架台の上）', area: 'pcs', solvia: 'pcs' },
    { id: 'pcs-ac', parent: 'pcs', name: '交流側（系統へ・連系の保護）', role: '系統とつながる側。系統がおかしいときに切り離す保護（連系の保護）がある', area: 'pcs', solvia: 'pcs',
      confirm: '連系の保護がPCSの中にあるか、別の装置か' },
    { id: 'pcs-dc', parent: 'pcs', name: '直流側（電池へ）', role: '蓄電池とつながる側。止めても電気が残る', area: 'pcs', solvia: 'pcs' },
    { id: 'pcs-panel', parent: 'pcs', name: '表示灯・設定（アプリ）', role: 'ランプで状態を見る。スマホのアプリで止める・動かす・設定を見る', area: 'pcs', solvia: 'pcs' },
    { id: 'bat', parent: 'site', name: '蓄電池', role: '電気をためる。18モジュール（4列：5・5・4・4段）', area: 'bat', solvia: 'battery' },
    { id: 'bat-ctrl', parent: 'bat', name: 'コントローラー', role: '電池の電圧をPCSに合わせ、充電・放電を指示する。DCスイッチがある', area: 'bat', solvia: 'battery',
      confirm: '1列に1台か、全体で1台か' },
    { id: 'bat-mod', parent: 'bat', name: 'モジュール（18台）', role: '電池の本体。1段が1モジュール', area: 'bat', solvia: 'battery' },
    { id: 'ctrl', parent: 'site', name: '制御と通信', role: '遠くからの指令を受け、運転の記録を送る', area: 'ems', solvia: 'comm' },
    { id: 'ems', parent: 'ctrl', name: 'EMS（アグリゲーターの遠隔操作）', role: 'アグリゲーターが遠くから「充電して」「放電して」を出す', area: 'ems', solvia: 'comm' },
    { id: 'comm', parent: 'ctrl', name: '通信機器（ルーター・通信モジュール）', role: '現場と遠くの画面をつなぐ。止まると、指令も記録も届かない', area: 'comm', solvia: 'comm',
      confirm: '箱の中の機器の構成' },
    { id: 'board', parent: 'site', name: '分電盤・漏電ブレーカー（所内の電源）', role: '照明・通信機器など、構内で使う電気を分ける盤', area: '', solvia: 'board',
      confirm: 'どこから電気をとっているか・置き場所' },
    { id: 'yard', parent: 'site', name: '敷地・安全（門・柵・標識・消火）', role: '関係者以外が入らないようにする。雪・動物・盗難への備え', area: 'gate', solvia: '',
      confirm: '消火・火災の感知の設備があるか' }
  ];
  // 練習問題 → 枝（問題の id は js/drill.js・js/learn.js）
  var DRILLS = {
    'zero-1': ['ems', 'pcs'], 'zero-2': ['grid', 'pcs', 'ems'], 'zero-3': ['comm', 'ems'],
    'comm-1': ['comm', 'ems'], 'comm-2': ['comm', 'ems'], 'comm-3': ['comm', 'ems'],
    'judge-1': ['pcs', 'grid'], 'judge-2': ['pcs', 'grid'], 'judge-3': ['pcs', 'grid'], 'judge-4': ['pcs', 'grid']
  };
  // 資料の「どの設備の資料か」（docs[].equip）→ 枝
  var DOC_EQUIP = { pcs: 'pcs', battery: 'bat', comm: 'comm', board: 'board' };

  function find(id) { return NODES.filter(function (n) { return n.id === id; })[0]; }
  function children(id) { return NODES.filter(function (n) { return n.parent === id; }); }
  // 根から、その枝までの道（上の枝へ戻るため）
  function path(id) { var out = [], n = find(id); while (n) { out.unshift(n); n = n.parent ? find(n.parent) : null; } return out; }
  // その枝と、下の枝ぜんぶ
  function below(id) { var out = [id]; children(id).forEach(function (c) { out = out.concat(below(c.id)); }); return out; }
  function drillsOf(ids) { return Object.keys(DRILLS).filter(function (q) { return DRILLS[q].some(function (n) { return ids.indexOf(n) >= 0; }); }); }

  // 短い名前（かっこの中を除く）。書き直しのボタンと、読み込みの照合に使う
  function short(n) { return String(n.name).replace(/[（(][^）)]*[）)]/g, '').trim(); }
  // 文字（「PCS › 直流側」「蓄電池、分電盤」など）から枝を探す。見つからない言葉は unknown に返す
  function norm(t) { return String(t || '').replace(/\s+/g, '').replace(/[（(][^）)]*[）)]/g, '').toLowerCase(); }
  function one(t) {
    var w = norm(String(t).split(/[›>＞→]/).pop());
    if (!w) return null;
    if (/^(蓄電所)?全体$|^蓄電所$/.test(w)) return 'site';
    var hit = NODES.filter(function (n) { return norm(short(n)) === w; })[0] ||
      NODES.filter(function (n) { return w.length >= 2 && norm(short(n)).indexOf(w) === 0; })[0] ||
      NODES.filter(function (n) { return norm(n.name).indexOf(w) >= 0 || (w.length >= 2 && norm(short(n)).indexOf(w) >= 0); })[0];
    return hit ? hit.id : null;
  }
  function match(text) {
    var ids = [], unknown = [];
    function add(id) { if (ids.indexOf(id) < 0) ids.push(id); }
    String(text || '').split(/[、,，／\/]/).forEach(function (p) {
      p = p.trim(); if (!p) return;
      var id = one(p);
      if (id) return add(id);
      // 「PCS・蓄電池」のような並び。ただし「敷地・安全」のような名前は上で先に当たる
      var parts = p.split('・'), ok = parts.length > 1;
      var got = parts.map(function (q) { return one(q); });
      if (ok && got.every(Boolean)) got.forEach(add); else unknown.push(p);
    });
    return { ids: ids, unknown: unknown };
  }

  // 練習の町の建物 → 設備の枝（同じ id の枝があればそれ、なければいちばん上の枝）
  function ofArea(aid) {
    return find(aid) && find(aid).area === aid ? aid :
      (NODES.filter(function (n) { return n.area === aid; }).sort(function (a, b) { return path(a.id).length - path(b.id).length; })[0] || {}).id || null;
  }
  // ホームの箱庭の設備 → 設備の枝（太陽光は自社の蓄電所にないので、つながない）
  var HAKO = { pcs: 'pcs', battery: 'bat', comm: 'comm', board: 'board' };

  window.GK_TREE = { ofArea: ofArea, HAKO: HAKO, NODES: NODES, DRILLS: DRILLS, DOC_EQUIP: DOC_EQUIP, find: find, children: children, path: path, below: below, drillsOf: drillsOf, short: short, match: match };
})();
