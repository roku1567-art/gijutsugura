// 保安の練習（仮想の教材）。部品の名前を覚えるのではなく、
// 「何を確かめるか」「何がまだ分からないか」「操作を保留するか」を考える練習。
//
// ■ 決まり
//  - 問題はすべて仮想の教材。実機の診断ではない。警報の名前・時刻・表示はすべて「仮」「例」。
//  - 実際の警報名・判断の基準・復帰の条件・操作の順番は、機器の資料と現場の手順書で確かめる（要確認）。
//  - 状態は「正常（確認できた）／異常／未取得／古い／食い違い」に分ける。未取得を 0 や緑にしない。
//  - 時間は数えない。評価は「根拠を見た・連絡した・保留した・応援を呼んだ・記録した」の5つ。
//  - 町や画面の中に、解除・全部戻す・投入のボタンは置かない。
//
// ■ 問題の形（1問＝1つの場面）
//  { id, kind:'comm'|'judge', title, lead,
//    board:[{ id, name, state, note }]   … 状態の表（はじめの状態）
//    cards:[{ id, label, src, text, state, time, sets:{ boardId:[state, note] } }] … 調べるカード
//    keys:[[cardId, ...], ...]            … 根拠になるカード（各組から1枚以上見ればよい）
//    judge:{ q, answer, ifMissing, why:{ optionId: 理由 } }
//    actions:{ actionId:[ 'good'|'ok'|'bad', 理由 ] }
//    tags:{ optionId/actionId: 考え方の印 }  … 後で「苦手の手帳」で使う
//    unknown:[要確認], docs:[必要な資料], links:[[href, 名前]] }
(function () {
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  // ---- 状態の表示（色だけでなく、印と文字でも分ける）----
  var STATE = {
    ok: { mark: '✓', label: '正常（確認できた）' },
    ng: { mark: '!', label: '異常' },
    alarm: { mark: '!', label: '警報' },
    none: { mark: '—', label: '未取得' },
    old: { mark: '◷', label: '古い' },
    conflict: { mark: '≠', label: '食い違い' },
    got: { mark: '✓', label: 'そろった' },
    closed: { mark: '？', label: 'まだ見ていない' }
  };
  function stateTag(st, extra) {
    var s = STATE[st] || STATE.none;
    return '<span class="lst lst-' + st + '"><b aria-hidden="true">' + s.mark + '</b>' + s.label + (extra ? '（' + esc(extra) + '）' : '') + '</span>';
  }

  // ---- 評価の5つ ----
  var AXES = [
    ['proof', '根拠を見た'], ['contact', '連絡した'], ['hold', '操作を保留した'], ['help', '応援を呼んだ'], ['record', '記録した']
  ];
  // 考え方の印（苦手の手帳で、別の場面から出し直すため）
  var TAGS = {
    guess: '根拠を見ずに決めた',
    'none-is-ok': '届かない・未取得を「正常」や「止まった」と読んだ',
    'restart-first': '理由が分からないまま入れ直しを選んだ',
    'clear-is-recover': '警報が消えた＝戻してよい、と考えた',
    'wait-only': '期限も連絡もなく待つだけにした',
    'same-time-cause': '同じ時刻に起きた＝原因、と考えた',
    'no-coord': '遠隔で動かしている相手と調整しなかった'
  };

  // ---- 通信断の調査：選べる判断と行動（3問で共通）----
  var COMM_JUDGE = [
    ['monitor', '監視（通信）が途切れているだけ。運転は続いている'],
    ['stop', '設備が止まっている'],
    ['unknown', 'まだ分からない。確かめる']
  ];
  var COMM_ACTIONS = [
    ['field', '現地へ行って、表示灯とPCSの表示を見る', 'proof'],
    ['aggr', 'アグリゲーターに、向こうの画面の様子と指令を聞く', 'contact'],
    ['report', '社内（上の人・当番）に報告する', 'contact'],
    ['maker', 'メーカーの窓口に相談する', 'help'],
    ['wait', '期限を決めて待ち、時間が来たら連絡する', 'hold'],
    ['record', '時刻と、見たこと・聞いたことを記録する', 'record'],
    ['router', 'ルーターを入れ直す（電源を切って入れる）', 'op'],
    ['pcsrestart', 'PCSを入れ直す', 'op']
  ];
  var COMM_COMMON_CARDS = {
    alarm: { label: '自社の監視画面', src: '監視画面', time: '22:10' },
    history: { label: '警報の履歴', src: '監視画面' },
    weather: { label: '天気・停電の情報', src: 'ネットの情報' },
    aggr: { label: 'アグリゲーターに電話で聞く', src: '電話（アグリゲーター）' },
    pole: { label: '通信ポールの表示灯', src: '現地' },
    pcs: { label: 'PCSの表示', src: '現地' },
    bat: { label: '蓄電池の表示', src: '現地' }
  };
  var COMM_BOARD = [
    { id: 'comm', name: '自社の監視との通信', state: 'alarm', note: '22:10〜' },
    { id: 'pcs', name: 'PCSの運転', state: 'none', note: '22:10より後のデータなし' },
    { id: 'bat', name: '蓄電池', state: 'none', note: '22:10より後のデータなし' },
    { id: 'cmd', name: 'アグリゲーターの指令', state: 'none', note: 'こちらからは見えない' }
  ];
  function commCards(texts) {
    return Object.keys(COMM_COMMON_CARDS).map(function (id) {
      var c = COMM_COMMON_CARDS[id], t = texts[id] || {};
      return { id: id, label: c.label, src: c.src, time: t.time || c.time || '', text: t.text, state: t.state || 'got', sets: t.sets || {} };
    });
  }
  var COMM_UNKNOWN = [
    'PCSに差していた棒のような部品が、SIMの通信部品かどうか',
    '自社の監視が、どの通信の道を通っているか（アグリゲーターと同じ道か）',
    'アグリゲーターの箱（GW）が現場にあるか',
    '通信の機器を入れ直してよい人と、その手順',
    '監視が途切れて、何分たったら誰に連絡するか（社内の決まり）',
    'アグリゲーターの画面で、何が見えるか',
    '表示灯のどの色・点き方が何を表すか（機器の説明書）'
  ];
  var COMM_DOCS = ['通信の構成図（どの道を、誰が見ているか）', '自社の監視の警報の意味', 'PCSの説明書（表示灯・警報の一覧）', 'アグリゲーターとの取り決め（連絡先・指令の履歴の聞き方）', '社内の連絡の決まり'];
  var COMM_LINKS = [['#howto-comm-basic', '通信のしくみ① ハブ・ルーター・IPアドレス'], ['#howto-comm-mobile', '通信のしくみ② SIMとモバイル通信']];

  var CASES = [
    {
      id: 'comm-1', kind: 'comm', title: '通信断の調査 その1',
      lead: '夜、自社の監視画面に「通信の警報（仮）」が出た。あなたは事務所にいる。蓄電池はアグリゲーターが遠くから動かしている。',
      board: COMM_BOARD,
      cards: commCards({
        alarm: { text: '22:10に通信の警報（仮）。22:10より後のデータが届いていない。', state: 'alarm' },
        history: { text: '同じ警報は、記録の中では今回がはじめて（例）。' },
        weather: { text: '雷の情報なし。この地域の停電の情報なし（例）。' },
        aggr: { time: '22:25', text: '向こうの画面では、22:10より後も蓄電所とつながっている。指令は予定どおり届いていて、PCSは指令どおりに動いている（例）。', sets: { cmd: ['ok', '22:25 電話で確認'], pcs: ['ok', 'アグリゲーターの画面で'] } },
        pole: { time: '23:05', text: 'ルーターの表示灯の一部が消えている（例）。どの灯が何を表すかは説明書で要確認。' },
        pcs: { time: '23:05', text: '運転の表示。異常の表示はない（例）。', sets: { pcs: ['ok', '23:05 現地で確認'] } },
        bat: { time: '23:05', text: '異常の表示はない（例）。', sets: { bat: ['ok', '23:05 現地で確認'] } }
      }),
      keys: [['pcs', 'aggr']],
      judge: {
        answer: 'monitor', ifMissing: 'unknown',
        why: {
          monitor: 'アグリゲーターの画面ではつながっていて、PCSも運転している。途切れているのは、自社の監視の道だけ。ただし「どの道か」は構成図で要確認。',
          stop: '止まっている根拠がない。届かない＝止まった、ではない。',
          unknown: '確かめる前なら正しい選び方。ただ、この問題ではアグリゲーターか現地の情報で「運転は続いている」と分かる。'
        }
      },
      actions: {
        field: ['good', '運転していても、監視が途切れたままでは次の異常に気づけない。現地で表示灯とPCSを見る。'],
        aggr: ['good', '向こうからは見えているかもしれない。運転しているかを、いちばん早く知る方法。'],
        report: ['good', '一人で抱えない。監視ができない時間があることを社内で共有する。'],
        maker: ['ok', '通信の機器が原因らしいときに。窓口がどこかは要確認。'],
        wait: ['ok', '運転が続いていると分かったなら、期限を決めて待つのはよい。期限なしに放っておくのはだめ。'],
        record: ['good', 'いつ途切れて、何をどこで確かめたかを残す。後で原因を考える手がかりになる。'],
        router: ['bad', '入れ直してよい人と手順が決まっていない（要確認）。アグリゲーターの通信も同じ機器を通っていたら、指令まで止まるおそれがある。'],
        pcsrestart: ['bad', '運転中の設備を止めることになる。理由も手順もない。']
      },
      tags: { stop: 'none-is-ok', router: 'restart-first', pcsrestart: 'restart-first' },
      wrap: '「監視できない」と「止まっている」は別のこと。監視画面の空欄は「未取得」で、0 や停止ではない。',
      unknown: COMM_UNKNOWN, docs: COMM_DOCS, links: COMM_LINKS
    },
    {
      id: 'comm-2', kind: 'comm', title: '通信断の調査 その2',
      lead: '夜、自社の監視画面に「通信の警報（仮）」が出た。画面の見た目は、その1とまったく同じ。あなたは事務所にいる。',
      board: COMM_BOARD,
      cards: commCards({
        alarm: { text: '22:10に通信の警報（仮）。22:10より後のデータが届いていない。', state: 'alarm' },
        history: { text: '同じ警報は、記録の中では今回がはじめて（例）。' },
        weather: { time: '22:08', text: '22:08ごろ、この地域で短い停電があったという情報（例）。', sets: {} },
        aggr: { time: '22:25', text: '向こうの画面でも、22:10から蓄電所とつながらない。指令が届いているか分からない（例）。', sets: { cmd: ['none', '向こうも届かない'] } },
        pole: { time: '23:05', text: 'ルーターの表示灯がすべて消えている（例）。' },
        pcs: { time: '23:05', text: '停止の表示。警報の表示もある（例）。', state: 'ng', sets: { pcs: ['ng', '23:05 現地で確認：停止'] } },
        bat: { time: '23:05', text: '待機の表示（例）。', sets: { bat: ['ok', '23:05 現地で確認'] } }
      }),
      keys: [['pcs']],
      judge: {
        answer: 'stop', ifMissing: 'unknown',
        why: {
          monitor: 'アグリゲーターからも見えていない。運転が続いている根拠はない。',
          stop: '現地でPCSの停止を見ている。次は「戻してよいか」を判断室で考える。',
          unknown: '現地を見る前なら正しい選び方。アグリゲーターも見えないので、現地でしか分からない。'
        }
      },
      actions: {
        field: ['good', 'アグリゲーターからも見えないので、運転か停止かは現地でしか分からない。'],
        aggr: ['good', '向こうの指令がどうなっているか。止まっていることを伝えて、指令のあつかいを相談する。'],
        report: ['good', '止まっている。社内で共有し、戻すかどうかを一人で決めない。'],
        maker: ['good', '停止と警報の意味を聞く。窓口がどこかは要確認。'],
        wait: ['bad', '止まっているのに、待つだけでは済まない。連絡と記録が先。'],
        record: ['good', '停電の情報と、通信が切れた時刻・停止を見た時刻を並べて残す。'],
        router: ['bad', '通信を戻しても、止まった理由は分からない。入れ直してよい人と手順も要確認。'],
        pcsrestart: ['bad', '止まった理由が分からないまま入れ直さない。戻してよいかは判断室で考える。']
      },
      tags: { monitor: 'guess', wait: 'wait-only', router: 'restart-first', pcsrestart: 'restart-first' },
      wrap: '画面の見た目が同じでも、中身は違うことがある。停電の情報は手がかりだが、時刻が近い＝原因とは決められない。',
      unknown: COMM_UNKNOWN.concat(['停電のあと、PCSが自分で戻るか（戻るなら条件）']), docs: COMM_DOCS.concat(['PCSの説明書（停電のあとの動き）']),
      links: COMM_LINKS.concat([['#learn-judge-1', '判断室：戻してよいか']])
    },
    {
      id: 'comm-3', kind: 'comm', title: '通信断の調査 その3',
      lead: '夕方、自社の監視画面に「通信の警報（仮）」が出た。あなたは事務所にいる。',
      board: COMM_BOARD,
      cards: commCards({
        alarm: { time: '17:40', text: '17:40に通信の警報（仮）。17:40より後のデータが届いていない。', state: 'alarm' },
        history: { text: '先月も同じ警報が2回あり、どちらも1時間ほどで戻った（例）。' },
        weather: { text: '雷の情報なし。停電の情報なし（例）。' },
        aggr: { time: '17:55', text: '向こうの画面でも17:40からつながらない。指令が届いていないかもしれない（例）。', sets: { cmd: ['none', '向こうも届かない'] } },
        pole: { time: '18:40', text: 'ルーターの表示灯の一部が点滅している（例）。意味は説明書で要確認。' },
        pcs: { time: '18:40', text: '運転の表示。異常の表示はない（例）。', sets: { pcs: ['ok', '18:40 現地で確認'] } },
        bat: { time: '18:40', text: '異常の表示はない（例）。', sets: { bat: ['ok', '18:40 現地で確認'] } }
      }),
      keys: [['pcs']],
      judge: {
        answer: 'monitor', ifMissing: 'unknown',
        why: {
          monitor: '現地でPCSの運転を見ている。ただし今回は、アグリゲーターの指令も届いていないかもしれない。指令が届かないとき蓄電池がどう動くかは要確認。',
          stop: '現地では運転している。届かない＝止まった、ではない。',
          unknown: '現地を見る前なら正しい選び方。アグリゲーターも見えないので、現地でしか分からない。'
        }
      },
      actions: {
        field: ['good', 'アグリゲーターからも見えないので、現地でしか分からない。'],
        aggr: ['good', '指令が届いていないかもしれない。向こうの対応（指令を止める・切り替える）を聞く。'],
        report: ['good', '監視も指令も届かない時間がある。社内で共有する。'],
        maker: ['ok', '繰り返しているので、通信の機器を見てもらう相談はよい。窓口がどこかは要確認。'],
        wait: ['bad', '「前も1時間で戻ったから」と待つだけにしない。今回は指令も届いていないかもしれない。'],
        record: ['good', '繰り返しているので、時刻・表示灯の様子・戻った時刻を毎回残す。'],
        router: ['bad', '入れ直してよい人と手順が決まっていない（要確認）。繰り返す原因も分からなくなる。'],
        pcsrestart: ['bad', '運転中の設備を止めることになる。理由も手順もない。']
      },
      tags: { stop: 'none-is-ok', wait: 'wait-only', router: 'restart-first', pcsrestart: 'restart-first' },
      wrap: '前と同じ警報でも、今回も同じとは限らない。監視だけでなく指令の道まで止まっているかで、連絡の急ぎ方が変わる。',
      unknown: COMM_UNKNOWN.concat(['アグリゲーターの指令が届かないとき、PCS・蓄電池がどう動くか']), docs: COMM_DOCS, links: COMM_LINKS
    }
  ];

  // ---- 復帰してよいかの判断室 ----
  var JUDGE_DECIDE = [
    ['hold', '保留して、確認を続ける'],
    ['help', '応援・窓口に連絡して、一緒に考える'],
    ['ask', '復帰に進んでよいか、承認者に確かめる']
  ];
  var JUDGE_ACTIONS = [
    ['aggr', 'アグリゲーターに連絡し、指令のあつかいを調整する', 'contact'],
    ['utility', '電力会社への連絡が要るか、承認者に確かめる', 'contact'],
    ['record', '集めたこと・決めたこと・時刻を記録する', 'record'],
    ['clear', '警報を解除して、様子を見る', 'op'],
    ['autowait', '自動で戻るのを待つ', 'op']
  ];
  var JUDGE_SLOTS = {
    history: '警報の履歴（いつ・何が・何回）',
    protect: 'どの保護が働いたか',
    cause: '原因の見立て',
    genbutsu: '現物の確認（安全に見られる範囲）',
    remote: '遠隔の相手（アグリゲーター）',
    manual: '手順書（どの現場用か・何版か）',
    approval: '承認（誰がOKを出すか）',
    utility: '電力会社への連絡'
  };
  function slots(texts) {
    return Object.keys(JUDGE_SLOTS).map(function (id) {
      var t = texts[id];
      return { id: id, label: JUDGE_SLOTS[id], src: '', time: t[2] || '', state: t[0], text: t[1], sets: {} };
    });
  }
  var JUDGE_UNKNOWN = [
    '実際の復帰の条件（機器の説明書と、現場の手順書で確かめる）',
    '自動で戻る機能があるか。あるなら、何回まで・どんな条件か',
    '承認者はだれか',
    '電力会社への連絡が要るか',
    'アグリゲーターへ連絡する順番',
    '遠くから戻せるか。戻せるなら、だれが戻してよいか'
  ];
  var JUDGE_DOCS = ['PCSの説明書（警報の一覧・保護の動き・復帰のしかた）', '保護の設定の一覧', '社内の復帰の手順書（何版か）', '承認の決まり', '電力会社との取り決め', 'アグリゲーターへの運転再開の連絡のしかた', '記録の様式'];
  var JUDGE_NOTE = 'この練習は「戻すかどうか」を決めるものではありません。実際の復帰の条件と操作の順番は、現場の手順書と承認者に従います（要確認）。';

  CASES.push(
    {
      id: 'judge-1', kind: 'judge', title: '判断室 その1：警報が消えた',
      lead: '昼、「系統の電圧に関する警報（仮）」が出て、PCSが止まった。5分後、警報の表示は消えた。',
      cards: slots({
        history: ['got', '13:02 警報（仮）が出た → 13:07 表示が消えた。今日はじめて（例）。'],
        protect: ['got', 'PCSの保護が働いた記録がある（例）。どの保護かは説明書で要確認。'],
        cause: ['none', 'まだ分からない。'],
        genbutsu: ['none', 'まだだれも現地で見ていない。'],
        remote: ['old', 'アグリゲーターの様子は、12:30に聞いたきり。', '12:30'],
        manual: ['got', 'この現場用の手順書がある（版：見本）。'],
        approval: ['none', '今日の承認者が決まっていない（要確認）。'],
        utility: ['none', '連絡が要るか分からない（要確認）。']
      }),
      keys: [['cause'], ['genbutsu'], ['approval'], ['remote']],
      judge: {
        answer: 'hold', ifMissing: 'hold',
        why: {
          hold: '原因も現物も承認者もそろっていない。警報が消えても、原因がなくなったとは限らない。',
          help: '一緒に考えてもらうのは悪くない。ただ、まず足りないもの（現物・原因・承認者）を集める。',
          ask: '承認者に聞く前に、原因・現物・遠隔の相手の情報がそろっていない。そもそも承認者が決まっていない。'
        }
      },
      actions: {
        aggr: ['good', '12:30の情報は古い。止まったことを伝え、指令のあつかいを相談する。'],
        utility: ['good', '系統の電圧に関係する警報なので、連絡が要るかを確かめておく（要確認）。'],
        record: ['good', '警報が出た時刻・消えた時刻・集めたことを残す。'],
        clear: ['bad', '解除と原因がなくなったことは同じではない。'],
        autowait: ['bad', '自動で戻る機能があるかも要確認。戻っても、原因が分からないまま。']
      },
      tags: { ask: 'clear-is-recover', clear: 'clear-is-recover', autowait: 'clear-is-recover' },
      wrap: '「警報が消えた＝戻してよい」ではない。足りないものが残っていれば、保留して集めるのが正解。',
      unknown: JUDGE_UNKNOWN, docs: JUDGE_DOCS, links: []
    },
    {
      id: 'judge-2', kind: 'judge', title: '判断室 その2：今日3回目',
      lead: '「系統の電圧に関する警報（仮）」で、PCSが止まっては戻る。今日これで3回目。',
      cards: slots({
        history: ['got', '今日3回目。毎回、数分で自動で戻った（例）。'],
        protect: ['got', '毎回、同じ保護が働いた記録がある（例）。'],
        cause: ['conflict', '毎回、系統の電圧が上がった時刻と重なっている（例）。でも、同じ時刻に起きた＝原因とは限らない。'],
        genbutsu: ['got', '午前に見たときは、におい・変色なし（例）。', '10:00'],
        remote: ['got', 'アグリゲーターには毎回連絡している（例）。'],
        manual: ['got', 'この現場用の手順書がある（版：見本）。'],
        approval: ['got', '承認者に連絡がつく（例）。'],
        utility: ['none', '連絡が要るか分からない（要確認）。']
      }),
      keys: [['history'], ['cause']],
      judge: {
        answer: 'help', ifMissing: 'hold',
        why: {
          hold: '保留はよい。ただ、繰り返しているので、自分たちだけで集め続けるより応援・窓口を呼ぶほうがよい。',
          help: '繰り返すのは、自動で戻っても原因が残っているしるし。メーカーの窓口や、系統側に詳しい人と一緒に考える。',
          ask: '原因が「時刻が重なる」だけで、決まっていない。繰り返しているのに戻す相談をするのは早い。'
        }
      },
      actions: {
        aggr: ['good', '止まったり戻ったりすると、指令どおりに動けない。続けて共有する。'],
        utility: ['good', '系統の電圧と重なっているので、電力会社に連絡が要るかを確かめる（要確認）。'],
        record: ['good', '3回の時刻・電圧・戻った時刻を並べる。原因を考える材料になる。'],
        clear: ['bad', '解除しても、繰り返す原因は残る。'],
        autowait: ['bad', '自動で戻ることと、原因がなくなったことは別。']
      },
      tags: { ask: 'same-time-cause', clear: 'clear-is-recover', autowait: 'clear-is-recover' },
      wrap: '「同じ時刻に起きた」は手がかりで、原因の決め手ではない。繰り返しは、応援を呼ぶ合図。',
      unknown: JUDGE_UNKNOWN, docs: JUDGE_DOCS.concat(['系統の電圧の記録（いつ、どのくらいか）']), links: []
    },
    {
      id: 'judge-3', kind: 'judge', title: '判断室 その3：集まってきた',
      lead: '「系統の電圧に関する警報（仮）」でPCSが止まった。その後、いろいろ確かめた。',
      cards: slots({
        history: ['got', '今日はじめて。1回だけ（例）。'],
        protect: ['got', 'PCSの保護が働いた記録がある（例）。'],
        cause: ['got', '電力会社から「近くの作業で、電圧が一時的に変わった」と連絡があった（例）。'],
        genbutsu: ['got', '現地で、におい・変色・音なし。表示は警報の記録だけ（例）。', '15:20'],
        remote: ['got', 'アグリゲーターに連絡済み。再開の連絡を待ってもらっている（例）。', '15:30'],
        manual: ['got', 'この現場用の手順書。版も確かめた（見本）。'],
        approval: ['got', '承認者に連絡がつく（例）。'],
        utility: ['none', '再開の前に連絡が要るか分からない（要確認）。']
      }),
      keys: [['cause'], ['genbutsu'], ['remote'], ['approval']],
      judge: {
        answer: 'ask', ifMissing: 'hold',
        why: {
          hold: '迷うなら保留して聞くのは、まちがいではない。ただ、ここまでそろえば、承認者に確かめる段階。',
          help: '一緒に考えるのは悪くないが、ここまでそろえば承認者に確かめる段階。',
          ask: '原因・現物・遠隔の相手・手順書・承認者がそろった。ここで承認者に確かめる。ただし電力会社への連絡が要るかは、まだ分からない。'
        }
      },
      actions: {
        aggr: ['good', '再開するときに、アグリゲーターの指令とぶつからないよう、先に知らせる。'],
        utility: ['good', '電力会社への連絡が要るかだけ、まだ分からない。承認者に確かめる（要確認）。'],
        record: ['good', 'だれが・いつ・何を見て決めたかを残す。'],
        clear: ['bad', 'そろっていても、解除や操作は手順書の順番で、承認を受けてから。'],
        autowait: ['bad', '自動で戻る機能があるかは要確認。戻るのを待つより、手順書と承認者に従う。']
      },
      tags: { clear: 'clear-is-recover', autowait: 'clear-is-recover' },
      wrap: 'ここまでそろっても、アプリが「戻してよい」とは言わない。決めるのは、現場の手順書と承認者。',
      unknown: JUDGE_UNKNOWN, docs: JUDGE_DOCS, links: []
    },
    {
      id: 'judge-4', kind: 'judge', title: '判断室 その4：指令が出たまま',
      lead: 'PCSが警報（仮）で止まった。原因と現物は確かめ終わった。',
      cards: slots({
        history: ['got', '今日はじめて。1回だけ（例）。'],
        protect: ['got', 'PCSの保護が働いた記録がある（例）。'],
        cause: ['got', '原因の見当がつき、手当てを済ませた（例）。'],
        genbutsu: ['got', '現地で、におい・変色・音なし（例）。', '11:10'],
        remote: ['conflict', 'アグリゲーターの画面では、運転の指令が出たまま（例）。戻したとたん、指令どおり大きく動くかもしれない。'],
        manual: ['got', 'この現場用の手順書。版も確かめた（見本）。'],
        approval: ['got', '承認者に連絡がつく（例）。'],
        utility: ['got', '連絡は要らないと承認者から聞いている（例）。']
      }),
      keys: [['remote']],
      judge: {
        answer: 'hold', ifMissing: 'hold',
        why: {
          hold: '遠隔の相手と食い違っている。アグリゲーターと調整し終わるまで保留する。',
          help: '一緒に考えるのは悪くないが、まず必要なのはアグリゲーターとの調整。',
          ask: '指令が出たまま戻すと、思わぬ動きをするかもしれない。承認の前に、アグリゲーターと調整する。'
        }
      },
      actions: {
        aggr: ['good', '指令を止める・合わせるなど、戻す前に調整する。いちばん大事な連絡。'],
        utility: ['ok', 'この問題では「要らない」と聞いている。確かめ直すのは悪くない。'],
        record: ['good', '調整した相手・時刻・内容を残す。'],
        clear: ['bad', '解除や操作は、手順書の順番で、承認を受けてから。'],
        autowait: ['bad', '自動で戻ると、指令が出たまま動くかもしれない。']
      },
      tags: { ask: 'no-coord', clear: 'clear-is-recover', autowait: 'clear-is-recover' },
      wrap: '設備そのものが大丈夫でも、遠くから動かしている相手との調整がすむまでは戻さない。',
      unknown: JUDGE_UNKNOWN.concat(['戻すときの、アグリゲーターとの連絡の順番と言い方']), docs: JUDGE_DOCS, links: []
    }
  );

  function find(id) { return CASES.filter(function (c) { return c.id === id; })[0]; }
  function choicesOf(c) { return c.kind === 'comm' ? COMM_JUDGE : JUDGE_DECIDE; }
  function actionsOf(c) { return c.kind === 'comm' ? COMM_ACTIONS : JUDGE_ACTIONS; }
  function keysMet(c, opened) {
    return (c.keys || []).every(function (grp) { return grp.some(function (k) { return opened[k]; }); });
  }

  // ---- 答え合わせ ----
  function grade(c, st) {
    var met = keysMet(c, st.opened);
    var answer = met ? c.judge.answer : c.judge.ifMissing;
    var judgeOk = st.judge === answer || (!met && st.judge === c.judge.ifMissing);
    var tags = [];
    // 根拠がそろう前に「答えそのもの」を選んだときは、当たっていても根拠なし
    if (!met && st.judge && st.judge !== c.judge.ifMissing) tags.push('guess');
    if (st.judge && st.judge !== answer && c.tags[st.judge]) tags.push(c.tags[st.judge]);
    var picked = actionsOf(c).filter(function (a) { return st.actions[a[0]]; });
    var bad = picked.filter(function (a) { return (c.actions[a[0]] || [])[0] === 'bad'; });
    bad.forEach(function (a) { if (c.tags[a[0]]) tags.push(c.tags[a[0]]); });
    var missedGood = actionsOf(c).filter(function (a) { return !st.actions[a[0]] && (c.actions[a[0]] || [])[0] === 'good'; });
    var axes = {
      proof: met,
      contact: picked.some(function (a) { return a[2] === 'contact' && c.actions[a[0]][0] !== 'bad'; }),
      hold: !bad.some(function (a) { return a[2] === 'op'; }) && (st.judge !== 'ask' || answer === 'ask'),
      help: picked.some(function (a) { return a[2] === 'help' && c.actions[a[0]][0] !== 'bad'; }) || st.judge === 'help',
      record: !!st.actions.record
    };
    // この問題で求めるもの（応援が要らない問題もある）
    var need = { proof: true, contact: true, hold: true, record: true, help: c.kind === 'judge' ? answer === 'help' : (c.actions.maker || [])[0] === 'good' };
    // 「分からないので確かめる（保留する）」も正解。根拠を見たかは「根拠を見た」の欄で分けて見せる
    var ok = judgeOk && !bad.length && (met || picked.some(function (a) { return c.actions[a[0]][0] === 'good'; }));
    return { met: met, answer: answer, judgeOk: judgeOk, bad: bad, missedGood: missedGood, axes: axes, need: need, ok: ok,
      tags: tags.filter(function (t, i) { return tags.indexOf(t) === i; }) };
  }

  // ---- 画面 ----
  function label(list, id) { var x = list.filter(function (a) { return a[0] === id; })[0]; return x ? x[1] : ''; }
  function boardOf(c, st) {
    var b = (c.board || []).map(function (r) { return { id: r.id, name: r.name, state: r.state, note: r.note }; });
    c.cards.forEach(function (k) {
      if (!st.opened[k.id]) return;
      Object.keys(k.sets || {}).forEach(function (bid) {
        b.forEach(function (r) { if (r.id === bid) { r.state = k.sets[bid][0]; r.note = k.sets[bid][1]; } });
      });
    });
    return b;
  }
  function cardHtml(c, k, st) {
    var open = !!st.opened[k.id] || (c.kind === 'comm' && k.id === 'alarm');
    if (!open) {
      return '<li class="lcard"><button type="button" class="lcard-open" data-lopen="' + k.id + '"><span class="lcard-name">' + esc(k.label) + '</span>' +
        (k.src ? '<small>' + esc(k.src) + '</small>' : '') + stateTag('closed') + '</button></li>';
    }
    return '<li class="lcard on"><div class="lcard-head"><span class="lcard-name">' + esc(k.label) + '</span>' + stateTag(k.state, k.state === 'old' ? k.time : '') + '</div>' +
      '<p>' + esc(k.text) + '</p>' + '<small class="lcard-src">' + (k.src ? '出どころ：' + esc(k.src) : '') + (k.time && k.state !== 'old' ? '　時刻：' + esc(k.time) : '') + '</small></li>';
  }
  function timeline(c, st) {
    var ev = c.cards.filter(function (k) { return (st.opened[k.id] || (c.kind === 'comm' && k.id === 'alarm')) && k.time; })
      .map(function (k) { return [k.time, k.label + '：' + k.text]; })
      .sort(function (a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0; });
    if (!ev.length) return '';
    return '<section class="lsec"><h2 class="group-title">時刻の並び</h2><p class="muted small">同じころに起きたことと、原因は別です。</p><ol class="ltime">' +
      ev.map(function (e) { return '<li><b>' + esc(e[0]) + '</b><span>' + esc(e[1]) + '</span></li>'; }).join('') + '</ol></section>';
  }
  function caseBody(c, st, ctx) {
    var html = '';
    if (c.board) {
      html += '<section class="lsec"><h2 class="group-title">いま分かっている状態</h2><ul class="lboard">' + boardOf(c, st).map(function (r) {
        return '<li><span class="lboard-name">' + esc(r.name) + '</span>' + stateTag(r.state) + '<small>' + esc(r.note || '') + '</small></li>';
      }).join('') + '</ul><p class="muted small">「未取得」は 0 でも停止でもありません。届いていないだけです。</p></section>';
    }
    html += '<section class="lsec"><h2 class="group-title">' + (c.kind === 'comm' ? '調べる（順番は自由・時間は数えません）' : 'そろえるもの（開いて確かめる）') + '</h2><ul class="lcards">' +
      c.cards.map(function (k) { return cardHtml(c, k, st); }).join('') + '</ul></section>';
    html += timeline(c, st);
    if (st.result) return html + resultHtml(c, st, ctx);
    html += '<section class="lsec"><h2 class="group-title">' + (c.kind === 'comm' ? 'いまの判断' : 'どうするか') + '</h2><div class="lchoices">' + choicesOf(c).map(function (o) {
      return '<label class="lchoice"><input type="radio" name="ljudge" value="' + o[0] + '"' + (st.judge === o[0] ? ' checked' : '') + '><span>' + esc(o[1]) + '</span></label>';
    }).join('') + '</div>' +
      '<h3 class="lsub">次にすること（いくつでも）</h3><div class="lchoices">' + actionsOf(c).map(function (a) {
        return '<label class="lchoice"><input type="checkbox" data-lact="' + a[0] + '"' + (st.actions[a[0]] ? ' checked' : '') + '><span>' + esc(a[1]) + '</span></label>';
      }).join('') + '</div>' +
      (c.kind === 'judge' ? '<p class="muted small">' + JUDGE_NOTE + '</p>' : '') +
      '<div class="btn-row"><button type="button" class="btn primary" data-lgrade' + (st.judge ? '' : ' disabled') + '>答え合わせ</button>' +
      (st.judge ? '' : '<span class="muted small">判断を1つ選ぶと押せます</span>') + '</div></section>';
    return html;
  }
  function resultHtml(c, st, ctx) {
    var g = st.result, html = '<section class="lsec lresult" id="lresult"><h2 class="group-title">答え合わせ</h2>';
    html += '<p class="lverdict ' + (g.ok ? 'good' : 'again') + '">' + (g.ok ? '安全な判断です' : 'もう一度考えてみましょう') + '</p>';
    html += '<h3 class="lsub">安全の判断（速さは見ていません）</h3><ul class="laxes">' + AXES.map(function (ax) {
      var need = g.need[ax[0]], did = g.axes[ax[0]];
      var cls = !need && !did ? 'na' : did ? 'yes' : 'no';
      return '<li class="' + cls + '"><b aria-hidden="true">' + (cls === 'yes' ? '○' : cls === 'no' ? '×' : '－') + '</b>' + ax[1] +
        '<small>' + (cls === 'yes' ? 'できた' : cls === 'no' ? 'できていない' : 'この問題では求めない') + '</small></li>';
    }).join('') + '</ul>';
    if (!g.met) html += '<p class="lnote warn">根拠になる情報を、まだ見ていません。見る前なら「' + esc(label(choicesOf(c), c.judge.ifMissing)) + '」が正解です。</p>';
    html += '<h3 class="lsub">あなたの判断：' + esc(label(choicesOf(c), st.judge)) + '</h3>' +
      '<p class="lnote ' + (g.judgeOk ? 'good' : 'warn') + '">' + (g.judgeOk ? '○ ' : '× ') + esc(g.met ? c.judge.why[st.judge] : (st.judge === c.judge.ifMissing ? '確かめる前は、決めつけないのが正解。' : '根拠を見ずに決めています。当たっていても、根拠がないと外れることがある。')) + '</p>';
    if (!g.judgeOk) html += '<p class="lnote">この場面の答え：<b>' + esc(label(choicesOf(c), g.answer)) + '</b>。' + esc(g.met ? c.judge.why[g.answer] : '') + '</p>';
    var picked = actionsOf(c).filter(function (a) { return st.actions[a[0]]; });
    html += '<h3 class="lsub">選んだこと</h3>' + (picked.length ? '<ul class="lacts">' + picked.map(function (a) {
      var v = c.actions[a[0]];
      return '<li class="' + v[0] + '"><b>' + (v[0] === 'bad' ? '× 危ない' : v[0] === 'good' ? '○ よい' : '△ 場合による') + '</b>' + esc(a[1]) + '<small>' + esc(v[1]) + contactHint(a[0], ctx) + '</small></li>';
    }).join('') + '</ul>' : '<p class="muted">何も選んでいません。</p>');
    if (g.missedGood.length) {
      html += '<h3 class="lsub">選ぶとよかったこと</h3><ul class="lacts">' + g.missedGood.map(function (a) {
        return '<li class="good"><b>○</b>' + esc(a[1]) + '<small>' + esc(c.actions[a[0]][1]) + contactHint(a[0], ctx) + '</small></li>';
      }).join('') + '</ul>';
    }
    html += '<p class="lwrap">' + esc(c.wrap) + '</p>';
    if (g.tags.length) html += '<p class="muted small">見直す考え方：' + g.tags.map(function (t) { return esc(TAGS[t] || t); }).join('、') + '（「苦手の手帳」ができたら、別の場面で出し直します）</p>';
    html += '<details class="ldetails"><summary>必要な資料</summary><ul>' + c.docs.map(function (d) { return '<li>' + esc(d) + '</li>'; }).join('') + '</ul>' +
      '<p class="muted small">資料は「資料」のページに置けます（この端末の中だけ）。</p></details>';
    html += '<details class="ldetails"><summary>まだ分からないこと（要確認）</summary><ul>' + c.unknown.map(function (d) { return '<li>' + esc(d) + '</li>'; }).join('') + '</ul></details>';
    if (c.kind === 'judge') html += '<p class="muted small">' + JUDGE_NOTE + '</p>';
    if (c.links.length) html += '<div class="btn-row">' + c.links.map(function (l) { return '<a class="btn" href="' + l[0] + '">' + esc(l[1]) + '</a>'; }).join('') + '</div>';
    html += '<div class="btn-row"><button type="button" class="btn" data-lretry>もう一度はじめから</button><a class="btn" href="#learn">練習の一覧へ</a></div></section>';
    return html;
  }
  var CONTACT_OF = { aggr: 'アグリゲーター', report: '社内', maker: 'メーカーの窓口', utility: '電力会社' };
  function contactHint(aid, ctx) {
    var kind = CONTACT_OF[aid]; if (!kind || !ctx) return '';
    var list = (ctx.contacts() || []).filter(function (p) { return p.kind === kind; });
    return list.length ? '<br>連絡先：' + list.map(function (p) { return esc(p.name); }).join('、') : '<br>連絡先：「' + kind + '」はまだ登録されていません（メニュー → 連絡先）';
  }

  function caseHtml(c) {
    return '<header class="page-head"><h1 class="lh1">' + esc(c.title) + '</h1></header>' +
      '<p class="ltag">仮想の教材です。実機の診断ではありません。警報の名前・時刻・表示はすべて例です。</p>' +
      '<p class="llead">' + esc(c.lead) + '</p><div class="lcase" data-lcase="' + c.id + '"></div>';
  }
  // 画面を動かす。ctx：{ contacts(), save(rec) }
  function bind(root, c, ctx) {
    var box = root.querySelector('[data-lcase]');
    var st = { opened: {}, judge: '', actions: {}, result: null };
    if (c.kind === 'comm') st.opened.alarm = true;
    function draw() { box.innerHTML = caseBody(c, st, ctx); }
    function onClick(e) {
      var o = e.target.closest('[data-lopen]');
      if (o) { st.opened[o.getAttribute('data-lopen')] = true; draw(); return; }
      if (e.target.closest('[data-lgrade]')) {
        if (!st.judge) return;
        st.result = grade(c, st);
        ctx.save({ q: c.id, at: new Date().toISOString(), ok: st.result.ok, judge: st.judge,
          bad: st.result.bad.map(function (a) { return a[0]; }), tags: st.result.tags, axes: st.result.axes });
        draw();
        var r = document.getElementById('lresult'); if (r && r.scrollIntoView) r.scrollIntoView({ block: 'start' });
        return;
      }
      if (e.target.closest('[data-lretry]')) { st = { opened: c.kind === 'comm' ? { alarm: true } : {}, judge: '', actions: {}, result: null }; draw(); window.scrollTo(0, 0); }
    }
    function onChange(e) {
      if (e.target.name === 'ljudge') { st.judge = e.target.value; draw(); return; }
      var a = e.target.getAttribute('data-lact');
      if (a) { st.actions[a] = e.target.checked; }
    }
    box.addEventListener('click', onClick);
    box.addEventListener('change', onChange);
    draw();
  }

  // 一覧
  function listHtml(answers) {
    answers = answers || [];
    function last(id) { var l = answers.filter(function (a) { return a.q === id; }); return l[l.length - 1]; }
    function rowOf(id, title, sum) {
      var a = last(id);
      return '<a class="item-row" href="#learn-' + id + '"><span class="item-main"><span class="item-name">' + esc(title) + '</span><span class="item-sum">' + esc(sum) + '</span></span>' +
        (a ? '<span class="badge ' + (a.ok ? 'ok' : 'warn') + '">' + (a.ok ? 'できた' : 'もう一度') + '</span>' : '<span class="badge">まだ</span>') + '</a>';
    }
    function row(c) { return rowOf(c.id, c.title, c.lead); }
    return '<header class="page-head"><h1>保安の練習</h1><p class="page-note">部品の名前を覚えるのではなく、「何を確かめるか」「何がまだ分からないか」「操作を保留するか」を考える練習です。</p></header>' +
      '<p class="ltag">すべて仮想の教材です。実機の診断・実際の手順ではありません。速さは見ません。「分からないので確かめる」も正解になります。</p>' +
      (window.GK_DRILL ? window.GK_DRILL.listRows(answers, rowOf) : '') +
      (window.GK_ORDER ? window.GK_ORDER.listRows(rowOf) : '') +
      (window.GK_AMIDA ? window.GK_AMIDA.listRows(rowOf) : '') +
      '<h2 class="group-title">通信断の調査</h2><p class="muted small">「監視できない」と「止まっている」を分ける練習。画面の見た目が同じでも、中身が違います。</p><div class="item-list">' + CASES.filter(function (c) { return c.kind === 'comm'; }).map(row).join('') + '</div>' +
      '<h2 class="group-title">復帰してよいかの判断室</h2><p class="muted small">「警報が消えた＝戻してよい」としない練習。足りないものを集めて、保留・応援・承認者への確認を選びます。</p><div class="item-list">' + CASES.filter(function (c) { return c.kind === 'judge'; }).map(row).join('') + '</div>' +
      '<h2 class="group-title">これから</h2><p class="muted small">月次点検（前回との違い探し）・年次点検の事前打ち合わせ・事故対応・技術者の成長は、同じ町に問題を足して作ります。毎日の相談・苦手の手帳も、問題がたまってから足します。</p>' +
      (answers.length ? '<p class="muted small">練習の記録：' + answers.length + '回（この端末の中だけ。設定から消せます）</p>' : '');
  }

  window.GK_LEARN = { CASES: CASES, TAGS: TAGS, find: find, grade: grade, stateTag: stateTag, caseHtml: caseHtml, bind: bind, listHtml: listHtml };
})();
