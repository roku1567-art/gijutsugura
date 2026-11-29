// 動きで見る：保護継電器（一般・高圧）。OCR（過電流継電器）と DGR（地絡方向継電器）。
// 時間・倍率・角度はどれも「見本」。判定の基準は JIS C 4602／JIS C 4609・メーカーの特性表で確かめて、まとめページに入れる。
// 「手順」のタブは、まとめページの手順書（チェック欄つき）と同じ中身を出す（ctx.stepsTab）。
(function () {
  window.GK_FIGS = window.GK_FIGS || {};

  function stepsTab(el, ctx) {
    if (ctx.stepsTab) return ctx.stepsTab(el);
    el.innerHTML = '<p class="fig-note">手順は、まとめページの「手順書」にあります。</p>';
  }
  var SAMPLE = '<span class="fig-sample">見本</span>';

  // ================= OCR =================
  function ocrMech(el, c) {
    el.innerHTML = '<p class="fig-lead">CT（変流器）が大きな電流を小さくしてOCRに伝えます。OCRは「流れすぎ」が続くと接点を閉じ、遮断器（VCB）を切ります。</p>' +
      '<svg viewBox="0 0 360 330" role="img" aria-label="受電からCT、OCR、VCBまでのつながり">' +
      '<defs><marker id="ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M1 1L9 5L1 9z" fill="#e5604f"/></marker></defs>' +
      '<text x="20" y="24" fill="#c3c2b7" font-size="12">電力会社の線から</text>' +
      '<line id="m1" x1="90" y1="34" x2="90" y2="104" stroke="#e8a33c" stroke-width="4"/>' +
      '<rect x="62" y="46" width="56" height="26" rx="5" fill="#1d3350" stroke="#8f98a6"/><text x="90" y="64" text-anchor="middle" fill="#f0efec" font-size="12">PAS</text>' +
      '<circle cx="90" cy="120" r="14" fill="none" stroke="#5aa0ec" stroke-width="3"/>' +
      '<line id="m2" x1="90" y1="104" x2="90" y2="182" stroke="#e8a33c" stroke-width="4"/>' +
      '<text x="58" y="124" text-anchor="end" fill="#5aa0ec" font-size="12">CT</text>' +
      '<rect x="62" y="182" width="56" height="44" rx="6" fill="#1d3350" stroke="#8f98a6"/>' +
      '<text x="90" y="200" text-anchor="middle" fill="#f0efec" font-size="12">VCB</text>' +
      '<line id="vcbOn" x1="78" y1="212" x2="102" y2="212" stroke="#3fb27f" stroke-width="4"/>' +
      '<line id="vcbOff" x1="78" y1="216" x2="98" y2="204" stroke="#e5604f" stroke-width="4" visibility="hidden"/>' +
      '<text id="vcbTxt" x="126" y="236" fill="#3fb27f" font-size="12">入</text>' +
      '<line id="m3" x1="90" y1="226" x2="90" y2="276" stroke="#e8a33c" stroke-width="4"/>' +
      '<rect x="50" y="276" width="80" height="30" rx="5" fill="#1d3350" stroke="#8f98a6"/><text x="90" y="295" text-anchor="middle" fill="#f0efec" font-size="12">変圧器・負荷</text>' +
      '<g id="dots"></g>' +
      '<path d="M104 120 H180" stroke="#5aa0ec" stroke-width="2" fill="none" stroke-dasharray="4 3"/>' +
      '<text x="142" y="110" text-anchor="middle" fill="#9fb3c1" font-size="11">小さくした電流</text>' +
      '<rect x="180" y="76" width="156" height="104" rx="10" fill="#0b1522" stroke="#e3c46b"/>' +
      '<text x="258" y="96" text-anchor="middle" fill="#e3c46b" font-size="13" font-weight="700">OCR</text>' +
      '<text x="194" y="118" fill="#c3c2b7" font-size="11">流れすぎの時間</text>' +
      '<rect x="194" y="124" width="128" height="12" rx="6" fill="#1d3350"/><rect id="timer" x="194" y="124" width="0" height="12" rx="6" fill="#f0b429"/>' +
      '<text x="194" y="158" fill="#c3c2b7" font-size="11">接点</text>' +
      '<line x1="228" y1="154" x2="244" y2="154" stroke="#8f98a6" stroke-width="2"/>' +
      '<line id="cOpen" x1="244" y1="154" x2="260" y2="144" stroke="#8f98a6" stroke-width="2"/>' +
      '<line id="cClose" x1="244" y1="154" x2="262" y2="154" stroke="#e5604f" stroke-width="3" visibility="hidden"/>' +
      '<line x1="262" y1="154" x2="278" y2="154" stroke="#8f98a6" stroke-width="2"/>' +
      '<text id="ocrTxt" x="258" y="173" text-anchor="middle" fill="#9fb3c1" font-size="11">見張り中</text>' +
      '<path id="trip" d="M300 180 V204 H120" stroke="#e5604f" stroke-width="2" fill="none" stroke-dasharray="5 4" opacity=".25" marker-end="url(#ah)"/>' +
      '<text id="tripTxt" x="214" y="222" text-anchor="middle" fill="#e5604f" font-size="11" opacity=".35">切れ！（引きはずし）</text>' +
      '</svg>' +
      '<div class="fig-ctrl"><label for="amp">流れる電流（整定の何倍か）</label><input id="amp" type="range" min="50" max="1500" step="10" value="300"><span class="fig-big" id="ampV">300%</span></div>' +
      '<div class="fig-ctrl"><button type="button" class="btn primary" id="go">電流を流す</button><button type="button" class="btn" id="reset">元に戻す</button></div>' +
      '<p class="fig-state" id="st" aria-live="polite">100%（整定値）を超えると見張りが始まります。</p>' +
      '<p class="fig-note">' + SAMPLE + '「多く流れるほど早く切る」形（反限時）を、動きのイメージとして縮めて見せています。瞬時の境目（ここでは1,000%）も見本の値です。実際の時間は、そのOCRの特性表で確かめてください。</p>';
    var $ = c.$, INST = 1000, tripped = false, running = false;
    function opTime(p) { if (p <= 100) return Infinity; if (p >= INST) return 0.05; var m = p / 100; return Math.min(20, 0.14 / (Math.pow(m, 0.02) - 1)); }
    function describe() {
      var p = +$('amp').value; $('ampV').textContent = p + '%';
      $('st').textContent = p <= 100 ? '整定値以下なので、OCRは見張るだけで動きません。' : p >= INST ? '瞬時の境目（見本）を超えたので、すぐに切ります。' : '整定値を超えたので見張りが始まり、流れすぎが続くと切ります。多いほど早く切ります。';
    }
    function setDots(n) { var g = $('dots'); g.textContent = ''; for (var i = 0; i < n; i++) g.appendChild(c.mk('circle', { cx: 90, cy: 34, r: 3.5, fill: '#ffe08a' })); }
    function vis(id, on) { $(id).setAttribute('visibility', on ? 'visible' : 'hidden'); }
    function resetAll() {
      c.stopAll(); running = false; tripped = false; $('timer').setAttribute('width', 0);
      vis('cOpen', true); vis('cClose', false); vis('vcbOn', true); vis('vcbOff', false);
      $('vcbTxt').textContent = '入'; $('vcbTxt').setAttribute('fill', '#3fb27f'); $('ocrTxt').textContent = '見張り中'; $('ocrTxt').setAttribute('fill', '#9fb3c1');
      $('trip').setAttribute('opacity', .25); $('tripTxt').setAttribute('opacity', .35); ['m2', 'm3'].forEach(function (i) { $(i).setAttribute('stroke', '#e8a33c'); });
      setDots(0); describe();
    }
    function doTrip() {
      tripped = true; vis('cOpen', false); vis('cClose', true); $('ocrTxt').textContent = '動作！'; $('ocrTxt').setAttribute('fill', '#e5604f');
      $('trip').setAttribute('opacity', 1); $('tripTxt').setAttribute('opacity', 1);
      c.later(350, function () {
        vis('vcbOn', false); vis('vcbOff', true); $('vcbTxt').textContent = '切'; $('vcbTxt').setAttribute('fill', '#e5604f');
        ['m2', 'm3'].forEach(function (i) { $(i).setAttribute('stroke', '#5b4a33'); }); setDots(0);
        $('st').textContent = 'VCBが切れて、電気が止まりました。事故の電流が広がるのを防ぎます。';
      });
    }
    $('amp').addEventListener('input', function () { if (!running) describe(); });
    $('reset').addEventListener('click', resetAll);
    $('go').addEventListener('click', function () {
      resetAll(); var p = +$('amp').value; setDots(Math.max(2, Math.min(14, Math.round(p / 80))));
      var real = opTime(p), shown = real === Infinity ? Infinity : (p >= INST ? 0.15 : Math.min(4, 0.6 + real * 0.35));
      if (c.reduce) { if (shown !== Infinity) { $('timer').setAttribute('width', 128); doTrip(); } return; }
      running = true; var t = 0, speed = 0.6 + p / 400;
      c.loop(function (dt) {
        t += dt; var cs = $('dots').children;
        for (var i = 0; i < cs.length; i++) cs[i].setAttribute('cy', 34 + ((t * 60 * speed + i * (242 / cs.length)) % 242));
        if (shown !== Infinity && !tripped) { var f = Math.min(1, t / shown); $('timer').setAttribute('width', 128 * f); if (f >= 1) doTrip(); }
        if (tripped && t > shown + 0.5) { running = false; return false; }
      });
    });
    describe();
  }

  function ocrWire(el, c) {
    el.innerHTML = '<p class="fig-lead">試験器から試験用の電流をOCRに流し、OCRの接点が閉じるまでの時間を試験器のタイマーで測ります。①から順に押してください。</p>' +
      '<svg viewBox="0 0 360 300" role="img" aria-label="継電器試験器とOCRの結線">' +
      '<circle cx="40" cy="60" r="16" fill="none" stroke="#5aa0ec" stroke-width="3"/><text x="40" y="30" text-anchor="middle" fill="#5aa0ec" font-size="12">CT</text>' +
      '<path d="M56 54 H120 M56 66 H120" stroke="#5aa0ec" stroke-width="2" fill="none"/>' +
      '<rect x="120" y="40" width="60" height="40" rx="5" fill="#1d3350" stroke="#8f98a6"/><text x="150" y="98" text-anchor="middle" fill="#c3c2b7" font-size="11">試験端子</text>' +
      '<line id="short" x1="130" y1="54" x2="130" y2="66" stroke="#e5604f" stroke-width="4" opacity="0"/>' +
      '<text id="shortT" x="150" y="114" text-anchor="middle" fill="#e5604f" font-size="11" opacity="0">CT側を短絡</text>' +
      '<path d="M180 54 H240 M180 66 H240" stroke="#5aa0ec" stroke-width="2" fill="none"/>' +
      '<rect x="240" y="30" width="100" height="120" rx="10" fill="#0b1522" stroke="#e3c46b"/>' +
      '<text x="290" y="52" text-anchor="middle" fill="#e3c46b" font-size="13" font-weight="700">OCR</text>' +
      '<text x="290" y="74" text-anchor="middle" fill="#c3c2b7" font-size="11">電流の入口</text><text x="290" y="130" text-anchor="middle" fill="#c3c2b7" font-size="11">接点（出口）</text>' +
      '<rect x="40" y="200" width="180" height="80" rx="10" fill="#1d3350" stroke="#8f98a6"/>' +
      '<text x="130" y="222" text-anchor="middle" fill="#f0efec" font-size="13" font-weight="700">継電器試験器</text>' +
      '<text x="80" y="266" text-anchor="middle" fill="#c3c2b7" font-size="11">電流を出す</text><text x="180" y="266" text-anchor="middle" fill="#c3c2b7" font-size="11">タイマー</text>' +
      '<text id="tval" x="180" y="246" text-anchor="middle" fill="#f0b429" font-size="13" opacity="0">0.00秒</text>' +
      '<path id="w1" d="M80 200 V160 H160 V80" stroke="#e8a33c" stroke-width="3" fill="none" opacity="0"/>' +
      '<path id="w2" d="M180 200 V176 H290 V150" stroke="#3fb27f" stroke-width="3" fill="none" opacity="0"/>' +
      '<rect id="vcb2" x="270" y="236" width="70" height="40" rx="6" fill="#1d3350" stroke="#8f98a6" opacity=".35"/>' +
      '<text id="vcb2t" x="305" y="260" text-anchor="middle" fill="#f0efec" font-size="12" opacity=".35">VCB</text>' +
      '<path id="w3" d="M320 150 V236" stroke="#e5604f" stroke-width="3" fill="none" stroke-dasharray="5 4" opacity="0"/>' +
      '<circle id="pulse" cx="236" cy="60" r="0" fill="#f0b429" opacity=".6"/>' +
      '</svg>' +
      '<div class="fig-steps" id="ws">' + ['① 短絡', '② 電流の線', '③ タイマーの線', '④ 測る', '⑤ 連動試験'].map(function (t, i) { return '<button type="button" data-s="' + (i + 1) + '">' + t + '</button>'; }).join('') + '</div>' +
      '<p class="fig-state" id="cap" aria-live="polite">①から順に押してください。</p>' +
      '<p class="fig-note">' + SAMPLE + 'タイマーの秒数は見本です。端子の名前・並び・つなぎ方はOCRの機種と試験器で違います。実際の結線は、機器の説明書と現場の展開接続図で必ず確かめてください。</p>';
    var $ = c.$, tok = 0;
    var caps = {
      1: '① 試験端子でCTの二次側を短絡します。こうすると、CTからの線をOCRから切り離しても、CTの二次側が開きません（開くと高い電圧が出て危険）。',
      2: '② 試験器の「電流を出す」線を、試験端子のOCR側につなぎます。これで試験器の電流だけがOCRに流れます。',
      3: '③ OCRの接点（出口）を試験器のタイマーにつなぎます。電流を流し始めてから接点が閉じるまでの時間を測ります。',
      4: '④ 試験器から電流を流します。接点が閉じた瞬間にタイマーが止まり、動作時間が分かります。',
      5: '⑤ 連動試験：OCRの接点で実際にVCBを切り、引きはずしの回路まで生きているかを確かめます。本当に停電するので、範囲を確かめてから行います。' };
    function show(s) {
      el.querySelectorAll('#ws button').forEach(function (b) { b.classList.toggle('on', +b.getAttribute('data-s') <= s); });
      $('cap').textContent = caps[s];
      ['short', 'shortT'].forEach(function (i) { $(i).setAttribute('opacity', s >= 1 ? 1 : 0); });
      $('w1').setAttribute('opacity', s >= 2 ? 1 : 0); $('w2').setAttribute('opacity', s >= 3 ? 1 : 0);
      ['vcb2', 'vcb2t'].forEach(function (i) { $(i).setAttribute('opacity', s >= 5 ? 1 : .35); }); $('w3').setAttribute('opacity', s >= 5 ? 1 : 0);
      $('tval').setAttribute('opacity', s >= 4 ? 1 : 0);
      var my = ++tok; c.stopAll();
      if (s === 4 || s === 5) {
        var target = s === 4 ? 2.40 : 0.10, t = 0;
        if (c.reduce) { $('tval').textContent = target.toFixed(2) + '秒'; return; }
        c.loop(function (dt) {
          if (my !== tok) return false;
          t = Math.min(target, t + dt * (s === 4 ? 1.6 : 1)); $('tval').textContent = t.toFixed(2) + '秒';
          $('pulse').setAttribute('r', 6 + 6 * Math.abs(Math.sin(t * 6)));
          if (t >= target) { $('pulse').setAttribute('r', 0); return false; }
        });
      } else $('pulse').setAttribute('r', 0);
    }
    el.querySelector('#ws').addEventListener('click', function (e) { var b = e.target.closest('[data-s]'); if (b) show(+b.getAttribute('data-s')); });
  }

  window.GK_FIGS.ocr = {
    title: 'OCR（過電流継電器）', tag: '一般（高圧）',
    sub: 'キュービクルのある高圧の現場で、電気が流れすぎたときに遮断器を切る装置です。',
    items: ['ocr-relay'],
    tabs: [{ id: 'mech', name: 'しくみ', render: ocrMech }, { id: 'wire', name: '試験の結線', render: ocrWire }, { id: 'steps', name: '手順', render: stepsTab }]
  };

  // ================= DGR =================
  function dgrMech(el, c) {
    el.innerHTML = '<p class="fig-lead">高圧の電線は3本。ZCT（零相変流器）は3本をまとめて囲み、ふだんは打ち消し合ってゼロ。地絡すると打ち消し合わなくなり、その差（零相電流 Io）をDGRに伝えます。ZPDは地絡のときに出る電圧（零相電圧 Vo）をとらえます。</p>' +
      '<svg viewBox="0 0 360 340" role="img" aria-label="電力会社からZCT、ZPD、DGR、PASまでのつながり">' +
      '<defs><marker id="ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M1 1L9 5L1 9z" fill="#e5604f"/></marker>' +
      '<marker id="ai" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M1 1L9 5L1 9z" fill="#f0b429"/></marker></defs>' +
      '<text x="14" y="20" fill="#c3c2b7" font-size="12">電力会社（よそ）</text>' +
      '<path d="M70 30V300 M84 30V300 M98 30V300" stroke="#e8a33c" stroke-width="3"/>' +
      '<rect x="56" y="56" width="56" height="30" rx="5" fill="#1d3350" stroke="#8f98a6"/><text x="84" y="76" text-anchor="middle" fill="#f0efec" font-size="12">PAS</text>' +
      '<line id="pasOpen" x1="60" y1="80" x2="108" y2="62" stroke="#e5604f" stroke-width="3" visibility="hidden"/>' +
      '<ellipse cx="84" cy="122" rx="34" ry="11" fill="none" stroke="#5aa0ec" stroke-width="3"/><text x="44" y="126" text-anchor="end" fill="#5aa0ec" font-size="12">ZCT</text>' +
      '<line x1="10" y1="142" x2="130" y2="142" stroke="#8f98a6" stroke-dasharray="3 3"/>' +
      '<text x="12" y="160" fill="#c3c2b7" font-size="11">ここから下が</text><text x="12" y="174" fill="#c3c2b7" font-size="11">自分の構内</text>' +
      '<rect x="112" y="186" width="52" height="28" rx="5" fill="#1d3350" stroke="#9085e9"/><text x="138" y="205" text-anchor="middle" fill="#f0efec" font-size="12">ZPD</text>' +
      '<path d="M98 200 H112" stroke="#9085e9" stroke-width="2"/>' +
      '<rect x="44" y="300" width="80" height="28" rx="5" fill="#1d3350" stroke="#8f98a6"/><text x="84" y="319" text-anchor="middle" fill="#f0efec" font-size="11">変圧器など</text>' +
      '<g id="fIn" visibility="hidden"><line x1="98" y1="250" x2="130" y2="282" stroke="#e5604f" stroke-width="3"/><path d="M122 290 h16 M125 295 h10 M128 300 h4" stroke="#e5604f" stroke-width="2"/><text x="140" y="276" fill="#e5604f" font-size="12">地絡（構内）</text></g>' +
      '<g id="fOut" visibility="hidden"><line x1="98" y1="40" x2="130" y2="40" stroke="#e5604f" stroke-width="3"/><path d="M130 34 v12 M135 37 v6 M140 39 v2" stroke="#e5604f" stroke-width="2"/><text x="146" y="44" fill="#e5604f" font-size="12">地絡（よそ）</text></g>' +
      '<path id="ioDown" d="M120 100 V146" stroke="#f0b429" stroke-width="3" fill="none" marker-end="url(#ai)" visibility="hidden"/>' +
      '<path id="ioUp" d="M120 146 V100" stroke="#f0b429" stroke-width="3" fill="none" marker-end="url(#ai)" visibility="hidden"/>' +
      '<rect x="196" y="90" width="150" height="120" rx="10" fill="#0b1522" stroke="#e3c46b"/>' +
      '<text x="271" y="110" text-anchor="middle" fill="#e3c46b" font-size="13" font-weight="700">DGR</text>' +
      '<text x="208" y="134" fill="#c3c2b7" font-size="11">Io（ZCTから）</text><text id="ioVal" x="334" y="134" text-anchor="end" fill="#9fb3c1" font-size="11">なし</text>' +
      '<text x="208" y="154" fill="#c3c2b7" font-size="11">Vo（ZPDから）</text><text id="voVal" x="334" y="154" text-anchor="end" fill="#9fb3c1" font-size="11">なし</text>' +
      '<text x="208" y="174" fill="#c3c2b7" font-size="11">向き</text><text id="dirVal" x="334" y="174" text-anchor="end" fill="#9fb3c1" font-size="11">—</text>' +
      '<text id="dgrSt" x="271" y="200" text-anchor="middle" fill="#9fb3c1" font-size="12">見張り中</text>' +
      '<path d="M118 122 C150 122 160 134 196 134" stroke="#5aa0ec" stroke-width="2" fill="none" stroke-dasharray="4 3"/>' +
      '<path d="M164 200 C180 200 180 154 196 154" stroke="#9085e9" stroke-width="2" fill="none" stroke-dasharray="4 3"/>' +
      '<path id="trip" d="M271 90 V71 H114" stroke="#e5604f" stroke-width="2" fill="none" stroke-dasharray="5 4" opacity=".2" marker-end="url(#ah)"/>' +
      '<text id="tripT" x="210" y="64" text-anchor="middle" fill="#e5604f" font-size="11" opacity=".3">PASを切れ！</text>' +
      '</svg>' +
      '<div class="fig-ctrl"><button type="button" class="btn" id="bIn">構内で地絡</button><button type="button" class="btn" id="bOut">よそで地絡</button><button type="button" class="btn" id="bRes">元に戻す</button></div>' +
      '<p class="fig-state" id="st" aria-live="polite">どちらかの「地絡」を押してください。</p>' +
      '<p class="fig-note">高圧の配電線はふつう地面につながっていない（非接地）ので、地絡したときの電流は、電線と地面の間の「電気をためる器」（対地静電容量）を通る小さな電流です。よそで地絡したときも自分のケーブルの器から電流が出ていくので、Ioだけでは見分けられません。そこで向きも見ます。</p>';
    var $ = c.$;
    function vis(id, on) { $(id).setAttribute('visibility', on ? 'visible' : 'hidden'); }
    function fill(id, t, col) { $(id).textContent = t; $(id).setAttribute('fill', col); }
    function reset() {
      c.stopAll(); ['fIn', 'fOut', 'ioDown', 'ioUp', 'pasOpen'].forEach(function (i) { vis(i, false); });
      fill('ioVal', 'なし', '#9fb3c1'); fill('voVal', 'なし', '#9fb3c1'); fill('dirVal', '—', '#9fb3c1'); fill('dgrSt', '見張り中', '#9fb3c1');
      $('trip').setAttribute('opacity', .2); $('tripT').setAttribute('opacity', .3);
      ['bIn', 'bOut'].forEach(function (i) { $(i).classList.remove('on'); }); $('st').textContent = 'どちらかの「地絡」を押してください。';
    }
    function fault(inside) {
      reset(); $(inside ? 'bIn' : 'bOut').classList.add('on'); vis(inside ? 'fIn' : 'fOut', true); vis(inside ? 'ioDown' : 'ioUp', true);
      fill('ioVal', 'あり', '#f0b429'); fill('voVal', 'あり', '#9085e9'); fill('dirVal', inside ? '構内向き' : 'よそ向き', inside ? '#e5604f' : '#3fb27f');
      if (inside) {
        $('st').textContent = '構内で地絡。Ioが構内に向かって流れ、向きも「構内」。DGRが動作してPASを切ります。';
        c.later(700, function () { fill('dgrSt', '動作！', '#e5604f'); $('trip').setAttribute('opacity', 1); $('tripT').setAttribute('opacity', 1); c.later(300, function () { vis('pasOpen', true); }); });
      } else {
        $('st').textContent = 'よそで地絡。自分のケーブルの器から電流が外へ出ていくのでIoは出ますが、向きが逆なのでDGRは切りません（もらい事故を防ぐ）。';
        fill('dgrSt', '動作しない（よそ）', '#3fb27f');
      }
    }
    $('bIn').addEventListener('click', function () { fault(true); });
    $('bOut').addEventListener('click', function () { fault(false); });
    $('bRes').addEventListener('click', reset);
  }

  function dgrPhase(el, c) {
    el.innerHTML = '<p class="fig-lead">DGRは、Vo（電圧）を基準にして、Io（電流）がどちら向きかを見ます。構内の地絡とよその地絡では、Ioの向きがほぼ逆になります。矢印が「動作する範囲」に入ったときだけ切ります。</p>' +
      '<svg viewBox="0 0 360 300" role="img" aria-label="VoとIoの向きの図">' +
      '<circle cx="180" cy="150" r="110" fill="none" stroke="#2a3d55"/>' +
      '<path id="zone" fill="#3fb27f" fill-opacity=".16" stroke="#3fb27f" stroke-width="1"/>' +
      '<text id="zoneT" fill="#3fb27f" font-size="12" text-anchor="middle">動作する範囲（見本）</text>' +
      '<line x1="180" y1="150" x2="300" y2="150" stroke="#9085e9" stroke-width="3"/>' +
      '<text x="304" y="146" fill="#9085e9" font-size="12">Vo</text><text x="304" y="162" fill="#9085e9" font-size="10">（基準）</text>' +
      '<line id="io" x1="180" y1="150" x2="180" y2="60" stroke="#f0b429" stroke-width="4" stroke-linecap="round"/>' +
      '<circle id="ioHead" cx="180" cy="60" r="6" fill="#f0b429"/><text id="ioT" x="188" y="56" fill="#f0b429" font-size="12">Io</text>' +
      '<circle cx="180" cy="150" r="4" fill="#f0efec"/>' +
      '<text x="180" y="290" text-anchor="middle" fill="#9fb3c1" font-size="11">上へ行くほど「進み」、下へ行くほど「遅れ」</text>' +
      '</svg>' +
      '<div class="fig-ctrl"><button type="button" class="btn" id="pIn">構内の地絡</button><button type="button" class="btn" id="pOut">よその地絡</button></div>' +
      '<div class="fig-ctrl"><label for="ang">Ioの向き（位相）</label><input id="ang" type="range" min="-180" max="180" step="5" value="90"><span class="fig-big" id="angV">進み90°</span></div>' +
      '<p class="fig-state" id="st2" aria-live="polite"></p>' +
      '<p class="fig-note">' + SAMPLE + 'つまみを回すのは、試験の「位相特性試験」と同じことです。動作する範囲の広さと中心の角度は機種で決まるので、この図の範囲は見本です。</p>';
    var $ = c.$, C = { x: 180, y: 150 }, R = 96, Z0 = 45, ZW = 80; // 見本：中心 進み45°、幅±80°
    function pt(a, r) { var t = a * Math.PI / 180; return [C.x + r * Math.cos(t), C.y - r * Math.sin(t)]; }
    var p1 = pt(Z0 - ZW, 110), p2 = pt(Z0 + ZW, 110), tz = pt(Z0, 66);
    $('zone').setAttribute('d', 'M' + C.x + ' ' + C.y + ' L' + p1[0] + ' ' + p1[1] + ' A110 110 0 0 0 ' + p2[0] + ' ' + p2[1] + ' Z');
    $('zoneT').setAttribute('x', tz[0]); $('zoneT').setAttribute('y', tz[1]);
    function setIo(a) {
      var p = pt(a, R), q = pt(a, R + 16);
      $('io').setAttribute('x2', p[0]); $('io').setAttribute('y2', p[1]); $('ioHead').setAttribute('cx', p[0]); $('ioHead').setAttribute('cy', p[1]);
      $('ioT').setAttribute('x', q[0] - 6); $('ioT').setAttribute('y', q[1] + 4);
      $('angV').textContent = a === 0 ? '同じ向き' : (a > 0 ? '進み' : '遅れ') + Math.abs(a) + '°';
      var d = ((a - Z0 + 540) % 360) - 180, inZ = Math.abs(d) <= ZW;
      $('st2').textContent = inZ ? '動作する範囲に入っています → 構内の地絡と判断して切ります。' : '動作する範囲の外です → よその地絡（または向きが違う）と判断して切りません。';
      $('st2').classList.toggle('hot', inZ);
    }
    function animTo(target, btn) {
      ['pIn', 'pOut'].forEach(function (i) { $(i).classList.toggle('on', i === btn); });
      c.stopAll();
      if (c.reduce) { $('ang').value = target; setIo(target); return; }
      var cur = +$('ang').value;
      c.loop(function () { var diff = target - cur; cur = Math.abs(diff) < 3 ? target : cur + diff * 0.15; $('ang').value = Math.round(cur); setIo(Math.round(cur)); if (cur === target) return false; });
    }
    $('ang').addEventListener('input', function () { c.stopAll(); setIo(+$('ang').value); ['pIn', 'pOut'].forEach(function (i) { $(i).classList.remove('on'); }); });
    $('pIn').addEventListener('click', function () { animTo(90, 'pIn'); });
    $('pOut').addEventListener('click', function () { animTo(-90, 'pOut'); });
    setIo(90);
  }

  function dgrWire(el, c) {
    el.innerHTML = '<p class="fig-lead">試験器から、IoとVoの両方を作ってDGRに入れます。位相（向き）も試験器で変えられます。①から順に押してください。</p>' +
      '<svg viewBox="0 0 360 300" role="img" aria-label="継電器試験器とDGRの結線">' +
      '<ellipse cx="60" cy="56" rx="34" ry="11" fill="none" stroke="#5aa0ec" stroke-width="3"/>' +
      '<text x="60" y="30" text-anchor="middle" fill="#5aa0ec" font-size="12">ZCT</text><text x="60" y="84" text-anchor="middle" fill="#c3c2b7" font-size="11">試験用の巻線</text>' +
      '<rect x="20" y="104" width="80" height="30" rx="5" fill="#1d3350" stroke="#9085e9"/><text x="60" y="124" text-anchor="middle" fill="#f0efec" font-size="12">ZPD</text>' +
      '<line id="zpdCut" x1="104" y1="112" x2="118" y2="126" stroke="#e5604f" stroke-width="3" opacity="0"/>' +
      '<path id="zpdLine" d="M100 119 H130" stroke="#9085e9" stroke-width="2" fill="none"/>' +
      '<rect x="230" y="30" width="110" height="130" rx="10" fill="#0b1522" stroke="#e3c46b"/>' +
      '<text x="285" y="52" text-anchor="middle" fill="#e3c46b" font-size="13" font-weight="700">DGR</text>' +
      '<text x="285" y="76" text-anchor="middle" fill="#c3c2b7" font-size="11">Ioの入口</text><text x="285" y="104" text-anchor="middle" fill="#c3c2b7" font-size="11">Voの入口</text><text x="285" y="146" text-anchor="middle" fill="#c3c2b7" font-size="11">接点（出口）</text>' +
      '<path d="M94 56 H230" stroke="#5aa0ec" stroke-width="2" stroke-dasharray="4 3" fill="none"/>' +
      '<path d="M130 119 H180 V100 H230" stroke="#9085e9" stroke-width="2" stroke-dasharray="4 3" fill="none"/>' +
      '<rect x="20" y="206" width="190" height="80" rx="10" fill="#1d3350" stroke="#8f98a6"/>' +
      '<text x="115" y="226" text-anchor="middle" fill="#f0efec" font-size="13" font-weight="700">継電器試験器</text>' +
      '<text x="50" y="272" text-anchor="middle" fill="#c3c2b7" font-size="11">Io</text><text x="100" y="272" text-anchor="middle" fill="#c3c2b7" font-size="11">Vo</text><text x="170" y="272" text-anchor="middle" fill="#c3c2b7" font-size="11">タイマー</text>' +
      '<text id="tval" x="170" y="252" text-anchor="middle" fill="#f0b429" font-size="13" opacity="0">0.00秒</text>' +
      '<path id="w1" d="M50 206 V170 H140 V64 H94" stroke="#e8a33c" stroke-width="3" fill="none" opacity="0"/>' +
      '<path id="w2" d="M100 206 V186 H196 V108 H230" stroke="#9085e9" stroke-width="3" fill="none" opacity="0"/>' +
      '<path id="w3" d="M170 206 V194 H285 V160" stroke="#3fb27f" stroke-width="3" fill="none" opacity="0"/>' +
      '<rect id="pas2" x="270" y="236" width="70" height="40" rx="6" fill="#1d3350" stroke="#8f98a6" opacity=".35"/>' +
      '<text id="pas2t" x="305" y="260" text-anchor="middle" fill="#f0efec" font-size="12" opacity=".35">PAS</text>' +
      '<path id="w4" d="M320 160 V236" stroke="#e5604f" stroke-width="3" fill="none" stroke-dasharray="5 4" opacity="0"/>' +
      '</svg>' +
      '<div class="fig-steps" id="ws">' + ['① ZPDを切り離す', '② Ioの線', '③ Voの線', '④ タイマー', '⑤ 測る', '⑥ 連動'].map(function (t, i) { return '<button type="button" data-s="' + (i + 1) + '">' + t + '</button>'; }).join('') + '</div>' +
      '<p class="fig-state" id="cap" aria-live="polite">①から順に押してください。</p>' +
      '<p class="fig-note">' + SAMPLE + 'タイマーの秒数は見本です。端子の名前・つなぎ方・ZPDの切り離し方は、DGRとZPDの機種、試験器で違います。実際の結線は、機器の説明書と現場の展開接続図で必ず確かめてください。</p>';
    var $ = c.$, tok = 0;
    var caps = {
      1: '① ZPDからDGRへの電圧の線を、試験用に切り離します（切り替えの方法は機種による）。高圧側には触れません。',
      2: '② 試験器の「Io」を、ZCTの試験用の巻線（またはDGRのIoの入口）につなぎます。地絡の電流の代わりです。',
      3: '③ 試験器の「Vo」を、DGRのVoの入口につなぎます。地絡のときの電圧の代わりです。極性（向き）を間違えないこと。',
      4: '④ DGRの接点を試験器のタイマーにつなぎます。',
      5: '⑤ 測る：Voをかけた状態でIoを上げて動作する電流、Ioを流した状態でVoを上げて動作する電圧、位相を回して動作する範囲、動作までの時間を測ります。',
      6: '⑥ 連動試験：DGRの接点で実際にPAS（またはVCB）が切れることを確かめます。本当に停電するので、範囲を確かめてから行います。' };
    function show(s) {
      el.querySelectorAll('#ws button').forEach(function (b) { b.classList.toggle('on', +b.getAttribute('data-s') <= s); });
      $('cap').textContent = caps[s];
      $('zpdCut').setAttribute('opacity', s >= 1 ? 1 : 0); $('zpdLine').setAttribute('opacity', s >= 1 ? .3 : 1);
      $('w1').setAttribute('opacity', s >= 2 ? 1 : 0); $('w2').setAttribute('opacity', s >= 3 ? 1 : 0); $('w3').setAttribute('opacity', s >= 4 ? 1 : 0);
      ['pas2', 'pas2t'].forEach(function (i) { $(i).setAttribute('opacity', s >= 6 ? 1 : .35); }); $('w4').setAttribute('opacity', s >= 6 ? 1 : 0);
      $('tval').setAttribute('opacity', s >= 5 ? 1 : 0);
      var my = ++tok; c.stopAll();
      if (s >= 5) {
        var target = 0.30, t = 0;
        if (c.reduce) { $('tval').textContent = target.toFixed(2) + '秒'; return; }
        c.loop(function (dt) { if (my !== tok) return false; t = Math.min(target, t + dt * 0.5); $('tval').textContent = t.toFixed(2) + '秒'; if (t >= target) return false; });
      }
    }
    el.querySelector('#ws').addEventListener('click', function (e) { var b = e.target.closest('[data-s]'); if (b) show(+b.getAttribute('data-s')); });
  }

  window.GK_FIGS.dgr = {
    title: 'DGR（地絡方向継電器）', tag: '一般（高圧）',
    sub: '高圧の電線が地面に触れた（地絡した）ときに、それが「自分の構内」か「よそ」かを見分けて、自分の構内のときだけ切る装置です。',
    items: ['dgr-relay'],
    tabs: [{ id: 'mech', name: 'しくみ', render: dgrMech }, { id: 'phase', name: '向きの判定', render: dgrPhase }, { id: 'wire', name: '試験の結線', render: dgrWire }, { id: 'steps', name: '手順', render: stepsTab }]
  };
})();
