// 見本データ。中身は仮の文章（要確認）。本人があとで書き換える。
// メーカー名・型番・現場名・社内資料は書かない（一般的な内容だけ。例：「PCS」）。
// ■ id は一度決めたら変えない（各ページのアドレス #item-<id> になり、あとで SOLVIA から開くため）。
// ■ 見本の中身を直したら seedVersion を上げる。端末に保存された見本のうち、本人が書き直していない物だけ入れ替わる（store.js）。
// 日常の設備の分け方は SOLVIA の点検設備5つ（パネル類・PCS・蓄電池・分電盤・通信）と同じ。key も合わせる。
window.GK_SEED = function () {
  var today = '2026-11-15';
  var d = {
    format: 'gijutsugura',
    version: 12,      // データの形の版（store.js の SCHEMA と同じ）
    seedVersion: 13,  // 見本の中身の版
    savedAt: null,
    removedSamples: [],
    site: window.GK_SITE_DEFAULT(), // この現場の設備（基本はパネルなしの低圧の蓄電所。js/plans.js）
    plans: [],                      // 保存した計画
    trash: [],                      // ごみ箱（30日で消える）
    recent: [],                     // 最近見た（項目・資料。8件まで）
    stars: [],                      // ★（よく使う）
    contacts: [],                   // 連絡先（本人が入れる。見本には入れない）
    learn: { answers: [] },         // 保安の練習の記録（答え合わせの結果）
    packs: [],                      // 機器パック（型番ごとの中身。本人が読み込む。見本には入れない）
    packNotes: {},                  // 機器パックへの本人の確認状態・当社運用
    shelves: [
      { id: 'daily', name: '日常', role: 'メイン', note: '自社の低圧の蓄電所（パネルなし・キュービクルなし）', order: 1 },
      { id: 'general', name: '一般', role: '参考', note: 'キュービクルのある高圧の現場', order: 2 }
    ],
    // group: trouble＝設備別のトラブル / test＝試験方法
    fields: [
      { id: 'proc', shelf: 'daily', group: 'proc', name: '操作・手順', icon: 'toolbox', order: 0 },
      { id: 'meter-qa', shelf: 'daily', group: 'proc', name: '計測器の管理', icon: 'meter', order: 1 },
      { id: 'pv', shelf: 'daily', group: 'trouble', name: 'パネル類', icon: 'pv', order: 1 },
      { id: 'pcs', shelf: 'daily', group: 'trouble', name: 'PCS', icon: 'pcs', order: 2 },
      { id: 'battery', shelf: 'daily', group: 'trouble', name: '蓄電池', icon: 'battery', order: 3 },
      { id: 'board', shelf: 'daily', group: 'trouble', name: '分電盤', icon: 'board', order: 4 },
      { id: 'comm', shelf: 'daily', group: 'trouble', name: '通信', icon: 'comm', order: 5 },
      { id: 'test', shelf: 'daily', group: 'test', name: '試験方法', icon: 'meter', order: 6 },
      { id: 'cubicle', shelf: 'general', group: 'trouble', name: 'キュービクル', icon: 'cubicle', order: 1 },
      { id: 'switchgear', shelf: 'general', group: 'trouble', name: '開閉器', icon: 'switch', order: 2 },
      { id: 'relay', shelf: 'general', group: 'trouble', name: '保護継電器', icon: 'relay', order: 3 },
      { id: 'hv-test', shelf: 'general', group: 'test', name: '高圧の試験', icon: 'hv', order: 4 }
    ],
    // values の欄：kind＝種類（法令／国の解釈／電力会社・広域機関の決まり／メーカー／社内ルール／社内の記録）、
    // article＝条の番号、checkedOn＝本人が条文や資料で確かめた日（null＝要確認）
    items: [
      {
        id: 'pcs-stop',
        field: 'pcs',
        amida: 'pcs-stop-first',
        name: 'PCSの停止',
        aliases: ['パワコン', 'PCS', 'インバーター', 'パワコン停止', 'エラー表示'],
        sample: true,
        tools: ['tester'],
        safety: [
          '開閉器を切っても、蓄電池側・PCSの中には電気が残る（パネルがある現場では、昼間はパネル側にも残る）',
          '充電部の近くでは絶縁手袋を着ける',
          'リセットや入り切りを何度も繰り返さない'
        ],
        toolList: [
          { name: 'テスター', use: '受電点の電圧を確かめる', scene: '異常', basis: '推測' },
          { name: 'スマホ・PC', use: '警報の内容と止まった時刻の記録を見る', scene: '異常', basis: '推測' }
        ],
        checks: ['エラー番号と発生時刻', '電力会社側の電圧（停電・電圧の異常がないか）', '同じ時刻に、ほかの発電所も止まっていないか'],
        summary: [
          'まず表示されたエラー番号と時刻を記録する。',
          '電力会社側（停電・電圧）か、設備側（絶縁・温度・故障）かを切り分ける。',
          '自動で再開しないときは、リセットや入り切りを何度も繰り返さない。原因を見てから、手順どおりに再起動する。'
        ],
        steps: [
          { id: 's1', text: '遠隔監視でエラー内容・発生時刻・他の発電所の様子を確かめ、記録する。', caution: '', photo: null },
          { id: 's2', text: '現地でPCSの表示部のエラー番号を写真に残す。', caution: '扉を開ける前に、異音・異臭・焦げ跡がないか外から確かめる。', photo: null },
          { id: 's3', text: '受電点で電力会社側の電圧を測り、停電や電圧の異常がないか確かめる。', caution: '充電部の近くでは絶縁手袋を着ける。', photo: null },
          { id: 's4', text: 'PCSの運転スイッチを停止にし、直流側・交流側の開閉器を開く。', caution: '開閉器を切っても、蓄電池側とPCSの中には電気が残る（パネルがある現場では昼間はパネル側も）。「切った＝安全」ではない。止めてからの待ち時間はメーカーの指示に従う。', photo: null },
          { id: 's5', text: '原因（エラー内容・電圧・絶縁）を確かめてから、取扱説明書の手順で再起動し、運転に戻ったことを確かめる。', caution: 'リセットや入り切りを何度も繰り返さない。同じエラーがまた出たら、止めて原因を調べる。', photo: null },
          { id: 's6', text: '戻らない・同じエラーが続くときは、メーカーに連絡する（エラー番号と写真を伝える）。', caution: '', photo: null }
        ],
        values: [
          { name: '電力会社側の電圧（100V側）', value: '101±6', unit: 'V', kind: '法令', article: '第38条', source: '電気事業法施行規則', checkedOn: null },
          { name: '電力会社側の電圧（200V側）', value: '202±20', unit: 'V', kind: '法令', article: '第38条', source: '電気事業法施行規則', checkedOn: null }
        ],
        valuesNote: '',
        ai: [],
        cases: [
          {
            what: '晴れた日の昼に、PCSが電圧上昇のエラーで止まったり動いたりを繰り返した。',
            cause: '近くに発電所が増え、昼に電力会社側の電圧が上がりやすくなった。（見本）',
            action: '電力会社に相談し、PCSの電圧上昇を抑える設定を見直した。（見本）',
            url: '',
            checkedOn: today
          }
        ],
        sources: [{ doc: 'doc-pcs-manual', pages: '45〜48' }],
        memo: 'ここに自由にメモを書けるようになります（第2段階）。',
        status: 'needs-check',
        updated: today
      },
      {
        id: 'insulation-test',
        field: 'test',
        name: '絶縁抵抗測定（メガ）',
        aliases: ['メガ', 'メガー', '絶縁測定', '絶縁抵抗計', '絶縁抵抗'],
        sample: true,
        motion: 'insulation', // 動きで見る（js/motion-insulation.js）
        tools: ['megger', 'detector'], // 使う道具（js/tools.js）
        safety: [
          '停電・検電してから測る。開閉器を切っても、蓄電池側とPCSの中には電気が残る',
          '蓄電池（電池そのもの）にメガをかけるかどうかは、メーカーの方法に従う。交流側の電線と同じ測り方をしない',
          '雨の日・濡れているときは測らない（値が狂う）',
          'PCS・計測器・雷サージ保護素子を回路から外してから測る',
          '直流750Vを超える所は法令で高圧の扱い。低圧の器具・保護具で足りるかは設計・メーカーに確認（要確認）'
        ],
        toolList: [
          { name: '絶縁抵抗計（メガ）', use: '電線と大地の間の絶縁を測る', scene: '日常', basis: '資料' },
          { name: '検電器（直流にも使える型）', use: '測る前に、電気が来ていないことを確かめる', scene: '日常', basis: '資料' }
        ],
        checks: ['前回の値と比べて、大きく下がっていないか', '外した機器（PCS・計測器・雷サージ保護素子）を元に戻したか'],
        summary: [
          '電線と大地の間に電気が漏れていないかを、絶縁抵抗計で測る。',
          '測る前に停電・検電し、PCS・計測器・雷サージ保護素子を回路から外す。',
          '開閉器を切っても、蓄電池側とPCSの中には電気が残る。測ったら放電してから元に戻す。'
        ],
        steps: [
          { id: 's1', text: '停電する範囲を確かめ、関係者に連絡する。', caution: '', photo: null },
          { id: 's2', text: 'PCSを止め、開閉器を開く。', caution: '蓄電池は切り離したあとも電気が残り、PCSの中にも残る（パネルがある現場では昼間はパネル側も）。開閉器を切っただけで安全と考えない。', photo: null },
          { id: 's3', text: '直流にも使える検電器で、測る回路に電気が来ていないことを確かめる。', caution: '交流用だけの検電器では、直流を検電できない。使う前に、正しく反応するかを試す。', photo: null },
          { id: 's4', text: 'PCS・計測器・雷サージ保護素子・通信機器など、高い電圧で壊れる物を回路から外す。', caution: 'つないだまま測ると壊れることがあり、測った値も正しく出ない。', photo: null },
          { id: 's5', text: '絶縁抵抗計を点検する（電池・0の確認）。測る電圧は、メーカーの指示に従って選ぶ。', caution: '直流側は電圧が高い。測る電圧を自分で決めつけない。', photo: null },
          { id: 's6', text: '測る電線と大地（接地端子）の間を測り、値を記録する。', caution: '', photo: null },
          { id: 's7', text: '測り終えたら、測った電線を放電する。', caution: '放電しないと、触れたときに感電することがある。', photo: null },
          { id: 's8', text: '外した物を元に戻し、開閉器を入れて運転に戻す。', caution: '', photo: null }
        ],
        values: [
          { name: '300V以下（対地電圧150V以下）', value: '0.1以上', unit: 'MΩ', kind: '法令', article: '第58条', source: '電気設備技術基準', checkedOn: null },
          { name: '300V以下（上記以外）', value: '0.2以上', unit: 'MΩ', kind: '法令', article: '第58条', source: '電気設備技術基準', checkedOn: null },
          { name: '300Vを超えるもの', value: '0.4以上', unit: 'MΩ', kind: '法令', article: '第58条', source: '電気設備技術基準', checkedOn: null },
          { name: '測る電圧', value: 'メーカーの指示に従う', unit: '', kind: 'メーカー', article: '', source: '絶縁抵抗計・PCSの取扱説明書', checkedOn: null }
        ],
        valuesNote: '第58条は低圧の電路の値。直流750Vを超える所は法令で高圧の扱いになり、この表は当てはまらない（要確認）。',
        ai: [],
        cases: [
          {
            what: '雨の翌日、ストリングの絶縁抵抗が前回より大きく下がっていた。',
            cause: '接続箱のパッキンが傷み、中に水が入っていた。（見本）',
            action: 'パッキンを交換し、乾かしてから測り直した。（見本）',
            url: '',
            checkedOn: today
          }
        ],
        sources: [{ doc: 'doc-megger-manual', pages: '10〜14' }],
        memo: 'ここに自由にメモを書けるようになります（第2段階）。',
        status: 'needs-check',
        updated: today
      }
    ],
    // 資料の見本（名前だけ）。ファイル本体は「資料」のページで、この端末の中に置く（js/files.js）。
    // equip＝どの設備の資料か（分野のid）、category＝資料の種類（spec 仕様・設備情報 / manual 取扱説明書 / drawing 図面・結線図 / setting 通信設定 / protection 保護装置）、tool＝どの道具の資料か
    docs: [
      { id: 'doc-pcs-manual', name: 'PCS取扱説明書（見本）', kind: 'PDF', equip: 'pcs', category: 'manual', file: null, added: today },
      { id: 'doc-megger-manual', name: '絶縁抵抗計の取扱説明書（見本）', kind: 'PDF', equip: 'test', category: 'manual', tool: 'megger', file: null, added: today }
    ]
  };
  // 一般（高圧）→ 保護継電器：OCR・DGR（「動きで見る」は js/fig-relay.js）。判定の基準は空欄・要確認のまま
  d.items.push({"id": "ocr-relay", "field": "relay", "name": "OCR（過電流継電器）", "aliases": ["過電流継電器", "OCR", "51", "過電流", "限時", "瞬時"], "sample": true, "testItem": true, "tools": [], "safety": ["CTの二次側を開けたままにしない（高い電圧が出て焼ける）。外す前に必ず短絡", "連動試験では本当にVCBが切れる。停電の範囲を関係者と確かめてから", "試験のあとは、短絡を外し忘れていないか・整定値を変えたままにしていないかを確かめる", "高圧の盤の中は、停電・検電・接地を確かめるまで手を入れない"], "toolList": [{"name": "継電器試験器", "use": "試験用の電流を流し、動作までの時間を測る", "scene": "日常", "basis": "推測"}], "checks": ["整定値（タップ・レバー・瞬時）が試験の前と同じに戻っているか", "CT二次の短絡を外したか", "判定の基準を JIS C 4602・メーカーの特性表・前回の試験記録で確かめて、大事な数値に入れる（要確認）"], "summary": ["電気が流れすぎたときに、遮断器（VCB）を切る装置。CTで小さくした電流を見張る", "多く流れるほど早く切る（限時）。とても大きいとすぐ切る（瞬時）", "年次点検で、最小動作電流・限時・瞬時・連動を試験する。CTの二次側は開けない"], "steps": [{"id": "s1", "text": "事前の準備：停電の日時と範囲を電力会社・関係者と決める。前回の試験記録と整定値（タップ・レバー）を用意する。試験器の点検。", "caption": "", "caution": "停電範囲の確認が一番大事", "photo": null}, {"id": "s2", "text": "停電と安全の確保：VCB・PASを切り、検電して、接地器具をかける。作業の範囲に札をかける。", "caption": "", "caution": "", "photo": null}, {"id": "s3", "text": "整定値の記録：試験の前に、今の整定値（タップ・レバー・瞬時）を写真と記録に残す。", "caption": "", "caution": "試験後に元に戻すため", "photo": null}, {"id": "s4", "text": "CT二次の短絡と結線：試験端子でCT側を短絡し、試験器の電流とタイマーをつなぐ（「動きで見る」の「試験の結線」）。", "caption": "", "caution": "CTの二次側を開けない", "photo": null}, {"id": "s5", "text": "最小動作電流の試験：電流を少しずつ上げ、OCRが動き始める電流を測る。整定値と比べる。", "caption": "", "caution": "判定の範囲は特性表で確認", "photo": null}, {"id": "s6", "text": "限時の試験：整定値の何倍かの電流（前回記録・特性表で決めた倍率）を流し、切るまでの時間を測る。特性表と比べる。", "caption": "", "caution": "倍率と判定は前回記録・特性表に合わせる", "photo": null}, {"id": "s7", "text": "瞬時の試験：瞬時の整定値付近の電流を流し、すぐに切ることを確かめる。", "caption": "", "caution": "大きな電流を流すので時間を短く", "photo": null}, {"id": "s8", "text": "連動試験：OCRの接点で実際にVCBが切れることを確かめる。", "caption": "", "caution": "本当に切れる。範囲を再確認", "photo": null}, {"id": "s9", "text": "元に戻す：短絡を外し、結線を元に戻す。整定値が試験前と同じかを確かめる。", "caption": "", "caution": "外し忘れ・戻し忘れが一番多い", "photo": null}, {"id": "s10", "text": "復電と記録：接地器具を外し、関係者に連絡して復電。結果をSOLVIAの点検記録に入れる。", "caption": "", "caution": "", "photo": null}], "values": [{"name": "最小動作電流の判定の範囲", "value": "（空欄）", "unit": "", "kind": "", "article": "", "source": "JIS C 4602・メーカーの特性表・前回の試験記録", "checkedOn": null}, {"name": "限時特性（動作時間）の判定の範囲", "value": "（空欄）", "unit": "", "kind": "", "article": "", "source": "JIS C 4602・メーカーの特性表・前回の試験記録", "checkedOn": null}, {"name": "瞬時の判定の範囲", "value": "（空欄）", "unit": "", "kind": "", "article": "", "source": "JIS C 4602・メーカーの特性表・前回の試験記録", "checkedOn": null}], "valuesNote": "判定の基準は、確かめるまで空欄のまま（要確認）。「動きで見る」の時間・倍率は見本の値で、基準ではない。", "ai": [], "cases": [], "sources": [], "memo": "", "status": "needs-check", "updated": "2026-11-29"});
  d.items.push({"id": "dgr-relay", "field": "relay", "name": "DGR（地絡方向継電器）", "aliases": ["地絡方向継電器", "DGR", "67G", "地絡", "ZCT", "ZPD", "零相"], "sample": true, "testItem": true, "tools": [], "safety": ["ZPDは高圧につながる部品。停電・検電・接地を確かめるまで触らない", "結線のプラス・マイナス（極性）を逆にすると、向きの判定が逆になる。試験のあとも極性をそのまま戻す", "連動試験では本当にPASやVCBが切れる。停電の範囲を関係者と確かめてから", "試験後は、切り離した線を戻し忘れていないか・整定値を変えたままにしていないかを確かめる"], "toolList": [{"name": "継電器試験器（位相を変えられる型）", "use": "IoとVoを作ってDGRに入れ、動作の値・範囲・時間を測る", "scene": "日常", "basis": "推測"}], "checks": ["ZPDの線と極性が試験の前と同じに戻っているか", "整定値（Io・Vo・時間）が試験の前と同じか", "判定の基準を JIS C 4609・メーカーの特性表・前回の試験記録で確かめて、大事な数値に入れる（要確認）"], "summary": ["地絡が「自分の構内」か「よそ」かを、零相電流（Io）の向きで見分け、構内のときだけ切る装置", "ZCTでIo、ZPDで零相電圧（Vo）をとらえ、Voを基準にIoの向き（位相）を見る", "年次点検で、動作電流・動作電圧・位相特性・動作時間・連動を試験する。極性を逆にしない"], "steps": [{"id": "s1", "text": "事前の準備：停電の日時と範囲を電力会社・関係者と決める。前回の試験記録と整定値（Io・Vo・時間）を用意する。位相を変えられる試験器を用意し点検する。", "caption": "", "caution": "停電範囲の確認が一番大事", "photo": null}, {"id": "s2", "text": "停電と安全の確保：PAS・VCBを切り、検電して、接地器具をかける。作業の範囲に札をかける。", "caption": "", "caution": "", "photo": null}, {"id": "s3", "text": "整定値と結線の記録：試験の前に、今の整定値と、切り離す線の位置・極性を写真と記録に残す。", "caption": "", "caution": "元に戻すため", "photo": null}, {"id": "s4", "text": "試験の結線：ZPDからの線を切り離し、試験器のIo・Vo・タイマーをつなぐ（「動きで見る」の「試験の結線」）。", "caption": "", "caution": "極性を逆にしない", "photo": null}, {"id": "s5", "text": "動作電流の試験：Voを十分にかけた状態で、Ioを少しずつ上げ、動作し始める電流を測る。整定値と比べる。", "caption": "", "caution": "判定の範囲は特性表で確認", "photo": null}, {"id": "s6", "text": "動作電圧の試験：Ioを十分に流した状態で、Voを少しずつ上げ、動作し始める電圧を測る。整定値と比べる。", "caption": "", "caution": "判定の範囲は特性表で確認", "photo": null}, {"id": "s7", "text": "位相特性の試験：Ioの位相を回して、どこからどこまでで動作するか（動作する範囲）を測る。特性表と比べる。", "caption": "", "caution": "向きを逆に読まない", "photo": null}, {"id": "s8", "text": "動作時間の試験：決めた大きさのIo・Voで、切るまでの時間を測る。", "caption": "", "caution": "倍率と判定は前回記録・特性表に合わせる", "photo": null}, {"id": "s9", "text": "連動試験：DGRの接点で実際にPAS（またはVCB）が切れることを確かめる。", "caption": "", "caution": "本当に切れる。範囲を再確認", "photo": null}, {"id": "s10", "text": "元に戻す：試験器を外し、ZPDの線を元どおり（極性も）に戻す。整定値が試験前と同じかを確かめる。", "caption": "", "caution": "戻し忘れが一番多い", "photo": null}, {"id": "s11", "text": "復電と記録：接地器具を外し、関係者に連絡して復電。結果をSOLVIAの点検記録に入れる。", "caption": "", "caution": "", "photo": null}], "values": [{"name": "動作電流の判定の範囲", "value": "（空欄）", "unit": "", "kind": "", "article": "", "source": "JIS C 4609・メーカーの特性表・前回の試験記録", "checkedOn": null}, {"name": "動作電圧の判定の範囲", "value": "（空欄）", "unit": "", "kind": "", "article": "", "source": "JIS C 4609・メーカーの特性表・前回の試験記録", "checkedOn": null}, {"name": "位相特性（動作する範囲の角度）", "value": "（空欄）", "unit": "", "kind": "", "article": "", "source": "JIS C 4609・メーカーの特性表・前回の試験記録", "checkedOn": null}, {"name": "動作時間の判定の範囲", "value": "（空欄）", "unit": "", "kind": "", "article": "", "source": "JIS C 4609・メーカーの特性表・前回の試験記録", "checkedOn": null}], "valuesNote": "判定の基準は、確かめるまで空欄のまま（要確認）。「動きで見る」の角度・時間は見本の値で、基準ではない。", "ai": [], "cases": [], "sources": [], "memo": "", "status": "needs-check", "updated": "2026-11-29"});
  // 操作・手順（下書き）。説明書の要点＋一般的なやり方。現場のやり方・連絡先・数値は要確認のまま
  // メーカー名・アプリの名前・ログイン情報は書かない
  function st(list) { return list.map(function (x, i) { return { id: 's' + (i + 1), text: x[0], caution: x[1] || '', caption: '', photo: null }; }); }
  d.items.push({
    id: 'pre-work-check', field: 'proc', name: '点検前の準備と安全確認', aliases: ['事前準備', '作業前', '連絡', '安全確認', 'KY'],
    sample: true, tools: ['detector', 'tester', 'ppe', 'thermo'],
    draftNote: '下書き：一般的なやり方をもとにした案です。連絡先・連絡の方法・何日前に伝えるかは、会社のやり方で確かめてから書き直してください（要確認）。',
    pre: [
      '作業の日時・内容・PCSを止めるかどうかを決めてある',
      '遠隔で運転している会社（アグリゲーター）と社内に、作業を伝えて了解をもらう（誰に・どの方法で：要確認）',
      '一人で作業してよいか、会社の決まりを確かめる（要確認）',
      '雨・雷・強い風の予報なら、日を変えるか相談する'
    ],
    summary: [
      '行く前に「連絡・前回の記録・道具」の3つをそろえる',
      '着いたらすぐ触らない。外から見て、においや音、作業前の状態を写真に残す',
      'PCSを止める作業があるときは「PCSの停止と起動（点検の操作）」の手順へ'
    ],
    safety: [
      '設備の中は、表示が止まっていても電気が残っていることがある。触る前に無電圧を確かめる',
      'テスター（検電器）は、使う前に動くかを確かめる',
      'こげたにおい・煙・異音があるときは、近づかずに連絡する'
    ],
    toolList: [
      { name: '鍵', use: '門・箱を開ける', scene: '日常', basis: '推測' }
    ],
    steps: st([
      ['予定を決める：作業の日時・内容・止める範囲（PCSを止めるか）を決める。', ''],
      ['連絡して了解をもらう：遠隔で運転している会社と社内に、日時と内容を伝える。', '連絡先・方法・何日前か：要確認'],
      ['前回の記録を見る：SOLVIAの前回の点検記録と、残っている不具合を確かめる。', ''],
      ['道具の点検：テスター、絶縁手袋、サーモカメラ、スマホ、鍵。テスターは動くかを確かめる。', '絶縁手袋は穴・ひび割れがないか見る'],
      ['服装と保護具：長袖・安全靴・ヘルメットなど、会社の決まりに合わせる。', '決まり：要確認'],
      ['現地に着いたら、外から見る：門・フェンス・まわりに異常がないか。においや音、煙はないか。', 'おかしいときは入らずに連絡'],
      ['作業前の状態を残す：PCSの表示ランプ、アプリの運転状態・出力・警報を写真に撮る。', 'あとで「いつから」を比べるため'],
      ['作業を始める連絡：決めた相手に、始めることを伝える。', '要確認']
    ]),
    checks: ['遠隔で運転している会社と社内に連絡し、了解をもらったか', '作業前の状態を写真に残したか', '道具を点検したか（テスター・絶縁手袋）'],
    values: [], valuesNote: '', ai: [], cases: [],
    sources: [], memo: '', status: 'needs-check', updated: '2026-12-06'
  });
  d.items.push({
    id: 'pcs-start-stop', field: 'proc', name: 'PCSの停止と起動（点検の操作）', aliases: ['PCS停止', 'PCS起動', '電源オフ', '電源オン', '電源投入', 'メンテナンス'],
    sample: true, tools: ['app', 'detector', 'tester', 'ppe'],
    draftNote: '下書き：説明書の要点と一般的なやり方からの案です。止める前の連絡・電気を切る順番・待つ時間は、説明書と会社のやり方で確かめてください（要確認）。',
    pre: [
      '点検のために止める手順。故障で止まっているときは、この手順ではなく「PCSの停止」（トラブル）を見る',
      '遠隔で運転している会社と社内に、止める時刻と理由を伝えて了解をもらう（要確認）',
      'アプリで操作するときのログイン情報は、会社の管理に従う（このアプリや写真に書かない）'
    ],
    summary: [
      '止めるのも動かすのも、まず連絡。勝手に止めない',
      'アプリの「止まった」表示や「出力 0 kW」は、電気が来ていないという意味ではない',
      '電気を入れる順番は「PCSの交流ブレーカー → 電池のDCスイッチ」（説明書）。切る順番は説明書に書いていないので要確認'
    ],
    safety: [
      '止めても、電池側とPCSの中には電気が残る。触る前に無電圧を確かめる',
      '故障の表示を消す操作（故障クリア）をくり返さない。原因が分かってから',
      'スイッチ・ブレーカーの操作は絶縁手袋を着けて行う'
    ],
    toolList: [],
    steps: st([
      ['連絡：遠隔で運転している会社と社内に、止める時刻と理由を伝えて了解をもらう。', '連絡先・方法：要確認'],
      ['止める前の記録：出力・電池の残量・警報・PCSの表示ランプを写真に撮る。', ''],
      ['アプリでPCSにつなぐ：スマホのアプリで、PCSに現地でつなぐ（ローカル接続）。', 'ログイン情報はメモしない'],
      ['止める：全部まとめて止めるときは「システム」→「…」→「メンテナンス」→「電源オフ」。1台だけなら「デバイス」→「メンテナンス」→「電源オフ」。', '画面の名前はアプリの版で変わることがある'],
      ['止まったことを確かめる：アプリの表示・出力 0 kW・PCSのランプを見る。', '止まった表示は「電気が来ていない」ではない'],
      ['（作業で必要なときだけ）電気を切る：電池のDCスイッチと、PCSの交流ブレーカーを切る。', '切る順番は説明書にない。入れる順の逆（DCスイッチ → 交流ブレーカー）と考えられるが推測。要確認'],
      ['触る前に無電圧を確かめる：テスターで、触る場所に電気が来ていないことを確かめる。', '待つ時間：要確認'],
      ['動かす前の確認：外したもの・道具を戻した。ふたを閉めた。ケーブルのゆるみ・アース・通信線を見る。', '説明書の点検表の要点'],
      ['電気を入れる（切っていたとき）：①PCSの交流ブレーカーを入れる → ②電池のコントローラーのDCスイッチを入れる。', 'DCスイッチのレバーは下向きが「切」、横向きが「入」（説明書）'],
      ['動かす：アプリで「電源オン」を押す。', ''],
      ['動いたことを確かめる：PCSのランプ・アプリの状態・警報がないかを見る。', '出力は遠隔の指令しだいで、すぐには出ないこともある（要確認）'],
      ['終わりの連絡と記録：遠隔で運転している会社と社内に再開を伝える。SOLVIAの点検記録に残す。', '']
    ]),
    checks: ['止める前と再開のときに、連絡したか', '外したもの・道具を戻したか', '再開後に警報が出ていないか', '止めた時刻・動かした時刻を記録したか'],
    values: [
      { name: '電気を切ってから、中の電気が抜けるまで待つ時間', value: '（空欄）', unit: '', kind: '', article: '', source: '説明書で確かめる', checkedOn: null },
      { name: '止める連絡を何日前（何時間前）にするか', value: '（空欄）', unit: '', kind: '', article: '', source: '会社のやり方・遠隔で運転している会社との決まり', checkedOn: null }
    ],
    valuesNote: '確かめるまで空欄のまま（要確認）。',
    ai: [], cases: [],
    sources: [{ doc: 'doc-pcs-manual', pages: '電源を入れる順番・起動と停止・点検表の章（ページは手元の版で確かめる）' }],
    memo: '', status: 'needs-check', updated: '2026-12-06'
  });
  // 計測器の校正と品質管理（2026-12-09 に受け取った技術情報から）。
  // topics の status：確定＝公式の原文で確かめた / 一般＝一般的な考え方（出典の原文は未確認） / 未確認＝確かめるまで値や決まりを書かない
  // メーカーごとの書類の取り寄せ方・法令の校正の要件は、公式の資料で確かめるまで載せない
  d.items.push({
    id: 'instrument-calibration', field: 'meter-qa', name: '計測器の校正と品質管理（基本）',
    aliases: ['校正', '検査', '校正証明書', '検査成績書', '試験成績書', 'トレーサビリティ', '体系図', 'JCSS', '製造番号', '代替器', '日常点検', '計測器'],
    sample: true, tools: ['megger', 'earth', 'tester', 'detector', 'clamp', 'thermo', 'relay', 'withstand'],
    leadFigs: ['cal-ladder', 'cal-timeline', 'cal-tolerance'],
    amida: 'substitute-inst',
    draftNote: '下書き：一般的な考え方をまとめた案です。「確定」の札は、公式の原文で確かめたものだけに付けています。メーカーごとの書類の取り寄せ方と、法令上の校正の要件は、確かめるまで載せません（要確認）。',
    summary: [
      '校正＝標準と比べて「ずれ」を確かめて記録すること。検査＝決めた基準に合うかを見て、合否を決めること',
      '使う前の点検は「動くか」を見る。ずれの大きさは分からない。それを測るのが定期の校正',
      '書類は製造番号で機器と結び付く。自分の機器の台帳（校正日・期限・書類の保管）は SOLVIA で管理する'
    ],
    topics: [
      { title: '校正と検査の違い', status: '一般',
        body: '校正は、計器の示す値と、標準（基準になる器具）の値との関係を確かめる作業。「どれだけずれているか」を数値で残す。検査は、決めた基準（仕様・許される範囲）に入っているかを見て、合格・不合格を決めること。ずれを直す「調整」は、どちらとも別の作業。',
        source: 'JIS Z 8103（計測用語）の「校正」の定義を、解説資料の引用で確認。規格の原文は未確認', sourceDate: '', checkedOn: '' },
      { title: '日常点検（使う前の点検）と定期校正の違い', status: '一般',
        body: '使う前の点検は、使う人がその場で「電池・線・0の表示・反応」などを見て、壊れていないかを確かめるもの。定期の校正は、校正をする所で標準器と比べ、ずれを数値で記録するもの。日常点検で校正の代わりはできない。',
        source: '一般的な考え方。各機器の取扱説明書で確かめる', sourceDate: '', checkedOn: '' },
      { title: '3つの書類の役目', status: '一般',
        body: '校正証明書：校正の結果（ずれ・不確かさ・使った標準器・校正した日）を示す。検査成績書（試験成績書）：決めた基準に合ったか（合否）を示す。トレーサビリティ体系図：その校正が、どの標準器を順にたどって国の標準につながるかを示す図。',
        source: '一般的な考え方。書類の名前と中身は発行する会社ごとに違うので、実物で確かめる', sourceDate: '', checkedOn: '' },
      { title: 'JCSSの印が付いた校正証明書', status: '未確認',
        body: '国の登録を受けた校正事業者（JCSS）が出す、印（標章）付きの校正証明書は、体系図がなくても国の標準につながっていることを示す、とされている。',
        source: 'NITE（製品評価技術基盤機構）の資料。検索の要約で見ただけで、原文は未確認', sourceDate: '', checkedOn: '' },
      { title: '新品の「検査日」と「納品日」', status: '未確認',
        body: '新品には、出荷の前にメーカーで検査した日の書類が付くことが多い。検査日と納品日のあいだが空くことがある。校正の期限を、検査日・納品日・使い始めの日のどれから数えるかは、メーカーの案内と会社の決まりで確かめる。',
        source: '確かめる資料：メーカーの案内・会社（法人）の決まり', sourceDate: '', checkedOn: '' },
      { title: '製造番号と校正の履歴', status: '一般',
        body: '校正の書類には製造番号が書かれ、その1台の記録になる。同じ型でも、別の機器の書類は使えない。機器ごとに、校正した日・結果・次の期限を続けて残すと、ずれの変わり方（だんだんずれてきていないか）も分かる。',
        source: '一般的な考え方', sourceDate: '', checkedOn: '' },
      { title: '今ある書類の取り寄せと、もう一度の校正', status: '一般',
        body: '前に校正したときの書類を取り寄せるのは、「その時点の結果」の写しをもらうこと。今の状態は分からない。もう一度校正に出すのは、今のずれを測り直すこと。期限が切れた機器は、書類を取り寄せても期限は延びない。',
        source: '一般的な考え方。取り寄せの条件はメーカーごとに違う（未確認）', sourceDate: '', checkedOn: '' },
      { title: '校正に出している間の代替器', status: '未確認',
        body: '考え方の案：同じ種類で、測る範囲・直流の上限など必要な性能を満たし、校正が期限内のものを使う。点検の記録には、実際に使った機器の製造番号を残す。代替器を用意する方法（予備を持つ・借りる）と記録の決まりは、会社の決まりで確かめる。',
        source: '確かめる資料：会社（法人）の決まり・保安規程', sourceDate: '', checkedOn: '' },
      { title: 'メーカーごとの校正書類の取り寄せ方', status: '未確認',
        body: '公式の案内で確かめるまで、ここには書かない。確かめた内容は、この端末のデータ（資料・メモ）に入れる。',
        source: '確かめる資料：各メーカーの公式の案内', sourceDate: '', checkedOn: '' },
      { title: '法令：外部委託の要件に「機械器具を有していること」がある', status: '確定',
        body: '電気事業法施行規則 第52条の2 に、保安管理業務の外部委託を受ける個人・法人の要件として「別に告示する機械器具を有していること」とある。',
        source: 'e-Gov法令検索：電気事業法施行規則（平成7年通商産業省令第77号）第52条の2（2026年4月1日施行の版）', sourceDate: '2026-04-01', checkedOn: '2026-12-12' },
      { title: '法令：どの機械器具か（告示の一覧）・校正の要件', status: '未確認',
        body: '一覧は「平成15年経済産業省告示第249号」で決まっているとされる。検索の要約では、絶縁抵抗計・接地抵抗計・検電器・継電器試験装置・絶縁耐力試験装置などが並び、設備の種類によって除かれるものがある、とされている。告示の原文と、校正について決まりがあるかは、まだ確かめていない。',
        source: '確かめる資料：告示第249号の原文・経済産業省の「主任技術者制度に関するQ&A」・所管の産業保安監督部', sourceDate: '', checkedOn: '' }
    ],
    checks: ['各機器の製造番号と、校正の書類の製造番号が同じか', '校正の期限が切れていないか（SOLVIA の測定器台帳）', '点検の記録に、使った機器の製造番号を残したか'],
    steps: [], toolList: [], safety: [],
    values: [
      { name: '校正の周期（機器ごと）', value: '（空欄）', unit: '', kind: '', article: '', source: 'メーカーの推奨・会社の決まり', checkedOn: null },
      { name: '期限を数え始める日（検査日・納品日・使い始め）', value: '（空欄）', unit: '', kind: '', article: '', source: 'メーカーの案内・会社の決まり', checkedOn: null }
    ],
    valuesNote: '確かめるまで空欄のまま（要確認）。',
    ai: [], cases: [], sources: [], memo: '', status: 'needs-check', updated: '2026-12-12'
  });
  // 3-3：見出しだけの項目（中身はあとで本人が書く）。id は変えない
  [
    ['elb-trip-test', 'test', '漏電ブレーカーの動作確認', ['漏電遮断器', 'ELCB', 'ろうでん'], ['elb']],
    ['insulation-fault-locate', 'test', '絶縁が下がった場所の探し方', ['地絡', '漏電さがし'], ['megger', 'clamp']],
    ['thermo-inspection', 'test', 'サーモカメラでの点検', ['赤外線', '温度', '発熱'], ['thermo']],
    ['battery-voltage-temp', 'test', '蓄電池の電圧・温度の確認', ['セル電圧', 'BMS', 'SOH'], ['app', 'tester', 'thermo']],
    ['voltage-rise-curtail', 'pcs', '電圧上昇による出力の抑制', ['電圧上昇抑制', '出力制御'], []],
    ['lightning-damage', 'pcs', '雷のあとの故障', ['落雷', 'サージ', 'SPD'], []],
    ['snow', 'pv', '雪・落雪', ['積雪', '雪害'], []],
    ['animal-damage', 'pv', '動物によるケーブルのかじり', ['ネズミ', 'かじり', '獣害'], []],
    ['cable-theft', 'pv', 'ケーブルの盗難', ['盗難', '銅線'], []],
    ['connector-burn', 'pv', 'コネクタの焼け', ['MC4', 'コネクタ'], ['thermo']],
    ['panel-crack-hotspot', 'pv', 'パネルの割れ・発熱', ['ホットスポット', '割れ'], ['thermo']]
  ].forEach(function (h) {
    d.items.push({
      id: h[0], field: h[1], name: h[2], aliases: h[3], stub: true, tools: h[4],
      safety: [], toolList: [], checks: [], summary: [], steps: [], values: [], valuesNote: '',
      ai: [], cases: [], sources: [], memo: '', status: 'needs-check', updated: today
    });
  });
  // 見本から来た記録の印（書き直したら edited:true になる）
  ['shelves', 'fields', 'items', 'docs'].forEach(function (l) {
    d[l].forEach(function (r) { r.origin = 'sample'; r.edited = false; });
  });
  // 場面（build 竣工 / annual 年次 / daily 日常 / trouble トラブル）。1つの項目が複数の場面に入ってよい
  var SC = {
    'pcs-stop': ['trouble'], 'pre-work-check': ['daily', 'annual'], 'pcs-start-stop': ['daily', 'annual'], 'instrument-calibration': ['build', 'annual', 'daily'], 'insulation-test': ['build', 'annual', 'trouble'],
    'ocr-relay': ['build', 'annual'], 'dgr-relay': ['build', 'annual'],
    'elb-trip-test': ['build', 'annual'], 'insulation-fault-locate': ['trouble'],
    'thermo-inspection': ['daily', 'annual', 'trouble'], 'battery-voltage-temp': ['daily', 'annual'],
    'voltage-rise-curtail': ['trouble'], 'lightning-damage': ['trouble'], 'snow': ['trouble'], 'animal-damage': ['trouble', 'daily'],
    'cable-theft': ['trouble'], 'connector-burn': ['trouble', 'daily'], 'panel-crack-hotspot': ['trouble', 'daily']
  };
  d.items.forEach(function (it) { it.scenes = SC[it.id] || []; });
  // 設備のツリーの枝（js/tree.js）。1つの項目を、いくつの枝に付けてもよい。パネル・高圧・計測器の項目は付けない
  var ND = {
    'pre-work-check': ['site'], 'pcs-start-stop': ['pcs', 'bat-ctrl', 'ems'], 'pcs-stop': ['pcs', 'grid'],
    'voltage-rise-curtail': ['grid', 'pcs-ac'], 'lightning-damage': ['pcs', 'comm'],
    'insulation-test': ['pcs-ac', 'pcs-dc', 'bat', 'trans', 'board'], 'insulation-fault-locate': ['site'], 'thermo-inspection': ['site'],
    'battery-voltage-temp': ['bat-ctrl', 'bat-mod'], 'elb-trip-test': ['board'],
    'snow': ['yard'], 'animal-damage': ['yard'], 'cable-theft': ['yard']
  };
  d.items.forEach(function (it) { it.nodes = ND[it.id] || []; });
  // 見本は一般的な内容だけ：社内の記録の印なし、よく起きる度合いは未設定
  d.items.forEach(function (it) { it.internal = false; it.freq = ''; it.values.forEach(function (v) { v.kindNote = ''; }); });
  return d;
};
