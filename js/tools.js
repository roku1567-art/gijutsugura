// 道具置き場：場面（竣工・年次・日常・トラブル・身を守る）ごとに道具を選び、何に使うか・使う項目・資料を見る。
// 対象の基本は低圧の蓄電所（パネルなし・キュービクルなし。パワコン・蓄電池・変圧器・漏電ブレーカー・計測器・通信機器）。
// 中身は一般的な説明の仮の文章（要確認）。会社の器具の型番・現場名・社内資料はここに書かない
// （手持ちの型番は、端末の中のデータで道具の id に結び付けて足す）。
// basis: doc＝資料に書いてある / guess＝点検の中身から要りそうと考えたもの（推測）
// 項目とのつながり：項目の tools 欄に道具の id を入れる（例：絶縁抵抗測定 → ['megger']）。
(function () {
  // 場面は項目の場面（store.js の GK_SCENES：竣工・年次・日常・トラブル）とそろえ、身を守る道具を足す
  var SCENES = window.GK_SCENES.concat([{ id: 'protect', name: '身を守る', note: 'どの場面でも' }]);

  var DC_CHECK = '蓄電池・PCSの直流側は電圧が高い（1,000Vを超える機種もある）。直流側の最大電圧を機器の仕様で確かめ、それに対応した型かを、型ごとの仕様書で確かめる';
  // 法令では直流750Vを超えると高圧の扱い（電気設備技術基準 第2条）。直流側で低圧の器具・保護具で足りるかは要確認
  var HV_DC = '法令では直流750Vを超えると「高圧」の扱い。直流側の最大電圧が750Vを超えるなら、低圧の器具・保護具で足りるかは、設計・メーカーに確認する';
  // dc：直流（蓄電池・PCSの直流側）に使えるか。安全に関わるので、カードとページの目立つ所に「要確認」で出す

  var TOOLS = [
    { id: 'megger', name: 'メガ', full: '絶縁抵抗計', icon: 'meter', unit: 'MΩ', main: true, anim: 'megger-use',
      dc: '直流側の最大電圧（機器の仕様で確かめる）に使える型か確かめる。測る電圧はメーカーの指示に従う',
      measures: '電線と大地（または電線どうし）の間の絶縁抵抗',
      precheck: ['電池の残りを確かめる', '測る線（リード）に、きず・割れがないか', '線の先どうしをつないで、0 Ω近くになるか', '線を離して、∞（上限）になるか'],
      use: {
        build: ['交流側・直流側・変圧器（3か所）の絶縁を測る', 'doc'],
        annual: ['停電して、絶縁を測る', 'doc'],
        trouble: ['絶縁が下がった場所を、区切りながら探す', 'guess']
      },
      cautions: ['停電・検電してから測る', 'PCSや監視装置などの電子機器は外す', '測ったあとは放電する'],
      checks: [DC_CHECK, '低圧だけの現場なら、低圧用の絶縁抵抗計でよい（主任技術者制度に関するQ&A 3.2）'] },
    { id: 'tester', name: 'テスター', full: '回路計（デジタルマルチメータ）', icon: 'tester', unit: 'V・Ω', main: true,
      dc: '直流の上限（現場の直流側の最大電圧まで測れるか）と安全の区分を、型ごとに確かめる',
      measures: '電圧・抵抗・つながっているか（導通）・極性（＋と－）',
      precheck: ['電池の残りと、測る線のきず・先のゆるみ', '線の先どうしをつないで、0 Ω近くになるか（導通・抵抗）', '電圧の分かっている所（コンセントなど）で、正しい値が出るか', 'ヒューズが切れていないか（電流を測る型）'],
      use: {
        build: ['電圧・導通・極性を確かめる', 'doc'],
        annual: ['停電の確認、電圧の確認', 'doc'],
        daily: ['見回りで、電圧や表示を確かめる', 'guess'],
        trouble: ['電圧が来ているか、どこで切れているかを調べる', 'doc']
      },
      cautions: ['直流と交流、測る範囲（レンジ）を間違えない'],
      checks: [DC_CHECK] },
    { id: 'detector', name: '検電器', full: '検電器', icon: 'detector', unit: '有無', main: true,
      dc: '交流用だけの検電器では、直流を検電できない。直流（蓄電池・PCSの直流側。最大電圧は機器の仕様で確かめる）に使える検電器か必ず確かめる',
      measures: '電気が来ているかどうか',
      precheck: ['本体の割れ・汚れがないか、電池の残り', '確認のボタン（あれば）で、光る・鳴るか', '電気の来ている所で反応するか。使う前と使ったあとの両方で'],
      use: {
        build: ['作業の前に、電気が来ていないかを確かめる', 'doc'],
        annual: ['停電の確認', 'doc'],
        trouble: ['触る前の確認', 'doc']
      },
      cautions: ['使う前に、電気の来ている所で正しく光る・鳴るかを試す', '蓄電池は系統から切り離しても電気を持っている'],
      checks: [DC_CHECK, HV_DC, '高圧用の検電器は、交流の高圧の現場に広げるとき用'] },
    { id: 'clamp', name: 'クランプ', full: 'クランプメーター（漏電も測れる型）', icon: 'clamp', unit: 'A・mA', main: true,
      dc: '直流を測れる型（DC対応）か確かめる。交流だけの型では直流側の電流は測れない',
      measures: '電線をはさんで、流れている電流や漏れている電流',
      precheck: ['電池の残り、はさむ所（先の合わせ目）にごみ・すき間がないか', '何もはさまずに、0 になるか（0 合わせ）', '漏れ電流を測るときは、小さな電流の範囲（レンジ）を選べるか'],
      use: {
        daily: ['停電せずに、漏れ電流を測る（見回り）', 'guess'],
        trouble: ['動いたまま、漏れている電流を探す。直流側は直流を測れる型で', 'guess']
      },
      cautions: ['漏れ電流は往復の線をまとめてはさむ。負荷電流は1本だけ', '充電部に近づくときは絶縁手袋'],
      checks: ['会社でそろえるか決める'] },
    { id: 'earth', name: '接地抵抗', full: '接地抵抗計', icon: 'earthTester', unit: 'Ω', main: true,
      measures: '接地（アース）と大地の間の抵抗',
      precheck: ['電池の残り', '測る線・補助の棒（補助極）に、きず・さびがないか', '点検用の機能（あれば）で、正しく動くか（説明書で確かめる）'],
      use: {
        build: ['接地の値が、決められた値以下かを測る', 'doc'],
        annual: ['接地抵抗を測り、竣工の値・前回の値と比べる', 'doc']
      },
      cautions: ['補助の棒（補助極）は決められた間隔で打つ', '基準の値は接地の種類で変わる（技術基準の解釈 第17条で確かめる）', '接地線を外して測るときは、その間ほかの機械の接地がなくなる。停電や手順を確かめてから（この現場の手順は要確認）'],
      checks: ['補助の棒の間隔（約10mずつは例）と深さを、使う機種の説明書で確かめる', '使う計器の校正の期限が切れていないか'],
      tips: [
        { h: '測り方のこつ', items: [
          '接地極（E）から P・C を、なるべく一直線に打つ。間隔は多くの機種で約10mずつ（例。説明書で）',
          '補助の棒は、湿った土に深く打つ。乾いていたら補助の棒に水をかける（接地極にはかけない）',
          'なぜ水をかけてよいか：3極法の値は接地極（E）の抵抗だけで、補助の棒の抵抗は入らない作り。補助の棒の抵抗が大きすぎると計器が正しく働けないので、その準備。接地極に水をかけたり、2極法（簡易法）でかけたりすると値が下がるのでしない。水をかけたら記録に書く',
          'アスファルトやコンクリートは、目地に打つか、付属の板や網を置いて水をかける',
          '地面の下の金属の管・ケーブル・ほかの接地極から離す',
          '測る前に、電池・地電圧・補助の棒の抵抗を確かめる',
          'P と C の線は、離して広げる（並べたり、巻いたままにしたりしない）',
          'P の棒を前後に少しずらして測り、値がほとんど変わらないかを見る'] },
        { h: '数字が変わる原因', items: [
          '地面：雨のあとは低く、乾くと高く、凍ると大きく上がる。季節でも変わる',
          '棒：間隔が短い、一直線でない、P が E や C に近い、補助の棒が浅い・乾いた所',
          '接地線：つないだまま測ると、ほかの道も一緒に測って低めに出る',
          'まわり：地面の下の金属、ほかの接地極、迷走電流や雑音（動いている機械など）',
          'つなぎ方：E・P・C の取り違え、わにぐちのゆるみ、線の切れ、3極法と2極法（簡易法）の取り違え'] },
        { h: 'デジタルとアナログで値が違うとき', items: [
          '「低い方が正しい」とは言えない。低い方を選ぶと、甘い方を選ぶことになる',
          '針で直接読むアナログは、針のメーターが少し電流を吸う。P の棒の抵抗が大きいと、本当より低く出ることがある',
          'つり合わせる型のアナログ（針を0に合わせてから目盛りを読む型）は、合わせ方や範囲の選び方をまちがえるとずれる',
          'デジタルは、補助の棒の抵抗や雑音が大きいと警告で止まる物が多い。警告は「棒の打ち方やまわりに問題がある」という知らせ',
          '流す電流の周波数が機種で違い、雑音の受け方が変わる。動いている PCS などの近くでは差が出やすいかもしれない',
          '確かめ方：同じ日・同じ棒・同じ線・同じ測り方で2台を順につなぐ。それでも大きく違えば、計器の点検（校正）を'] }
      ] },
    { id: 'thermo', name: 'サーモカメラ', full: '赤外線で温度を画にするカメラ', icon: 'thermo', unit: '℃', main: true,
      measures: '離れた所から、広い範囲の表面の温度を画で見て、熱い所を探す',
      precheck: ['電池の残り、レンズの汚れ', '放射率の設定と、時刻の設定（記録に残るため）', '温度の分かっている物を写して、大きくずれていないか（目安）'],
      use: {
        daily: ['見回りで、漏電ブレーカーの端子や、充電・放電中に熱を持った所を見る', 'doc'],
        annual: ['締め直しの前後で、端子の熱を比べる', 'guess'],
        trouble: ['焼けや緩みで熱を持った所を探す', 'guess']
      },
      cautions: ['光る金属の面は、実際より低く出やすい', '充電・放電中に見ると差が分かりやすい'],
      checks: [] },
    { id: 'irthermo', name: '放射温度計', full: '放射温度計（1点の温度を測る）', icon: 'irthermo', unit: '℃', main: true,
      measures: '離れた所から、ねらった1点の表面の温度',
      use: {
        daily: ['見回りで、決めた場所（端子・箱の表面）の温度を測って記録し、前回と比べる', 'guess'],
        annual: ['締め直しの前後で、端子の温度を比べて記録する', 'guess'],
        trouble: ['サーモカメラで見つけた熱い所の温度を測って記録する', 'guess']
      },
      cautions: ['離れるほど測る範囲（円）が広がり、まわりの温度がまざる。近づいて、ねらいを小さく', '光る金属の面は、実際より低く出やすい（放射率の設定に注意）', '充電部には近づきすぎない'],
      checks: ['距離と測る範囲の比（D:S）と、放射率の設定を説明書で確かめる'] },
    { id: 'discharge', name: '放電棒', full: '放電用の道具（放電棒・放電の線）', icon: 'discharge', unit: '—', main: false,
      measures: '測ったあとの電線や機器にたまった電気を逃がす（測る道具ではない）',
      use: {
        build: ['絶縁抵抗を測ったあとの放電', 'guess'],
        annual: ['絶縁抵抗を測ったあと・残った電圧があるときの放電', 'guess'],
        trouble: ['触る前に電気が残っているときの放電', 'guess']
      },
      cautions: ['放電は接地側を先につなぎ、それから充電部へ当てる', '放電のあとも検電して、電気がないことを確かめる', '高い電圧の所は、その電圧に合った放電棒を使う'],
      checks: ['絶縁抵抗計に放電の働きがあるかを説明書で確かめる。足りなければ放電棒を持っていく'] },
    { id: 'elb', name: '漏電試験器', full: '漏電ブレーカーの試験器', icon: 'elbTester', unit: 'mA・ms',
      measures: '漏電ブレーカーが、決められた電流・時間で落ちるか',
      use: {
        build: ['漏電ブレーカーが決められた電流・時間で落ちるかを確かめる', 'guess'],
        annual: ['受電部の漏電ブレーカーの試験（感度と落ちるまでの時間）', 'guess']
      },
      cautions: ['試験で電気が止まる。止めてよい時間か、前もって調整する'],
      checks: ['会社でそろえるか決める', '試験をすることは資料にあるが、道具は器具の一覧にない'] },
    { id: 'relay', name: '継電器試験器', full: '継電器試験器（高圧の保護継電器の試験）', icon: 'relay', unit: 'A・秒',
      measures: '保護継電器（OCR・DGRなど）が、決めた電流・時間で動くか',
      precheck: ['本体・線のきず、接地の線', '出力を止めるボタン（非常停止）が効くか', '時間を測る部分（タイマー）が動くか'],
      use: {
        build: ['保護継電器の試験と、遮断器が実際に切れる連動試験（キュービクルがあるとき）', 'guess'],
        annual: ['保護継電器の試験と連動試験（キュービクルがあるとき）', 'guess']
      },
      cautions: ['CTの二次側を開けたままにしない。外す前に短絡', '連動試験では本当に遮断器が切れる。停電の範囲を確かめてから'],
      checks: ['低圧だけの蓄電所（キュービクルなし）では、ふつう使わない'] },
    { id: 'withstand', name: '耐圧試験器', full: '絶縁耐力試験装置（高圧の設備の試験）', icon: 'hv', unit: 'kV・分',
      measures: '高圧の設備が、決めた高い電圧に、決めた時間たえられるか（絶縁耐力）',
      precheck: ['接地の線をつなげるか、線のきず', '出力を止めるボタン（非常停止）と、安全の仕組み（インターロック）が効くか', '出力を 0 から少しずつ上げられるか', '放電棒を用意したか'],
      use: {
        build: ['高圧の設備の竣工で、絶縁耐力を試す（キュービクルがあるとき）', 'guess']
      },
      cautions: ['とても高い電圧を出す。試験中は区切って、まわりに人を入れない', '試験のあとは、放電してから触る'],
      checks: ['低圧だけの蓄電所（キュービクルなし）では、ふつう使わない', '試験の電圧と時間は、しくみ図鑑の「耐圧試験」と技術基準の解釈で確かめる'] },
    { id: 'phase', name: '検相器', full: '検相器', icon: 'phase', unit: '相順',
      measures: '三相の順番（相順）が正しいか',
      use: { build: ['三相の順番が正しいかを確かめる', 'guess'] },
      cautions: ['電気が来ている所で使う。絶縁手袋を着ける'],
      checks: [] },
    { id: 'app', name: 'スマホ・PC', full: '設定・記録を見る端末（メーカーのアプリなど）', icon: 'phone', unit: '記録',
      measures: 'パワコン・蓄電池の設定と記録',
      use: {
        build: ['パワコンの設定（保護機能・出力の制限）と動きを確かめる', 'guess'],
        daily: ['蓄電池・パワコンの記録と警報を見る', 'guess'],
        annual: ['蓄電池の記録（セル電圧のばらつき・温度・健全度）、パワコンの記録を見直す', 'doc'],
        trouble: ['警報の内容と、止まった時刻の記録を見る', 'guess']
      },
      cautions: ['設定を変えるときは、変える前の値を控える'],
      checks: ['パワコンの保護機能の試験を、自己診断や記録で代えられるか（メーカーに確かめる）'] },
    { id: 'torque', name: 'トルクレンチ', full: 'トルクレンチ', icon: 'torque', unit: 'N・m',
      measures: '端子を決められた力で締めたか',
      use: {
        build: ['端子を決められた力で締めたかを確かめる', 'guess'],
        annual: ['緩んだ端子の締め直し', 'guess']
      },
      cautions: ['締める前に停電・検電する', '決められた力はメーカーの資料で確かめる'],
      checks: [] },
    { id: 'lan', name: 'LAN試験器', full: 'LANケーブルの試験器', icon: 'lan', unit: '導通',
      measures: 'LANケーブルの8本の線がつながっているか',
      use: { trouble: ['通信が切れたとき、線が悪いのか機械が悪いのかを分ける', 'guess'] },
      cautions: [],
      checks: [] },
    { id: 'ppe', name: '保護具', dc: '絶縁手袋は、直流側の最大電圧に合った種類か確かめる（交流用の区分だけで選ばない）。' + HV_DC, full: '絶縁手袋・絶縁の長靴（安全靴）・ヘルメット・保護めがね・作業中の札と鍵', icon: 'glove', unit: '—',
      measures: '感電・けがから身を守る',
      use: { protect: ['低圧用の絶縁手袋、絶縁の長靴または安全靴、ヘルメット、保護めがね。停電作業中は札と鍵で、ほかの人がスイッチを入れないようにする', 'guess'] },
      cautions: ['絶縁手袋は使う前に、穴や傷がないか空気を入れて確かめる'],
      checks: [] }
  ];

  var SUMMARY = [
    '場面を4つに分ける：竣工（使い始める前）・年次（毎年1回・停電）・日常（停電しない見回り）・トラブル（臨時）',
    '低圧だけの現場なら、低圧用の絶縁抵抗計でよく、テスターでもよい。数は原則1人1台（主任技術者制度に関するQ&A 3.2）',
    '蓄電池・PCSの直流側は電圧が高い。直流側の最大電圧に対応した道具を選ぶ（検電器・クランプは直流に使える型か）'
  ];
  var SAFETY = [
    '蓄電池は系統から切り離しても電気を持っている。作業の前に必ず検電する',
    '停電作業中は札と鍵で、ほかの人がスイッチを入れないようにする',
    '道具・絶縁手袋が直流側の最大電圧に対応しているかを、型ごとに確かめてから使う',
    HV_DC + '（要確認）'
  ];

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function icon(key, cls) {
    return '<svg class="' + (cls || 'eq') + '" viewBox="0 0 24 24" aria-hidden="true">' + (window.GK_ICONS[key] || '') + '</svg>';
  }
  function basisTag(b) { return b === 'guess' ? '<span class="basis guess">推測</span>' : '<span class="basis doc">資料</span>'; }
  function inScene(t, sc) { return sc === 'all' || !!t.use[sc]; }

  // 使い方のアニメ（js/anim-megger.js・anim-tools-*.js）。道具の id から探す
  function animKey(t) { var k = t.anim || (t.id + '-use'); return window.GK_ANIM && window.GK_ANIM[k] ? k : null; }

  window.GK_TOOLS = {
    TOOLS: TOOLS,
    animKey: animKey,
    SCENES: SCENES,
    main: function () { return TOOLS.filter(function (t) { return t.main; }); },
    find: function (id) { return TOOLS.filter(function (t) { return t.id === id; })[0]; },
    // ctx: { items(), docs(), badge, crumbs }。scene: build / daily / trouble / protect / all
    listHtml: function (ctx, scene) {
      scene = scene || 'all';
      var tabs = [{ id: 'all', name: 'すべて' }].concat(SCENES);
      var html = ctx.crumbs([['ホーム', '#home'], ['道具置き場', '']]) +
        '<header class="page-head"><h1>道具置き場</h1><p class="page-note">低圧の蓄電所（キュービクルなし）の道具。場面で選べます。</p></header>' +
        '<p class="sample-note">道具の説明は仮の文章です（要確認）。「推測」は資料になく、点検の中身から要りそうと考えたものです。</p>' +
        '<details class="sec"><summary><span class="sec-title">要点と安全の注意</span><span class="sec-chev" aria-hidden="true"></span></summary><div class="sec-body">' +
        '<ul class="points">' + SUMMARY.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul>' +
        '<ul class="tool-cautions" style="margin-top:10px">' + SAFETY.map(function (s) { return '<li class="caution"><span class="caution-mark" aria-hidden="true">!</span>' + esc(s) + '</li>'; }).join('') + '</ul>' +
        '</div></details>' +
        '<a class="zukan-banner" href="#howto"><b>使い方を動きで見る</b><span>道具ごとの使い方を、動く絵で順に見る（一覧）</span><span class="chev" aria-hidden="true">›</span></a>' +
        '<nav class="scene-tabs" aria-label="場面">' + tabs.map(function (s) {
          return '<a href="#tools-' + s.id + '"' + (s.id === scene ? ' aria-current="true"' : '') + '>' + esc(s.name) + '</a>';
        }).join('') + '</nav>';
      var sc = SCENES.filter(function (s) { return s.id === scene; })[0];
      if (sc) html += '<p class="scene-note">' + esc(sc.name) + '：' + esc(sc.note) + '</p>';
      html += '<div class="tool-grid">' + TOOLS.filter(function (t) { return inScene(t, scene); }).map(function (t) {
        var n = ctx.items().filter(function (it) { return (it.tools || []).indexOf(t.id) >= 0; }).length;
        var u = sc && t.use[scene];
        return '<a class="tool-card" href="#tool-' + t.id + '">' + icon(t.icon, 'eq tool-icon') +
          '<span class="tool-name">' + esc(t.name) + '</span><span class="tool-full">' + esc(t.full) + '</span>' +
          (u ? '<span class="tool-use">' + esc(u[0]) + ' ' + basisTag(u[1]) + '</span>' : '') +
          (t.dc ? '<span class="tool-dc"><b>直流</b>要確認</span>' : '') +
          '<span class="tool-meta"><span class="tool-unit">' + esc(t.unit) + '</span><span>項目 ' + n + '件</span></span></a>';
      }).join('') + '</div>';
      return html;
    },
    pageHtml: function (t, ctx) {
      var items = ctx.items().filter(function (it) { return (it.tools || []).indexOf(t.id) >= 0; });
      var docs = ctx.docs().filter(function (d) { return d.tool === t.id; });
      var html = ctx.crumbs([['ホーム', '#home'], ['道具置き場', '#tools'], [t.name, '']]);
      html += '<header class="page-head with-icon">' + icon(t.icon, 'eq big') + '<div><p class="page-kicker">' + esc(t.full) + ' ・ ' + esc(t.unit) + '</p><h1>' + esc(t.name) + '</h1></div></header>';
      html += '<p class="sample-note">道具の説明は仮の文章です。現場で確かめて書き換えてください。</p>';
      if (t.dc) html += '<section class="panel dc-panel"><h2>直流に使えるか <span class="basis guess">要確認</span></h2><p>' + esc(t.dc) + '</p></section>';
      var ak = animKey(t);
      if (ak) {
        html += '<section class="panel"><h2>使い方を動きで見る</h2><div id="tool-anim">' + window.GK_ANIM_PLAYER.html(window.GK_ANIM[ak], esc(t.name) + 'の使い方のアニメ') + '</div>' +
          '<p class="hint">道具はメーカーを特定しない一般的な形です。表示の数値・電圧・時間は例です。</p>' +
          '<a class="btn more-link" href="#howto-' + t.id + '">大きく開く・手順の一覧</a></section>';
      }
      var ex = window.GK_ANIM ? Object.keys(window.GK_ANIM).filter(function (k) { return window.GK_ANIM[k].extra && window.GK_ANIM[k].tool === t.id; }) : [];
      if (ex.length) html += '<section class="panel"><h2>詳しい結線と操作を動きで見る</h2><div class="item-list">' + ex.map(function (k) {
        var a = window.GK_ANIM[k];
        return '<a class="item-row" href="#howto-' + k + '"><span class="item-main"><span class="item-name">' + esc(a.short || a.title) + '</span><span class="item-sum">' + a.scenes.length + '場面</span></span></a>';
      }).join('') + '</div></section>';
      var zk = window.GK_ZUKAN_TOOL ? window.GK_ZUKAN_TOOL(t.id) : [];
      if (zk.length) html += '<a class="zukan-banner" href="#zukan-' + zk[0].id + '"><b>しくみ図鑑</b><span>' + esc(zk[0].name) + 'のしくみを絵と動きで見る</span><span class="chev" aria-hidden="true">›</span></a>';
      html += '<section class="panel"><h2>何を測る</h2><p>' + esc(t.measures) + '</p></section>';
      html += '<section class="panel"><h2>場面ごとの使い方</h2><dl class="scene-use">' + SCENES.filter(function (s) { return t.use[s.id]; }).map(function (s) {
        return '<dt>' + esc(s.name) + '</dt><dd>' + esc(t.use[s.id][0]) + ' ' + basisTag(t.use[s.id][1]) + '</dd>';
      }).join('') + '</dl></section>';
      if (t.cautions.length) {
        html += '<section class="panel"><h2>安全の注意</h2><ul class="tool-cautions">' + t.cautions.map(function (s) {
          return '<li class="caution"><span class="caution-mark" aria-hidden="true">!</span>' + esc(s) + '</li>';
        }).join('') + '</ul></section>';
      }
      (t.tips || []).forEach(function (g) { html += '<section class="panel"><h2>' + esc(g.h) + '</h2><ul class="points">' + g.items.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></section>'; });
      if (t.checks.length) html += '<section class="panel"><h2>確かめるところ</h2><ul class="points">' + t.checks.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul></section>';
      // この機器の管理（使う前の点検・校正）。校正の考え方は共通の項目にまとめる。自分の機器の台帳は SOLVIA
      if (t.precheck && t.precheck.length) {
        html += '<section class="panel"><h2>この機器の管理（使う前の点検・校正）</h2>' +
          '<h3 class="sub-h">使う前の点検 <span class="basis guess">一般のやり方・要確認</span></h3><ul class="points">' + t.precheck.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
          '<p class="muted small">やり方の細かいところは、その機器の取扱説明書で確かめる。使う前の点検は「動くか」を見るもので、ずれの大きさは分からない（それを測るのが校正）。</p>' +
          (window.GK_ORDER && window.GK_ORDER.has(t.id) ? '<a class="btn more-link" href="#learn-order-' + t.id + '">練習：この順番に並べる</a>' : '') +
          '<h3 class="sub-h">校正</h3><ul class="points"><li>校正の周期：空欄（メーカーの推奨・会社の決まりで確かめる。要確認）</li><li>校正の書類は製造番号で機器と結び付く。自分の機器の製造番号・校正日・期限は SOLVIA の測定器台帳で管理する</li></ul>' +
          '<p class="muted small">校正と検査の違い・書類の役目・代替器の考え方は、下の「この道具を使う項目」の「計測器の校正と品質管理（基本）」へ。</p></section>';
      }
      // 手持ちの型番＝この道具につながる機器パック（端末の中だけ。js/packs.js）
      var mine = ctx.packs ? ctx.packs().filter(function (p) { return p.tool === t.id; }) : [];
      html += '<section class="panel"><h2>手持ちの型番</h2>' + (mine.length ? '<div class="item-list">' + mine.map(function (p) {
        return '<a class="item-row" href="#pack-' + esc(p.id) + '"><span class="item-main"><span class="item-name">' + esc(p.name) + '</span><span class="item-sum">機器パック ・ ' + esc([p.maker, '版 ' + (p.packVersion || '—')].filter(Boolean).join(' ・ ')) + '</span></span><span class="chev" aria-hidden="true">›</span></a>';
      }).join('') + '</div>' : '<p class="muted">まだありません。型番ごとの中身（ボタン・表示・手順・安全など）は、設定の「機器パック」から読み込みます。</p>') + '</section>';
      html += '<section class="panel"><h2>この道具を使う項目</h2>' + (items.length ? '<div class="item-list">' + items.map(function (it) {
        return '<a class="item-row" href="#item-' + it.id + '"><span class="item-main"><span class="item-name">' + esc(it.name) + '</span><span class="item-sum">' + esc(it.summary[0] || '') + '</span></span>' + ctx.badge(it) + '</a>';
      }).join('') + '</div>' : '<p class="muted">まだありません。項目の追加は第2段階でできるようになります。</p>') + '</section>';
      html += '<section class="panel"><h2>資料</h2>' + (docs.length ? '<ul class="sources">' + docs.map(function (d) {
        return '<li><a class="source" href="#doc-' + d.id + '"><span class="doc-kind">' + esc(d.kind) + '</span><span class="doc-name">' + esc(d.name) + '</span></a></li>';
      }).join('') + '</ul>' : '<p class="muted">取扱説明書は未登録です（資料の登録は第2段階）。</p>') + '</section>';
      return html;
    }
  };
})();
