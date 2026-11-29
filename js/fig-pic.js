// 絵の上で動かす教材（学習用モデル）：OCR・DGR・メガ・漏電ブレーカーの試験。
// 背景の絵は設備の「見立て」。結線・極性・計測点の正確な形は「模式図」に切り替えて見る。
// 絵の上に重ねる線や文字は、絵と同じ座標（1536×1024）の SVG に置くので、画面の幅が変わってもずれない。
// 線の決まり：主回路の電流＝橙の実線と流れる粒／検出の信号＝青の破線（Io・CT）・紫の一点鎖線（Vo）／遮断の指令＝赤の点線。
// 開いたあと：負荷側の粒は止まり、電源側は「電圧あり」を止まった表示で出す（電流が流れ続けるようには見せない）。
// 値（倍率・時間・角度・感度）はどれも見本。機種の値は確かめた資料で。
(function () {
  var IMG = { ocr: 'img/ocr-section.webp', dgr: 'img/dgr-room.webp', mega: 'img/megger-bench.webp', elb: 'img/elb-bench.webp' };
  var COL = { cur: '#ffb547', dot: '#ffe08a', sig: '#5aa0ec', vo: '#b49cff', trip: '#ff5a4a', ok: '#4be08a', ink: '#f6f8fa' };
  var MODEL = '<span class="fig-sample">学習用モデル</span>';

  // 絵＋重ねる SVG
  function pic(src, alt, overlay) {
    return '<div class="pic"><img src="' + src + '" width="1536" height="1024" alt="' + alt + '"><svg class="pic-ov" viewBox="0 0 1536 1024" aria-hidden="true">' + overlay + '</svg></div>';
  }
  // 札（絵の上の名前）
  function tag(x, y, text, anchor) {
    var w = text.length * 46 + 36, x0 = anchor === 'end' ? x - w : anchor === 'middle' ? x - w / 2 : x;
    x0 = Math.max(6, Math.min(1530 - w, x0));
    return '<g class="pic-tag"><rect x="' + x0 + '" y="' + (y - 50) + '" width="' + w + '" height="64" rx="14"/><text x="' + (x0 + w / 2) + '" y="' + (y - 4) + '" text-anchor="middle">' + text + '</text></g>';
  }
  // 線の上を流れる粒
  function flow(c, svg, pathId, n, color, r) {
    var p = svg.querySelector('#' + pathId); if (!p) return { set: function () {} };
    var L = p.getTotalLength(), dots = [];
    for (var i = 0; i < n; i++) { var d = c.mk('circle', { r: r || 9, fill: color || COL.dot }); p.parentNode.appendChild(d); dots.push(d); }
    return { set: function (ph, op) { dots.forEach(function (d, i) { var pt = p.getPointAtLength((((ph + i / n) % 1) + 1) % 1 * L); d.setAttribute('cx', pt.x); d.setAttribute('cy', pt.y); d.setAttribute('opacity', op); }); } };
  }
  function viewToggle(names, cur) {
    return '<div class="pic-views" role="group" aria-label="見え方">' + names.map(function (n) {
      return '<button type="button" class="pic-view' + (n[0] === cur ? ' on' : '') + '" data-view="' + n[0] + '" aria-pressed="' + (n[0] === cur) + '">' + n[1] + '</button>';
    }).join('') + '</div>';
  }
  // 元の図を、別の箱の中に作るための道具（ボタンは使わず、絵だけ借りる）
  function subCtx(box, c) {
    return { reduce: c.reduce, mk: c.mk, $: function (id) { return box.querySelector('#' + id); }, later: function () {}, clearLater: function () {}, loop: function () {}, stopAll: function () {} };
  }
  function status(name, id) { return '<div class="pic-status"><b>' + name + '</b><span class="pic-chip" id="' + id + '">見張り中</span></div>'; }
  function setChip(el, text, kind) { el.textContent = text; el.className = 'pic-chip' + (kind ? ' ' + kind : ''); }

  // ===================== OCR =====================
  // 見本の倍率：0.8・2・5・12倍。瞬時の境目は10倍（見本）。限時は「多いほど早い」形の見本の式
  var OCR = { mult: 2, phase: 'idle', t: 0, ph: 0, anim: 0, real: 0, hist: {}, view: 'section' };
  var MULTS = [0.8, 2, 5, 12], INST = 10;
  function ocrReal(m) { if (m <= 1) return Infinity; if (m >= INST) return 0.05; return 0.14 / (Math.pow(m, 0.02) - 1); }
  function ocrResult(m) {
    var r = ocrReal(m);
    if (r === Infinity) return { kind: '不動作', text: '整定値以下なので動きません', time: null };
    if (m >= INST) return { kind: '瞬時動作', text: 'すぐに切ります', time: r };
    return { kind: '限時動作', text: '流れすぎが続いたので切ります', time: r };
  }
  var OCR_SECTION =
    '<path id="o-srcA" d="M490 235 V560" class="pic-main"/><path id="o-srcB" d="M574 235 V560" class="pic-main"/><path id="o-srcC" d="M656 235 V560" class="pic-main"/>' +
    '<path id="o-ldA" d="M490 560 C490 610 462 610 462 640 V810" class="pic-main"/><path id="o-ldB" d="M574 560 C574 600 572 600 572 640 V810" class="pic-main"/><path id="o-ldC" d="M656 560 C656 610 684 610 684 640 V810" class="pic-main"/>' +
    '<path id="o-sig" d="M732 676 H900 V560 H1000 V500" class="pic-sig"/>' +
    '<path id="o-trip" d="M963 420 H704" class="pic-trip"/>' +
    '<g id="o-vcb"><rect x="505" y="488" width="170" height="64" rx="12" class="pic-badge"/><text id="o-vcbT" x="590" y="534" text-anchor="middle" class="pic-badgeT">入</text></g>' +
    '<rect x="1010" y="364" width="114" height="72" rx="6" fill="#0b2f57"/>' +
    '<text id="o-disp" x="1067" y="398" text-anchor="middle" class="pic-disp">見張り</text>' +
    '<rect x="1018" y="414" width="98" height="12" rx="6" fill="#1d3350"/><rect id="o-bar" x="1018" y="414" width="0" height="12" rx="6" fill="#f0b429"/>' +
    '<text id="o-volt" x="572" y="200" text-anchor="middle" class="pic-volt" opacity="0">電源側：電圧あり</text>' +
    tag(420, 330, 'VCB', 'end') + tag(420, 740, 'CT', 'end') + tag(1064, 320, 'OCR', 'middle') + tag(572, 900, '負荷側へ', 'middle');
  function ocrOverview() { // 俯瞰（模式図）：PAS→CT→VCB→負荷、CT→OCR→VCB
    return '<svg class="pic-schem" viewBox="0 0 360 300" aria-hidden="true">' +
      '<text x="20" y="22" class="sch-t">電力会社の線から</text>' +
      '<path id="o-srcA" d="M90 30 V176" class="sch-main"/><path id="o-ldA" d="M90 222 V270" class="sch-main"/>' +
      '<rect x="62" y="44" width="56" height="26" rx="5" class="sch-box"/><text x="90" y="62" text-anchor="middle" class="sch-t2">PAS</text>' +
      '<circle cx="90" cy="112" r="14" fill="none" stroke="#5aa0ec" stroke-width="3"/><text x="58" y="116" text-anchor="end" class="sch-c">CT</text>' +
      '<rect x="62" y="176" width="56" height="46" rx="6" class="sch-box"/><text x="90" y="194" text-anchor="middle" class="sch-t2">VCB</text>' +
      '<text id="o-vcbT" x="90" y="214" text-anchor="middle" class="sch-t2" fill="#4be08a">入</text>' +
      '<text x="90" y="290" text-anchor="middle" class="sch-t">負荷側へ</text>' +
      '<path id="o-sig" d="M104 112 H180" class="sch-sig"/>' +
      '<rect x="180" y="70" width="160" height="104" rx="10" fill="#0b1522" stroke="#e3c46b"/><text x="260" y="92" text-anchor="middle" class="sch-y">OCR</text>' +
      '<text id="o-disp" x="260" y="120" text-anchor="middle" class="sch-t2">見張り</text>' +
      '<rect x="196" y="134" width="128" height="12" rx="6" fill="#1d3350"/><rect id="o-bar" x="196" y="134" width="0" height="12" rx="6" fill="#f0b429"/>' +
      '<path id="o-trip" d="M300 174 V200 H120" class="sch-trip"/>' +
      '<text id="o-volt" x="150" y="40" class="sch-v" opacity="0">電源側：電圧あり</text>' +
      '</svg>';
  }
  function ocrScene(el, c) {
    var S = OCR, refs = {}, flows = [];
    el.innerHTML = '<p class="fig-banner">' + MODEL + 'しくみの説明です。倍率・時間・瞬時の境目は見本で、機種の特性表とは別です。</p>' +
      status('OCR 過電流継電器', 'o-chip') + viewToggle([['section', '断面（絵）'], ['overview', '俯瞰（模式図）']], S.view) +
      '<div id="o-view"></div>' +
      '<div class="fig-ctrl"><span class="fig-label">流す電流（整定の何倍か・見本）</span>' + MULTS.map(function (m) { return '<button type="button" class="btn" data-mult="' + m + '">' + m + '倍</button>'; }).join('') + '</div>' +
      '<div class="fig-ctrl"><button type="button" class="btn primary" id="o-go">電流を流す</button><button type="button" class="btn" id="o-reset">元に戻す</button></div>' +
      '<p class="fig-state" id="o-st" aria-live="polite"></p>' +
      '<div class="pic-compare" id="o-cmp"></div>' +
      '<p class="fig-note">線の見方：橙の実線＝主回路の電流、青の破線＝CTからの信号、赤の点線＝遮断の指令。時間は縮めて見せています。</p>';
    function build() {
      var box = el.querySelector('#o-view');
      box.innerHTML = S.view === 'section' ? pic(IMG.ocr, 'キュービクルの断面の見立て。VCB・CT3つ・OCR', OCR_SECTION) : ocrOverview();
      var svg = box.querySelector('svg');
      refs = { svg: svg }; ['o-vcbT', 'o-trip', 'o-disp', 'o-bar', 'o-volt', 'o-sig'].forEach(function (id) { refs[id] = svg.querySelector('#' + id); });
      flows = (S.view === 'section' ? ['A', 'B', 'C'] : ['A']).map(function (k) {
        var r = S.view === 'section' ? 9 : 3.5;
        return { src: flow(c, svg, 'o-src' + k, 5, COL.dot, r), ld: flow(c, svg, 'o-ld' + k, 4, COL.dot, r) };
      });
      el.querySelectorAll('[data-view]').forEach(function (b) { var on = b.getAttribute('data-view') === S.view; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
      draw();
    }
    function draw() {
      var tripped = S.phase === 'trip', running = S.phase === 'run';
      var op = c.reduce && !tripped ? 0.9 : 1;
      flows.forEach(function (f) { f.src.set(S.ph, tripped ? 0 : op); f.ld.set(S.ph, tripped ? 0 : op); });
      refs.svg.querySelectorAll('.pic-main, .sch-main').forEach(function (p) { p.classList.toggle('dead', tripped && /o-ld/.test(p.id)); p.classList.toggle('live', tripped && /o-src/.test(p.id)); });
      refs['o-vcbT'].textContent = tripped ? '切（開）' : '入'; refs['o-vcbT'].setAttribute('fill', tripped ? COL.trip : COL.ok);
      refs['o-trip'].classList.toggle('on', tripped);
      refs['o-sig'].classList.toggle('on', running || tripped);
      refs['o-volt'].setAttribute('opacity', tripped ? 1 : 0);
      var f = S.anim ? Math.min(1, S.t / S.anim) : 0;
      refs['o-bar'].setAttribute('width', (S.view === 'section' ? 98 : 128) * (running ? f : tripped ? 1 : 0));
      refs['o-disp'].textContent = tripped ? '動作' : running ? S.mult + '倍' : S.phase === 'none' ? '不動作' : '見張り';
      setChip(el.querySelector('#o-chip'), tripped ? '動作・VCB 開' : running ? '流れすぎを見張り中' : S.phase === 'none' ? '不動作' : '見張り中', tripped ? 'bad' : running ? 'warn' : '');
      el.querySelectorAll('[data-mult]').forEach(function (b) { b.classList.toggle('on', +b.getAttribute('data-mult') === S.mult); });
      var r = ocrResult(S.mult);
      el.querySelector('#o-st').textContent = tripped ? S.mult + '倍：' + r.kind + '（' + r.time.toFixed(r.time < 1 ? 2 : 1) + '秒・見本）。OCRがVCBへ遮断の指令を出し、VCBが開きました。負荷側の流れは止まり、電源側には電圧が残っています。' :
        running ? S.mult + '倍：CTが電流を拾い、OCRが流れすぎの時間を数えています。' :
        S.phase === 'none' ? S.mult + '倍：' + r.kind + '。' + r.text + '。' : '倍率を選んで「電流を流す」を押してください。';
      var h = S.hist, cmp = [2, 5].filter(function (m) { return h[m]; });
      el.querySelector('#o-cmp').innerHTML = cmp.length ? '<h4>直前の結果の比べ（見本）</h4><div class="pic-cmp-row">' + MULTS.filter(function (m) { return h[m]; }).map(function (m) {
        return '<div class="pic-cmp"><b>' + m + '倍</b><span>' + h[m].kind + '</span><span class="num">' + (h[m].time == null ? '—' : h[m].time.toFixed(h[m].time < 1 ? 2 : 1) + '秒') + '</span></div>';
      }).join('') + '</div>' + (h[2] && h[5] ? '<p class="fig-note">2倍より5倍のほうが早く切る＝多く流れるほど早く切る（反限時）。</p>' : '') : '';
    }
    function run() {
      c.stopAll();
      c.loop(function (dt) {
        var sp = S.phase === 'trip' ? 0 : S.phase === 'run' ? 0.25 + S.mult * 0.06 : 0.18;
        if (!c.reduce) S.ph += dt * sp;
        if (S.phase === 'run') {
          S.t += dt;
          if (S.t >= S.anim) { var r = ocrResult(S.mult); S.hist[S.mult] = r; S.phase = r.time == null ? 'none' : 'trip'; }
        }
        draw();
      });
    }
    el.addEventListener('click', function (e) {
      var v = e.target.closest('[data-view]'); if (v) { S.view = v.getAttribute('data-view'); build(); return; } // 状態はそのまま、見え方だけ変える
      var m = e.target.closest('[data-mult]'); if (m) { if (S.phase === 'run') return; S.mult = +m.getAttribute('data-mult'); S.phase = 'idle'; S.t = 0; draw(); return; }
      if (e.target.closest('#o-go')) {
        if (S.phase === 'trip') { el.querySelector('#o-st').textContent = '先に「元に戻す」を押してください（VCBが開いたままです）。'; return; }
        var real = ocrReal(S.mult); S.phase = 'run'; S.t = 0;
        S.anim = real === Infinity ? 2 : (S.mult >= INST ? 0.25 : Math.min(4, 0.6 + real * 0.3));
        if (c.reduce) { S.t = S.anim; var r = ocrResult(S.mult); S.hist[S.mult] = r; S.phase = r.time == null ? 'none' : 'trip'; }
        draw(); return;
      }
      if (e.target.closest('#o-reset')) { S.phase = 'idle'; S.t = 0; draw(); }
    });
    build(); run();
  }

  // ===================== DGR =====================
  var DGR = { fault: '', view: 'yard' };
  var DGR_ROOM =
    '<path id="d-cab1" d="M120 556 H560" class="pic-main"/><path id="d-cab2" d="M120 583 H560" class="pic-main"/><path id="d-cab3" d="M120 608 H560" class="pic-main"/>' +
    '<path id="d-io" d="M446 585 C600 585 820 700 1044 700" class="pic-sig"/>' +
    '<path id="d-vo" d="M1150 530 V592" class="pic-vo"/>' +
    '<path id="d-trip" d="M1044 640 C900 560 760 400 750 330" class="pic-trip"/>' +
    '<g id="d-ioArrow" opacity="0"><path id="d-ioA" d="M332 700 V760" stroke="#f0b429" stroke-width="10" marker-end="url(#d-ah)"/></g>' +
    '<defs><marker id="d-ah" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M1 1L9 5L1 9z" fill="#f0b429"/></marker></defs>' +
    '<rect x="1072" y="648" width="88" height="48" rx="4" fill="#0b2f57"/><text id="d-disp" x="1116" y="682" text-anchor="middle" class="pic-disp" style="font-size:24px">見張り</text>' +
    '<g transform="translate(760 760)"><circle r="120" class="pic-phaseBg"/><path id="d-zone" class="pic-zone"/>' +
    '<line x1="0" y1="0" x2="100" y2="0" stroke="#b49cff" stroke-width="8"/><text x="104" y="-10" class="pic-small" fill="#b49cff">Vo</text>' +
    '<line id="d-ioV" x1="0" y1="0" x2="0" y2="-90" stroke="#f0b429" stroke-width="8" stroke-linecap="round" opacity="0"/><text id="d-ioVT" x="8" y="-96" class="pic-small" fill="#f0b429" opacity="0">Io</text>' +
    '<text x="0" y="168" text-anchor="middle" class="pic-small">位相図（見本）</text></g>' +
    tag(332, 452, 'ZCT（Io）', 'middle') + tag(1142, 372, 'ZPD（Vo）', 'middle') + tag(1146, 880, 'DGR', 'middle') + tag(110, 676, '構外', 'start') + tag(560, 676, '構内', 'middle') + tag(760, 300, 'PASへ', 'middle');
  function dgrYard() {
    return '<svg class="pic-schem" viewBox="0 0 360 300" aria-hidden="true">' +
      '<text x="12" y="18" class="sch-t">電力会社（構外）</text>' +
      '<path id="d-cab1" d="M70 26V290" class="sch-main"/><path id="d-cab2" d="M84 26V290" class="sch-main"/><path id="d-cab3" d="M98 26V290" class="sch-main"/>' +
      '<rect x="56" y="50" width="56" height="28" rx="5" class="sch-box"/><text x="84" y="69" text-anchor="middle" class="sch-t2">PAS</text>' +
      '<text id="d-pasT" x="122" y="69" class="sch-t2" fill="#4be08a">入</text>' +
      '<ellipse cx="84" cy="112" rx="34" ry="11" fill="none" stroke="#5aa0ec" stroke-width="3"/><text x="44" y="116" text-anchor="end" class="sch-c">ZCT</text>' +
      '<line x1="10" y1="132" x2="130" y2="132" stroke="#8f98a6" stroke-dasharray="3 3"/><text x="12" y="150" class="sch-t">ここから下が構内</text>' +
      '<rect x="112" y="176" width="52" height="26" rx="5" class="sch-box"/><text x="138" y="194" text-anchor="middle" class="sch-t2">ZPD</text>' +
      '<path id="d-io" d="M118 112 C150 112 160 124 196 124" class="sch-sig"/><path id="d-vo" d="M164 188 C180 188 180 146 196 146" class="sch-vo"/>' +
      '<rect x="196" y="86" width="150" height="104" rx="10" fill="#0b1522" stroke="#e3c46b"/><text x="271" y="106" text-anchor="middle" class="sch-y">DGR</text>' +
      '<text id="d-disp" x="271" y="160" text-anchor="middle" class="sch-t2">見張り</text>' +
      '<path id="d-trip" d="M271 86 V64 H126" class="sch-trip"/>' +
      '<g id="d-fIn" opacity="0"><path d="M98 240 l28 26 M120 274 h14 M123 279 h8" stroke="#ff5a4a" stroke-width="3"/><text x="138" y="262" class="sch-r">地絡（構内）</text></g>' +
      '<g id="d-fOut" opacity="0"><path d="M98 36 h28 M126 30 v12" stroke="#ff5a4a" stroke-width="3"/><text x="134" y="40" class="sch-r">地絡（構外）</text></g>' +
      '</svg>';
  }
  function dgrScene(el, c) {
    var S = DGR, refs = {}, flows = [], ph = 0;
    var Z0 = 45, ZW = 80; // 見本：中心 進み45°・幅±80°
    el.innerHTML = '<p class="fig-banner">' + MODEL + 'しくみの説明です。位相の範囲・向きの角度は見本で、型式の値ではありません。</p>' +
      status('DGR 地絡方向継電器', 'd-chip') + viewToggle([['yard', '受電ヤード（模式図）'], ['room', '検出室（絵）']], S.view) +
      '<div id="d-view"></div>' +
      '<div class="fig-ctrl"><button type="button" class="btn" data-fault="in">フェンスの内（構内）で地絡</button><button type="button" class="btn" data-fault="out">フェンスの外（構外）で地絡</button><button type="button" class="btn" data-fault="">元に戻す</button></div>' +
      '<div class="pic-result" id="d-res"></div>' +
      '<p class="fig-note">線の見方：橙＝主回路、青の破線＝ZCTからのIo、紫の一点鎖線＝ZPDからのVo、赤の点線＝遮断の指令。地絡を選んでから「検出室（絵）」に切り替えると、信号を絵の上で追えます。</p>';
    function build() {
      var box = el.querySelector('#d-view');
      box.innerHTML = S.view === 'room' ? pic(IMG.dgr, '受電ヤードの検出室の見立て。ZCT・ZPD・DGR', DGR_ROOM) : dgrYard();
      var svg = box.querySelector('svg'); refs = { svg: svg };
      ['d-io', 'd-vo', 'd-trip', 'd-disp', 'd-ioArrow', 'd-ioA', 'd-ioV', 'd-ioVT', 'd-zone', 'd-fIn', 'd-fOut', 'd-pasT'].forEach(function (id) { refs[id] = svg.querySelector('#' + id); });
      if (refs['d-zone']) {
        var pt = function (a, r) { var t = a * Math.PI / 180; return [r * Math.cos(t), -r * Math.sin(t)]; };
        var p1 = pt(Z0 - ZW, 118), p2 = pt(Z0 + ZW, 118);
        refs['d-zone'].setAttribute('d', 'M0 0 L' + p1[0] + ' ' + p1[1] + ' A118 118 0 0 0 ' + p2[0] + ' ' + p2[1] + ' Z');
      }
      flows = ['1', '2', '3'].map(function (k) { return flow(c, svg, 'd-cab' + k, 4, COL.dot, S.view === 'room' ? 8 : 3); });
      el.querySelectorAll('[data-view]').forEach(function (b) { var on = b.getAttribute('data-view') === S.view; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
      draw();
    }
    function draw() {
      var f = S.fault, inside = f === 'in', tripped = inside;
      flows.forEach(function (fl) { fl.set(ph, tripped ? 0 : 1); });
      refs.svg.querySelectorAll('.pic-main, .sch-main').forEach(function (p) { p.classList.toggle('dead', tripped); });
      refs['d-io'].classList.toggle('on', !!f); refs['d-vo'].classList.toggle('on', !!f); refs['d-trip'].classList.toggle('on', tripped);
      refs['d-disp'].textContent = tripped ? '動作' : f ? '動作しない' : '見張り';
      if (refs['d-ioArrow']) { refs['d-ioArrow'].setAttribute('opacity', f ? 1 : 0); refs['d-ioA'].setAttribute('d', inside ? 'M332 700 V770' : 'M332 770 V700'); }
      if (refs['d-ioV']) {
        var a = inside ? 90 : -90, t = a * Math.PI / 180;
        refs['d-ioV'].setAttribute('x2', 90 * Math.cos(t)); refs['d-ioV'].setAttribute('y2', -90 * Math.sin(t));
        refs['d-ioV'].setAttribute('opacity', f ? 1 : 0); refs['d-ioVT'].setAttribute('opacity', f ? 1 : 0);
        refs['d-ioVT'].setAttribute('y', inside ? -96 : 112);
      }
      if (refs['d-fIn']) { refs['d-fIn'].setAttribute('opacity', inside ? 1 : 0); refs['d-fOut'].setAttribute('opacity', f === 'out' ? 1 : 0); refs['d-pasT'].textContent = tripped ? '切' : '入'; refs['d-pasT'].setAttribute('fill', tripped ? COL.trip : COL.ok); }
      setChip(el.querySelector('#d-chip'), tripped ? '動作・PASへ遮断の指令' : f ? '動作しない（構外）' : '見張り中', tripped ? 'bad' : f ? 'ok' : '');
      el.querySelectorAll('[data-fault]').forEach(function (b) { b.classList.toggle('on', !!f && b.getAttribute('data-fault') === f); });
      el.querySelector('#d-res').innerHTML = '<dl class="kv"><dt>判定</dt><dd>' + (f ? (inside ? '構内の地絡（モデル）' : '構外の地絡（モデル）') : '—') + '</dd>' +
        '<dt>Io（ZCT）</dt><dd>' + (f ? 'あり（' + (inside ? '構内向き' : '構外向き') + '）' : 'なし') + '</dd><dt>Vo（ZPD）</dt><dd>' + (f ? 'あり' : 'なし') + '</dd>' +
        '<dt>遮断の指令</dt><dd>' + (tripped ? '<b class="warn-text">あり（動作する範囲に入った）</b>' : f ? 'なし（範囲の外：もらい事故を防ぐ）' : 'なし') + '</dd></dl>';
    }
    el.addEventListener('click', function (e) {
      var v = e.target.closest('[data-view]'); if (v) { S.view = v.getAttribute('data-view'); build(); return; }
      var b = e.target.closest('[data-fault]'); if (b) { S.fault = b.getAttribute('data-fault'); draw(); }
    });
    build();
    c.loop(function (dt) { if (!c.reduce) ph += dt * 0.2; draw(); });
  }

  // ===================== メガ =====================
  var MEGA = { good: true, mt: -1, view: 'pic', res: {} };
  var MEGA_PIC =
    '<path id="m-L" d="M232 815 C330 760 760 620 1000 470" class="pic-lead red"/>' +
    '<path id="m-E" d="M120 815 C300 900 1100 760 1290 640" class="pic-lead blk"/>' +
    '<g id="m-arrows"></g>' +
    '<rect x="108" y="624" width="158" height="84" rx="6" fill="#cfe3c4"/><text id="m-read" x="258" y="684" text-anchor="end" class="pic-lcd">— MΩ</text>' +
    '<g transform="translate(360 548)"><rect width="760" height="330" rx="20" class="pic-panel"/>' +
    '<text x="28" y="58" class="pic-small" fill="#f6f8fa">電流の内訳（同じ時点）</text>' +
    '<text id="m-time" x="732" y="58" text-anchor="end" class="pic-small" fill="#f0b429">0秒</text>' +
    '<text x="28" y="134" class="pic-small" fill="#5aa0ec">充電</text><rect x="200" y="98" width="530" height="46" rx="10" fill="#1d3350"/><rect id="m-bCh" x="200" y="98" width="0" height="46" rx="10" fill="#5aa0ec"/>' +
    '<text x="28" y="210" class="pic-small" fill="#b49cff">吸収</text><rect x="200" y="174" width="530" height="46" rx="10" fill="#1d3350"/><rect id="m-bAb" x="200" y="174" width="0" height="46" rx="10" fill="#b49cff"/>' +
    '<text x="28" y="286" class="pic-small" fill="#ff7a6a">漏れ</text><rect x="200" y="250" width="530" height="46" rx="10" fill="#1d3350"/><rect id="m-bLk" x="200" y="250" width="0" height="46" rx="10" fill="#ff7a6a"/></g>' +
    tag(186, 600, 'メガ', 'middle') + tag(960, 372, '導体（L）', 'middle') + tag(1295, 566, '大地（E）', 'middle') + tag(730, 372, '絶縁物', 'end');
  function megaScene(el, c) {
    var S = MEGA, T = 6, refs = {};
    function iCh(t) { return 200 * Math.exp(-t / 0.35); } function iAb(t) { return 25 * Math.exp(-t / 1.6); } function iLk() { return S.good ? 0.5 : 50; }
    function R(t) { var r = 500 / (iCh(t) + iAb(t) + iLk()); return r; }
    function fmtR(r) { return r >= 1000 ? '1000超' : r.toFixed(r < 10 ? 1 : 0); }
    el.innerHTML = '<p class="fig-banner">' + MODEL + 'しくみの説明です。時間は1分を縮めて見せ、電流と表示の値は例です。</p>' +
      status('メガ 絶縁抵抗計', 'm-chip') + viewToggle([['pic', 'ケーブル断面（絵）'], ['schem', '模式図']], S.view) +
      '<div id="m-view"></div>' +
      '<div class="fig-ctrl"><button type="button" class="btn" data-good="1">絶縁よい</button><button type="button" class="btn" data-good="0">絶縁わるい</button><button type="button" class="btn primary" id="m-go">測る</button></div>' +
      '<p class="fig-state" id="m-st" aria-live="polite">絶縁の状態を選んで「測る」を押してください。</p>' +
      '<div class="pic-compare" id="m-cmp"></div>' +
      '<p class="fig-note">最初は充電電流が大きいので値が低く、充電電流と吸収電流が小さくなると、漏れ電流の差が見えてきます。落ち着いてから読みます。</p>';
    function build() {
      var box = el.querySelector('#m-view');
      if (S.view === 'pic') box.innerHTML = pic(IMG.mega, 'ケーブルの断面と絶縁抵抗計の見立て', MEGA_PIC);
      else { // 模式図：しくみ図鑑「メガ」の絵をそのまま使う
        var tmp = document.createElement('div'); window.GK_ZUKAN_RENDER.mega(tmp, subCtx(tmp, c));
        box.innerHTML = ''; box.appendChild(tmp.querySelector('svg')); box.appendChild(tmp.querySelectorAll('svg')[0] || document.createElement('i'));
      }
      var svg = box.querySelector('svg'); refs = { svg: svg };
      ['m-read', 'm-bCh', 'm-bAb', 'm-bLk', 'm-time', 'm-arrows', 'm-L', 'm-E', 'read', 'leak', 'gCh', 'gAb', 'gLk'].forEach(function (id) { refs[id] = box.querySelector('#' + id); });
      el.querySelectorAll('[data-view]').forEach(function (b) { var on = b.getAttribute('data-view') === S.view; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
      draw();
    }
    function draw() {
      var t = Math.max(0, S.mt), on = S.mt >= 0;
      var ch = on ? iCh(t) : 0, ab = on ? iAb(t) : 0, lk = on ? iLk() : 0;
      var sc = function (v) { return Math.min(530, Math.sqrt(v / 225) * 530); };
      if (refs['m-bCh']) {
        refs['m-bCh'].setAttribute('width', sc(ch)); refs['m-bAb'].setAttribute('width', sc(ab)); refs['m-bLk'].setAttribute('width', sc(lk));
        refs['m-time'].textContent = Math.round(t * 10) + '秒相当';
        refs['m-read'].textContent = on ? fmtR(R(t)) + ' MΩ' : '— MΩ';
        refs['m-L'].classList.toggle('on', on); refs['m-E'].classList.toggle('on', on);
        var g = refs['m-arrows']; g.textContent = '';
        if (on) [[ch, '#5aa0ec', 760], [ab, '#b49cff', 820], [lk, '#ff7a6a', 880]].forEach(function (a) {
          var w = Math.max(2, Math.min(22, Math.sqrt(a[0]) * 1.6)); if (a[0] < 0.2) return;
          g.appendChild(c.mk('path', { d: 'M' + a[2] + ' 470 V520', stroke: a[1], 'stroke-width': w, 'stroke-linecap': 'round', opacity: 0.9 }));
          g.appendChild(c.mk('path', { d: 'M' + a[2] + ' 418 V380', stroke: a[1], 'stroke-width': w, 'stroke-linecap': 'round', opacity: 0.9 }));
        });
      }
      if (refs.read) refs.read.textContent = on ? fmtR(R(t)) + 'MΩ' : '— MΩ';
      if (refs.leak) { refs.leak.textContent = ''; for (var i = 0; i < (S.good ? 1 : 6); i++) refs.leak.appendChild(c.mk('path', { d: 'M' + (205 + i * 22) + ' 122 v30', stroke: '#e5604f', 'stroke-width': 2 })); }
      if (refs.gCh) { // 模式図の時間のグラフ
        var X = function (x) { return 40 + x / T * 300; }, Y = function (v) { return 140 - Math.min(120, v * 0.55); }, pts = [];
        for (var x = 0; on && x <= t; x += 0.05) pts.push(x);
        if (!pts.length) ['gCh', 'gAb', 'gLk'].forEach(function (k) { refs[k].setAttribute('d', ''); });
        else {
          var lkA = pts.map(function (x) { return [X(x), Y(iLk())]; }), abA = pts.map(function (x) { return [X(x), Y(iLk() + iAb(x))]; }), chA = pts.map(function (x) { return [X(x), Y(iLk() + iAb(x) + iCh(x))]; }), base = pts.map(function (x) { return [X(x), 140]; });
          var area = function (top, bot) { return 'M' + top.map(function (q) { return q.join(' '); }).join(' L') + ' L' + bot.slice().reverse().map(function (q) { return q.join(' '); }).join(' L') + 'Z'; };
          refs.gLk.setAttribute('d', area(lkA, base)); refs.gAb.setAttribute('d', area(abA, lkA)); refs.gCh.setAttribute('d', area(chA, abA));
        }
      }
      el.querySelectorAll('[data-good]').forEach(function (b) { b.classList.toggle('on', (b.getAttribute('data-good') === '1') === S.good); });
      setChip(el.querySelector('#m-chip'), S.mt >= 0 && S.mt < T ? '測定中' : S.mt >= T ? (S.good ? '絶縁よい（例）' : '絶縁わるい（例）') : '待機', S.mt >= T && !S.good ? 'bad' : S.mt >= T ? 'ok' : S.mt >= 0 ? 'warn' : '');
      var rs = S.res, keys = ['1', '0'].filter(function (k) { return rs[k]; });
      el.querySelector('#m-cmp').innerHTML = keys.length ? '<h4>同じ時点（60秒相当）の比べ（例）</h4><div class="pic-cmp-row">' + keys.map(function (k) {
        var r = rs[k];
        return '<div class="pic-cmp"><b>' + (k === '1' ? '絶縁よい' : '絶縁わるい') + '</b><span>充電 ' + r.ch.toFixed(1) + '・吸収 ' + r.ab.toFixed(1) + '・漏れ ' + r.lk.toFixed(1) + '（μA・例）</span><span class="num">' + fmtR(r.R) + ' MΩ</span></div>';
      }).join('') + '</div>' : '';
    }
    function finish() { var t = T; S.res[S.good ? '1' : '0'] = { ch: iCh(t), ab: iAb(t), lk: iLk(), R: R(t) }; el.querySelector('#m-st').textContent = S.good ? '充電電流と吸収電流が消えると、漏れはごくわずか。値は高く落ち着きます。' : '充電電流と吸収電流が消えても漏れ電流が残るので、値は低いまま落ち着きます。'; }
    el.addEventListener('click', function (e) {
      var v = e.target.closest('[data-view]'); if (v) { S.view = v.getAttribute('data-view'); build(); return; }
      var g = e.target.closest('[data-good]'); if (g) { S.good = g.getAttribute('data-good') === '1'; S.mt = -1; el.querySelector('#m-st').textContent = '「測る」を押してください。'; draw(); return; }
      if (e.target.closest('#m-go')) {
        if (c.reduce) { S.mt = T; finish(); draw(); return; }
        S.mt = 0; el.querySelector('#m-st').textContent = '測定中…最初は値が低く、だんだん上がっていきます。';
      }
    });
    build();
    c.loop(function (dt) { if (S.mt >= 0 && S.mt < T) { S.mt = Math.min(T, S.mt + dt); if (S.mt >= T) finish(); draw(); } });
  }

  // ===================== 漏電ブレーカーの試験 =====================
  var ELB = { sens: 30, pct: 100, phase: 'idle', t: 0, view: 'pic', last: null };
  var OP = 0.72, TIME = 0.06; // 見本：感度の72%で動き、0.06秒で切れる（実機の合否の基準ではない）
  var ELB_PIC =
    '<path id="e-pgo" d="M325 262 V640" class="pic-main"/><path id="e-pback" d="M360 640 V262" class="pic-main"/>' +
    '<path id="e-leak" d="M330 650 C500 760 760 700 905 590 M1310 560 C1360 620 1390 680 1394 740" class="pic-test"/>' +
    '<g id="e-handle"><rect x="440" y="430" width="62" height="82" rx="10" class="pic-badge"/><text id="e-hT" x="471" y="482" text-anchor="middle" class="pic-badgeT" style="font-size:26px">入</text></g>' +
    '<text id="e-diff" x="560" y="300" text-anchor="start" class="pic-small" fill="#f0b429" opacity="0">差：0 mA</text>' +
    '<text id="e-ma" x="1110" y="420" text-anchor="middle" class="pic-screen">0 mA</text><text id="e-ms" x="1110" y="478" text-anchor="middle" class="pic-screen2">0.000 秒</text>' +
    tag(392, 222, '漏電ブレーカー', 'middle') + tag(1108, 246, '試験器', 'middle') + tag(1394, 840, '接地', 'middle') + tag(250, 740, '往路↓復路↑', 'start');
  function elbScene(el, c) {
    var S = ELB, refs = {}, fl = {}, ph = 0;
    el.innerHTML = '<p class="fig-banner">' + MODEL + 'しくみの説明です。感度・動いた電流・時間は見本で、実機の合否の基準には使いません。</p>' +
      status('漏電ブレーカーの試験', 'e-chip') + viewToggle([['pic', '試験台（絵）'], ['schem', '模式図']], S.view) +
      '<div id="e-view"></div>' +
      '<div class="fig-ctrl"><span class="fig-label">定格感度電流（見本）</span>' + [30, 100, 200, 500].map(function (v) { return '<button type="button" class="btn" data-sens="' + v + '">' + v + 'mA</button>'; }).join('') + '</div>' +
      '<div class="fig-ctrl"><label for="e-pct">試験の電流（感度の何%か）</label><input id="e-pct" type="range" min="0" max="150" step="5" value="' + S.pct + '"><span class="fig-big" id="e-pctV">' + S.pct + '%</span></div>' +
      '<div class="fig-ctrl"><button type="button" class="btn primary" id="e-go">試験する</button><button type="button" class="btn" id="e-reset">入れ直す</button></div>' +
      '<p class="fig-state" id="e-st" aria-live="polite"></p>' +
      '<p class="fig-note">ふだんは往路と復路が同じ大きさで、ZCTの中で打ち消し合います。試験器が大地へ少しだけ流すと、その差をZCTが拾います。</p>';
    function build() {
      var box = el.querySelector('#e-view');
      if (S.view === 'pic') box.innerHTML = pic(IMG.elb, '試験台の上の漏電ブレーカーと漏電試験器の見立て', ELB_PIC);
      else { var tmp = document.createElement('div'); window.GK_ZUKAN_RENDER.elbSchem(tmp, subCtx(tmp, c)); box.innerHTML = ''; box.appendChild(tmp.querySelector('svg')); }
      var svg = box.querySelector('svg'); refs = { svg: svg };
      ['e-hT', 'e-diff', 'e-ma', 'e-ms', 'e-leak', 'lever', 'brkT', 'lnOut', 'leak', 'tma', 'tms'].forEach(function (id) { refs[id] = box.querySelector('#' + id); });
      fl = S.view === 'pic' ? { go: flow(c, svg, 'e-pgo', 5, COL.dot, 9), back: flow(c, svg, 'e-pback', 5, COL.dot, 9) } : {};
      el.querySelectorAll('[data-view]').forEach(function (b) { var on = b.getAttribute('data-view') === S.view; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
      draw();
    }
    function ma() { return Math.round(S.sens * S.pct / 100); }
    function draw() {
      var tripped = S.phase === 'trip', testing = S.phase === 'test';
      if (fl.go) { fl.go.set(ph, tripped ? 0 : 1); fl.back.set(ph, tripped ? 0 : 1); }
      if (refs['e-hT']) {
        refs['e-hT'].textContent = tripped ? '切' : '入'; refs['e-hT'].setAttribute('fill', tripped ? COL.trip : COL.ok);
        refs['e-leak'].classList.toggle('on', testing);
        refs['e-diff'].setAttribute('opacity', testing ? 1 : 0); refs['e-diff'].textContent = '差：' + ma() + ' mA';
        refs['e-ma'].textContent = (testing || tripped || S.phase === 'none' ? ma() : 0) + ' mA';
        refs['e-ms'].textContent = (tripped ? TIME : testing ? Math.min(TIME, S.t / 12) : 0).toFixed(3) + ' 秒';
        refs.svg.querySelectorAll('.pic-main').forEach(function (p) { p.classList.toggle('dead', tripped); });
      }
      if (refs.lever) { // 模式図
        refs.lever.setAttribute('y', tripped ? 147 : 140); refs.lever.setAttribute('fill', tripped ? '#3fb27f' : '#e5604f');
        refs.brkT.textContent = tripped ? '切（トリップ）' : '入'; refs.brkT.setAttribute('fill', tripped ? '#e5604f' : '#3fb27f');
        refs.lnOut.setAttribute('stroke', tripped ? '#5b4a33' : '#e8a33c'); refs.leak.setAttribute('opacity', testing ? 1 : 0);
        refs.tma.textContent = (testing || tripped || S.phase === 'none' ? ma() : 0) + ' mA'; refs.tms.textContent = (tripped ? TIME : 0).toFixed(3) + 's';
      }
      el.querySelectorAll('[data-sens]').forEach(function (b) { b.classList.toggle('on', +b.getAttribute('data-sens') === S.sens); });
      el.querySelector('#e-pctV').textContent = S.pct + '%';
      setChip(el.querySelector('#e-chip'), tripped ? '動作（切）' : testing ? '試験中' : S.phase === 'none' ? '動作しない' : '入（見張り中）', tripped ? 'bad' : testing ? 'warn' : '');
      var st = el.querySelector('#e-st');
      if (S.last) st.textContent = '設定：感度 ' + S.sens + 'mA（見本）・試験 ' + S.last.ma + 'mA（' + S.last.pct + '%）→ ' + (S.last.trip ? '動作しました。経過 ' + TIME.toFixed(3) + '秒（見本）。' : '動作しませんでした。感度より小さい漏れで切れないのは正しい動きです。');
      else if (!testing) st.textContent = '感度と試験の電流を選んで「試験する」を押してください。';
    }
    el.addEventListener('input', function (e) { if (e.target.id === 'e-pct') { S.pct = +e.target.value; draw(); } });
    el.addEventListener('click', function (e) {
      var v = e.target.closest('[data-view]'); if (v) { S.view = v.getAttribute('data-view'); build(); return; }
      var s = e.target.closest('[data-sens]'); if (s) { if (S.phase === 'test') return; S.sens = +s.getAttribute('data-sens'); if (S.phase !== 'trip') { S.phase = 'idle'; S.last = null; } draw(); return; }
      if (e.target.closest('#e-reset')) { S.phase = 'idle'; S.t = 0; S.last = null; draw(); return; }
      if (e.target.closest('#e-go')) {
        var st = el.querySelector('#e-st');
        if (S.phase === 'trip') { st.textContent = '先に「入れ直す」を押してください。'; return; }
        if (!S.pct) { st.textContent = '試験の電流を0より大きくしてください。'; return; }
        S.phase = 'test'; S.t = 0; S.last = null; st.textContent = '試験中：試験器から大地へ ' + ma() + 'mA を流しています。';
        if (c.reduce) { var trip = S.pct / 100 >= OP; S.phase = trip ? 'trip' : 'none'; S.last = { ma: ma(), pct: S.pct, trip: trip }; }
        draw();
      }
    });
    build();
    c.loop(function (dt) {
      if (!c.reduce) ph += dt * 0.25;
      if (S.phase === 'test') { S.t += dt; var trip = S.pct / 100 >= OP, lim = trip ? TIME * 12 : 1.2; if (S.t >= lim) { S.phase = trip ? 'trip' : 'none'; S.last = { ma: ma(), pct: S.pct, trip: trip }; } }
      draw();
    });
  }

  // ---- 差し替え：OCR・DGRの「しくみ」、しくみ図鑑の「メガ」「漏電ブレーカーの試験」 ----
  var ocr = window.GK_FIGS.ocr, dgr = window.GK_FIGS.dgr;
  ocr.tabs[0] = { id: 'mech', name: 'しくみ', render: ocrScene };
  dgr.tabs[0] = { id: 'mech', name: 'しくみ', render: dgrScene };
  ['mega', 'elb'].forEach(function (id) {
    var z = window.GK_ZUKAN.filter(function (x) { return x.id === id; })[0];
    var fn = id === 'mega' ? megaScene : elbScene;
    z.render = fn;
    window.GK_FIGS.zukan.tabs.forEach(function (t) { if (t.id === id) t.render = fn; });
  });
})();
