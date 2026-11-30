// しくみ図鑑：目に見えない電気の動きを、絵と動きで見る（7つ）。
// 値はどれも「見本」（接地抵抗の読み・試験器の12A・タイマーの秒数など）。本物の基準値ではない。
// 試験器は、メーカーの実物をまねない一般的な配置。
(function () {
  window.GK_FIGS = window.GK_FIGS || {};
  var SAMPLE = '<span class="fig-sample">見本</span>';

  // ---------- 静電容量 ----------
  function capacitance(el, c) {
    el.innerHTML = '<p class="fig-lead">電気を「水」、絶縁物を「ゴムの膜」と考えます。押すと水は少しだけ動いて膜がふくらみ、そこで止まります。この「ふくらんだ膜」が、たまった電気です。</p>' +
      '<svg viewBox="0 0 360 210" role="img" aria-label="水と膜のたとえ">' +
      '<rect x="20" y="40" width="320" height="120" rx="14" fill="none" stroke="#2a3d55" stroke-width="22"/>' +
      '<rect x="20" y="40" width="320" height="120" rx="14" fill="none" stroke="#1f4a7a" stroke-width="16"/>' +
      '<g id="wd"></g>' +
      '<circle cx="20" cy="100" r="22" fill="#1d3350" stroke="#e3c46b" stroke-width="2"/><text x="20" y="96" text-anchor="middle" fill="#e3c46b" font-size="10">押す</text><text x="20" y="110" text-anchor="middle" fill="#e3c46b" font-size="10">力</text>' +
      '<rect id="valve" x="90" y="146" width="40" height="28" rx="4" fill="#0f1b2b" stroke="#8f98a6"/>' +
      '<text id="valveT" x="110" y="192" text-anchor="middle" fill="#9fb3c1" font-size="11">つながっている</text>' +
      '<path id="byp" d="M250 40 V10 H110 V40" fill="none" stroke="#3fb27f" stroke-width="6" opacity=".15"/>' +
      '<text id="bypT" x="180" y="24" text-anchor="middle" fill="#3fb27f" font-size="11" opacity=".3">放電の道</text>' +
      '<rect x="326" y="70" width="28" height="60" fill="#0f1b2b"/>' +
      '<path id="mem" d="M340 70 Q340 100 340 130" stroke="#f0efec" stroke-width="3" fill="none"/>' +
      '<text x="282" y="192" text-anchor="middle" fill="#c3c2b7" font-size="11">ゴムの膜（絶縁物）</text>' +
      '</svg>' +
      '<div class="fig-ctrl"><button type="button" class="btn" id="cPush">押す（電圧をかける）</button><button type="button" class="btn" id="cOpen">外す（つながりを切る）</button><button type="button" class="btn" id="cDis">放電する</button></div>' +
      '<p class="fig-state" id="cSt" aria-live="polite">「押す」を押してください。</p>' +
      '<p class="fig-lead fig-gap">同じことを、ケーブルの断面で見ます。導線の表面に＋、外側（地面・シールド）に−がたまり、間の絶縁物の中に「坂」（電圧）ができます。</p>' +
      '<svg viewBox="0 0 360 240" role="img" aria-label="ケーブルの断面にたまる電気">' +
      '<circle cx="130" cy="120" r="96" fill="#5b4a33"/><text x="130" y="234" text-anchor="middle" fill="#c3c2b7" font-size="11">外側：地面・シールド</text>' +
      '<circle cx="130" cy="120" r="78" fill="#3a4a5c"/><circle cx="130" cy="120" r="34" fill="#e8a33c"/>' +
      '<text x="130" y="124" text-anchor="middle" fill="#3a2a10" font-size="11" font-weight="700">導線</text>' +
      '<g id="plus"></g><g id="minus"></g>' +
      '<text x="240" y="60" fill="#c3c2b7" font-size="11">灰色：絶縁物</text><text x="240" y="84" fill="#e8a33c" font-size="11">＋ 導線の表面</text><text x="240" y="108" fill="#5aa0ec" font-size="11">− 外側の内面</text>' +
      '<text x="240" y="150" fill="#f0efec" font-size="12">たまる量</text>' +
      '<rect x="240" y="158" width="100" height="12" rx="6" fill="#1d3350"/><rect id="qbar" x="240" y="158" width="0" height="12" rx="6" fill="#f0b429"/>' +
      '</svg>' +
      '<div class="fig-ctrl"><label for="clen">ケーブルの長さ</label><input id="clen" type="range" min="1" max="5" value="2"><span class="fig-big" id="clenV">ふつう</span></div>' +
      '<ul class="fig-pts"><li>長いほど・外側が近いほど、たくさんたまる（器が大きい）</li><li>「外す」だけでは膜はふくらんだまま。だから測ったあとは必ず放電</li><li>押し始めの一瞬だけ水が動く＝「ためる電流」。メガの値が最初動くのはこのため</li></ul>';
    var $ = c.$, V = 0, conn = true, dis = false, q = 0, len = 2, ph = 0;
    var names = ['', '短い', 'ふつう', '長め', '長い', 'とても長い'];
    var wd = $('wd'); for (var i = 0; i < 22; i++) wd.appendChild(c.mk('circle', { r: 3, fill: '#9fd0ff' }));
    function drawCable() {
      var n = Math.round(q * len * 3), P = $('plus'), M = $('minus'); P.textContent = ''; M.textContent = '';
      for (var i = 0; i < n; i++) {
        var a = i / n * Math.PI * 2;
        P.appendChild(c.mk('text', { x: 130 + 40 * Math.cos(a), y: 124 + 40 * Math.sin(a), 'text-anchor': 'middle', fill: '#ffd27a', 'font-size': 11, 'font-weight': 700 })).textContent = '+';
        M.appendChild(c.mk('text', { x: 130 + 72 * Math.cos(a), y: 124 + 72 * Math.sin(a), 'text-anchor': 'middle', fill: '#7fb8f5', 'font-size': 11, 'font-weight': 700 })).textContent = '−';
      }
      $('qbar').setAttribute('width', Math.min(100, q * len * 20));
    }
    function pathPos(s) {
      var L = 2 * (320 + 120), d = ((s % 1) + 1) % 1 * L;
      if (d < 320) return [20 + d, 40]; d -= 320; if (d < 120) return [340, 40 + d]; d -= 120; if (d < 320) return [340 - d, 160]; d -= 320; return [20, 160 - d];
    }
    function step(dt) {
      var target = conn && !dis ? V : (dis ? 0 : q), prev = q;
      q += (target - q) * Math.min(1, dt * 3);
      var flow = (q - prev) / Math.max(dt, 1e-3); ph += flow * dt * 0.08;
      var cs = wd.children; for (var i = 0; i < cs.length; i++) { var p = pathPos(i / cs.length + ph); cs[i].setAttribute('cx', p[0]); cs[i].setAttribute('cy', p[1]); }
      $('mem').setAttribute('d', 'M340 70 Q' + (340 + q * 26) + ' 100 340 130'); drawCable();
    }
    function upd(msg) {
      $('valve').setAttribute('fill', conn && !dis ? '#1f4a7a' : '#0f1b2b'); $('valveT').textContent = conn && !dis ? 'つながっている' : '切れている';
      $('byp').setAttribute('opacity', dis ? 1 : .15); $('bypT').setAttribute('opacity', dis ? 1 : .3);
      ['cPush', 'cOpen', 'cDis'].forEach(function (i) { $(i).classList.remove('on'); }); $(dis ? 'cDis' : (conn ? 'cPush' : 'cOpen')).classList.add('on');
      if (msg) $('cSt').textContent = msg;
      if (c.reduce) step(1);
    }
    $('cPush').addEventListener('click', function () { V = 1; conn = true; dis = false; upd('押した一瞬だけ水が動き（ためる電流）、膜がふくらんだら止まります。押し続けても、もう流れません。'); });
    $('cOpen').addEventListener('click', function () { conn = false; dis = false; upd('つながりを切っても、膜はふくらんだまま＝電気が残っています。メガを外しただけの状態です。'); });
    $('cDis').addEventListener('click', function () { dis = true; V = 0; upd('放電の道をつなぐと、水が逆向きに流れて膜が元に戻ります。これが放電です。'); });
    $('clen').addEventListener('input', function (e) { len = +e.target.value; $('clenV').textContent = names[len]; drawCable(); });
    conn = true; $('valve').setAttribute('fill', '#1f4a7a');
    step(0.016);
    if (!c.reduce) c.loop(function (dt) { step(dt); });
  }

  // ---------- メガ ----------
  function mega(el, c) {
    el.innerHTML = '<p class="fig-lead">メガは、電池の電圧を高く上げて導線と地面の間を押し、絶縁物から漏れてくるわずかな電流を測ります。</p>' +
      '<svg viewBox="0 0 360 206" role="img" aria-label="メガの中のしくみ">' +
      '<rect x="14" y="20" width="150" height="150" rx="10" fill="#0b1522" stroke="#e3c46b"/>' +
      '<text x="89" y="40" text-anchor="middle" fill="#e3c46b" font-size="12" font-weight="700">メガの中</text>' +
      '<rect x="22" y="54" width="44" height="26" rx="4" fill="#1d3350" stroke="#8f98a6"/><text x="44" y="71" text-anchor="middle" fill="#f0efec" font-size="10">電池</text>' +
      '<rect x="72" y="54" width="84" height="26" rx="4" fill="#1d3350" stroke="#8f98a6"/><text x="114" y="71" text-anchor="middle" fill="#f0efec" font-size="10">電圧を上げる</text>' +
      '<rect x="22" y="120" width="66" height="26" rx="4" fill="#1d3350" stroke="#8f98a6"/><text x="55" y="137" text-anchor="middle" fill="#f0efec" font-size="10">電流を測る</text>' +
      '<rect x="94" y="120" width="62" height="26" rx="4" fill="#1d3350" stroke="#8f98a6"/><text x="125" y="137" text-anchor="middle" fill="#f0efec" font-size="10">÷して表示</text>' +
      '<path d="M66 67 H72 M88 133 H94" stroke="#8f98a6"/>' +
      '<path d="M156 67 H200 V80" stroke="#e8a33c" stroke-width="2" fill="none"/><text x="176" y="62" fill="#e8a33c" font-size="11">L</text>' +
      '<path d="M22 133 H18 V186 H200 V172" stroke="#5aa0ec" stroke-width="2" fill="none"/><text x="172" y="200" fill="#5aa0ec" font-size="11">E（地面）</text>' +
      '<rect x="190" y="80" width="150" height="40" rx="20" fill="#3a4a5c"/><rect x="190" y="94" width="150" height="12" rx="6" fill="#e8a33c"/>' +
      '<text x="265" y="76" text-anchor="middle" fill="#c3c2b7" font-size="10">ケーブル（導線と被覆）</text>' +
      '<rect x="190" y="160" width="150" height="12" fill="#5b4a33"/><text x="265" y="155" text-anchor="middle" fill="#c3c2b7" font-size="10">地面</text>' +
      '<g id="leak"></g>' +
      '<text id="read" x="296" y="44" text-anchor="middle" fill="#f0b429" font-size="18" font-weight="700">— MΩ</text>' +
      '</svg>' +
      '<svg viewBox="0 0 360 170" role="img" aria-label="メガで流れる3つの電流">' +
      '<line x1="40" y1="140" x2="340" y2="140" stroke="#2a3d55"/><line x1="40" y1="20" x2="40" y2="140" stroke="#2a3d55"/>' +
      '<text x="190" y="162" text-anchor="middle" fill="#9fb3c1" font-size="11">時間 →（1分を縮めて表示）</text>' +
      '<path id="gCh" fill="#5aa0ec" fill-opacity=".55"/><path id="gAb" fill="#9085e9" fill-opacity=".55"/><path id="gLk" fill="#e5604f" fill-opacity=".7"/>' +
      '<rect x="220" y="16" width="10" height="10" fill="#5aa0ec"/><text x="234" y="25" fill="#c3c2b7" font-size="11">ためる電流</text>' +
      '<rect x="220" y="33" width="10" height="10" fill="#9085e9"/><text x="234" y="42" fill="#c3c2b7" font-size="11">分極の電流</text>' +
      '<rect x="220" y="50" width="10" height="10" fill="#e5604f"/><text x="234" y="59" fill="#c3c2b7" font-size="11">漏れ電流（知りたい）</text>' +
      '</svg>' +
      '<div class="fig-ctrl"><button type="button" class="btn on" id="mGood">絶縁よい</button><button type="button" class="btn" id="mBad">絶縁わるい</button><button type="button" class="btn primary" id="mGo">測る</button></div>' +
      '<p class="fig-state" id="mSt" aria-live="polite">絶縁の状態を選んで「測る」を押してください。</p>' +
      '<ul class="fig-pts"><li>最初はためる電流が大きいので値が低く、だんだん上がって落ち着く → 落ち着いてから読む</li><li>絶縁がわるいと漏れ電流が残り、値が低いまま</li><li>電流の向き：E（地面側）が＋、L（電線側）が−。電流は E から出て、地面と絶縁物を通り、L に戻る（機種の説明書でも確かめる）</li></ul>' +
      '<p class="fig-note">' + SAMPLE + '表示の値と時間は、しくみを見せるための見本です。</p>';
    var $ = c.$, good = true, T = 6;
    function iCh(t) { return 200 * Math.exp(-t / 0.35); } function iAb(t) { return 25 * Math.exp(-t / 1.6); } function iLk() { return good ? 0.5 : 50; }
    function graph(upto) {
      var X = function (t) { return 40 + t / T * 300; }, Y = function (v) { return 140 - Math.min(120, v * 0.55); }, pts = [];
      for (var t = 0; t <= upto; t += 0.05) pts.push(t);
      if (!pts.length) { ['gCh', 'gAb', 'gLk'].forEach(function (i) { $(i).setAttribute('d', ''); }); return; }
      var lk = pts.map(function (t) { return [X(t), Y(iLk())]; }), ab = pts.map(function (t) { return [X(t), Y(iLk() + iAb(t))]; }), ch = pts.map(function (t) { return [X(t), Y(iLk() + iAb(t) + iCh(t))]; });
      var base = pts.map(function (t) { return [X(t), 140]; });
      function area(top, bot) { return 'M' + top.map(function (p) { return p.join(' '); }).join(' L') + ' L' + bot.slice().reverse().map(function (p) { return p.join(' '); }).join(' L') + 'Z'; }
      $('gLk').setAttribute('d', area(lk, base)); $('gAb').setAttribute('d', area(ab, lk)); $('gCh').setAttribute('d', area(ch, ab));
    }
    function reading(t) { var R = 500 / (iCh(t) + iAb(t) + iLk()); return R >= 1000 ? '1000MΩ超' : R.toFixed(R < 10 ? 1 : 0) + 'MΩ'; }
    function leak() { var g = $('leak'); g.textContent = ''; var n = good ? 1 : 6; for (var i = 0; i < n; i++) g.appendChild(c.mk('path', { d: 'M' + (205 + i * 22) + ' 122 v30', stroke: '#e5604f', 'stroke-width': 2 })); }
    function fin() { $('mSt').textContent = good ? 'ためる電流と分極の電流が消えると、漏れはごくわずか。値は高く落ち着きます（絶縁よい）。' : 'ためる電流が消えても漏れ電流が残るので、値は低いまま落ち着きます（絶縁わるい）。'; }
    function choose(g) { good = g; $('mGood').classList.toggle('on', g); $('mBad').classList.toggle('on', !g); leak(); c.stopAll(); graph(0); $('read').textContent = '— MΩ'; $('mSt').textContent = '「測る」を押してください。'; }
    $('mGood').addEventListener('click', function () { choose(true); });
    $('mBad').addEventListener('click', function () { choose(false); });
    $('mGo').addEventListener('click', function () {
      c.stopAll();
      if (c.reduce) { graph(T); $('read').textContent = reading(T); fin(); return; }
      var mt = 0; $('mSt').textContent = '測定中…最初は値が低く、だんだん上がっていきます。';
      c.loop(function (dt) { mt = Math.min(T, mt + dt); graph(mt); $('read').textContent = reading(mt); if (mt >= T) { fin(); return false; } });
    });
    leak();
  }

  // ---------- 接地抵抗計 ----------
  function earth(el, c) {
    el.innerHTML = '<p class="fig-lead">測りたい接地極（E）から、遠くの補助極（C）へ交流の電流を流します。その途中に打ったもう1本の補助極（P）とEの間の電圧を測り、電圧÷電流で接地抵抗を出します。</p>' +
      '<svg viewBox="0 0 360 250" role="img" aria-label="接地抵抗の3本の極と地面の電圧">' +
      '<rect x="20" y="20" width="110" height="40" rx="8" fill="#1d3350" stroke="#e3c46b"/><text x="75" y="44" text-anchor="middle" fill="#e3c46b" font-size="12">接地抵抗計</text>' +
      '<rect x="10" y="100" width="340" height="140" fill="#3b2f22"/><line x1="10" y1="100" x2="350" y2="100" stroke="#5b8a3a" stroke-width="4"/>' +
      '<g id="curr" opacity=".5"></g>' +
      '<rect x="38" y="96" width="6" height="70" fill="#c0c6ce"/><text x="41" y="90" text-anchor="middle" fill="#f0efec" font-size="12">E</text>' +
      '<rect id="pRod" x="178" y="96" width="6" height="48" fill="#9085e9"/><text id="pT" x="181" y="90" text-anchor="middle" fill="#9085e9" font-size="12">P</text>' +
      '<rect x="318" y="96" width="6" height="48" fill="#e8a33c"/><text x="321" y="90" text-anchor="middle" fill="#e8a33c" font-size="12">C</text>' +
      '<path d="M44 60 V96" stroke="#c0c6ce" stroke-width="2"/>' +
      '<path id="pW" d="M110 60 V74 H181 V96" stroke="#9085e9" stroke-width="2" fill="none"/>' +
      '<path d="M130 50 H321 V96" stroke="#e8a33c" stroke-width="2" fill="none"/>' +
      '<path id="pot" fill="none" stroke="#f0b429" stroke-width="2.5"/><circle id="pDot" r="5" fill="#9085e9"/>' +
      '<text x="346" y="236" text-anchor="end" fill="#f0b429" font-size="11">黄色：地面の電圧（Eから見た高さ）</text>' +
      '</svg>' +
      '<div class="fig-ctrl"><label for="ppos">Pの位置</label><input id="ppos" type="range" min="6" max="94" value="50"><span class="fig-big" id="pposV">中間</span></div>' +
      '<p class="fig-state" id="eSt" aria-live="polite"></p>' +
      '<ul class="fig-pts"><li>Eのすぐ近くとCのすぐ近くは、地面の電圧が急に変わる。間の平らな所にPを置くと値が安定する</li><li>E・P・Cはほぼ一直線に、間隔は説明書どおり（例：10mずつ）</li><li>交流を使うのは、直流だと地面の水分で電極に逆向きの電圧ができて値がずれるため</li><li>測る前に「地電圧」（地面にもともと出ている電圧）を確かめる</li></ul>' +
      '<p class="fig-note">' + SAMPLE + '読みの数値は見本です。接地の種類ごとの基準値は、技術基準の解釈で確かめてください。</p>';
    var $ = c.$, xE = 41, xC = 321, r0 = 6;
    function phi(x) { return 1 / (Math.abs(x - xE) + r0) - 1 / (Math.abs(xC - x) + r0); }
    var phiE = phi(xE), phiC = phi(xC);
    function yOf(x) { return 110 + (phiE - phi(x)) / (phiE - phiC) * 110; }
    var d = ''; for (var x = xE; x <= xC; x += 2) d += (d ? 'L' : 'M') + x + ' ' + yOf(x).toFixed(1); $('pot').setAttribute('d', d);
    for (var k = 1; k <= 4; k++) { var h = k * 24; $('curr').appendChild(c.mk('path', { d: 'M' + (xE + 3) + ' 110 C ' + (xE + 40) + ' ' + (110 + h * 1.4) + ', ' + (xC - 40) + ' ' + (110 + h * 1.4) + ', ' + xC + ' 110', fill: 'none', stroke: '#e8a33c', 'stroke-width': 1, 'stroke-dasharray': '3 4' })); }
    function setP(pct) {
      var x = xE + (xC - xE) * pct / 100;
      $('pRod').setAttribute('x', x - 3); $('pT').setAttribute('x', x); $('pW').setAttribute('d', 'M110 60 V74 H' + x + ' V96');
      $('pDot').setAttribute('cx', x); $('pDot').setAttribute('cy', yOf(x));
      var val = (phiE - phi(x)) / (phiE - phi(xE + (xC - xE) * 0.5));
      $('pposV').textContent = pct < 30 ? 'Eに近い' : pct > 70 ? 'Cに近い' : '中間';
      $('eSt').textContent = '読み：約' + (val * 25).toFixed(1) + 'Ω（見本の値）　' + (pct < 30 ? 'Eに近すぎて小さく出ます。' : pct > 70 ? 'Cに近すぎて大きく出ます。' : '平らな所なので、少し動かしても値がほとんど変わりません。');
    }
    $('ppos').addEventListener('input', function (e) { setP(+e.target.value); });
    setP(50);
  }

  // ---------- クランプ ----------
  function clamp(el, c) {
    el.innerHTML = '<p class="fig-lead">電線に電流が流れると、まわりに輪の形の「磁界」ができます。クランプは電線をはさんで、この磁界の強さから電流を知ります。線を切らずに測れます。</p>' +
      '<svg viewBox="0 0 360 230" role="img" aria-label="クランプで電線をはさむ図">' +
      '<path d="M180 30 A80 80 0 1 1 179 30" fill="none" stroke="#c0c6ce" stroke-width="16" stroke-dasharray="470 30" transform="rotate(-80 180 110)"/>' +
      '<text x="180" y="214" text-anchor="middle" fill="#c3c2b7" font-size="11">クランプの先（鉄心）</text>' +
      '<g id="rings"></g><g id="wires"></g>' +
      '<rect x="262" y="16" width="86" height="38" rx="6" fill="#0b1522" stroke="#e3c46b"/>' +
      '<text id="clRead" x="305" y="41" text-anchor="middle" fill="#f0b429" font-size="15" font-weight="700">0.0 A</text>' +
      '</svg>' +
      '<div class="fig-ctrl"><button type="button" class="btn on" id="k1">1本だけ</button><button type="button" class="btn" id="k2">行きと帰りの2本</button><button type="button" class="btn" id="k3">2本＋漏れ</button></div>' +
      '<p class="fig-state" id="kSt" aria-live="polite"></p>' +
      '<ul class="fig-pts"><li>行きと帰りを一緒にはさむと、磁界が打ち消し合って0。漏れがあると、その差だけが残る → 漏れ電流を測る使い方</li><li>これはZCT（零相変流器）と同じ考え方。3本まとめて囲み、差が出たら地絡</li><li>交流用は変化する磁界しか測れない。直流を測るには直流対応のクランプが必要</li></ul>' +
      '<p class="fig-note">' + SAMPLE + '表示の電流は見本の値です。</p>';
    var $ = c.$;
    function draw(km) {
      var R = $('rings'), W = $('wires'); R.textContent = ''; W.textContent = '';
      var wires = km === 1 ? [[180, 110, 1]] : [[160, 110, 1], [200, 110, km === 3 ? -0.85 : -1]];
      wires.forEach(function (w) {
        W.appendChild(c.mk('circle', { cx: w[0], cy: w[1], r: 12, fill: '#e8a33c' }));
        W.appendChild(c.mk('text', { x: w[0], y: w[1] + 5, 'text-anchor': 'middle', fill: '#3a2a10', 'font-size': 14, 'font-weight': 700 })).textContent = w[2] > 0 ? '⊙' : '⊗';
      });
      var net = wires.reduce(function (s, w) { return s + w[2]; }, 0), n = Math.round(Math.abs(net) * 4);
      for (var i = 1; i <= n; i++) R.appendChild(c.mk('circle', { cx: 180, cy: 110, r: 20 + i * 12, fill: 'none', stroke: '#5aa0ec', 'stroke-width': 1.5, 'stroke-dasharray': '5 4', opacity: 1 - i * 0.15 }));
      $('clRead').textContent = km === 1 ? '10.0 A' : km === 2 ? '0.0 A' : '1.5 A';
      $('kSt').textContent = km === 1 ? '1本だけはさむと、その電線の磁界がそのまま伝わり、流れている電流が分かります。' : km === 2 ? '行き（⊙）と帰り（⊗）は向きが逆なので、磁界が打ち消し合って0になります。' : '帰りが少し足りない（どこかへ漏れている）と、打ち消しきれずに差が残ります。これが漏れ電流です。';
      ['k1', 'k2', 'k3'].forEach(function (id, j) { $(id).classList.toggle('on', j + 1 === km); });
    }
    ['k1', 'k2', 'k3'].forEach(function (id, j) { $(id).addEventListener('click', function () { draw(j + 1); }); });
    draw(1);
  }

  // ---------- 耐圧試験 ----------
  function withstand(el, c) {
    el.innerHTML = '<p class="fig-lead">ふだんより高い電圧を一定時間かけて、絶縁が破れないかを確かめます。ケーブルは大きな「器」なので、交流でかけると充電の電流が多く流れます。</p>' +
      '<svg viewBox="0 0 360 230" role="img" aria-label="耐圧試験のつながり">' +
      '<rect x="10" y="80" width="56" height="40" rx="6" fill="#1d3350" stroke="#8f98a6"/><text x="38" y="98" text-anchor="middle" fill="#f0efec" font-size="10">電源</text><text x="38" y="112" text-anchor="middle" fill="#c3c2b7" font-size="10">100V</text>' +
      '<rect x="80" y="80" width="62" height="40" rx="6" fill="#1d3350" stroke="#8f98a6"/><text x="111" y="98" text-anchor="middle" fill="#f0efec" font-size="10">電圧を</text><text x="111" y="112" text-anchor="middle" fill="#f0efec" font-size="10">調整</text>' +
      '<rect x="156" y="80" width="62" height="40" rx="6" fill="#1d3350" stroke="#e5604f"/><text x="187" y="98" text-anchor="middle" fill="#f0efec" font-size="10">高い電圧</text><text x="187" y="112" text-anchor="middle" fill="#f0efec" font-size="10">に上げる</text>' +
      '<path d="M66 100 H80 M142 100 H156" stroke="#8f98a6"/><path d="M218 100 H250" stroke="#e5604f" stroke-width="3"/>' +
      '<rect x="250" y="84" width="96" height="32" rx="16" fill="#3a4a5c"/><rect x="250" y="95" width="96" height="10" rx="5" fill="#e8a33c"/>' +
      '<text x="298" y="78" text-anchor="middle" fill="#c3c2b7" font-size="10">ケーブル（器）</text>' +
      '<g id="chg"></g>' +
      '<g id="reac" opacity=".3"><path d="M234 100 V150" stroke="#3fb27f" stroke-width="2"/><path d="M226 150 q8 6 16 0 q-8 6 -16 12 q8 6 16 0" fill="none" stroke="#3fb27f" stroke-width="2"/><text x="246" y="166" fill="#3fb27f" font-size="10">補償リアクトル</text></g>' +
      '<text x="20" y="38" fill="#c3c2b7" font-size="11">かけている電圧</text><rect x="20" y="46" width="140" height="10" rx="5" fill="#1d3350"/><rect id="vBar" x="20" y="46" width="0" height="10" rx="5" fill="#e5604f"/>' +
      '<text x="190" y="38" fill="#c3c2b7" font-size="11">電源から流れる電流</text><rect x="190" y="46" width="150" height="10" rx="5" fill="#1d3350"/><rect id="iBar" x="190" y="46" width="0" height="10" rx="5" fill="#f0b429"/>' +
      '<rect id="keep" x="236" y="70" width="118" height="110" rx="8" fill="none" stroke="#e5604f" stroke-dasharray="6 4" opacity=".3"/>' +
      '<text id="keepT" x="295" y="196" text-anchor="middle" fill="#e5604f" font-size="11" opacity=".3">近づかない範囲</text>' +
      '<text id="tTimer" x="20" y="200" fill="#f0b429" font-size="14" font-weight="700">時間 0:00</text>' +
      '</svg>' +
      '<div class="fig-ctrl"><label for="hv">電圧を上げる</label><input id="hv" type="range" min="0" max="100" value="0"><span class="fig-big" id="hvV">0%</span></div>' +
      '<div class="fig-ctrl"><button type="button" class="btn" id="rOn">補償リアクトルを入れる</button><button type="button" class="btn" id="hvGo">10分かける</button><button type="button" class="btn" id="hvDis">終わって放電</button></div>' +
      '<p class="fig-state" id="hSt" aria-live="polite">つまみで、試験の電圧までゆっくり上げてください。</p>' +
      '<ul class="fig-pts"><li>高圧の交流の試験は、最大使用電圧の1.5倍を10分間（<b>高圧6,600Vの設備の例</b>で10,350V。低圧の蓄電所の値ではない）</li><li>ケーブルは器が大きく、充電の電流が多い → 補償リアクトルで打ち消すか、直流で行う</li><li>終わったら、メガ以上にしっかり放電・検電。主に竣工検査で行い、年次点検ではふつう行わない</li></ul>' +
      '<p class="fig-note">1万V級を扱う試験です。この画面はしくみの説明で、時間は縮めて見せています。実際の手順・判定は、試験器の説明書と社内の手順書で確かめてください。<span class="fig-chk">要確認</span></p>';
    var $ = c.$, hv = 0, reac = false, running = false;
    function draw() {
      $('vBar').setAttribute('width', 140 * hv / 100); $('iBar').setAttribute('width', 150 * hv / 100 * (reac ? 0.12 : 1)); $('hvV').textContent = hv + '%';
      var g = $('chg'); g.textContent = ''; var n = Math.round(hv / 100 * 8);
      for (var i = 0; i < n; i++) g.appendChild(c.mk('text', { x: 258 + i * 11, y: 128, fill: '#ffd27a', 'font-size': 10 })).textContent = '+';
      $('reac').setAttribute('opacity', reac ? 1 : .3); $('keep').setAttribute('opacity', hv > 0 ? 1 : .3); $('keepT').setAttribute('opacity', hv > 0 ? 1 : .3);
      $('rOn').classList.toggle('on', reac);
    }
    $('hv').addEventListener('input', function (e) {
      if (running) { e.target.value = hv; $('hSt').textContent = '試験中は電圧を動かさないでください。'; return; }
      hv = +e.target.value; draw();
      $('hSt').textContent = hv < 100 ? '電圧を上げるほど、ケーブルにたまる量と、電源から流れる充電の電流が増えます。' : (reac ? '試験電圧に達しました。リアクトルで打ち消しているので、電源からの電流は小さくて済みます。' : '試験電圧に達しました。充電の電流が大きく、試験器の力が足りないことがあります。');
    });
    $('rOn').addEventListener('click', function () { reac = !reac; draw(); $('hSt').textContent = reac ? '補償リアクトルは、ケーブル（器）の充電の電流を打ち消す働きをします。電源から流れる電流が小さくなりました。' : 'リアクトルを外すと、充電の電流をすべて電源が受け持ちます。'; });
    $('hvGo').addEventListener('click', function () {
      if (hv < 100) { $('hSt').textContent = '先に、つまみで電圧を100%（試験電圧）まで上げてください。'; return; }
      c.stopAll(); running = true;
      var done = function () { running = false; $('tTimer').textContent = '時間 10:00'; $('hSt').textContent = '10分間、絶縁が破れずに耐えました（合格の見本）。このあと放電します。'; };
      if (c.reduce) { done(); return; }
      var ht = 0; $('hSt').textContent = '試験中（時間は縮めて表示）。';
      c.loop(function (dt) { ht += dt * 1.2; var s = Math.min(600, Math.round(ht * 60)); $('tTimer').textContent = '時間 ' + Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); if (ht >= 10) { done(); return false; } });
    });
    $('hvDis').addEventListener('click', function () {
      c.stopAll(); running = false; hv = 0; $('hv').value = 0; draw(); $('tTimer').textContent = '時間 0:00';
      $('hSt').textContent = '電圧を0まで下げてから、放電棒で導線と地面をつないで放電し、検電してから近づきます。ケーブルの器が大きいので、メガのときより念入りに。';
    });
    draw();
  }

  // ---------- 試験器のボタン ----------
  function tester(el, c) {
    el.innerHTML = '<p class="fig-lead">継電器試験器のよくある部品を、一般的な配置で描いています（メーカーや機種で名前・場所は違います）。部品を押すと、役目となぜ必要かが出ます。</p>' +
      '<svg id="panel" viewBox="0 0 360 250" role="img" aria-label="継電器試験器の前面（一般的な配置）">' +
      '<rect x="6" y="6" width="348" height="238" rx="12" fill="#c9ced4" stroke="#8f98a6"/>' +
      '<g class="fig-part" data-p="pw" tabindex="0" role="button" aria-label="電源"><rect x="20" y="20" width="44" height="30" rx="5" fill="#2b3440"/><text x="42" y="40" text-anchor="middle" fill="#f0efec" font-size="11">電源</text></g>' +
      '<g class="fig-part" data-p="out" tabindex="0" role="button" aria-label="電流出力の端子"><circle cx="88" cy="35" r="13" fill="#2b3440" stroke="#e5604f" stroke-width="3"/><text x="88" y="64" text-anchor="middle" fill="#2b3440" font-size="10.5">電流出力</text></g>' +
      '<g class="fig-part" data-p="stop" tabindex="0" role="button" aria-label="ストップ信号の端子"><circle cx="146" cy="35" r="13" fill="#2b3440" stroke="#3fb27f" stroke-width="3"/><text x="146" y="64" text-anchor="middle" fill="#2b3440" font-size="10.5">ストップ信号</text></g>' +
      '<g class="fig-part" data-p="aux" tabindex="0" role="button" aria-label="補助電源の出力"><circle cx="202" cy="35" r="13" fill="#2b3440" stroke="#5aa0ec" stroke-width="3"/><text x="202" y="64" text-anchor="middle" fill="#2b3440" font-size="10.5">補助電源</text></g>' +
      '<g class="fig-part" data-p="tim" tabindex="0" role="button" aria-label="タイマー"><rect x="236" y="20" width="106" height="34" rx="4" fill="#10202c"/><text id="timTxt" x="289" y="44" text-anchor="middle" fill="#ff7a5c" font-size="18" font-family="monospace">0.000</text></g>' +
      '<g class="fig-part" data-p="am" tabindex="0" role="button" aria-label="電流計"><rect x="20" y="78" width="150" height="74" rx="6" fill="#f4f1e6" stroke="#2b3440"/><path d="M36 140 A60 60 0 0 1 154 140" fill="none" stroke="#2b3440"/><line id="needle" x1="95" y1="146" x2="44" y2="128" stroke="#e5604f" stroke-width="2"/><text x="95" y="96" text-anchor="middle" fill="#2b3440" font-size="11">電流計（A）</text></g>' +
      '<g class="fig-part" data-p="rng" tabindex="0" role="button" aria-label="電流切替"><circle cx="215" cy="115" r="22" fill="#2b3440"/><line id="rngPtr" x1="215" y1="115" x2="215" y2="96" stroke="#f0efec" stroke-width="3"/><text x="215" y="152" text-anchor="middle" fill="#2b3440" font-size="10.5">電流切替</text></g>' +
      '<g class="fig-part" data-p="adj" tabindex="0" role="button" aria-label="電流調整"><circle cx="294" cy="115" r="32" fill="#1a1f26"/><line id="adjPtr" x1="294" y1="115" x2="270" y2="130" stroke="#f0efec" stroke-width="3"/><text x="294" y="162" text-anchor="middle" fill="#2b3440" font-size="10.5">電流調整</text></g>' +
      '<g class="fig-part" data-p="ph" tabindex="0" role="button" aria-label="相切替"><rect x="20" y="176" width="56" height="28" rx="4" fill="#2b3440"/><text x="48" y="194" text-anchor="middle" fill="#f0efec" font-size="11">相切替</text></g>' +
      '<g class="fig-part" data-p="mode" tabindex="0" role="button" aria-label="設定と試験の切り替え"><rect x="88" y="176" width="86" height="28" rx="4" fill="#2b3440"/><text id="modeTxt" x="131" y="194" text-anchor="middle" fill="#f0b429" font-size="11">［設定］｜試験</text></g>' +
      '<g class="fig-part" data-p="on" tabindex="0" role="button" aria-label="ONボタン"><rect x="190" y="174" width="50" height="34" rx="6" fill="#d23c2f"/><text x="215" y="195" text-anchor="middle" fill="#fff" font-size="11">ON</text></g>' +
      '<g class="fig-part" data-p="off" tabindex="0" role="button" aria-label="OFFボタン"><rect x="250" y="174" width="50" height="34" rx="6" fill="#2e9b5c"/><text x="275" y="195" text-anchor="middle" fill="#fff" font-size="11">OFF</text></g>' +
      '<text x="180" y="232" text-anchor="middle" fill="#56606c" font-size="9">（一般的な配置の見本・メーカーの実物とは違います）</text>' +
      '</svg>' +
      '<p class="fig-state" id="pInfo" aria-live="polite">部品を押してください。</p>' +
      '<p class="fig-lead fig-gap"><b>やってみる：</b>限時の試験（整定の300%で、何秒で動くかを測る）</p>' +
      '<div class="fig-ctrl"><span class="fig-label">電流切替</span><button type="button" class="btn" data-r="5">5A</button><button type="button" class="btn" data-r="25">25A</button></div>' +
      '<div class="fig-ctrl"><label for="adjS">電流調整</label><input id="adjS" type="range" min="0" max="100" value="0"><span class="fig-big" id="adjV">—</span></div>' +
      '<p class="fig-state guide" id="guide" aria-live="polite"></p>' +
      '<p class="fig-note">' + SAMPLE + 'ここでは整定（タップ）を4A、目標は300%＝12Aとしています（見本）。タイマーの秒数も見本です。手順の細かい点は試験器の説明書に従ってください。</p>';
    var $ = c.$;
    var PI = {
      pw: ['電源', '試験器そのものの電源を入れる。', 'まず入れる。終わったら切る。'],
      out: ['電流出力の端子', '試験用の電流を出す差し口。リレーの試験端子へつなぐ。', 'ここから出る電流が「事故の代わり」になる。'],
      stop: ['ストップ信号の端子', 'リレーの接点をつなぐ。接点が閉じた瞬間にタイマーが止まる。', '何秒で動いたかを測るために必要。'],
      aux: ['補助電源の出力', 'デジタル形リレーの電源や、遮断器を切る回路の電源として使う。', '停電中はリレーや遮断器を動かす電気がないため。'],
      tim: ['タイマー（時間の表示）', '電流を流し始めてからリレーが動くまでの時間を表示する。', '限時の試験・瞬時の試験の結果になる。'],
      am: ['電流計', 'いま流れている電流の大きさを見る。', '狙った電流（例：整定の300%）に合わせるため。'],
      rng: ['電流切替（レンジ）', '測る範囲を切り替える。小さい電流を正確に、大きい電流も流せるように。', '整定値や試験の倍率に合わせて選ぶ。小さいレンジで大電流を流さない。'],
      adj: ['電流調整のつまみ', '流す電流の大きさを、0から少しずつ上げ下げする。', '最小動作電流の試験では、ゆっくり回して動き始める所を探す。'],
      ph: ['相切替', 'どの相（R相・T相など）のリレーを試験するかを選ぶ。', '相ごとにリレーがあるため。'],
      mode: ['設定｜試験の切り替え', '「設定」で電流の大きさを先に合わせ、「試験」に切り替えて本番の測定をする。', '狙った大きさの電流を、最初から一気に流さないと時間が正しく測れないため。'],
      on: ['ONボタン', '試験の電流を流し始める。「試験」のときはタイマーも同時に動き出す。', '押す前に、電流の大きさが合っているか確かめる。'],
      off: ['OFFボタン', '試験の電流を止める。', 'リレーが動いたら、すぐ止める。流しっぱなしにしない。'] };
    var TARGET = 12, OPT = 2.8; // 見本：整定4Aの300%＝12A、動作時間2.8秒
    var P;
    function fresh() { P = { pw: false, rng: 0, mode: '設定', on: false, adj: 0, done: false, t: -1 }; }
    fresh();
    function amps() { return P.rng ? P.adj / 100 * P.rng : 0; }
    function needle() {
      var max = P.rng || 25, f = Math.min(1, P.on ? amps() / max : 0), ang = Math.PI * (1 - f);
      $('needle').setAttribute('x2', 95 + 52 * Math.cos(ang)); $('needle').setAttribute('y2', 146 - 52 * Math.sin(ang));
      var aa = Math.PI * (1.2 - P.adj / 100 * 1.4);
      $('adjPtr').setAttribute('x2', 294 + 26 * Math.cos(aa)); $('adjPtr').setAttribute('y2', 115 - 26 * Math.sin(aa));
      $('rngPtr').setAttribute('x2', P.rng === 25 ? 233 : P.rng === 5 ? 197 : 215); $('rngPtr').setAttribute('y2', P.rng ? 105 : 96);
      $('modeTxt').textContent = P.mode === '設定' ? '［設定］｜試験' : '設定｜［試験］';
      $('adjV').textContent = P.rng ? amps().toFixed(1) + 'A' : '—';
      el.querySelectorAll('[data-r]').forEach(function (b) { b.classList.toggle('on', +b.getAttribute('data-r') === P.rng); });
    }
    function G(t, warn) { $('guide').textContent = t; $('guide').classList.toggle('stop', !!warn); }
    function guideNext() {
      if (!P.pw) return G('1. 電源を入れます（図の「電源」を押す）。');
      if (!P.rng) return G('2. 電流切替で、12Aを流せるレンジを選びます（下の「25A」）。');
      if (P.mode === '設定' && Math.abs(amps() - TARGET) > 0.3) return G(P.on ? '4. 電流調整のつまみを回して、電流計を12Aに合わせます。' : '3. 「設定」のまま、図の ON を押して電流を出します。');
      if (P.mode === '設定') return G(P.on ? '5. 12Aに合いました。OFF を押してから、「設定｜試験」を押して「試験」に切り替えます。' : '5. 「設定｜試験」を押して「試験」に切り替えます。');
      if (!P.on && !P.done) return G('6. 「試験」で ON を押すと、12Aが一気に流れてタイマーが動き出します。');
      if (P.done) return G('7. リレーが動いてタイマーが止まりました。OFF を押し、時間を特性表と比べます。');
      return G('測定中…');
    }
    function act(k) {
      if (k === 'pw') { var was = P.pw; fresh(); P.pw = !was; $('adjS').value = 0; $('timTxt').textContent = '0.000'; c.stopAll(); }
      if (!P.pw && k !== 'pw') { needle(); return G('先に電源を入れてください。', true); }
      if (k === 'mode') { if (P.on) return G('電流を流したまま切り替えないでください。先に OFF。', true); P.mode = P.mode === '設定' ? '試験' : '設定'; P.done = false; P.t = -1; $('timTxt').textContent = '0.000'; }
      if (k === 'on') {
        if (!P.rng) return G('先に電流切替を選んでください。', true);
        if (P.mode === '試験') {
          if (Math.abs(amps() - TARGET) > 0.3) return G('「試験」の前に、「設定」で12Aに合わせてください。', true);
          P.on = true; P.t = 0; P.done = false; run();
        } else P.on = true;
      }
      if (k === 'off') { P.on = false; c.stopAll(); if (!P.done) P.t = -1; }
      needle(); guideNext();
    }
    function run() {
      if (c.reduce) { P.t = OPT; P.done = true; $('timTxt').textContent = OPT.toFixed(3); return; }
      c.loop(function (dt) { if (!P.on) return false; P.t += dt; $('timTxt').textContent = P.t.toFixed(3); if (P.t >= OPT) { P.done = true; $('timTxt').textContent = OPT.toFixed(3); needle(); guideNext(); return false; } });
    }
    function info(k) {
      var d = PI[k], box = $('pInfo'); box.textContent = '';
      var b = document.createElement('b'); b.textContent = d[0];
      box.appendChild(b); box.appendChild(document.createElement('br')); box.appendChild(document.createTextNode('役目：' + d[1]));
      box.appendChild(document.createElement('br')); box.appendChild(document.createTextNode('なぜ：' + d[2]));
    }
    el.querySelectorAll('.fig-part').forEach(function (g) {
      function go() { var k = g.getAttribute('data-p'); info(k); act(k); }
      g.addEventListener('click', go);
      g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    });
    el.querySelectorAll('[data-r]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (!P.pw) return G('先に電源を入れてください。', true);
        if (P.on) return G('電流を流したままレンジを変えないでください。先に OFF。', true);
        P.rng = +b.getAttribute('data-r'); needle(); guideNext();
      });
    });
    $('adjS').addEventListener('input', function (e) {
      if (!P.pw) { e.target.value = 0; return G('先に電源を入れてください。', true); }
      if (P.mode === '試験') { e.target.value = P.adj; return G('「試験」のときは、つまみを動かさないでください。', true); }
      P.adj = +e.target.value; needle(); guideNext();
    });
    needle(); guideNext();
  }

  // ---------- PAS・SOG ----------
  function pas(el, c) {
    var WR = [['pwr', '制御電源', '#5aa0ec', '制御装置を動かす電気。PASの中の変圧器などから取る（機種による）。これが無いと、PASを切る命令が出せない。'],
      ['zct', 'ZCTの信号', '#f0b429', 'PASの中のZCTから、零相電流（Io）を制御装置へ送る。地絡を見つける線。'],
      ['zpd', 'ZPDの信号', '#9085e9', 'DGR形のときだけ。零相電圧（Vo）を送る。地絡の向きを見分けるのに使う。'],
      ['trip', '引きはずしの命令', '#e5604f', '制御装置からPASへ「切れ」と命令する線。'],
      ['ind', '開閉の表示・警報', '#3fb27f', 'PASが入か切かを制御装置や盤に知らせる。警報を出す線もある。']];
    el.innerHTML = '<p class="fig-lead">PASは電柱の上にある、電力会社と構内の境目の開閉器です。SOG制御装置は、PASの中のZCT（とZPD）からの信号を見て、PASを切るかどうかを決めます。線は役目ごとに5種類あります。線の種類を押してください。</p>' +
      '<svg viewBox="0 0 360 330" role="img" aria-label="PASとSOG制御装置の結線">' +
      '<text x="12" y="20" fill="#c3c2b7" font-size="11">電力会社の線</text><line x1="12" y1="30" x2="348" y2="30" stroke="#e8a33c" stroke-width="3"/>' +
      '<line x1="60" y1="30" x2="60" y2="330" stroke="#6b5a45" stroke-width="10"/><text x="60" y="324" text-anchor="middle" fill="#c3c2b7" font-size="10">電柱</text>' +
      '<path id="mainIn" d="M110 30 V60" stroke="#e8a33c" stroke-width="3"/>' +
      '<rect x="80" y="60" width="90" height="56" rx="8" fill="#1d3350" stroke="#e3c46b"/>' +
      '<text x="125" y="80" text-anchor="middle" fill="#e3c46b" font-size="13" font-weight="700">PAS</text>' +
      '<text x="125" y="96" text-anchor="middle" fill="#c3c2b7" font-size="9">中にZCT</text><text x="125" y="108" text-anchor="middle" fill="#c3c2b7" font-size="9">（DGR形はZPDも）</text>' +
      '<text id="pasState" x="176" y="74" fill="#3fb27f" font-size="12">入</text>' +
      '<rect x="182" y="84" width="30" height="24" rx="4" fill="#1d3350" stroke="#8f98a6"/><text x="197" y="100" text-anchor="middle" fill="#c3c2b7" font-size="9">LA</text><path d="M170 96 H182" stroke="#8f98a6"/>' +
      '<path id="mainOut" d="M125 116 V160 H300 V330" stroke="#e8a33c" stroke-width="3" fill="none"/><text x="306" y="200" fill="#c3c2b7" font-size="10">構内へ</text>' +
      '<g id="wires7"></g>' +
      '<rect x="80" y="230" width="120" height="70" rx="8" fill="#0b1522" stroke="#e3c46b"/>' +
      '<text x="140" y="252" text-anchor="middle" fill="#e3c46b" font-size="12" font-weight="700">SOG制御装置</text>' +
      '<text id="sogState" x="140" y="272" text-anchor="middle" fill="#9fb3c1" font-size="11">見張り中</text><text x="140" y="290" text-anchor="middle" fill="#9fb3c1" font-size="9">試験端子あり</text>' +
      '<rect x="230" y="40" width="110" height="34" rx="6" fill="#1d3350" stroke="#8f98a6"/>' +
      '<text x="285" y="56" text-anchor="middle" fill="#c3c2b7" font-size="9">電力会社の変電所</text><text id="utilSt" x="285" y="68" text-anchor="middle" fill="#3fb27f" font-size="10">遮断器：入</text>' +
      '<g id="fault7" visibility="hidden"><path d="M300 240 l12 -10 l-6 14 l12 -6" stroke="#e5604f" stroke-width="3" fill="none"/><text id="fault7T" x="318" y="262" fill="#e5604f" font-size="11" text-anchor="end">事故</text></g>' +
      '</svg>' +
      '<div class="fig-ctrl" id="wb">' + WR.map(function (w) { return '<button type="button" class="btn wire-btn" data-w="' + w[0] + '" style="border-color:' + w[2] + ';color:' + w[2] + '">' + w[1] + '</button>'; }).join('') + '</div>' +
      '<p class="fig-state" id="wInfo" aria-live="polite">線の種類を押すと、その線が光ります。</p>' +
      '<p class="fig-lead fig-gap"><b>事故が起きたときの動き</b></p>' +
      '<div class="fig-ctrl"><button type="button" class="btn" id="sG">構内で地絡</button><button type="button" class="btn" id="sO">構内で短絡（大電流）</button><button type="button" class="btn" id="sR">元に戻す</button></div>' +
      '<p class="fig-state" id="sSt" aria-live="polite">ボタンを押してください。</p>' +
      '<ul class="fig-pts"><li>G（地絡）：地絡の電流は小さいので、PASがすぐ自分で切る</li><li>SO（過電流の蓄勢トリップ）：短絡の大電流はPASでは切れない。いったん切るのをがまん（ロック）し、電力会社の遮断器が切れて電気が来なくなった瞬間にPASを開く</li><li>こうして事故の構内だけを切り離し、電力会社が電気を戻したとき、ほかの家や工場は停電が続かない</li></ul>' +
      '<p class="fig-note">線の本数・色・端子の名前は、PASと制御装置の機種で違います。実際の結線は説明書と現場の図面で確かめてください。</p>';
    var $ = c.$;
    WR.forEach(function (w, i) { $('wires7').appendChild(c.mk('path', { id: 'w_' + w[0], d: 'M' + (100 + i * 16) + ' 116 V230', stroke: w[2], 'stroke-width': 3, opacity: .35 })); });
    $('wb').addEventListener('click', function (e) {
      var b = e.target.closest('[data-w]'); if (!b) return; var k = b.getAttribute('data-w'), w = WR.filter(function (x) { return x[0] === k; })[0];
      WR.forEach(function (x) { $('w_' + x[0]).setAttribute('opacity', x[0] === k ? 1 : .15); });
      $('wInfo').textContent = w[1] + '：' + w[3];
    });
    function col(id, t, f) { $(id).textContent = t; $(id).setAttribute('fill', f); }
    function reset() {
      c.clearLater(); col('pasState', '入', '#3fb27f'); col('sogState', '見張り中', '#9fb3c1'); col('utilSt', '遮断器：入', '#3fb27f');
      $('fault7').setAttribute('visibility', 'hidden'); ['mainIn', 'mainOut'].forEach(function (i) { $(i).setAttribute('stroke', '#e8a33c'); });
      $('sSt').textContent = 'ボタンを押してください。'; WR.forEach(function (x) { $('w_' + x[0]).setAttribute('opacity', .35); });
    }
    $('sG').addEventListener('click', function () {
      reset(); $('fault7').setAttribute('visibility', 'visible'); $('fault7T').textContent = '地絡';
      $('w_zct').setAttribute('opacity', 1); $('sSt').textContent = '① 構内で地絡。ZCTが零相電流をとらえ、制御装置へ送ります。';
      c.later(1200, function () { col('sogState', '地絡を検出', '#e5604f'); $('w_trip').setAttribute('opacity', 1); $('sSt').textContent = '② 制御装置が「切れ」の命令を出します。地絡の電流は小さいので、PASで切れます。'; });
      c.later(2400, function () { col('pasState', '切', '#e5604f'); $('mainOut').setAttribute('stroke', '#5b4a33'); $('sSt').textContent = '③ PASが開いて、事故の構内だけが切り離されました。電力会社の線は止まりません。'; });
    });
    $('sO').addEventListener('click', function () {
      reset(); $('fault7').setAttribute('visibility', 'visible'); $('fault7T').textContent = '短絡';
      $('sSt').textContent = '① 構内で短絡。とても大きな電流が流れます。';
      c.later(1200, function () { col('sogState', '過電流：ロック', '#f0b429'); $('sSt').textContent = '② 大電流はPASでは切れないので、制御装置は「切るのをがまん」（ロック）します。'; });
      c.later(2600, function () { col('utilSt', '遮断器：切', '#e5604f'); ['mainIn', 'mainOut'].forEach(function (i) { $(i).setAttribute('stroke', '#5b4a33'); }); $('sSt').textContent = '③ 電力会社の変電所の遮断器が切れ、線に電気が来なくなります（この地域が一瞬停電）。'; });
      c.later(4000, function () { $('w_trip').setAttribute('opacity', 1); col('pasState', '切', '#e5604f'); $('sSt').textContent = '④ 電気が来ていないうちに、制御装置がためておいた電気でPASを開きます（蓄勢トリップ）。'; });
      c.later(5400, function () { col('utilSt', '遮断器：入（再送電）', '#3fb27f'); $('mainIn').setAttribute('stroke', '#e8a33c'); $('sSt').textContent = '⑤ 電力会社が電気を戻すと、事故の構内は切り離されたまま。ほかの家や工場は元どおり使えます。'; });
    });
    $('sR').addEventListener('click', reset);
  }


  // ---------- 漏電ブレーカーの試験 ----------
  // 感度・動いた電流・時間はどれも見本。判定（どの電流で動けばよいか、何秒以内か）は、規格・メーカーの資料で確かめる（要確認）
  function elb(el, c) {
    el.innerHTML = '<p class="fig-lead">漏電ブレーカーの中のZCT（零相変流器）は、行きと帰りの電流の差（漏れ電流）を見張ります。試験器でわざと少しだけ大地へ電流を流し、決めた大きさで切れるか、何秒で切れるかを確かめます。</p>' +
      '<svg viewBox="0 0 360 250" role="img" aria-label="漏電ブレーカーと試験器のつながり">' +
      '<text x="14" y="20" fill="#c3c2b7" font-size="11">電源側</text>' +
      '<path id="lnIn" d="M60 26 V70 M84 26 V70" stroke="#e8a33c" stroke-width="3"/>' +
      '<rect x="40" y="70" width="64" height="96" rx="8" fill="#e3e9ee" stroke="#6f7d88"/>' +
      '<text x="72" y="86" text-anchor="middle" fill="#182a37" font-size="11" font-weight="700">漏電ブレーカー</text>' +
      '<ellipse cx="72" cy="112" rx="22" ry="7" fill="none" stroke="#5aa0ec" stroke-width="3"/><text x="72" y="130" text-anchor="middle" fill="#5aa0ec" font-size="10">ZCT</text>' +
      '<rect x="62" y="138" width="20" height="20" rx="3" fill="#3a3f45"/>' +
      '<rect id="lever" x="68" y="140" width="8" height="9" rx="2" fill="#e5604f"/>' +
      '<text id="brkT" x="112" y="156" fill="#3fb27f" font-size="12" font-weight="700">入</text>' +
      '<path id="lnOut" d="M60 166 V230 M84 166 V230" stroke="#e8a33c" stroke-width="3"/>' +
      '<text x="96" y="236" fill="#c3c2b7" font-size="11">負荷側（PCSなど）</text>' +
      '<rect x="200" y="96" width="140" height="92" rx="10" fill="#1d3350" stroke="#8f98a6"/>' +
      '<text x="270" y="116" text-anchor="middle" fill="#f0efec" font-size="12" font-weight="700">漏電ブレーカーの試験器</text>' +
      '<rect x="214" y="126" width="112" height="26" rx="4" fill="#10202c"/>' +
      '<text id="tma" x="224" y="144" fill="#f0b429" font-size="13" font-family="monospace">0 mA</text>' +
      '<text id="tms" x="318" y="144" text-anchor="end" fill="#ff7a5c" font-size="13" font-family="monospace">0.000s</text>' +
      '<text x="270" y="176" text-anchor="middle" fill="#c3c2b7" font-size="10">電流と時間を表示</text>' +
      '<path d="M84 200 H200 V188" stroke="#e8a33c" stroke-width="2" fill="none"/>' +
      '<path d="M330 188 V220 H300" stroke="#3fb27f" stroke-width="2" fill="none"/>' +
      '<path d="M300 220 H280 M286 226 H274 M290 214 v12" stroke="#3fb27f" stroke-width="2"/>' +
      '<text x="270" y="244" text-anchor="middle" fill="#3fb27f" font-size="11">大地（接地）へ</text>' +
      '<path id="leak" d="M84 200 H200 V188 M330 188 V220 H300" stroke="#ffe066" stroke-width="2.4" fill="none" stroke-dasharray="3 8" opacity="0"/>' +
      '</svg>' +
      '<div class="fig-ctrl"><span class="fig-label">定格感度電流（見本）</span>' + [30, 100, 200, 500].map(function (v) { return '<button type="button" class="btn" data-sens="' + v + '">' + v + 'mA</button>'; }).join('') + '</div>' +
      '<div class="fig-ctrl"><label for="pct">試験の電流（感度の何%か）</label><input id="pct" type="range" min="0" max="150" step="5" value="100"><span class="fig-big" id="pctV">100%</span></div>' +
      '<div class="fig-ctrl"><button type="button" class="btn primary" id="go">試験する</button><button type="button" class="btn" id="reset">入れ直す</button></div>' +
      '<p class="fig-state" id="st" aria-live="polite">感度を選んで「試験する」を押してください。</p>' +
      '<ul class="fig-pts"><li>感度より小さい漏れでは切れず、感度の大きさでは必ず切れるのが正しい動き（どこまでを良しとするかは規格・メーカーの資料で確かめる）</li><li>試験すると本当に切れて停電する。PCSや監視装置が止まるので、止めてよい時間か前もって調整する</li><li>両方向に電気が流れる型（逆接続可能型）もある。端子の緩みや発熱も一緒に見る</li></ul>' +
      '<p class="fig-note">' + SAMPLE + '感度・動いた電流・時間は見本の値です。判定の基準は、規格とメーカーの資料・前回の試験記録で確かめてから、まとめページに入れてください。<span class="fig-chk">要確認</span></p>';
    var $ = c.$, sens = 30, tripped = false;
    var OP = 0.72, TIME = 0.06; // 見本：感度の72%で動き、0.06秒で切れる
    function setSens(v) { sens = v; el.querySelectorAll('[data-sens]').forEach(function (b) { b.classList.toggle('on', +b.getAttribute('data-sens') === v); }); show(); }
    function show() { var p = +$('pct').value; $('pctV').textContent = p + '%'; if (!tripped) $('tma').textContent = Math.round(sens * p / 100) + ' mA'; }
    function brk(on) {
      $('lever').setAttribute('y', on ? 140 : 147); $('lever').setAttribute('fill', on ? '#e5604f' : '#3fb27f');
      $('brkT').textContent = on ? '入' : '切（トリップ）'; $('brkT').setAttribute('fill', on ? '#3fb27f' : '#e5604f');
      $('lnOut').setAttribute('stroke', on ? '#e8a33c' : '#5b4a33');
    }
    function reset() { c.stopAll(); tripped = false; brk(true); $('leak').setAttribute('opacity', 0); $('tms').textContent = '0.000s'; show(); $('st').textContent = '感度を選んで「試験する」を押してください。'; }
    $('pct').addEventListener('input', show);
    el.querySelectorAll('[data-sens]').forEach(function (b) { b.addEventListener('click', function () { reset(); setSens(+b.getAttribute('data-sens')); }); });
    $('reset').addEventListener('click', reset);
    $('go').addEventListener('click', function () {
      if (tripped) { $('st').textContent = '先に「入れ直す」を押してください。'; $('st').classList.add('stop'); return; }
      $('st').classList.remove('stop');
      var p = +$('pct').value, ma = Math.round(sens * p / 100), willTrip = p / 100 >= OP;
      if (!p) { $('st').textContent = '試験の電流を0より大きくしてください。'; return; }
      $('leak').setAttribute('opacity', 1);
      function done() {
        $('leak').setAttribute('opacity', 0);
        if (willTrip) { tripped = true; brk(false); $('tms').textContent = TIME.toFixed(3) + 's';
          $('st').textContent = ma + 'mA（感度の' + p + '%）で切れました。動いた時間 ' + TIME.toFixed(3) + '秒（見本）。電流と時間を記録し、判定の基準と比べます。'; }
        else $('st').textContent = ma + 'mA（感度の' + p + '%）では切れませんでした。感度より小さい漏れで切れないのは正しい動きです。少しずつ上げて、切れる電流を探します。';
      }
      if (c.reduce) { done(); return; }
      var t = 0, lim = willTrip ? TIME * 12 : 1.2;
      c.loop(function (dt) { t += dt; $('leak').setAttribute('stroke-dashoffset', -t * 60); if (willTrip) $('tms').textContent = Math.min(TIME, t / 12).toFixed(3) + 's'; if (t >= lim) { done(); return false; } });
    });
    setSens(30);
  }

  // 絵の上で動かす教材（js/fig-pic.js）の「模式図」に、元の図を使う
  window.GK_ZUKAN_RENDER = { mega: mega, elbSchem: elb };

  // 図鑑の各ページ。items/names/tools：その項目・道具のページから「しくみ図鑑」へつなぐ
  window.GK_ZUKAN = [
    { id: 'capacitance', name: '静電容量', render: capacitance, desc: '電気がたまるしくみ。測ったあとに放電がいる理由', items: ['insulation-test', 'dgr-relay'] },
    { id: 'mega', name: 'メガ', render: mega, desc: '絶縁抵抗計の中と、値がだんだん上がる理由', items: ['insulation-test'], tools: ['megger'] },
    { id: 'earth', name: '接地抵抗計', render: earth, desc: 'E・P・Cの3本と、Pを置く場所', names: ['接地抵抗測定'], tools: ['earth'] },
    { id: 'clamp', name: 'クランプ', render: clamp, desc: '磁界で電流を測る。漏れ電流とZCTの考え方', items: ['dgr-relay'], tools: ['clamp'] },
    { id: 'elb', name: '漏電ブレーカーの試験', render: elb, desc: '試験器でわざと漏らして、切れる電流と時間を確かめる', items: ['elb-trip-test'], tools: ['elb'] },
    { id: 'withstand', name: '耐圧試験', render: withstand, desc: '高い電圧をかけて絶縁を確かめる（主に竣工検査）' },
    { id: 'tester', name: '試験器のボタン', render: tester, desc: '継電器試験器の部品と、限時の試験の順番', items: ['ocr-relay', 'dgr-relay'], tools: ['relay'] },
    { id: 'pas', name: 'PAS・SOG', render: pas, desc: '電柱の上の開閉器と制御装置。地絡と短絡の動き', items: ['dgr-relay'] }
  ];
  window.GK_FIGS.zukan = {
    title: 'しくみ図鑑',
    tabs: window.GK_ZUKAN.map(function (z) { return { id: z.id, name: z.name, render: z.render }; })
  };
  // 項目・道具から図鑑のページを探す
  window.GK_ZUKAN_FOR = function (it) {
    return window.GK_ZUKAN.filter(function (z) {
      return (z.items || []).indexOf(it.id) >= 0 || (z.names || []).some(function (n) { return it.name.indexOf(n) === 0; });
    });
  };
  window.GK_ZUKAN_TOOL = function (toolId) { return window.GK_ZUKAN.filter(function (z) { return (z.tools || []).indexOf(toolId) >= 0; }); };
})();
