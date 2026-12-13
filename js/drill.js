// 町で手がかりを集める練習（仮想の教材）。同じ町の絵に、問題を足していける形にしてある。
//
// ■ 町（TOWN）：絵と、押せる建物（エリア）。box は絵の左上0%〜右下100%の範囲。文字は絵に焼き込まず、画面で重ねる。
//   絵の中の台数・配線は演出。設備の構成は「蓄電池18モジュール（4列：5・5・4・4段）」など、現場の資料に合わせる。
// ■ 問題の組（SETS）：入口（遠隔画面）が同じ問題を、組にまとめる。次に足す月次点検・年次点検・事故対応も、
//   同じ町の area id を使って clues を書けば、画面はそのまま使える。
// ■ 問題：{ id, title, now, lead, clues:{ areaId:[{ t:時刻, text, kind }] }, keys:[決め手の area],
//          answer, why:{ 判断: 理由 }, decisive:[決め手], next:[次に確認すること], checks:[[id, 文, 'good'|'ok'|'bad', 理由]], unknown:[要確認] }
//   kind：train＝訓練値 / ex＝例 / none＝未取得 / spec＝資料の値（出典つきで足す） / set＝現場の設定値（要確認）
// ■ すべて架空の訓練データ。実機の警報名・しきい値・復帰の条件は、裏付けがそろうまで「要確認」。
(function () {
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  var TOWN = {
    img: 'img/town-site.webp', w: 1536, h: 1024,
    alt: '蓄電所の絵。フェンスの中に、電柱、緑の変圧器、PCSの建物、蓄電池の棚4つ、アンテナ付きの通信箱、門。フェンスの外の奥に大きな建物。',
    note: '絵は「たとえ」です。台数・配線・建物の形は演出で、実際の配線図ではありません。',
    areas: [
      { id: 'ems', no: 1, name: 'EMSの司令所', real: 'アグリゲーターのEMS。遠くから蓄電池に指令を出す（絵ではフェンスの外の建物）', box: [44.9, 11.5, 62.0, 25.2] },
      { id: 'kanjo', no: 2, name: '連系の関所', real: '1号柱。電力会社の線（系統）とのつなぎ目。責任の境目は要確認', box: [9.8, 21.7, 15.6, 52.2],
        closeups: [
          { id: 'breaker', title: '1号柱のブレーカーの箱（例）', img: 'img/kanjo-breaker.webp', w: 880, h: 880, lamps: [], names: [],
            note: '柱に付いた箱の中のブレーカー。この現場に何が付いているか・だれの持ち物かは要確認。',
            alt: 'コンクリートの柱に取り付けた箱。扉を開けると、3つの極のある黒いブレーカー。下から配管が出る。' },
          { id: 'meter', title: 'メーターの箱（例）', img: 'img/kanjo-meter.webp', w: 880, h: 880, lamps: [], names: [],
            note: '電力量計が2つ並んだ箱。この現場にあるか・どこにあるか・だれのものかは要確認。',
            alt: '扉を開けた箱に、表示窓のある電力量計が2つ並ぶ。' }
        ] },
      { id: 'trans', no: 3, name: 'ダウントランス', real: '変圧器。何Vから何Vか・持ち主は要確認', box: [16.8, 40.0, 28.6, 55.5],
        closeups: [
          { id: 'trans', title: 'ダウントランス', img: 'img/trans-closeup.webp', w: 1448, h: 1086, lamps: [], names: [],
            note: '箱に入った変圧器と、横の端子箱。何Vから何Vか・持ち主・責任の境目は要確認。（この絵には表示灯を描いていない）',
            alt: '実物に近い変圧器の絵。架台に載った箱形の変圧器で、右横に端子の箱。下からケーブルが出る。' }
        ] },
      { id: 'pcs', no: 4, name: 'PCSの変換工場', real: 'PCS。電池の直流と、系統の交流を変える。指令を受けて出力する。架台に載っている', box: [31.4, 36.1, 54.7, 57.8],
        // 拡大は実物に近い絵（町の建物は比喩）。表示灯の上に、問題ごとの点き方を重ねる（絵の灯はすべて消えた状態）
        closeups: [
          { id: 'pcs', title: 'PCS本体', img: 'img/pcs-closeup.webp', w: 1448, h: 1086, r: 18,
            lamps: [[576, 401], [619, 382], [661, 374], [711, 383], [755, 398]],
            names: ['蓄電', '直流', '信号', '交流', '故障・点検'],
            alt: '実物に近いPCSの絵。架台に載った横長の白い箱。正面の丸い黒い窓に、表示灯が5つ弧の形に並ぶ。' },
          { id: 'stick', title: 'PCSに差す通信モジュール（棒の形）', img: 'img/comm-stick.webp', w: 1448, h: 1086, r: 12,
            lamps: [[665, 885], [719, 885]], names: ['灯1', '灯2'],
            note: 'SIMを入れて使う通信の部品。この現場で使っているか・灯の意味は要確認。',
            alt: 'PCSの下の面に差し込まれた、半透明のケースの細長い通信モジュール。先に表示灯が2つ。横にLANケーブル。' }
        ] },
      { id: 'bat', no: 5, name: '電池マンション', real: '蓄電池。18モジュール（4列：5・5・4・4段）', box: [58.3, 31.4, 84.3, 64.6],
        // 灯の並び：0〜3＝各列のコントローラーの細長い灯（左の列から）、4〜21＝モジュール（左の列の上から順）
        closeups: [
          { id: 'bat', title: '蓄電池 4列（5・5・4・4段）', img: 'img/bat-closeup.webp', w: 1448, h: 1086, r: 9,
            lamps: [[267, 268, 76, 12], [626, 268, 76, 12], [975, 346, 76, 12], [1314, 346, 76, 12]]
              .concat([453, 542, 630, 718, 806].map(function (y) { return [291, y]; }), [453, 542, 630, 718, 806].map(function (y) { return [650, y]; }),
                [542, 630, 718, 806].map(function (y) { return [990, y]; }), [542, 630, 718, 806].map(function (y) { return [1329, y]; })),
            groups: [['各列の上のコントローラー（4台）', 0, 4], ['モジュール（18台）', 4, 22]],
            note: '各列の上にコントローラー（細長い灯とレバー）、その下にモジュール。灯の意味は要確認。',
            alt: '実物に近い蓄電池の絵。4列の棚に白いモジュールが左から5・5・4・4段。各列の上に同じ形のコントローラー。' },
          { id: 'ctrl', title: 'コントローラーの正面', img: 'img/bat-ctrl.webp', w: 1303, h: 512, r: 10,
            lamps: [[257, 283, 214, 24]], names: ['細長い灯'],
            note: '細長い灯と、レバー式のスイッチ。列ごとに1台か、まとめて1台かは要確認。レバーの操作は手順書で確かめる。',
            alt: '白い横長の箱。左に細長い表示灯、右にレバー式のスイッチ。' }
        ] },
      { id: 'comm', no: 6, name: '通信箱', real: '通信の機器（ルーター・SIMなど。中身は要確認）。遠隔画面へデータを送る', box: [12.1, 56.8, 21.6, 75.0],
        closeups: [
          { id: 'router', title: '通信箱の中（よくある並びの例）', img: 'img/comm-closeup.webp', w: 1254, h: 1254, r: 7,
            lamps: [[579, 555], [603, 555], [628, 555], [653, 555]], names: ['灯1', '灯2', '灯3', '灯4'],
            note: '上からルーター（アンテナ付き）・ハブ・黒い小さな箱（アグリゲーターの箱などの例）。実際の中身は要確認。',
            alt: '扉を開けた屋外の通信箱。上から、アンテナ2本のルーター（表示灯4つ）、LANの差し込み口が並ぶハブ、放熱のひだが付いた黒い小さな箱。屋根に短いアンテナ。' }
        ] },
      { id: 'gate', no: 7, name: '門', real: '出入口。巡回はここから', box: [42.4, 76.4, 58.6, 88.9],
        closeups: [
          { id: 'gate', title: '門とフェンス', img: 'img/gate-closeup.webp', w: 880, h: 880, lamps: [], names: [],
            note: '鍵（かんぬき）と、無地の札。札に書くこと・鍵の管理は現場の決まりで要確認。',
            alt: '金網のフェンスと、かんぬき付きの扉。右のフェンスに無地の札。' }
        ] }
    ]
  };
  function area(id) { return TOWN.areas.filter(function (a) { return a.id === id; })[0]; }

  function fill(n, st) { var a = []; for (var i = 0; i < n; i++) a.push(st); return a; }
  var KIND = { train: '訓練値', ex: '例', none: '未取得', spec: '資料の値', set: '設定値（要確認）' };
  function kindTag(k) { return k ? '<span class="vk vk-' + k + '">' + KIND[k] + '</span>' : ''; }

  // 出力ゼロの組：判断の選択肢（3問で共通）
  var ZERO_JUDGE = [
    ['cmd', 'EMSの指令に沿った出力ゼロ（止まってはいない）'],
    ['grid', '系統側のできごとで、PCSが止まった'],
    ['stale', '画面にはゼロが残っているが、いまの運転状態は判断できない'],
    ['fault', 'PCSか電池の故障で止まった']
  ];
  var WORDS = [
    ['出力ゼロ', '出力の表示が 0 になっていること。止まっているとは限らない。'],
    ['停止表示', 'PCSが「止まった」と表示していること。'],
    ['隔離の確認', '切り離したことを、決められた方法で確かめること。'],
    ['無電圧の確認', '電気が来ていないことを、検電などで確かめること（方法は現場の手順書で要確認）。']
  ];
  var ZERO_UNKNOWN = [
    '実際の警報・停止履歴の名前（機器の説明書で確かめる）',
    '系統側のできごとで止まったとき、PCSが自分で戻るか。戻るなら条件',
    '復帰の条件と、だれが判断するか',
    '遠隔画面の更新の間隔と、何分止まったら「古い」とするか',
    'EMSの指令値と実績を、だれがどこで見られるか'
  ];
  var DEFAULT_CLUE = [{ t: '', text: 'この問題では、ここに手がかりはありません（見た目に変わりなし）。', kind: '' }];

  var SETS = [{
    id: 'zero', title: '出力ゼロ',
    lead: '遠隔の画面で、蓄電所の出力が 0 kW になっている。なぜゼロなのか。町の建物を回って手がかりを集めよう。',
    screen: [['出力', '0 kW', 'train']],
    judge: ZERO_JUDGE,
    problems: [
      {
        id: 'zero-1', title: '出力ゼロ その1', now: '14:30',
        clues: {
          ems: [{ t: '14:00', text: '指令値：0 kW（14:00〜15:00）。予定どおりの指令（例）。', kind: 'train' }],
          pcs: [{ t: '14:00', text: '指令値 0 kW を受けて、実績 0 kW。運転の表示は「待機」（例）。停止の履歴なし。', kind: 'train', lamps: { pcs: ['green', 'green', 'green', 'green', 'off'], stick: ['green', 'green'] } }],
          kanjo: [{ t: '', text: '系統側の記録：今日はできごとの記録なし（例）。', kind: 'ex' }],
          comm: [{ t: '14:29', text: '遠隔画面の最終更新 14:29。データは届き続けている（例）。', kind: 'ex', lamps: { router: ['green', 'green', 'green-blink', 'green'] } }],
          bat: [{ t: '14:29', text: '残量 55%。異常の表示なし（例）。', kind: 'train', lamps: { bat: fill(22, 'green'), ctrl: ['green'] } }]
        },
        keys: ['ems', 'pcs'],
        answer: 'cmd',
        why: {
          cmd: '14:00 に EMS が 0 kW を指令し、PCS は同じ 14:00 から指令どおり実績 0 kW。止まった履歴もない。',
          grid: '系統側にできごとの記録はなく、PCSに停止の履歴もない。',
          stale: '最終更新は 14:29 で、データは新しい。いまの状態を判断できる。',
          fault: '異常の表示も停止の履歴もない。ゼロは指令どおり。'
        },
        decisive: ['EMSの司令所：14:00 指令値 0 kW', 'PCSの変換工場：14:00 から実績 0 kW・停止の履歴なし', '通信箱：最終更新 14:29（データが新しい）'],
        next: ['15:00 に指令が変わったとき、実績もついてくるか', '指令の理由をアグリゲーターに聞いておく（いつもの予定か）', '見たことと時刻を記録する']
      },
      {
        id: 'zero-2', title: '出力ゼロ その2', now: '14:30',
        clues: {
          ems: [{ t: '14:00', text: '指令値：放電 40 kW（14:00〜15:00）。指令は出し続けている（例）。', kind: 'train' }],
          pcs: [{ t: '14:12', text: '停止。停止の履歴：系統側の異常を検出（仮の名前）。14:12 から実績 0 kW。表示灯：交流が消え、故障・点検が赤（訓練用）。', kind: 'train', lamps: { pcs: ['green', 'green', 'green', 'off', 'red'], stick: ['green', 'green'] } }],
          kanjo: [{ t: '14:12', text: '系統側で電圧が乱れた記録（例）。電力会社の情報：近くで事故（例）。', kind: 'ex' }],
          comm: [{ t: '14:29', text: '遠隔画面の最終更新 14:29。データは届き続けている（例）。', kind: 'ex', lamps: { router: ['green', 'green', 'green-blink', 'green'] } }],
          bat: [{ t: '14:29', text: '残量 70%。異常の表示なし。待機（例）。', kind: 'train', lamps: { bat: fill(22, 'green'), ctrl: ['green'] } }]
        },
        keys: ['ems', 'pcs', 'kanjo'],
        answer: 'grid',
        why: {
          cmd: 'EMSは放電 40 kW を指令している。指令だけではゼロを説明できない。',
          grid: 'PCSが 14:12 に止まり、同じ 14:12 に系統側の記録がある。EMSは放電を指令していたので、指令ではゼロを説明できない。',
          stale: '最終更新は 14:29 で、データは新しい。',
          fault: 'PCSの停止の履歴は系統側の異常の検出で、同じ時刻に系統側の記録がある。故障と決める手がかりはない。'
        },
        decisive: ['EMSの司令所：放電 40 kW を指令中（指令ではゼロを説明できない）', 'PCSの変換工場：14:12 停止・系統側の異常を検出（仮）', '連系の関所：14:12 系統側の記録'],
        next: ['戻してよいかは、判断室で考える（復帰の条件は要確認）', 'アグリゲーターに、止まっていることを伝える（指令が出たままなので）', '電力会社への連絡が要るか、承認者に確かめる', '時刻をそろえて記録する'],
        link: ['#learn-judge-4', '判断室：指令が出たまま']
      },
      {
        id: 'zero-3', title: '出力ゼロ その3', now: '14:30',
        clues: {
          comm: [{ t: '11:05', text: '遠隔画面の最終更新 11:05。それより後のデータが届いていない（例）。', kind: 'ex' }, { t: '', text: '通信箱のいまの表示灯', kind: 'none', lamps: 'none' }],
          ems: [{ t: '14:00', text: '指令値：放電 30 kW（14:00〜15:00）。ただし、向こうにも 11:05 より後の実績が届いていない（例）。', kind: 'train' }],
          pcs: [{ t: '11:05', text: '遠隔で見える最後の記録：11:05 実績 0 kW（そのころの指令も 0 kW）。いまの表示は、現地でしか見られない。', kind: 'train' }, { t: '', text: 'いまの運転状態', kind: 'none', lamps: 'none' }],
          kanjo: [{ t: '', text: '系統側の記録：11:05 より後は届いていない。', kind: 'none' }],
          bat: [{ t: '11:05', text: '最後の記録：残量 62%（11:05）。いまは届いていない。', kind: 'train' }, { t: '', text: '蓄電池のいまの表示灯', kind: 'none', lamps: 'none' }]
        },
        keys: ['comm'],
        answer: 'stale',
        why: {
          cmd: '画面のゼロは 11:05 の値。いまの指令は放電 30 kW で、いまも指令どおりかは分からない。',
          grid: '系統側の記録も 11:05 より後は届いていない。止まったと決める手がかりはない。',
          stale: '最終更新が 11:05 で、画面のゼロは古い値が残っているだけ。いま動いているか止まっているかは、この画面では判断できない。',
          fault: '故障と決める手がかりはない。データが古いだけかもしれない。'
        },
        decisive: ['通信箱：最終更新 11:05（3時間以上前の値）', 'PCSの変換工場：画面のゼロは 11:05 の実績', 'EMSの司令所：いまは放電 30 kW を指令。でも実績は届いていない'],
        next: ['現地でPCSの表示を見る', 'アグリゲーターに、向こうの画面の様子を聞く', '通信箱の表示灯を見る（意味は説明書で要確認）', '社内に報告し、時刻と見たことを記録する'],
        checks: [
          ['field', '現地へ行って、PCSの表示を見る', 'good', 'いまの運転状態を確かめられるのは、いまのところ現地だけ。'],
          ['aggr', 'アグリゲーターに、向こうの画面の様子を聞く', 'good', '指令が届いているか、向こうで何が見えるかが分かる。'],
          ['lamp', '通信箱の表示灯を見る', 'good', '通信のどこで止まっているかの手がかり。表示灯の意味は説明書で要確認。'],
          ['report', '社内に報告し、時刻と見たことを記録する', 'good', 'データが届かない時間があることを共有する。'],
          ['wait', '期限を決めて待ち、時間が来たら連絡する', 'ok', 'いま放電の指令が出ている。待つなら期限と連絡先を決めてから。'],
          ['saystop', '「止まっている」と報告する', 'bad', '画面のゼロは古い値。止まっているかは分からない。'],
          ['router', '通信の機器を入れ直す', 'bad', '入れ直してよい人と手順が決まっていない（要確認）。指令の道も止まるおそれ。'],
          ['pcsrestart', 'PCSを入れ直す', 'bad', '動いているかもしれない設備を止めることになる。理由も手順もない。']
        ]
      }
    ]
  }];

  function findProblem(id) {
    var out = null;
    SETS.forEach(function (s) { s.problems.forEach(function (p, i) { if (p.id === id) out = { set: s, p: p, i: i }; }); });
    return out;
  }
  function cluesOf(p, aid) { return p.clues[aid] || DEFAULT_CLUE; }
  function label(list, id) { var x = list.filter(function (a) { return a[0] === id; })[0]; return x ? x[1] : ''; }
  function stTag(st) { return window.GK_LEARN ? window.GK_LEARN.stateTag(st) : ''; }

  // ---- 絵と押せる建物 ----
  function mapHtml(sel, seen) {
    return '<div class="town" aria-label="町の絵（たとえ）"><img class="town-img" src="' + TOWN.img + '" width="' + TOWN.w + '" height="' + TOWN.h + '" alt="' + esc(TOWN.alt) + '">' +
      TOWN.areas.map(function (a) {
        var b = a.box;
        return '<button type="button" class="town-area' + (sel === a.id ? ' on' : '') + (seen[a.id] ? ' seen' : '') + '" data-tarea="' + a.id + '" aria-label="' + a.no + ' ' + esc(a.name) + '" aria-pressed="' + (sel === a.id) + '" style="left:' + b[0] + '%;top:' + b[1] + '%;width:' + (b[2] - b[0]) + '%;height:' + (b[3] - b[1]) + '%"><span class="town-no">' + a.no + '</span></button>';
      }).join('') + '</div><p class="muted small">' + esc(TOWN.note) + '</p>';
  }
  // 選んだ建物を、同じ絵から切り出して大きく見せる（ドット絵らしく、ぼかさない）
  var LAMP_COLOR = { green: '#4fe08a', yellow: '#ffd24a', red: '#ff5a4a', blue: '#5ab0ff' };
  var LAMP_WORD = { off: '消えている', green: '緑', yellow: '黄', red: '赤', blue: '青' };
  // 問題の記録の lamps：{ 絵のid: [灯ごとの状態] } または 'none'（いまは見られない）。状態：off / green / yellow / red / blue（-blink で点滅）
  function lampsOf(a, p) {
    var rec = (p.clues[a.id] || []).filter(function (r) { return r.lamps; })[0];
    return rec ? rec.lamps : null;
  }
  // 灯が多い機器は、まとまりごとに「緑 16・黄 2」のように数える
  function groupLegend(c, states) {
    return '<ul class="cu-legend">' + c.groups.map(function (g) {
      var cnt = {}, order = [];
      for (var i = g[1]; i < g[2]; i++) { var st = states[i] || 'off'; if (!cnt[st]) { cnt[st] = 0; order.push(st); } cnt[st]++; }
      var base = order[0].replace(/-blink$/, '');
      return '<li><i style="background:' + (LAMP_COLOR[base] || 'transparent') + '"></i>' + esc(g[0]) + '：' + order.map(function (st) {
        return LAMP_WORD[st.replace(/-blink$/, '')] + (/-blink$/.test(st) ? '（点滅）' : '') + (order.length > 1 ? ' ' + cnt[st] : '');
      }).join('・') + '</li>';
    }).join('') + '</ul>';
  }
  function figHtml(c, states) {
    if (!c.lamps.length) states = []; // 表示灯のない機器
    var unknown = c.lamps.length && (!states || states === 'none');
    var svg = '<svg class="cu-svg" viewBox="0 0 ' + c.w + ' ' + c.h + '" aria-hidden="true">' + (unknown ? '' : c.lamps.map(function (pt, i) {
      var st = states[i] || 'off', blink = /-blink$/.test(st), col = LAMP_COLOR[st.replace(/-blink$/, '')];
      var cls = blink ? ' class="cu-blink"' : '';
      if (!col) return '';
      if (pt.length > 2) { // 細長い灯
        var w = pt[2], h = pt[3];
        return '<rect x="' + (pt[0] - w / 2 - 8) + '" y="' + (pt[1] - h / 2 - 8) + '" width="' + (w + 16) + '" height="' + (h + 16) + '" rx="10" fill="' + col + '" opacity=".28"' + cls + '/><rect x="' + (pt[0] - w / 2) + '" y="' + (pt[1] - h / 2) + '" width="' + w + '" height="' + h + '" rx="4" fill="' + col + '"' + cls + '/>';
      }
      return '<circle cx="' + pt[0] + '" cy="' + pt[1] + '" r="' + (c.r + 10) + '" fill="' + col + '" opacity=".28"' + cls + '/><circle cx="' + pt[0] + '" cy="' + pt[1] + '" r="' + c.r + '" fill="' + col + '"' + cls + '/>';
    }).join('')) + '</svg>';
    var legend = !c.lamps.length ? '' : unknown ? '<p class="cu-none">' + stTag('none') + ' いまの表示灯は、現地でしか見られません。</p>' :
      c.groups ? groupLegend(c, states) : '<ul class="cu-legend">' + c.names.map(function (n, i) {
        var st = states[i] || 'off', base = st.replace(/-blink$/, '');
        return '<li><i style="background:' + (LAMP_COLOR[base] || 'transparent') + '"></i>' + esc(n) + '：' + LAMP_WORD[base] + (/-blink$/.test(st) ? '（点滅）' : '') + '</li>';
      }).join('') + '</ul>';
    return '<figure class="cu' + (unknown ? ' cu-off' : '') + '"><div class="cu-box"><img src="' + c.img + '" width="' + c.w + '" height="' + c.h + '" alt="' + esc(c.alt) + '" loading="lazy">' + svg + '</div>' +
      '<figcaption><span><b>' + esc(c.title) + '</b>（実物に近い絵）</span>' + (c.note ? '<span class="muted small">' + esc(c.note) + '</span>' : '') + legend + '</figcaption></figure>';
  }
  function closeupHtml(a, p) {
    var L = lampsOf(a, p);
    var anyLamp = a.closeups.some(function (c) { return c.lamps.length; });
    return a.closeups.map(function (c) { return figHtml(c, L === 'none' || !L ? L : L[c.id]); }).join('') +
      '<p class="muted small">町の建物は「たとえ」、この拡大は実物に近い絵です。' + (anyLamp ? '' : '</p>') + (!anyLamp ? '' : '点き方は訓練用で、表示灯の並び・色の意味は機器の説明書で要確認。</p>');
  }
  function zoomHtml(a, p) {
    if (a.closeups && p) return closeupHtml(a, p);
    var b = a.box, w = b[2] - b[0], h = b[3] - b[1];
    var ratio = (w * TOWN.w) / (h * TOWN.h);
    return '<div class="town-zoom" role="img" aria-label="' + esc(a.name) + 'の拡大" style="aspect-ratio:' + ratio.toFixed(3) + ';background-image:url(' + TOWN.img + ');background-size:' + (10000 / w).toFixed(2) + '% auto;background-position:' +
      (w >= 100 ? 0 : (b[0] / (100 - w) * 100)).toFixed(2) + '% ' + (h >= 100 ? 0 : (b[1] / (100 - h) * 100)).toFixed(2) + '%"></div>';
  }
  function recordHtml(r) {
    if (r.kind === 'none') return '<li class="trec"><span class="trec-t">—</span><span>' + esc(r.text) + '：' + stTag('none') + '</span></li>';
    return '<li class="trec"><span class="trec-t">' + (r.t ? esc(r.t) : r.kind ? '時刻なし' : '—') + '</span><span>' + esc(r.text) + ' ' + kindTag(r.kind) + '</span></li>';
  }

  // ---- 1問の画面（5つの段階）----
  var STEPS = ['状況を見る', '建物を選ぶ', '記録を照合する', '判断と根拠', '解説'];
  function stepBar(n) {
    return '<ol class="tsteps">' + STEPS.map(function (s, i) { return '<li class="' + (i + 1 === n ? 'on' : i + 1 < n ? 'done' : '') + '"><b>' + (i + 1) + '</b>' + s + '</li>'; }).join('') + '</ol>';
  }
  function screenHtml(set, p) {
    return '<div class="tscreen"><div class="tscreen-head">遠隔の画面<span class="muted small">いま ' + esc(p.now) + '</span></div>' +
      set.screen.map(function (r) { return '<div class="tscreen-row"><span>' + esc(r[0]) + '</span><b>' + esc(r[1]) + '</b>' + kindTag(r[2]) + '</div>'; }).join('') +
      '<p class="muted small">これは出力の表示です。「止まった」「電気が来ていない」とは別のことです。</p></div>';
  }
  function body(x, st) {
    var set = x.set, p = x.p, html = stepBar(st.step);
    if (st.step === 1) {
      html += '<div class="tguide"><img src="img/guide-1.webp" width="295" height="649" alt="" aria-hidden="true"><p class="tguide-say">' + esc(set.lead) + '</p></div>' + screenHtml(set, p) +
        '<div class="btn-row"><button type="button" class="btn primary" data-tstep="2">建物を回る</button></div>';
    } else if (st.step === 2) {
      var a = area(st.sel);
      html += '<p class="muted small">建物を押すと、記録が見られます。番号は下の一覧と同じです。</p>';
      if (a) {
        html += '<section class="tsel" aria-live="polite"><div class="tsel-head"><span class="town-no big">' + a.no + '</span><div><b>' + esc(a.name) + '</b><small>' + esc(a.real) + '</small></div></div>' +
          zoomHtml(a, p) + '<ul class="trecs">' + cluesOf(p, a.id).map(recordHtml).join('') + '</ul></section>';
      }
      html += mapHtml(st.sel, st.seen);
      html += '<nav class="tlist" aria-label="建物の一覧">' + TOWN.areas.map(function (ar) {
        return '<button type="button" class="tlist-btn' + (st.sel === ar.id ? ' on' : '') + '" data-tarea="' + ar.id + '"><span class="town-no">' + ar.no + '</span>' + esc(ar.name) + (st.seen[ar.id] ? '<small>見た</small>' : '') + '</button>';
      }).join('') + '</nav>';
      var n = Object.keys(st.seen).length;
      html += '<div class="btn-row"><button type="button" class="btn primary" data-tstep="3"' + (n ? '' : ' disabled') + '>記録を照合する（' + n + 'か所見た）</button></div>';
    } else if (st.step === 3) {
      html += '<p class="muted small">見た建物の記録を、時刻の順に並べました。同じ時刻に起きたことと、原因は別です。</p>' + matchHtml(p, st) +
        '<div class="btn-row"><button type="button" class="btn" data-tstep="2">建物に戻る</button><button type="button" class="btn primary" data-tstep="4">判断へ</button></div>';
    } else if (st.step === 4) {
      html += judgeHtml(set, p, st);
    } else {
      html += resultHtml(x, st);
    }
    return html;
  }
  function matchHtml(p, st) {
    var rows = [];
    TOWN.areas.forEach(function (a) { if (st.seen[a.id]) cluesOf(p, a.id).forEach(function (r) { if (r.kind || r.t) rows.push({ a: a, r: r }); }); });
    rows.sort(function (u, v) { return (u.r.t || '99') < (v.r.t || '99') ? -1 : (u.r.t || '99') > (v.r.t || '99') ? 1 : 0; });
    var cnt = {}; rows.forEach(function (x) { if (x.r.t) cnt[x.r.t] = (cnt[x.r.t] || 0) + 1; });
    if (!rows.length) return '<p class="muted">照合できる記録がまだありません。</p>';
    return '<ol class="tmatch">' + rows.map(function (x) {
      var same = x.r.t && cnt[x.r.t] > 1;
      return '<li' + (same ? ' class="same"' : '') + '><span class="trec-t">' + (x.r.kind === 'none' ? '—' : x.r.t ? esc(x.r.t) : '時刻なし') + '</span><span><b>' + x.a.no + ' ' + esc(x.a.name) + '</b>' +
        (x.r.kind === 'none' ? esc(x.r.text) + '：' + stTag('none') : esc(x.r.text) + ' ' + kindTag(x.r.kind)) + (same ? '<small class="tsame">同じ時刻の記録があります</small>' : '') + '</span></li>';
    }).join('') + '</ol>';
  }
  function judgeHtml(set, p, st) {
    var seenAreas = TOWN.areas.filter(function (a) { return st.seen[a.id] && p.clues[a.id]; });
    var html = '<section class="lsec"><h2 class="group-title">判断</h2><div class="lchoices">' + set.judge.map(function (o) {
      return '<label class="lchoice"><input type="radio" name="tjudge" value="' + o[0] + '"' + (st.judge === o[0] ? ' checked' : '') + '><span>' + esc(o[1]) + '</span></label>';
    }).join('') + '</div>';
    html += '<h3 class="lsub">根拠（決め手になった建物の記録を、いくつでも）</h3>' + (seenAreas.length ? '<div class="lchoices">' + seenAreas.map(function (a) {
      return '<label class="lchoice"><input type="checkbox" data-tground="' + a.id + '"' + (st.ground[a.id] ? ' checked' : '') + '><span><b>' + a.no + ' ' + esc(a.name) + '</b><br><small>' + cluesOf(p, a.id).map(function (r) { return esc((r.t ? r.t + ' ' : '') + r.text); }).join(' / ') + '</small></span></label>';
    }).join('') + '</div>' : '<p class="muted">手がかりのある建物を、まだ見ていません。</p>');
    if (p.checks) {
      html += '<h3 class="lsub">次に何を確かめるか（いくつでも）</h3><div class="lchoices">' + p.checks.map(function (c) {
        return '<label class="lchoice"><input type="checkbox" data-tcheck="' + c[0] + '"' + (st.check[c[0]] ? ' checked' : '') + '><span>' + esc(c[1]) + '</span></label>';
      }).join('') + '</div>';
    }
    html += '<div class="btn-row"><button type="button" class="btn" data-tstep="2">建物に戻る</button><button type="button" class="btn primary" data-tgrade' + (st.judge ? '' : ' disabled') + '>答え合わせ</button>' +
      (st.judge ? '' : '<span class="muted small">判断を1つ選ぶと押せます</span>') + '</div></section>';
    return html;
  }
  function grade(p, st) {
    var keysSeen = p.keys.every(function (k) { return st.seen[k]; });
    var groundOk = p.keys.every(function (k) { return st.ground[k]; });
    var judgeOk = st.judge === p.answer;
    var picked = (p.checks || []).filter(function (c) { return st.check[c[0]]; });
    var bad = picked.filter(function (c) { return c[2] === 'bad'; });
    var checksOk = !p.checks || (!bad.length && picked.some(function (c) { return c[2] === 'good'; }));
    var tags = [];
    if (judgeOk && !groundOk) tags.push('guess');
    if (!judgeOk) tags.push(st.judge === 'cmd' && p.answer === 'stale' ? 'none-is-ok' : 'guess');
    if (bad.length) tags.push(bad.some(function (c) { return /restart|router/.test(c[0]); }) ? 'restart-first' : 'none-is-ok');
    return { keysSeen: keysSeen, groundOk: groundOk, judgeOk: judgeOk, bad: bad, picked: picked, checksOk: checksOk,
      ok: judgeOk && groundOk && checksOk, tags: tags.filter(function (t, i) { return tags.indexOf(t) === i; }) };
  }
  function resultHtml(x, st) {
    var set = x.set, p = x.p, g = st.result;
    var html = '<section class="lsec lresult" id="tresult"><p class="lverdict ' + (g.ok ? 'good' : 'again') + '">' + (g.ok ? '根拠のある判断です' : 'もう一度考えてみましょう') + '</p>';
    html += '<h3 class="lsub">あなたの判断：' + esc(label(set.judge, st.judge)) + '</h3><p class="lnote ' + (g.judgeOk ? 'good' : 'warn') + '">' + (g.judgeOk ? '○ ' : '× ') + esc(p.why[st.judge]) + '</p>';
    if (!g.judgeOk) html += '<p class="lnote">この問題の答え：<b>' + esc(label(set.judge, p.answer)) + '</b>。' + esc(p.why[p.answer]) + '</p>';
    var missing = p.keys.filter(function (k) { return !st.ground[k]; }).map(function (k) { return area(k).no + ' ' + area(k).name; });
    html += '<p class="lnote ' + (g.groundOk ? 'good' : 'warn') + '">' + (g.groundOk ? '○ 決め手の記録を、根拠に選べています。' :
      '× 根拠に足りない記録：' + esc(missing.join('、')) + (g.keysSeen ? '' : '（まだ見ていない建物があります）') + (g.judgeOk ? '。判断が当たっていても、根拠がないと外れることがある。' : '')) + '</p>';
    html += '<h3 class="lsub">決め手になった情報</h3><ul class="lacts">' + p.decisive.map(function (d) { return '<li class="good">' + esc(d) + '</li>'; }).join('') + '</ul>';
    if (p.checks) {
      html += '<h3 class="lsub">選んだ「次に確かめること」</h3>' + (g.picked.length ? '<ul class="lacts">' + g.picked.map(function (c) {
        return '<li class="' + c[2] + '"><b>' + (c[2] === 'bad' ? '× 危ない' : c[2] === 'good' ? '○ よい' : '△ 場合による') + '</b>' + esc(c[1]) + '<small>' + esc(c[3]) + '</small></li>';
      }).join('') + '</ul>' : '<p class="lnote warn">何も選んでいません。「判断できない」なら、何で確かめるかまで決める。</p>');
    }
    html += '<h3 class="lsub">次に確認すること</h3><ul class="lacts">' + p.next.map(function (d) { return '<li>' + esc(d) + '</li>'; }).join('') + '</ul>';
    html += '<details class="ldetails" open><summary>言葉を分ける</summary><dl class="twords">' + WORDS.map(function (w) { return '<dt>' + w[0] + '</dt><dd>' + esc(w[1]) + '</dd>'; }).join('') + '</dl>' +
      '<p class="muted small">この問題で分かるのは、出力の表示とその理由まで。隔離・無電圧は確かめていません。</p></details>';
    html += '<details class="ldetails"><summary>まだ分からないこと（要確認）</summary><ul>' + ZERO_UNKNOWN.concat(p.unknown || []).map(function (d) { return '<li>' + esc(d) + '</li>'; }).join('') + '</ul></details>';
    html += '<p class="muted small">値の札：' + ['train', 'ex', 'none'].map(kindTag).join(' ') + '。実機の仕様値は「資料の値」、現場の設定は「設定値（要確認）」の札で分けます。</p>';
    // 見た建物を、設備のページで見直す（判断が終わってから出す。練習の途中では町を離れない）
    var T = window.GK_TREE, seenN = T ? TOWN.areas.filter(function (a) { return st.seen[a.id]; }).map(function (a) { return [a, T.ofArea(a.id)]; }).filter(function (r) { return r[1]; }) : [];
    if (seenN.length) {
      html += '<details class="ldetails"><summary>見た建物を、設備のページで見直す</summary><ul class="tnode-links">' + seenN.map(function (r) {
        return '<li><a href="#node-' + r[1] + '"><span class="town-no">' + r[0].no + '</span>' + esc(r[0].name) + ' → ' + esc(T.short(T.find(r[1]))) + '</a></li>';
      }).join('') + '</ul></details>';
    }
    var nextP = set.problems[x.i + 1];
    html += '<div class="btn-row">' + (p.link ? '<a class="btn" href="' + p.link[0] + '">' + esc(p.link[1]) + '</a>' : '') + '<button type="button" class="btn" data-tretry>もう一度はじめから</button>' +
      (nextP ? '<a class="btn primary" href="#learn-' + nextP.id + '">次の問題へ</a>' : '') + '<a class="btn" href="#learn">練習の一覧へ</a></div></section>';
    return html;
  }

  function caseHtml(x) {
    return '<header class="page-head"><h1 class="lh1">' + esc(x.p.title) + '</h1></header>' +
      '<p class="ltag">架空の訓練データです。実機の診断ではありません。警報名・しきい値・復帰の条件は要確認です。</p><div class="tcase" data-tcase></div>';
  }
  function fresh() { return { step: 1, sel: '', seen: {}, judge: '', ground: {}, check: {}, result: null }; }
  function bind(root, x, ctx) {
    var box = root.querySelector('[data-tcase]'), st = fresh();
    function draw() { box.innerHTML = body(x, st); }
    box.addEventListener('click', function (e) {
      var a = e.target.closest('[data-tarea]');
      if (a) { st.sel = a.getAttribute('data-tarea'); st.seen[st.sel] = true; draw(); var s = box.querySelector('.tsel'); if (s && s.scrollIntoView) s.scrollIntoView({ block: 'start' }); return; }
      var s2 = e.target.closest('[data-tstep]');
      if (s2 && !s2.disabled) { st.step = +s2.getAttribute('data-tstep'); draw(); window.scrollTo(0, 0); return; }
      if (e.target.closest('[data-tgrade]')) {
        if (!st.judge) return;
        st.result = grade(x.p, st); st.step = 5;
        ctx.save({ q: x.p.id, at: new Date().toISOString(), ok: st.result.ok, judge: st.judge, bad: st.result.bad.map(function (c) { return c[0]; }), tags: st.result.tags,
          axes: { proof: st.result.groundOk, record: true } });
        draw(); window.scrollTo(0, 0); return;
      }
      if (e.target.closest('[data-tretry]')) { st = fresh(); draw(); window.scrollTo(0, 0); }
    });
    box.addEventListener('change', function (e) {
      if (e.target.name === 'tjudge') { st.judge = e.target.value; draw(); return; }
      var g = e.target.getAttribute('data-tground'); if (g) { st.ground[g] = e.target.checked; return; }
      var c = e.target.getAttribute('data-tcheck'); if (c) { st.check[c] = e.target.checked; }
    });
    draw();
  }
  function listRows(answers, rowFn) {
    return SETS.map(function (s) {
      return '<h2 class="group-title">町で手がかりを集める：' + esc(s.title) + '（' + s.problems.length + '問）</h2><p class="muted small">' + esc(s.lead) + '入口は3問とも同じです。</p><div class="item-list">' +
        s.problems.map(function (p) { return rowFn(p.id, p.title, '建物を押して記録を集め、時刻を照合して判断する'); }).join('') + '</div>';
    }).join('');
  }
  window.GK_DRILL = { zoom: function (areaId) { var a = TOWN.areas.filter(function (x) { return x.id === areaId; })[0]; return a ? zoomHtml(a, null) : ''; }, TOWN: TOWN, SETS: SETS, find: findProblem, grade: grade, caseHtml: caseHtml, bind: bind, listRows: listRows };
})();
