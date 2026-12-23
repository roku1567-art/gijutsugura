// この端末に保存する（ブラウザの localStorage）。保存できない環境では、画面を開いている間だけ覚える。
// 第2段階で、資料のファイル本体（PDF・写真）用に IndexedDB を足す予定（置き場所を分ける）。
//
// ■ 見本データと自分のデータを分ける
//  - 見本から来た記録には origin:'sample' が付く。自分で書き直したら edited:true にする（第2段階の編集で付ける）。
//  - アプリを更新して見本が新しくなっても、置き換えるのは「見本のまま（edited でない）」記録だけ。
//  - 見本の記録を自分で消したら removedSamples に id を残し、更新で生き返らせない。
// ■ データの版番号
//  - data.version＝データの形の版。形を変えたら SCHEMA を上げ、MIGRATE に「前の版→次の版」の移し方を足す。
//  - data.seedVersion＝取り込んだ見本の版（seed.js の seedVersion）。
// ■ 識別番号（id）は一度決めたら変えない（#item-<id> のアドレスになり、SOLVIA からも開くため）。
(function () {
  var KEY = 'gijutsugura.v1'; // 保存の名前は変えない（変えると今のデータが読めなくなる）
  var SCHEMA = 12;
  var LISTS = ['shelves', 'fields', 'items', 'docs'];
  var memory = null;
  var persistent = true;

  // 前の版 → 次の版 の移し方
  var MIGRATE = {
    // 1 → 2：見本の印、数値の表の「種類・条の番号・確かめた日」、消した見本の控え
    1: function (d) {
      LISTS.forEach(function (l) {
        (d[l] || []).forEach(function (r) { if (!r.origin) r.origin = 'sample'; if (r.edited == null) r.edited = false; });
      });
      (d.items || []).forEach(function (it) {
        (it.values || []).forEach(function (v) {
          if (v.kind == null) v.kind = '';
          if (v.article == null) v.article = '';
          if (v.checkedOn == null) v.checkedOn = null;
        });
      });
      d.removedSamples = d.removedSamples || [];
      d.seedVersion = d.seedVersion || 1;
    },
    // 2 → 3：安全の注意（safety）、道具・測定器（toolList：名前・何に使うか・場面・出どころ）、確かめるところ（checks）
    2: function (d) {
      (d.items || []).forEach(function (it) {
        it.safety = it.safety || [];
        it.toolList = it.toolList || [];
        it.checks = it.checks || [];
        it.tools = it.tools || [];
      });
    },
    // 3 → 4：よく起きる度合い（freq：high/mid/low/空）、社内の記録の印（internal）、種類のかっこ書き（kindNote）
    3: function (d) {
      (d.items || []).forEach(function (it) {
        if (it.freq == null) it.freq = '';
        if (it.internal == null) it.internal = (it.values || []).some(function (v) { return /社内の?記録/.test(v.kind || ''); });
        (it.values || []).forEach(function (v) { if (v.kindNote == null) v.kindNote = ''; });
      });
    },
    // 4 → 5：場面（scenes：build 竣工 / annual 年次 / daily 日常 / trouble トラブル）。名前と分野から推測して付ける
    // 6 → 7：ごみ箱（trash：{ item, at }。30日で消える）
    6: function (d) { d.trash = d.trash || []; },
    // 7 → 8：最近見た（recent：{ k:'item'|'doc', id, at }。新しい順・8件まで）と ★（stars：{ k, id }）
    7: function (d) { d.recent = d.recent || []; d.stars = d.stars || []; },
    // 8 → 9：連絡先（contacts：{ id, kind, name, tel, note }）。保存した計画に見積もり・天気の条件・比べる値を足す
    8: function (d) {
      d.contacts = d.contacts || [];
      (d.plans || []).forEach(function (pp) {
        var ex = window.GK_PLAN_EXTRAS(pp.scene, pp.steps || []);
        if (!pp.est) pp.est = ex.est;
        if (pp.weather == null) pp.weather = ex.weather;
        if (!pp.compare) pp.compare = ex.compare;
      });
    },
    // 10 → 11：設備のツリー。項目に nodes（付ける枝の id。js/tree.js）を足す。書き直した見本にも、見本の付け先を入れる
    10: function (d) {
      var seedNodes = {};
      window.GK_SEED().items.forEach(function (x) { seedNodes[x.id] = x.nodes || []; });
      (d.items || []).forEach(function (it) { if (!Array.isArray(it.nodes)) it.nodes = it.origin === 'sample' && seedNodes[it.id] ? seedNodes[it.id].slice() : []; });
    },
    // 11 → 12：機器パック（packs：型番ごとの中身。端末の中だけ）と、本人の確認状態・当社運用（packNotes）
    11: function (d) { d.packs = d.packs || []; d.packNotes = d.packNotes || {}; },
    // 9 → 10：保安の練習の記録（learn.answers：{ q, at, ok, judge, bad, tags, axes }。この端末の中だけ）
    9: function (d) { d.learn = d.learn || { answers: [] }; },
    // 5 → 6：この現場の設備（site）と、保存した計画（plans）
    5: function (d) {
      d.site = d.site || window.GK_SITE_DEFAULT();
      d.plans = d.plans || [];
    },
    4: function (d) {
      var seedScenes = {};
      window.GK_SEED().items.forEach(function (x) { seedScenes[x.id] = x.scenes; });
      (d.items || []).forEach(function (it) {
        if (!it.scenes && seedScenes[it.id]) it.scenes = seedScenes[it.id].slice(); // 見本の項目は、書き直していても見本の場面を使う
        if (!it.scenes) {
          var f = (d.fields || []).filter(function (x) { return x.id === it.field; })[0];
          it.scenes = window.GK_SCENE_GUESS(it, f && f.group);
        }
      });
    }
  };

  function read() {
    try {
      var raw = window.localStorage.getItem(KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      persistent = false;
      return null;
    }
  }

  function write(data) {
    data.savedAt = new Date().toISOString();
    memory = data;
    try {
      window.localStorage.setItem(KEY, JSON.stringify(data));
      persistent = true;
    } catch (e) {
      persistent = false;
    }
  }

  function migrate(d) {
    var v = d.version || 1;
    while (v < SCHEMA) {
      if (!MIGRATE[v]) throw new Error('データの版 ' + v + ' から移す方法がありません');
      MIGRATE[v](d);
      v += 1;
      d.version = v;
    }
    return d;
  }

  // 見本が新しくなったら、見本のままの記録だけ入れ替える
  function syncSamples(d) {
    var seed = window.GK_SEED();
    if ((d.seedVersion || 0) >= seed.seedVersion) return false;
    LISTS.forEach(function (l) {
      seed[l].forEach(function (s) {
        var i = d[l].map(function (r) { return r.id; }).indexOf(s.id);
        if (i < 0) {
          if (d.removedSamples.indexOf(s.id) < 0) d[l].push(s);
        } else if (d[l][i].origin === 'sample' && !d[l][i].edited) {
          d[l][i] = s;
        }
      });
    });
    d.seedVersion = seed.seedVersion;
    return true;
  }

  // 「大事な数値」の種類（読み込み・表示・編集で使う決まった言葉）
  window.GK_KINDS = ['法令', '国の解釈', '電力会社・広域機関の決まり', 'メーカー', '社内ルール', '社内の記録'];
  // 場面：項目に付ける印。道具置き場の場面も同じ（js/tools.js）
  window.GK_SCENES = [
    { id: 'build', name: '竣工', note: '使い始める前の検査。最初の値（基準）を残す' },
    { id: 'annual', name: '年次', note: '毎年1回・停電して。竣工の値・前回と比べる' },
    { id: 'daily', name: '日常', note: '停電しない見回り（月次など）' },
    { id: 'trouble', name: 'トラブル', note: '警報・停止などの臨時の対応' }
  ];
  window.GK_SCENE_NAME = { build: '竣工', annual: '年次', daily: '日常', trouble: 'トラブル' };
  // 名前と分野から場面を推測する（読み込みと、前の版からの移し替えで使う。あとで項目のページで直せる）
  window.GK_SCENE_GUESS = function (it, group) {
    var n = (it.name || '') + ' ' + (it.aliases || []).join(' '), out = [];
    if (/竣工|使用前|施工検査|受入/.test(n)) out.push('build');
    if (/年次|停電点検|精密点検/.test(n)) out.push('annual');
    if (/月次|日常|巡視|見回り/.test(n)) out.push('daily');
    if (group === 'trouble' && !it.testItem) out.push('trouble');
    return out;
  };
  // よく起きる度合い（トラブル一覧の並び順に使う）
  window.GK_FREQ = { high: '多い', mid: 'ふつう', low: '少ない' };

  window.GK_STORE = {
    SCHEMA: SCHEMA,
    load: function () {
      if (memory) return memory;
      var data = read();
      if (!data || data.format !== 'gijutsugura') {
        data = window.GK_SEED();
        write(data);
      } else {
        var before = JSON.stringify(data);
        if ((data.version || 1) < SCHEMA) {
          // 移し替えで壊れても戻せるように、移す前のデータを1つ控えておく
          try { window.localStorage.setItem(KEY + '.before-migrate', JSON.stringify({ at: new Date().toISOString(), fromVersion: data.version || 1, raw: before })); } catch (e) {}
        }
        migrate(data);
        syncSamples(data);
        // ごみ箱：30日たった物を消す
        var limit = Date.now() - 30 * 24 * 3600 * 1000;
        data.trash = (data.trash || []).filter(function (t) { return new Date(t.at).getTime() > limit; });
        if (JSON.stringify(data) !== before) write(data);
      }
      memory = data;
      return data;
    },
    save: function (data) { write(data); },
    // 控え（書き出したファイル）から戻す。戻す前の今のデータを1つ控えておく
    replace: function (obj) {
      if (!obj || obj.format !== 'gijutsugura' || !Array.isArray(obj.items)) throw new Error('技術蔵の控えのファイルではありません');
      if ((obj.version || 1) > SCHEMA) throw new Error('このアプリより新しい版の控えです。アプリを新しくしてから戻してください');
      try { window.localStorage.setItem(KEY + '.before-restore', JSON.stringify({ at: new Date().toISOString(), raw: JSON.stringify(memory || read()) })); } catch (e) {}
      var d = JSON.parse(JSON.stringify(obj));
      delete d._注意;
      migrate(d);
      syncSamples(d);
      write(d);
      memory = d;
      return d;
    },
    reset: function () {
      var data = window.GK_SEED();
      write(data);
      return data;
    },
    isPersistent: function () { return persistent; },
    // 版を移す前の控え（あれば）
    migrateBackup: function () { try { var b = window.localStorage.getItem(KEY + '.before-migrate'); return b ? JSON.parse(b) : null; } catch (e) { return null; } },
    restoreMigrateBackup: function () {
      var b = this.migrateBackup(); if (!b) return false;
      try { window.localStorage.setItem(KEY, b.raw); window.localStorage.removeItem(KEY + '.before-migrate'); memory = null; return true; } catch (e) { return false; }
    },
    // ブラウザに「このデータを消さないで」と頼む。結果：granted / denied / unsupported
    requestPersist: function () {
      if (!navigator.storage || !navigator.storage.persist) return Promise.resolve('unsupported');
      return navigator.storage.persisted().then(function (yes) {
        return yes ? true : navigator.storage.persist();
      }).then(function (ok) { return ok ? 'granted' : 'denied'; }).catch(function () { return 'unsupported'; });
    },
    persistState: function () {
      if (!navigator.storage || !navigator.storage.persisted) return Promise.resolve('unsupported');
      return navigator.storage.persisted().then(function (yes) { return yes ? 'granted' : 'denied'; }).catch(function () { return 'unsupported'; });
    }
  };
})();
