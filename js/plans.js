// 計画づくり：場面（竣工・年次・日常・トラブル）の作業の流れと持ち物を、この現場の設備に合わせて組み立てる。
// 流れは一般的な見本（要確認）。現場・会社の決まり（保安規程など）に合わせて、あとで直す。
// needs：その設備があるときだけ出す（site の設備のキー）。tools：使う道具（js/tools.js の id）。items：つながる項目の id。names：つながる項目の名前の頭
(function () {
  // この現場の設備（基本はパネルなしの低圧の蓄電所）
  window.GK_SITE_EQUIP = [
    { id: 'battery', name: '蓄電池', icon: 'battery', def: true },
    { id: 'pcs', name: 'PCS', icon: 'pcs', def: true },
    { id: 'transformer', name: '変圧器', icon: 'hv', def: true },
    { id: 'board', name: '分電盤・漏電ブレーカー', icon: 'board', def: true },
    { id: 'comm', name: '通信機器', icon: 'comm', def: true },
    { id: 'pv', name: '太陽光パネル', icon: 'pv', def: false },
    { id: 'cubicle', name: 'キュービクル（高圧）', icon: 'cubicle', def: false }
  ];
  window.GK_SITE_DEFAULT = function () { var o = {}; window.GK_SITE_EQUIP.forEach(function (e) { o[e.id] = e.def; }); return o; };

  window.GK_PLANS = {
    // 年次（停電）：止める → 切り離す → 鍵と札 → 検電 → 残った電圧 → 機器を外す → 測る → 戻す → 決められた順で入れる
    annual: [
      { id: 'a1', title: '事前の準備と連絡', detail: '日程と停電の範囲を決め、電力会社・遠隔で充電・放電を指示している所（アグリゲーターなど）・関係者に前もって連絡する。竣工・前回の記録を用意する。作業はできるだけ2人で。', caution: '雨の日・設備が濡れているときは絶縁抵抗を測らない（値が狂う）。天気で延期を決める' },
      { id: 'a2', title: '止める前の確認', detail: '運転中に、ランプ・表示・警報・蓄電池とPCSの記録を写真に残す。サーモカメラで充電・放電中の端子の熱を見て、気になる所は放射温度計で記録する。', tools: ['app', 'thermo', 'irthermo'] },
      { id: 'a3', title: 'PCSの運転を止めて待つ', detail: 'PCSの運転を止める。PCSの中には止めたあとも電気が残る部品があるので、決められた時間待つ。', caution: '待つ時間はメーカーの指示に従う', needs: ['pcs'] },
      { id: 'a4', title: '交流側を開く', detail: '交流側の開閉器（ブレーカー）を開く。' },
      { id: 'a5', title: '蓄電池側を切り離す', detail: '蓄電池の遮断器（BCなど）を切り、蓄電池とPCSを切り離す。', caution: '蓄電池（電池そのもの）は切り離しても電気を持っている', needs: ['battery'] },
      { id: 'a6', title: '鍵と札', detail: '切った開閉器に鍵と札を付け、作業中にほかの人が入れないようにする。', tools: ['ppe'] },
      { id: 'a7', title: '検電', detail: '交流側と直流側の両方を検電する。直流側は直流に使える検電器で。使う前に、検電器が正しく反応するか試す。', caution: '交流用だけの検電器では直流を検電できない', tools: ['detector', 'ppe'] },
      { id: 'a8', title: '残った電圧の確認', detail: 'テスターで、直流側・PCSの中に電圧が残っていないことを確かめる。残っていれば待つか、放電する。', tools: ['tester', 'discharge'] },
      { id: 'a9', title: '外観と清掃', detail: '蓄電池の箱のふくらみ・液漏れ・さび、換気口とフィルター、ケーブルの傷を見て、ほこりを取る。', needs: ['battery'] },
      { id: 'a10', title: '測る前に機器を外す', detail: 'PCS・計測器・雷サージ保護素子・通信機器など、高い電圧で壊れる物を回路から外す。外した所を写真と記録に残す。', caution: 'つないだまま測ると壊れることがあり、値も正しく出ない' },
      { id: 'a11', title: '絶縁抵抗測定', detail: '外した回路の電線と大地の間を測る。測る電圧はメーカーの指示に従う。測ったら放電する。', caution: '蓄電池（電池そのもの）にメガをかけるかどうかは、メーカーの方法に従う。電池は電気を出すものなので、交流側の電線と同じ測り方をしない', tools: ['megger', 'discharge'], items: ['insulation-test'] },
      { id: 'a12', title: '変圧器の点検', detail: '絶縁抵抗は3か所（一次側と大地・二次側と大地・一次と二次の間）。うなり音・振動・ほこりも見る。', caution: '電圧は現場の変圧器の銘板で確かめる', needs: ['transformer'], tools: ['megger', 'discharge'] },
      { id: 'a13', title: '接地抵抗測定', detail: '補助の棒を決められた間隔で打ち、測る。竣工・前回の値と比べる。', tools: ['earth'], names: ['接地抵抗測定'] },
      { id: 'a14', title: '漏電ブレーカーの試験', detail: '試験器で、決めた電流・時間で切れるかを確かめる。', needs: ['board'], tools: ['elb'], items: ['elb-trip-test'] },
      { id: 'a15', title: 'パネルとストリング', detail: 'パネルの割れ・汚れ、架台、ストリングの開放電圧。', caution: '昼間はパネルが発電を続け、直流側に電気が残る', needs: ['pv'], tools: ['tester'] },
      { id: 'a16', title: '保護継電器と連動（高圧）', detail: 'OCR・DGRの試験と、遮断器が実際に切れる連動試験。', needs: ['cubicle'], tools: ['relay'], items: ['ocr-relay', 'dgr-relay'] },
      { id: 'a17', title: '端子の締め直し', detail: '止める前の熱の確認で気になった所を中心に、決められた力で締め直す。', tools: ['torque'] },
      { id: 'a18', title: '外した物を戻す', detail: '外した機器・線を、写真と記録のとおりに戻す。放電の線や接地の器具の外し忘れがないか確かめる。' },
      { id: 'a19', title: '決められた順で入れる', detail: '鍵と札を外し、メーカーの指示の順で入れる（例：蓄電池側 → 上流の開閉器 → PCSの直流スイッチ）。', caution: '入れる順番を逆にしない。順番はメーカーの資料で確かめる' },
      { id: 'a20', title: '動作の確認', detail: 'PCSを起動し、充電・放電が正しくできるか、警報が出ていないかを確かめる。', tools: ['app'] },
      { id: 'a21', title: '通信機器の確認', detail: 'ルーター・通信機器の電源とランプ。遠隔監視にデータが届くか。回線が切れたとき、安全な状態に移るか・警報が出るか。', needs: ['comm'], tools: ['lan'] },
      { id: 'a22', title: '記録', detail: '測った値を竣工・前回と比べて記録し、SOLVIAの点検記録に入れる。気になる所は「要対応」に。' }
    ],
    build: [
      { id: 'b1', title: '図面と書類の確認', detail: '単線結線図・機器の仕様書・試験成績書と、現場の機器が合っているか。' },
      { id: 'b2', title: '据え付けと外観', detail: '固定・離隔・標識・柵と鍵・消火器、ケーブルの傷。' },
      { id: 'b3', title: '端子の締め付け', detail: '決められた力（トルク）で締まっているかを確かめ、締めた印を付ける。', tools: ['torque'] },
      { id: 'b4', title: '絶縁抵抗測定', detail: '交流側・直流側。機器を外してから測る。測る電圧はメーカーの指示に従い、測ったら放電する。最初の値として残す。', caution: '蓄電池（電池そのもの）にメガをかけるかどうかは、メーカーの方法に従う', tools: ['megger', 'discharge'], items: ['insulation-test'] },
      { id: 'b5', title: '接地抵抗測定', detail: '決められた値以下かを測る。最初の値として残す。', tools: ['earth'], names: ['接地抵抗測定'] },
      { id: 'b6', title: '極性と相の順番', detail: '＋と－、三相の順番が正しいかを確かめる。', tools: ['tester', 'phase'] },
      { id: 'b7', title: '漏電ブレーカーの試験', detail: '決めた電流・時間で切れるかを確かめる。', needs: ['board'], tools: ['elb'], items: ['elb-trip-test'] },
      { id: 'b8', title: 'PCSの設定', detail: '保護機能・出力の制限の設定が、決められた値になっているか。', needs: ['pcs'], tools: ['app'] },
      { id: 'b9', title: '通信と遠隔の確認', detail: '遠隔監視にデータが届くか。遠隔からの指示で動くか。', needs: ['comm'], tools: ['lan', 'app'] },
      { id: 'b10', title: '保護継電器と耐圧（高圧）', detail: 'OCR・DGRの試験と連動。高圧の耐圧試験。', needs: ['cubicle'], tools: ['relay'], items: ['ocr-relay', 'dgr-relay'] },
      { id: 'b11', title: '運転開始と充放電の確認', detail: '充電・放電が正しくできるか。運転中の端子の熱も見る。', tools: ['app', 'thermo'] },
      { id: 'b12', title: '最初の値を記録', detail: 'すべての測定値を「最初の値（基準）」として残す。年次はこの値と比べる。' }
    ],
    daily: [
      { id: 'd1', title: '遠隔で確認', detail: '警報、充電・放電の量、通信が途切れていないか。', tools: ['app'] },
      { id: 'd2', title: '敷地のまわり', detail: '柵・門・鍵・標識、草、動物の跡、ケーブルの盗難やいたずらの跡。' },
      { id: 'd3', title: '蓄電池・PCSの外観', detail: '異音・異臭・ふくらみ・液漏れ。サーモカメラで熱を持った所を探し、決めた所は放射温度計で測って記録。', needs: ['battery'], tools: ['thermo', 'irthermo'] },
      { id: 'd4', title: '換気とフィルター', detail: '換気口・フィルターのつまり、箱の中の温度。', needs: ['battery'] },
      { id: 'd5', title: '漏れ電流の測定', detail: '停電せずに、クランプで漏れ電流を測る。', caution: '充電部に近づくので、絶縁手袋を必ず着ける', needs: ['board'], tools: ['clamp', 'ppe'] },
      { id: 'd6', title: '通信機器のランプ', detail: 'ルーター・通信機器のランプが正常か。', needs: ['comm'] },
      { id: 'd7', title: 'パネルと架台', detail: 'パネルの割れ・汚れ、架台のさび・ゆるみ。', needs: ['pv'] },
      { id: 'd8', title: '記録', detail: '見たことをSOLVIAの点検記録に入れる。気になる所は「要対応」に。' }
    ],
    trouble: [
      { id: 't0', title: '触る前の記録と体制', detail: '触る前に、ランプと表示を写真に撮る。できるだけ2人で対応する。', caution: '再起動やリセットを何度も繰り返さない' },
      { id: 't1', title: '遠隔で状況をつかむ', detail: '警報の内容と時刻、ほかの発電所・ほかのPCSも止まっていないか（雷・停電・回線なら広い範囲）。', tools: ['app'] },
      { id: 't2', title: '外から確認', detail: '盤や箱を開ける前に、異音・異臭・焦げ跡がないかを見る。' },
      { id: 't3', title: '検電と保護具', detail: '触る前に検電する。直流側は直流に使える検電器で。', tools: ['detector', 'ppe'] },
      { id: 't4', title: '原因を分ける', detail: '電圧（テスター）、漏れ電流（クランプ）、熱（サーモカメラ・放射温度計）で、どこがおかしいかを分ける。', tools: ['tester', 'clamp', 'thermo', 'irthermo'] },
      { id: 't5', title: '通信が止まったとき', detail: 'まずブレーカー（夏に多い）、次に通信機器の再起動、LANケーブル。', needs: ['comm'], tools: ['lan'] },
      { id: 't6', title: '再起動は1回まで', detail: '戻らない・すぐ再発するなら、ログを取ってメーカーへ。', needs: ['pcs'], items: ['pcs-stop'] },
      { id: 't7', title: '記録', detail: '症状・原因・やったこと・結果（戻った日時）の4つを書く。' }
    ]
  };

  // 箱庭に出す道具の順番（場面ごと）。計画に出てくる道具のうち、この順で上から3つを置く
  window.GK_PLAN_PROPS = {
    annual: ['megger', 'elb', 'earth', 'relay', 'detector', 'thermo'],
    build: ['megger', 'earth', 'phase', 'relay', 'elb', 'torque'],
    daily: ['thermo', 'clamp', 'app'],
    trouble: ['tester', 'clamp', 'detector', 'thermo']
  };

  // 竣工・前回と「比べる値」の見本。技術蔵は何を比べるかだけを持ち、値そのものは SOLVIA の点検記録で見る
  var COMPARE_BY_TOOL = {
    megger: { name: '絶縁抵抗', where: '回路ごと（交流側・直流側など）', unit: 'MΩ' },
    earth: { name: '接地抵抗', where: '接地極ごと', unit: 'Ω' },
    elb: { name: '漏電ブレーカーの動作電流・動作時間', where: 'ブレーカーごと', unit: 'mA・s' },
    clamp: { name: '漏れ電流', where: '回路ごと', unit: 'mA' },
    irthermo: { name: '端子の温度', where: '決めた所', unit: '℃' },
    relay: { name: 'OCR・DGR の動作値・動作時間', where: '継電器ごと', unit: '' }
  };
  var COMPARE_BY_STEP = { a12: { name: '変圧器の絶縁抵抗', where: '3か所（一次と大地・二次と大地・一次と二次）', unit: 'MΩ' } };
  // 天気の条件の見本（要確認）
  var WEATHER = {
    annual: '雨の日・設備が濡れているときは、絶縁抵抗を測らない（値が狂う）。延期するかの決め方は要確認',
    build: '雨の日・設備が濡れているときは、絶縁抵抗を測らない（値が狂う）。延期するかの決め方は要確認',
    daily: '雷が鳴っているときは外の見回りをしない（要確認）',
    trouble: ''
  };
  // 保存する計画に足す欄：見積もり・天気の条件・比べる値
  window.GK_PLAN_EXTRAS = function (scene, steps) {
    var cmp = [], seen = {};
    if (scene !== 'trouble') steps.forEach(function (s) {
      var list = (COMPARE_BY_STEP[s.id] ? [COMPARE_BY_STEP[s.id]] : []).concat((s.tools || []).map(function (t) { return COMPARE_BY_TOOL[t]; }));
      list.forEach(function (c) { if (c && !seen[c.name]) { seen[c.name] = 1; cmp.push({ name: c.name, where: c.where, unit: c.unit }); } });
    });
    return { est: { time: '', people: '', outage: '' }, weather: WEATHER[scene] || '', compare: cmp };
  };

  // この現場の設備で、計画を組み立てる
  window.GK_PLAN_BUILD = function (scene, site) {
    var steps = (window.GK_PLANS[scene] || []).filter(function (s) { return !(s.needs || []).some(function (n) { return !site[n]; }); });
    var tools = [];
    steps.forEach(function (s) { (s.tools || []).forEach(function (t) { if (tools.indexOf(t) < 0) tools.push(t); }); });
    return { steps: steps, tools: tools };
  };
})();
