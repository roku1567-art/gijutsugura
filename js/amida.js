// 判断のあみだくじ（設計思想 ④・逆方向の追跡）。1回に考えるのは、2〜3択の分かれ道1つだけ。
// 通った道を上に残し（押すとそこへ戻れる）、ボタンの下に「この先に残る行き先」を出す。
// 行き先は、操作をしないものだけ（戻す・復旧する、の行き先は作らない）。どの分かれ道にも「分からない」を置く。点数・速さは付けない。
// 中身は一般の考え方で書いた下書き。全部「要確認」（docs/design-amida.md）。
(function () {
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  var KIND = { contact: '連絡する', check: '確かめる', hold: '使わない・保留する', ask: '相談する', watch: '様子を見る', go: '使う' };

  var FLOWS = {
    'pcs-stop-first': {
      item: 'pcs-stop',
      title: 'あみだで考える：停止表示が出たときの最初の動き',
      lead: '1つずつ答えると、次の分かれ道に進みます。上の道を押すと、そこへ戻れます。',
      tag: '下書き・要確認（分かれ道の中身と順番は、一般の考え方で書いた案）',
      start: 'q1',
      q: {
        q1: { text: '危ない様子（煙・におい・音・熱）はある？', choices: [
          { label: 'ある', end: 'danger', why: '危ない様子があれば、ほかのことより先に離れる。' },
          { label: 'ない', next: 'q2', why: '危ない様子がないことを先に確かめた。' },
          { label: '分からない（現地にいない）', end: 'site', why: '分からないまま近づかない。先に確かめてもらう。' }
        ] },
        q2: { text: '停止の表示は、今も出ている？', choices: [
          { label: '出ている', next: 'q3', why: '止まった表示が今も出ている。' },
          { label: '消えた', next: 'q3', why: '表示は消えた。でも、原因がなくなったとは限らない。' },
          { label: '分からない（画面が古い）', end: 'screen', why: 'いつの画面か分からないまま判断しない。' }
        ] },
        q3: { text: 'EMSの指令による出力ゼロ？（出力ゼロ ≠ 止まった）', choices: [
          { label: '指令どおり', end: 'cmd', why: '指令で出力がゼロになっているだけなら、止まってはいない。' },
          { label: '指令とは関係ない', next: 'q4', why: '指令では説明できない停止。' },
          { label: '分からない', end: 'aggr', why: '指令を出しているのはアグリゲーター。先に確かめる。' }
        ] },
        q4: { text: '系統側のできごと（電圧・停電）と、時刻が重なる？', choices: [
          { label: '重なる', end: 'grid', why: '同じ時刻に起きた。ただし、同じ時刻＝原因とは限らない。' },
          { label: '重ならない', next: 'q5', why: '系統側のできごとでは説明できない。' },
          { label: '分からない', end: 'gridcheck', why: '系統側の記録を確かめてから考える。' }
        ] },
        q5: { text: '今日、同じ停止は何回目？', choices: [
          { label: 'はじめて', end: 'hold', why: 'はじめての停止。足りないものを集める。' },
          { label: 'くり返している', end: 'ask', why: 'くり返す停止は、一人で決めない。' },
          { label: '分からない', end: 'count', why: '今日の停止の記録を先に見る。' }
        ] }
      },
      ends: {
        danger: { name: '近づかない・連絡する', kind: 'contact', todo: ['離れる。近づかない', '決まった連絡先へ連絡する（連絡先と順番：要確認）', '時刻と見たこと（煙・におい・音・熱）を記録する'] },
        site: { name: '現地の様子を確かめてもらう', kind: 'check', todo: ['現地へ行く人・近くの人に、危ない様子がないかを確かめてもらう（だれに頼むか：要確認）', '確かめるまで、ほかの判断に進まない'] },
        screen: { name: '今の状態を確かめる', kind: 'check', todo: ['画面の時刻（いつの情報か）を見る', '通信が切れていないかを見る', '古い表示のまま判断しない'] },
        cmd: { name: '記録して様子を見る', kind: 'watch', todo: ['指令の時刻と出力を記録する', '止まってはいない（出力ゼロ ≠ 停止）', '指令が終わっても出力が戻らなければ、はじめから考え直す'] },
        aggr: { name: 'アグリゲーターに確かめる', kind: 'check', todo: ['今、指令を出しているかを聞く（連絡の方法：要確認）', '聞いた時刻と答えを記録する'] },
        grid: { name: '記録して連絡する', kind: 'contact', todo: ['停止の時刻と、系統のできごとの時刻を記録する', 'アグリゲーターに伝える', '電力会社への連絡が要るかを確かめる（要確認）'] },
        gridcheck: { name: '記録して確かめる', kind: 'check', todo: ['停止の時刻を記録する', '同じ時刻に系統側のできごとがあったかを確かめる（どこで分かるか：要確認）'] },
        hold: { name: '保留して集める', kind: 'hold', todo: ['現物（現地の様子）・原因・承認者を集める', '集めたことと時刻を記録する', '自動で戻る機能があるかも要確認'] },
        ask: { name: '保留して承認者に相談する', kind: 'ask', todo: ['くり返した回数と時刻を記録する', '承認者に相談する（何回目から相談するか：要確認）'] },
        count: { name: '今日の記録を確かめる', kind: 'check', todo: ['今日の停止の記録（履歴）を見る', '回数が分かってから、この分かれ道に戻る'] }
      }
    }
  };

  FLOWS['substitute-inst'] = {
    item: 'instrument-calibration',
    title: 'あみだで考える：代替器を使ってよいか',
    lead: '点検の日に、いつもの計測器が校正に出ていて手元にない。代わりの機器（代替器）を使ってよいかを、1つずつ考えます。',
    tag: '下書き・要確認（代替器の決まりは、会社の決まり・保安規程・機器の仕様で確かめる）',
    start: 'q1',
    q: {
      q1: { text: 'いつもの計測器は、校正などで手元にない？', choices: [
        { label: '手元にない', next: 'q2', why: '校正中・修理中などで、いつもの機器が使えない。' },
        { label: '手元にあり、期限の中', end: 'own', why: 'いつもの機器が使えるなら、代替器は要らない。' },
        { label: '分からない', end: 'ledger', why: 'どこにあるか・期限はいつかを、先に台帳で確かめる。' }
      ] },
      q2: { text: '代わりに使える機器（代替器）は、手元にある？', choices: [
        { label: 'ある', next: 'q3', why: '代替器の候補がある。使えるかを1つずつ確かめる。' },
        { label: 'ない', end: 'reschedule', why: '機器がないまま点検は始められない。' },
        { label: '分からない', end: 'ledger', why: '持っている機器は、台帳で確かめる。' }
      ] },
      q3: { text: '代替器の校正は、期限の中？（書類で確かめた）', choices: [
        { label: '期限の中', next: 'q4', why: '書類の製造番号と機器の製造番号が合い、期限の中。' },
        { label: '期限が切れている', end: 'nouse', why: '期限の切れた機器の値は、記録に使えない。' },
        { label: '書類がない・分からない', end: 'docs', why: '書類がないと、校正されたことを示せない。' }
      ] },
      q4: { text: '代替器で、点検に要る範囲（電圧・レンジ）を測れる？', choices: [
        { label: '測れる', next: 'q5', why: 'いつもの機器と同じ範囲を測れる。' },
        { label: '測れない', end: 'spec', why: '範囲が合わない機器では、決めた試験ができない。' },
        { label: '分からない', end: 'manual', why: '測れる範囲は、説明書の仕様で確かめる。' }
      ] },
      q5: { text: '代替器を使ったことを、決まりどおりに記録・承認できる？', choices: [
        { label: 'できる（決まりが分かっている）', end: 'use', why: 'だれが・どの機器で測ったかが、あとから分かる。' },
        { label: '決まりがない・分からない', end: 'askrule', why: '決まりが分からないまま使わない。先に聞く。' }
      ] }
    },
    ends: {
      own: { name: 'いつもの機器を使う', kind: 'go', todo: ['期限の中かを、台帳と機器のラベルで確かめる', '使う前の点検をする（「使う前の点検を並べる」の練習と同じ）'] },
      ledger: { name: '台帳で確かめる', kind: 'check', todo: ['SOLVIAの測定器台帳で、所在（校正中・修理中など）と期限を見る', '分かってから、この分かれ道に戻る'] },
      reschedule: { name: '点検日か、機器の手配を相談する', kind: 'ask', todo: ['点検日をずらせるかを相談する', '借りる・ほかから回すなどの手配を相談する（決まり：要確認）'] },
      nouse: { name: 'その代替器は使わない', kind: 'hold', todo: ['期限の切れた機器では測らない', '相談して、ほかの手配を考える'] },
      docs: { name: '校正の書類を確かめる', kind: 'check', todo: ['代替器の製造番号と、校正証明書の製造番号が合うかを見る', '書類がなければ取り寄せる。分かってから、この分かれ道に戻る'] },
      spec: { name: 'その代替器は使わない・合う機器を探す', kind: 'hold', todo: ['測りたい電圧・範囲に合わない機器では測らない', '合う機器を探すか、相談する'] },
      manual: { name: '仕様を確かめる', kind: 'check', todo: ['説明書で、測れる電圧・範囲を確かめる', '分かってから、この分かれ道に戻る'] },
      use: { name: '代替器で点検する', kind: 'go', todo: ['使う前の点検をする', '記録に、代替器を使ったこと・製造番号・校正の期限を書く（書き方：要確認）'] },
      askrule: { name: '承認者に決まりを聞く', kind: 'ask', todo: ['代替器を使うときの記録・承認の決まりを聞く（要確認）', '決まりが分かってから使う'] }
    }
  };

  // その分かれ道から行ける行き先（データから毎回たどる。二重に持たない）
  function endsFrom(f, c) {
    if (c.end) return [c.end];
    var out = [];
    f.q[c.next].choices.forEach(function (x) { endsFrom(f, x).forEach(function (e) { if (out.indexOf(e) < 0) out.push(e); }); });
    return out;
  }
  // st：選んだ番号の並び。そこから今の分かれ道か行き先を出す
  function walk(f, st) {
    var steps = [], qid = f.start, end = null;
    st.forEach(function (ci) {
      if (end) return;
      var q = f.q[qid], c = q.choices[ci];
      steps.push({ qid: qid, q: q, c: c, left: endsFrom(f, c).length });
      if (c.end) end = c.end; else qid = c.next;
    });
    return { steps: steps, qid: end ? null : qid, end: end };
  }

  function html(key, st) {
    var f = FLOWS[key]; if (!f) return '';
    st = st || [];
    var w = walk(f, st);
    // 行き先が1つに決まった分かれ道（結果で色を付ける）
    var decided = -1;
    w.steps.forEach(function (s, i) { if (decided < 0 && s.left === 1) decided = i; });
    var h = '<div class="am-body">';
    if (w.steps.length) {
      h += '<ol class="am-path" aria-label="通った道">' + w.steps.map(function (s, i) {
        return '<li class="am-past' + (w.end && i === decided ? ' decided' : '') + '"><button type="button" class="am-back" data-amida="back" data-v="' + i + '" aria-label="' + (i + 1) + 'の分かれ道まで戻る">' +
          '<span class="am-no">' + (i + 1) + '</span><span class="am-q">' + esc(s.q.text) + '</span><span class="am-ans">└ ' + esc(s.c.label) + '</span>' +
          '<small class="am-why">' + esc(s.c.why) + '</small><span class="am-ret">ここまで戻る</span></button></li>';
      }).join('') + '</ol>';
    }
    if (w.qid) {
      var q = f.q[w.qid], n = w.steps.length + 1;
      h += '<div class="am-now" aria-live="polite"><p class="am-qnow"><span class="am-no on">' + n + '</span>' + esc(q.text) + '</p><div class="am-choices">' +
        q.choices.map(function (c, i) {
          var es = endsFrom(f, c);
          return '<button type="button" class="am-choice" data-amida="pick" data-v="' + i + '"><b>' + esc(c.label) + '</b>' +
            '<small>この先：' + (c.end ? '行き先が決まる' : es.length + 'つ') + '（' + esc(es.map(function (e) { return f.ends[e].name; }).join('・')) + '）</small></button>';
        }).join('') + '</div></div>';
    } else {
      var e = f.ends[w.end];
      h += '<div class="am-end am-' + e.kind + '" aria-live="polite"><p class="am-kind">行き先：' + esc(KIND[e.kind]) + '</p><h3>' + esc(e.name) + '</h3><ul>' +
        e.todo.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' +
        (decided >= 0 ? '<p class="am-note">行き先が決まったのは、' + (decided + 1) + 'の分かれ道（色の付いた段）です。上の段を押すと、別の道を試せます。</p>' : '') +
        (f.item === 'pcs-stop' ? '<p class="am-note">ここでは、戻す・復旧する操作はしません。</p>' : '') +
        '<div class="btn-row"><button type="button" class="btn" data-amida="reset">はじめから</button></div></div>';
    }
    return h + '</div>';
  }

  window.GK_AMIDA = {
    FLOWS: FLOWS,
    html: function (key) {
      var f = FLOWS[key]; if (!f) return '';
      return '<section class="am" data-am="' + esc(key) + '" data-st=""><h2 class="cf-title">' + esc(f.title) + '</h2><p class="cf-lead">' + esc(f.lead) + '</p>' +
        html(key, []) + '<p class="cf-tag">' + esc(f.tag) + '</p></section>';
    },
    walk: walk, endsFrom: endsFrom,
    // 練習の一覧の行（#learn-amida-<key> で、あみだだけのページを開く）
    listRows: function (rowOf) {
      return '<h2 class="group-title">あみだで考える</h2><p class="muted small">1回に1つの分かれ道。通った道を押すと戻れます。中身は下書き（要確認）。</p><div class="item-list">' +
        Object.keys(FLOWS).filter(function (k) { return k.indexOf('pack:') !== 0; }).map(function (k) { return rowOf('amida-' + k, FLOWS[k].title.replace(/^あみだで考える：/, ''), FLOWS[k].lead); }).join('') + '</div>';
    }
  };
  // 押したときは、その枠の中だけ描き直す
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('[data-amida]');
    if (!b) return;
    var box = b.closest('[data-am]'), key = box.getAttribute('data-am');
    var st = box.getAttribute('data-st') ? box.getAttribute('data-st').split(',').map(Number) : [];
    var a = b.getAttribute('data-amida'), v = +b.getAttribute('data-v');
    if (a === 'pick') st.push(v);
    else if (a === 'back') st = st.slice(0, v);
    else if (a === 'reset') st = [];
    box.setAttribute('data-st', st.join(','));
    box.querySelector('.am-body').outerHTML = html(key, st);
    var focus = box.querySelector('.am-choice, .am-end h3');
    if (focus) { if (focus.tagName === 'H3') focus.setAttribute('tabindex', '-1'); focus.focus({ preventScroll: true }); }
    var now = box.querySelector('.am-now, .am-end');
    if (now && now.scrollIntoView && a !== 'reset') now.scrollIntoView({ block: 'nearest' });
  });
})();
