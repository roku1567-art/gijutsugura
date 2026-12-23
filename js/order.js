// 練習：使う前の点検を並べる（8つの計測器）。押した順に並び、押し直すと外せる（指で引っぱらない）。
// 順番は一般のやり方の案（要確認：機器ごとの取扱説明書で確かめる）。同じ段（rank）のものは、どちらが先でもよい。
// 速さは見ない。「分からない：答えを見る」も正解として記録する（分からないときは確かめる、が正しい動き）。
(function () {
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  // [段, 手順, なぜこの順か]
  var SETS = [
    { tool: 'megger', lead: '絶縁抵抗を測る前。', steps: [
      [1, '本体と測る線（リード）に、きず・割れがないか見る', '線のきずは、感電と、まちがった値のもと。まず目で見る。'],
      [1, '電池の残りを確かめる', '電池が弱いと、決めた電圧が出ない。'],
      [2, '線の先どうしをつないで、0 Ω近くになるか', '線が切れていないかを確かめる。'],
      [2, '線を離して、∞（上限）になるか', '線どうしで漏れていないかを確かめる。0 と ∞ はどちらが先でもよい。']
    ] },
    { tool: 'tester', lead: '電圧・抵抗を測る前。', steps: [
      [1, '本体と測る線のきず、先のゆるみを見る', 'きずのある線で電圧を測ると危ない。'],
      [1, '電池の残りを確かめる', '電池が弱いと、表示がずれることがある。'],
      [2, '線の先どうしをつないで、0 Ω近くになるか', '線が切れていないかを確かめる。'],
      [3, '電圧の分かっている所で、正しい値が出るか', '最後に「本当に測れるか」を確かめてから、測る所へ行く。']
    ] },
    { tool: 'detector', lead: '電気が来ていないことを確かめる（検電する）とき。', steps: [
      [1, '本体の割れ・汚れと、電池の残りを見る', '壊れた検電器は「電気がない」とまちがえる。'],
      [2, '確認のボタン（あれば）で、光る・鳴るか', '本体だけで動くかを先に見る。'],
      [3, '電気の来ている所で反応するか（使う前）', '本当に電気に反応するかを、測る前に確かめる。'],
      [4, '測る所を検電する', 'ここで反応しなければ「電気が来ていない」と考えてよい…前後の確認がそろっていれば。'],
      [5, 'もう一度、電気の来ている所で反応するか（使ったあと）', '途中で壊れていたら、さっきの「反応しない」は信じられない。前と後ろではさむ。']
    ] },
    { tool: 'clamp', lead: '電流・漏れ電流を測る前。', steps: [
      [1, '電池の残りと、はさむ所（先の合わせ目）のごみ・すき間を見る', '合わせ目にすき間があると、正しく測れない。'],
      [2, '何もはさまずに、0 になるか（0 合わせ）', '0 からずれていると、小さな漏れ電流がまちがう。'],
      [3, '測るものに合う範囲（レンジ）を選ぶ', '漏れ電流は小さいので、小さな範囲を選ぶ。']
    ] },
    { tool: 'earth', lead: '接地抵抗を測る前。', steps: [
      [1, '電池の残りを確かめる', '電池が弱いと、正しく測れない。'],
      [1, '測る線・補助の棒（補助極）に、きず・さびがないか見る', 'さびや線のきずは、値をずらす。'],
      [2, '点検用の機能（あれば）で、正しく動くか', 'やり方は機器ごとにちがう。説明書で確かめる。']
    ] },
    { tool: 'thermo', lead: 'サーモカメラで温度を見る前。', steps: [
      [1, '電池の残りと、レンズの汚れを見る', 'レンズが汚れていると、温度がまちがう。'],
      [2, '放射率と、時刻の設定を確かめる', '放射率で温度が変わる。時刻は記録に残る。'],
      [3, '温度の分かっている物を写して、大きくずれていないか', '設定を合わせてから、目安として確かめる。']
    ] },
    { tool: 'relay', lead: '継電器の試験をする前。', steps: [
      [1, '本体・線のきずと、接地の線を見る', '試験器は電気を出す。まず安全のための線を確かめる。'],
      [2, '出力を止めるボタン（非常停止）が効くか', 'おかしいとき、すぐ止められるようにしておく。'],
      [2, '時間を測る部分（タイマー）が動くか', '動いた時間を測る試験なので、タイマーが要る。非常停止とどちらが先でもよい。']
    ] },
    { tool: 'withstand', lead: '絶縁耐力試験（高い電圧をかける試験）の前。', steps: [
      [1, '接地の線をつなげるか、線のきずを見る', '高い電圧を出す。接地がないまま始めない。'],
      [2, '非常停止と、安全の仕組み（インターロック）が効くか', 'すぐ止められることを、電圧を出す前に確かめる。'],
      [3, '出力を 0 から少しずつ上げられるか', 'いきなり高い電圧が出ないことを確かめる。'],
      [4, '放電棒を用意する', '試験のあと、残った電気を抜くため。始める前にそろえておく。']
    ] }
  ];
  var NOTE = '順番は一般のやり方の案です（要確認）。細かいところは、その機器の取扱説明書で確かめます。';

  function toolOf(s) { return window.GK_TOOLS && window.GK_TOOLS.find(s.tool); }
  function title(s) { var t = toolOf(s); return '使う前の点検：' + (t ? t.full : s.tool); }
  function find(id) {
    var m = String(id || '').match(/^order-(.+)$/);
    var s = m && SETS.filter(function (x) { return x.tool === m[1]; })[0];
    return s ? { id: id, set: s, title: title(s) } : null;
  }
  // 決まった並べ方（シャッフル）。開くたびに変えない（同じ問題を同じ形で練習できる）
  function shuffled(s) {
    var idx = s.steps.map(function (_, i) { return i; });
    var seed = s.tool.length * 7 + s.steps.length;
    for (var i = idx.length - 1; i > 0; i--) { seed = (seed * 31 + 11) % 97; var j = seed % (i + 1); var t = idx[i]; idx[i] = idx[j]; idx[j] = t; }
    // たまたま正しい順になったら、1つずらす
    if (idx.every(function (v, i) { return i === 0 || s.steps[idx[i - 1]][0] <= s.steps[v][0]; })) idx.push(idx.shift());
    return idx;
  }
  function okOrder(s, picked) {
    return picked.every(function (v, i) { return i === 0 || s.steps[picked[i - 1]][0] <= s.steps[v][0]; });
  }

  function body(x, st) {
    var s = x.set, html = '';
    if (!st.done) {
      var rest = shuffled(s).filter(function (i) { return st.picked.indexOf(i) < 0; });
      html += '<section class="lsec"><h2 class="group-title">あなたの順番</h2>' +
        (st.picked.length ? '<ol class="ord-list">' + st.picked.map(function (i, n) {
          return '<li><button type="button" class="ord-card on" data-ord="out" data-v="' + i + '" aria-label="' + (n + 1) + '番目から外す"><span class="ord-no">' + (n + 1) + '</span><span>' + esc(s.steps[i][1]) + '</span><span class="ord-x" aria-hidden="true">外す</span></button></li>';
        }).join('') + '</ol>' : '<p class="muted small">下の手順を、先にやるものから順に押してください。押し直すと外せます。</p>') + '</section>';
      if (rest.length) html += '<section class="lsec"><h2 class="group-title">手順（' + rest.length + 'つ残り）</h2><div class="ord-pool">' + rest.map(function (i) {
        return '<button type="button" class="ord-card" data-ord="in" data-v="' + i + '">' + esc(s.steps[i][1]) + '</button>';
      }).join('') + '</div></section>';
      html += '<div class="btn-row">' + (rest.length ? '' : '<button type="button" class="btn primary" data-ord="check">答え合わせ</button>') +
        '<button type="button" class="btn" data-ord="look">分からない：答えを見る</button></div>' +
        (rest.length ? '' : '') + '<p class="muted small">速さは見ません。分からないときは答えを見て、説明書で確かめるのも正しい動きです。</p>';
      return html;
    }
    // 答え
    var ok = st.how === 'look' || okOrder(s, st.picked);
    html += '<section class="lsec lresult" id="ordresult"><p class="lverdict ' + (ok ? 'good' : 'again') + '">' +
      (st.how === 'look' ? '答えを見ました。説明書でも確かめましょう。' : ok ? 'この順番で大丈夫です。' : '順番を見直しましょう。') + '</p>';
    if (st.how !== 'look') {
      // その位置に来るべき段と比べる（同じ段どうしは入れかわってよい）
      var want = s.steps.map(function (x) { return x[0]; }).sort(function (p, q) { return p - q; });
      html += '<h3 class="lsub">あなたの順番</h3><ol class="ord-ans">' + st.picked.map(function (i, n) {
        var r = s.steps[i][0], bad = r !== want[n];
        return '<li class="' + (bad ? 'bad' : '') + '">' + esc(s.steps[i][1]) + (bad ? '<small>' + (r < want[n] ? 'これは、もっと先にやるもの' : 'これは、もっと後にやるもの') + '</small>' : '') + '</li>';
      }).join('') + '</ol>';
    }
    var order = s.steps.map(function (_, i) { return i; });
    html += '<h3 class="lsub">一般のやり方の順と、そのわけ</h3><ol class="ord-ans">' + order.map(function (i) {
      var same = s.steps.filter(function (x) { return x[0] === s.steps[i][0]; }).length > 1;
      return '<li><b>' + esc(s.steps[i][1]) + '</b>' + (same ? ' <span class="basis">同じ段：どちらが先でもよい</span>' : '') + '<small>' + esc(s.steps[i][2]) + '</small></li>';
    }).join('') + '</ol>';
    html += '<p class="muted small">' + esc(s.note || NOTE) + '使う前の点検は「動くか」を見るもので、ずれの大きさは分からない（それを測るのが校正）。</p>';
    var i0 = SETS.indexOf(s), next = i0 >= 0 ? SETS[i0 + 1] : null;
    html += '<div class="btn-row"><button type="button" class="btn" data-ord="retry">もう一度</button>' + (s.back ? '<a class="btn" href="' + esc(s.back[0]) + '">' + esc(s.back[1]) + '</a>' : '<a class="btn" href="#tool-' + esc(s.tool) + '">道具置き場で見る</a>') +
      (next ? '<a class="btn primary" href="#learn-order-' + esc(next.tool) + '">次の機器へ</a>' : '') + '<a class="btn" href="#learn">練習の一覧へ</a></div></section>';
    return html;
  }

  function caseHtml(x) {
    return '<header class="page-head"><h1 class="lh1">' + esc(x.title) + '</h1><p class="page-note">' + esc(x.set.lead) + '先にやるものから順に並べます。</p></header>' +
      '<p class="ltag">' + esc(x.set.note || NOTE) + '</p><div data-ordbox></div>';
  }
  function bind(root, x, ctx) {
    var box = root.querySelector('[data-ordbox]'), st = { picked: [], done: false, how: '' };
    function draw() { box.innerHTML = body(x, st); }
    box.addEventListener('click', function (e) {
      var b = e.target.closest('[data-ord]'); if (!b) return;
      var a = b.getAttribute('data-ord'), v = +b.getAttribute('data-v');
      if (a === 'in') st.picked.push(v);
      else if (a === 'out') st.picked = st.picked.filter(function (i) { return i !== v; });
      else if (a === 'check' || a === 'look') {
        st.done = true; st.how = a;
        var ok = a === 'look' || okOrder(x.set, st.picked);
        ctx.save({ q: x.id, at: new Date().toISOString(), ok: ok, how: a, tags: ok ? [] : ['order'] });
        draw(); var r = document.getElementById('ordresult'); if (r && r.scrollIntoView) r.scrollIntoView({ block: 'start' }); return;
      } else if (a === 'retry') { st = { picked: [], done: false, how: '' }; draw(); window.scrollTo(0, 0); return; }
      draw();
      var f = box.querySelector('.ord-pool .ord-card') || box.querySelector('[data-ord="check"]'); if (f) f.focus({ preventScroll: true });
    });
    draw();
  }
  function listRows(rowOf) {
    return '<h2 class="group-title">使う前の点検を並べる</h2><p class="muted small">8つの計測器。先にやるものから順に並べる練習です。順番は一般のやり方の案（要確認）。</p><div class="item-list">' +
      SETS.map(function (s) { return rowOf('order-' + s.tool, title(s), s.lead); }).join('') + '</div>';
  }

  window.GK_ORDER = { SETS: SETS, find: find, caseHtml: caseHtml, bind: bind, listRows: listRows, okOrder: okOrder, has: function (tool) { return SETS.some(function (s) { return s.tool === tool; }); } };
})();
