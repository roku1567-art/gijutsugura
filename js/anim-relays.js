// 動きで見る：保護継電器の試験（OCR・DGR・SOG）。結線（つながり）と、継電器試験器の操作。
// キュービクルのある高圧の現場向け（参考）。結線は分かりやすくした模型の図で、本物の端子の名前・配置は機種・図面で確かめる。
// 数値（電流・電圧・時間・倍率・角度）はすべて「例」。判定の値は書かない（整定表・メーカーの特性・説明書で確かめる）。
// 線の決まり：主回路＝灰色の線に橙の点、CT・Io＝青の破線、Vo＝紫の一点鎖線、引き外し＝赤の点線、試験器の線＝色つきで伸びる。
(function () {
  var K = window.GK_ANIM_KIT, A = window.GK_ANIM;
  var S = K.span, L = K.lerp;
  var C = { main: '#ffb347', ct: '#7fd3ff', vo: '#c49bff', trip: '#ff5a4a', test: '#ffe066' };
  function svg(p, inner) { return '<svg viewBox="0 0 360 260" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' + K.defs(p) + K.bench + inner + K.ring(p) + K.ok(p) + K.ng(p) + K.tag(p) + '</svg>'; }
  function tx(x, y, s, o) { o = o || {}; return '<text' + (o.id ? ' id="' + o.id + '"' : '') + ' x="' + x + '" y="' + y + '"' + (o.mid ? ' text-anchor="middle"' : o.end ? ' text-anchor="end"' : '') + ' font-size="' + (o.size || 9.5) + '"' + (o.bold ? ' font-weight="700"' : '') + ' fill="' + (o.fill || '#eef2f4') + '">' + s + '</text>'; }
  function wire(d, kind, id) {
    var st = kind === 'ct' ? 'stroke="#4a9dd6" stroke-dasharray="5 4"' : kind === 'vo' ? 'stroke="#9b6bd6" stroke-dasharray="7 3 1.5 3"' : kind === 'trip' ? 'stroke="#d8453a" stroke-dasharray="1.5 4" stroke-linecap="round"' : kind === 'pw' ? 'stroke="#3fae5a" stroke-dasharray="4 3"' : 'stroke="#cfd8df"';
    return '<path' + (id ? ' id="' + id + '"' : '') + ' d="' + d + '" fill="none" stroke-width="' + (kind === 'main' ? 3 : 2.2) + '" ' + st + '/>';
  }
  function box(x, y, w, h, o) { o = o || {}; return '<rect' + (o.id ? ' id="' + o.id + '"' : '') + ' x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (o.rx == null ? 4 : o.rx) + '" fill="' + (o.fill || '#e9edf1') + '" stroke="' + (o.stroke || '#8d99a7') + '"' + (o.sw ? ' stroke-width="' + o.sw + '"' : '') + '/>'; }
  function dot(x, y, c) { return '<circle cx="' + x + '" cy="' + y + '" r="4" fill="' + (c || '#c98a3a') + '" stroke="#5a3a12"/>'; }
  // 試験器の線（伸びて届く）。end に色つきの点
  function lead(id, d, color, end) {
    return '<path id="' + id + '" d="' + d + '" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1" fill="none" stroke="' + color + '" stroke-width="3.6" stroke-linecap="round"/>' +
      '<circle id="' + id + '-e" cx="' + end[0] + '" cy="' + end[1] + '" r="4.8" fill="' + color + '" stroke="#111" opacity="0"/>';
  }
  function reveal(s, id, k) { K.$(s, id).setAttribute('stroke-dashoffset', String(1 - k)); K.show(s, id + '-e', k > 0.97); }
  // 継電器試験器（右側）。表示は4行（p-t1〜t4）。つまみ p-dial、出力ボタン p-out
  function tester(p, opt) {
    opt = opt || {};
    return K.body(p, 222, 88, 126, 126, '#b7c4d1', '#8496a8', '#3b4b5c') + tx(285, 102, '継電器試験器（例）', { mid: 1, size: 9.5, bold: 1 }) +
      '<rect x="230" y="106" width="110" height="62" rx="4" fill="#cfe3c4" stroke="#7e9a72"/>' +
      [120, 134, 148, 162].map(function (y, i) { return '<text id="' + p + '-t' + (i + 1) + '" x="235" y="' + y + '" font-size="11" font-weight="700" fill="#1e2a1a" font-family="ui-monospace, Menlo, monospace"></text>'; }).join('') +
      (opt.pw ? '<g id="' + p + '-pw"><rect x="232" y="180" width="42" height="24" rx="5" fill="#3fae5a" stroke="#1f6b2c"/>' + tx(253, 196, '電源', { mid: 1, bold: 1, fill: '#fff' }) + '</g>'
        : tx(252, 179, opt.dial || '電流', { mid: 1, size: 9, fill: '#cfd8df' }) + '<circle cx="252" cy="194" r="11" fill="url(#' + p + '-kn)" stroke="#0d0f12" stroke-width="2"/><g id="' + p + '-dial"><rect x="250" y="184" width="4" height="9" rx="2" fill="#f6f8fa"/></g>') +
      '<g id="' + p + '-out"><rect x="282" y="180" width="56" height="24" rx="6" fill="#d8453a" stroke="#7a1f18"/>' + tx(310, 196, '出力', { mid: 1, bold: 1, fill: '#fff' }) + '</g>';
  }
  function lcd(s, p, arr) { for (var i = 0; i < 4; i++) K.txt(s, p + '-t' + (i + 1), arr[i] || ''); }
  function press(s, id, on) { var e = K.$(s, id); if (e) e.setAttribute('transform', on ? 'translate(0 1.5)' : ''); }
  function flag(s, id, on) { K.$(s, id).setAttribute('fill', on ? '#f39c12' : '#5a616b'); }
  function lamp(s, id, on, col) { K.$(s, id).setAttribute('fill', on ? col : '#2b2f36'); }
  function dial(s, p, k) { K.$(s, p + '-dial').setAttribute('transform', 'rotate(' + (-120 + 240 * k) + ' 252 194)'); }
  function flowOn(s, id, on, t, sp) { K.flowOn(s, id, null, on, t * (sp || 3)); }
  function tagOf(s, p, st) { K.tagAt(s, p, st.tag ? st.tag[0] : null, st.tag ? st.tag[1] : '', st.tag && st.tag[2]); }
  function sec(v) { return '時間 ' + v.toFixed(2) + ' s'; }
  // 三相の高圧の線（R・S・T）と VCB・TC
  var LINES = wire('M12 26H348M12 38H348M12 50H348', 'main') + tx(14, 22, 'R', { size: 8.5, fill: '#9fb3c1' }) + tx(14, 34, 'S', { size: 8.5, fill: '#9fb3c1' }) + tx(14, 46, 'T', { size: 8.5, fill: '#9fb3c1' }) +
    tx(346, 12, '高圧の線（例 6,600V）', { end: 1, size: 9, fill: '#9fb3c1' });
  function vcbHtml(p) {
    return box(176, 16, 28, 44, { fill: '#2b2f36', stroke: '#8d99a7' }) + tx(190, 41, 'VCB', { mid: 1, size: 8.5, bold: 1 }) + tx(190, 12, '入', { id: p + '-vs', mid: 1, size: 10, bold: 1, fill: '#4be08a' }) +
      box(180, 66, 20, 14, { fill: '#2b2f36', stroke: '#d8453a' }) + tx(190, 76.5, 'TC', { mid: 1, size: 8.5, bold: 1 }) + '<path d="M190 60V66" stroke="#8d99a7" stroke-dasharray="2 2"/>';
  }
  function vcbSet(s, p, on) { var e = K.$(s, p + '-vs'); e.textContent = on ? '入' : '切'; e.setAttribute('fill', on ? '#4be08a' : '#ff5a4a'); }
  function mainFlows(p) { return K.flow(p + '-mL', C.main) + K.flow(p + '-mR', C.main); }
  function mainSet(s, p, left, right, t) {
    K.flowOn(s, p + '-mL', 'M12 26H176M12 38H176M12 50H176', left, t * 3);
    K.flowOn(s, p + '-mR', 'M204 26H348M204 38H348M204 50H348', right, t * 3);
  }

  // ======================== OCR（過電流継電器） ========================
  (function () {
    var p = 'oc';
    var SVG = svg(p, LINES + mainFlows(p) + vcbHtml(p) +
      // CT（R相・T相）と試験端子（CTT）
      '<circle cx="48" cy="26" r="7" fill="none" stroke="#4a9dd6" stroke-width="2.6"/><circle cx="72" cy="50" r="7" fill="none" stroke="#4a9dd6" stroke-width="2.6"/>' + tx(84, 66, 'CT', { size: 9, bold: 1, fill: '#7fd3ff' }) +
      wire('M48 33V96M72 57V96', 'ct') +
      box(30, 86, 82, 34, { fill: '#dfe5ea' }) + tx(116, 98, '試験端子', { size: 9, fill: '#cfd8df' }) + tx(116, 110, '（CTT）', { size: 9, fill: '#cfd8df' }) +
      '<path id="oc-link" d="M48 96V112M72 96V112M96 96V112" stroke="#5a616b" stroke-width="2.4"/>' +
      dot(48, 96) + dot(72, 96) + dot(96, 96) + dot(48, 112) + dot(72, 112) + dot(96, 112) +
      '<g id="oc-bar" opacity="0"><rect x="-30" y="-4" width="60" height="8" rx="3" fill="#d9dde2" stroke="#3a3f46"/></g>' +
      wire('M48 112V140M72 112V126H140V140', 'ct') +
      // OCR（R）・OCR（T）
      box(20, 140, 72, 66, { fill: '#e9edf1' }) + tx(56, 155, 'OCR（R）', { mid: 1, size: 10, bold: 1, fill: '#182a37' }) + box(28, 162, 56, 14, { id: 'oc-fR', fill: '#5a616b', stroke: '#3a3f46' }) + tx(56, 172.5, '動作表示', { mid: 1, size: 8.5, fill: '#fff' }) + tx(56, 197, 'a接点', { mid: 1, size: 9, fill: '#5c6e7b' }) +
      box(104, 140, 72, 66, { fill: '#e9edf1' }) + tx(140, 155, 'OCR（T）', { mid: 1, size: 10, bold: 1, fill: '#182a37' }) + box(112, 162, 56, 14, { id: 'oc-fT', fill: '#5a616b', stroke: '#3a3f46' }) + tx(140, 172.5, '動作表示', { mid: 1, size: 8.5, fill: '#fff' }) + tx(140, 197, 'a接点', { mid: 1, size: 9, fill: '#5c6e7b' }) +
      dot(40, 206, '#c3ccd6') + dot(72, 206, '#c3ccd6') + dot(124, 206, '#c3ccd6') + dot(156, 206, '#c3ccd6') +
      // 引き外しの回路（a接点 → TC）と制御電源
      wire('M72 210 V220H210 V73H200M156 210 V220', 'trip') + wire('M40 210 V232H124V210', 'pw') + tx(82, 245, '制御電源（例）', { mid: 1, size: 9, fill: '#7ed38f' }) +
      K.flow('oc-cf', C.ct) + K.flow('oc-tf', C.trip) + K.flow('oc-if', C.test) +
      tester(p) +
      lead('oc-li1', 'M222 110C180 110 150 128 120 128H56Q48 128 48 116', '#d8453a', [48, 116]) +
      lead('oc-li2', 'M222 124C185 124 160 134 130 134H104Q96 134 96 116', '#24272c', [96, 116]) +
      lead('oc-lt1', 'M222 190C205 190 200 238 170 238H72V212', '#f0c419', [72, 212]) +
      lead('oc-lt2', 'M222 202C210 202 206 252 176 252H40V214', '#f0c419', [40, 214]) +
      '<circle cx="222" cy="110" r="4.5" fill="#d8453a" stroke="#111"/><circle cx="222" cy="124" r="4.5" fill="#24272c" stroke="#111"/><circle cx="222" cy="190" r="4.5" fill="#f0c419" stroke="#111"/><circle cx="222" cy="202" r="4.5" fill="#f0c419" stroke="#111"/>');
    function pose(s, st, t) {
      mainSet(s, p, st.main !== false, st.main !== false && st.vcb !== false, t);
      vcbSet(s, p, st.vcb !== false);
      K.show(s, 'oc-link', st.link === false ? 0.15 : 1);
      if (st.bar) { K.move(s, 'oc-bar', [72, L(70, 96, st.bar)]); K.show(s, 'oc-bar', 1); } else K.show(s, 'oc-bar', 0);
      K.flowOn(s, 'oc-cf', st.link === false ? 'M48 33V96M72 57V96' : 'M48 33V140M72 57V126H140V140', st.ct, t * 3);
      K.flowOn(s, 'oc-tf', 'M40 232V210M72 210 V220H210 V73H200', st.trip, t * 4);
      K.flowOn(s, 'oc-if', 'M222 110C180 110 150 128 120 128H56Q48 128 48 116', st.inj, t * 4);
      reveal(s, 'oc-li1', st.li || 0); reveal(s, 'oc-li2', st.li || 0); reveal(s, 'oc-lt1', st.lt || 0); reveal(s, 'oc-lt2', st.lt || 0);
      flag(s, 'oc-fR', st.fR); flag(s, 'oc-fT', false);
      lcd(s, p, st.lcd || []); dial(s, p, st.dial || 0); press(s, 'oc-out', st.out);
      K.ringAt(s, p, st.ring); K.markAt(s, p + '-ok', st.ok || null); tagOf(s, p, st);
    }
    var TEST = { link: false, bar: 1, li: 1, lt: 1, ct: true };
    function x(o) { var r = {}; for (var k in TEST) r[k] = TEST[k]; for (k in o) r[k] = o[k]; return r; }
    A['relay-ocr'] = {
      title: 'OCR（過電流継電器）の結線と試験', tool: 'relay', extra: true, short: 'OCRの結線と試験',
      svg: SVG,
      items: { 'ocr-relay': { s4: 3, s5: 5, s6: 6, s7: 7, s8: 8, s9: 9 } },
      scenes: [
        { title: '結線：CT から OCR へ', dur: 4200, text: '高圧の電流を CT で小さくして（例 5A まで）、試験端子（CTT）を通して OCR（R相・T相）に入れる。',
          update: function (s, t) { pose(s, { ct: true, ring: t < 0.5 ? [48, 26] : [56, 150], tag: t > 0.5 ? [[8, 58], 'CT の電流が OCR へ'] : null }, t); } },
        { title: '動くと VCB が切れる', dur: 4400, text: '電流が大きすぎると OCR が動き、a接点が閉じる。制御電源から TC（引き外しコイル）に電気が流れ、VCB が切れる。',
          update: function (s, t) { var on = t > 0.3; pose(s, { ct: true, fR: on, trip: on && t < 0.8, vcb: t < 0.6, ring: t < 0.6 ? [56, 169] : [190, 38], tag: t > 0.6 ? [[8, 58], 'a接点 → TC → VCB が切れる'] : null }, t); } },
        { title: '準備：連動と停電の範囲', dur: 3600, text: '前回の記録と整定表（タップ・レバー・瞬時）を用意。連動試験をしない間は、VCB を試験の位置にするか引き外しの回路を切り離す（現場の手順で）。',
          update: function (s, t) { pose(s, { main: false, vcb: false, ring: [190, 38], tag: [[8, 58], '連動の有無・停電の範囲を決める', true] }, t); } },
        { title: 'CTT で CT 側を短絡', dur: 4200, text: 'CT の二次側を開けると高い電圧が出て危ない。先に CTT で CT 側を短絡し、そのあと OCR 側を切り離す。',
          update: function (s, t) { pose(s, { main: false, vcb: false, ct: false, bar: S(t, 0.1, 0.5), link: t < 0.65, ring: [72, 96], tag: t > 0.5 ? [[8, 58], '先に CT 側を短絡する', true] : null }, t); } },
        { title: '結線：試験器をつなぐ', dur: 4400, text: '赤と黒（電流の出力）を CTT の OCR 側へ。黄（タイマー）を OCR の a接点へ。OCR が動いて接点が閉じるとタイマーが止まる。補助電源が要る機種もある。',
          update: function (s, t) { pose(s, { main: false, vcb: false, link: false, bar: 1, li: S(t, 0, 0.45), lt: S(t, 0.5, 0.95), lcd: ['電流 0.00 A', '時間 0.00 s'], ring: t < 0.48 ? [48, 116] : [56, 210] }, t); } },
        { title: '最小動作電流', dur: 4600, text: 'つまみで電流を少しずつ上げ、OCR が動き始めた電流を記録する。整定のタップと比べる（数値は例）。',
          update: function (s, t) { var k = S(t, 0.05, 0.75), on = t > 0.75; pose(s, x({ main: false, vcb: false, inj: !on, dial: k * 0.4, fR: on, lcd: ['電流 ' + (4 * k).toFixed(2) + ' A', '時間 0.00 s', '', on ? '動作しました' : '少しずつ上げる'], ring: on ? [56, 169] : [252, 194], tag: on ? [[8, 58], '動き始めた電流を記録（例 4.00A）'] : null }), t); } },
        { title: '限時：動くまでの時間', dur: 5200, text: '整定の何倍かの電流を一気に流し、動くまでの時間を測る。倍率は前回の記録・特性表で決める。メーカーの特性と比べる（数値は例）。',
          update: function (s, t) {
            var first = t < 0.5, u = first ? t / 0.5 : (t - 0.5) / 0.5, end = first ? 1.8 : 0.7, run = u > 0.15 && u < 0.85;
            var tm = u < 0.15 ? 0 : Math.min(end, (u - 0.15) / 0.7 * end);
            pose(s, x({ main: false, vcb: false, inj: run, out: u > 0.08 && u < 0.2, dial: first ? 0.6 : 0.9, fR: u >= 0.85, lcd: ['電流 ' + (first ? '12.0' : '28.0') + ' A', sec(tm), first ? '整定の300%（例）' : '整定の700%（例）'], ring: u < 0.2 ? [310, 192] : [285, 134] }), t);
          } },
        { title: '瞬時：すぐ動くか', dur: 3600, text: '瞬時の整定に近い電流を流し、すぐに動くことを確かめる（数値は例）。',
          update: function (s, t) { var on = t > 0.3; pose(s, x({ main: false, vcb: false, inj: t > 0.15 && !on, out: t > 0.1 && t < 0.22, dial: 1, fR: on, lcd: ['電流 瞬時の整定', sec(on ? 0.04 : t > 0.15 ? 0.02 : 0), '瞬時の要素（例）'], ok: on ? [336, 112] : null, tag: on ? [[8, 58], 'すぐ動く（瞬時の要素）'] : null }), t); } },
        { title: '連動試験：本当に切れるか', dur: 4400, text: 'VCB を入れた状態で OCR を動かし、本当に VCB が切れることを確かめる。関係者に知らせてから。',
          update: function (s, t) { var on = t > 0.35; pose(s, x({ main: false, vcb: t < 0.6, inj: t > 0.15 && !on, out: t > 0.1 && t < 0.22, fR: on, trip: on && t < 0.85, lcd: ['電流 12.0 A', sec(on ? 1.8 : 0), '連動試験'], ring: t < 0.6 ? [56, 169] : [190, 38], tag: t > 0.6 ? [[8, 58], '本当に VCB が切れる', true] : null }), t); } },
        { title: '元に戻す', dur: 4600, text: '試験器を外し、OCR 側をつなぎ直してから CT 側の短絡を外す。動作表示を戻し、整定値が試験の前と同じかを2人で確かめる。',
          update: function (s, t) { pose(s, { main: false, vcb: false, li: 1 - S(t, 0, 0.3), lt: 1 - S(t, 0.05, 0.35), fR: t < 0.4, link: t > 0.5, bar: 1 - S(t, 0.6, 0.9), ring: t > 0.5 ? [72, 96] : null, tag: t > 0.6 ? [[8, 58], '2人で元どおりか確かめる'] : null }, t); } }
      ]
    };
  })();

  // ======================== DGR（地絡方向継電器） ========================
  (function () {
    var p = 'dg', PC = [285, 160], PR = 40;
    function pt(deg, r) { var a = deg * Math.PI / 180; return [PC[0] - r * Math.sin(a), PC[1] - r * Math.cos(a)]; }
    var a1 = pt(-15, PR), a2 = pt(105, PR), lab = pt(45, 22);
    var SVG = svg(p, LINES + mainFlows(p) + vcbHtml(p) +
      // ZCT（3本まとめて囲む）と試験用の巻線 kt・lt
      '<ellipse cx="64" cy="38" rx="9" ry="19" fill="none" stroke="#4a9dd6" stroke-width="3"/>' + tx(52, 72, 'ZCT', { end: 1, size: 9, bold: 1, fill: '#7fd3ff' }) +
      '<path d="M72 52L90 80" stroke="#7fd3ff" stroke-width="1.4"/>' + box(80, 80, 40, 16, { fill: '#dfe5ea' }) + tx(100, 91.5, 'kt・lt', { mid: 1, size: 9, bold: 1, fill: '#182a37' }) +
      // ZPD（大地との電圧を拾う）
      '<path d="M122 26V62M128 38V62M134 50V62" stroke="#cfd8df" stroke-width="1.6"/>' + box(114, 62, 28, 16, { fill: '#2b2f36', stroke: '#9b6bd6' }) + tx(128, 73.5, 'ZPD', { mid: 1, size: 8.5, bold: 1 }) +
      '<path d="M142 70H152V76M146 76h12M148 79h8M150 82h4" fill="none" stroke="#cfd8df" stroke-width="1.4"/>' +
      // 地絡（構内）
      '<g id="dg-flt" opacity="0"><path d="M280 50l8 12-10 6 8 14" fill="none" stroke="#ffe066" stroke-width="3"/><path d="M280 84h14M283 87h8M285 90h4" stroke="#ffe066" stroke-width="1.6"/>' + tx(300, 72, '地絡', { size: 10, bold: 1, fill: '#ffe066' }) + '</g>' +
      wire('M64 57V112H50V132', 'ct') + wire('M128 78V112H110V120', 'vo') + wire('M110 120V132', 'vo', 'dg-wV2') +
      box(20, 132, 130, 74, { fill: '#e9edf1' }) + tx(85, 152, 'DGR', { mid: 1, size: 11, bold: 1, fill: '#182a37' }) + tx(30, 146, 'Io', { size: 9, bold: 1, fill: '#2f6fa8' }) + tx(140, 146, 'Vo', { end: 1, size: 9, bold: 1, fill: '#7a4fb8' }) +
      box(50, 160, 70, 14, { id: 'dg-f', fill: '#5a616b', stroke: '#3a3f46' }) + tx(85, 170.5, '動作表示', { mid: 1, size: 8.5, fill: '#fff' }) + tx(115, 197, 'a接点', { mid: 1, size: 9, fill: '#5c6e7b' }) +
      dot(100, 206, '#c3ccd6') + dot(130, 206, '#c3ccd6') +
      wire('M130 210 V220H210 V73H200', 'trip') + wire('M100 210 V232', 'pw') + tx(60, 245, '制御電源（例）', { mid: 1, size: 9, fill: '#7ed38f' }) +
      K.flow('dg-fI', C.ct) + K.flow('dg-fV', C.vo) + K.flow('dg-tf', C.trip) + K.flow('dg-if', C.test) +
      tester(p) +
      lead('dg-lI', 'M222 104C180 104 150 88 122 88', '#3b82f6', [122, 88]) +
      lead('dg-lV', 'M222 120C185 120 150 124 116 124', '#9b6bd6', [114, 124]) +
      lead('dg-lT1', 'M222 190C205 190 200 238 170 238H130V212', '#f0c419', [130, 212]) +
      lead('dg-lT2', 'M222 202C210 202 206 252 176 252H100V214', '#f0c419', [100, 214]) +
      '<circle cx="222" cy="104" r="4.5" fill="#3b82f6" stroke="#111"/><circle cx="222" cy="120" r="4.5" fill="#9b6bd6" stroke="#111"/><circle cx="222" cy="190" r="4.5" fill="#f0c419" stroke="#111"/><circle cx="222" cy="202" r="4.5" fill="#f0c419" stroke="#111"/>' +
      // 位相の図（試験器の上に重ねる）
      '<g id="dg-ph" opacity="0"><rect x="222" y="88" width="126" height="126" rx="14" fill="#0f2232" stroke="#e6c063" stroke-width="1.6"/>' + tx(285, 104, '向き（位相）', { mid: 1, size: 10, bold: 1 }) +
      '<circle cx="' + PC[0] + '" cy="' + PC[1] + '" r="' + PR + '" fill="none" stroke="#2a4a60"/>' +
      '<path d="M' + PC[0] + ' ' + PC[1] + 'L' + a1[0].toFixed(1) + ' ' + a1[1].toFixed(1) + 'A' + PR + ' ' + PR + ' 0 0 0 ' + a2[0].toFixed(1) + ' ' + a2[1].toFixed(1) + 'Z" fill="rgba(75,224,138,.2)" stroke="#4be08a" stroke-width="1"/>' +
      tx(lab[0].toFixed(1), lab[1].toFixed(1), '動く範囲', { mid: 1, size: 8.5, fill: '#4be08a' }) +
      '<path d="M' + PC[0] + ' ' + PC[1] + 'V' + (PC[1] - 38) + '" stroke="#c49bff" stroke-width="2.6"/><path d="M' + (PC[0] - 4) + ' ' + (PC[1] - 32) + 'L' + PC[0] + ' ' + (PC[1] - 40) + 'L' + (PC[0] + 4) + ' ' + (PC[1] - 32) + '" fill="#c49bff"/>' + tx(PC[0] + 6, PC[1] - 30, 'Vo', { size: 9, bold: 1, fill: '#c49bff' }) +
      '<g id="dg-io"><path d="M' + PC[0] + ' ' + PC[1] + 'V' + (PC[1] - 34) + '" stroke="#7fd3ff" stroke-width="3"/><path d="M' + (PC[0] - 4.5) + ' ' + (PC[1] - 28) + 'L' + PC[0] + ' ' + (PC[1] - 37) + 'L' + (PC[0] + 4.5) + ' ' + (PC[1] - 28) + '" fill="#7fd3ff"/></g>' +
      '<text id="dg-phr" x="285" y="209" text-anchor="middle" font-size="10.5" font-weight="800" fill="#4be08a"></text></g>');
    function pose(s, st, t) {
      mainSet(s, p, st.main !== false, st.main !== false && st.vcb !== false, t);
      vcbSet(s, p, st.vcb !== false);
      K.show(s, 'dg-flt', st.flt ? 1 : 0);
      K.show(s, 'dg-wV2', st.zpdOff ? 0 : 1);
      K.flowOn(s, 'dg-fI', 'M64 57V112H50V132', st.io, t * 3); K.flowOn(s, 'dg-fV', 'M128 78V112H110V132', st.vo, t * 3);
      K.flowOn(s, 'dg-tf', 'M100 232V210M130 210 V220H210 V73H200', st.trip, t * 4);
      K.flowOn(s, 'dg-if', 'M222 104C180 104 150 88 122 88', st.inj, t * 4);
      reveal(s, 'dg-lI', st.lI || 0); reveal(s, 'dg-lV', st.lV || 0); reveal(s, 'dg-lT1', st.lT || 0); reveal(s, 'dg-lT2', st.lT || 0);
      flag(s, 'dg-f', st.f);
      lcd(s, p, st.lcd || []); dial(s, p, st.dial || 0); press(s, 'dg-out', st.out);
      K.show(s, 'dg-ph', st.ph != null ? 1 : 0);
      if (st.ph != null) {
        K.$(s, 'dg-io').setAttribute('transform', 'rotate(' + (-st.ph) + ' ' + PC[0] + ' ' + PC[1] + ')');
        var inside = st.ph >= -15 && st.ph <= 105, r = K.$(s, 'dg-phr');
        r.textContent = st.phText || (inside ? 'Io が中＝動く' : 'Io が外＝動かない'); r.setAttribute('fill', inside ? '#4be08a' : '#ef7a6a');
      }
      K.ringAt(s, p, st.ring); K.markAt(s, p + '-ok', st.ok || null); tagOf(s, p, st);
    }
    var TEST = { main: false, vcb: false, zpdOff: true, lI: 1, lV: 1, lT: 1 };
    function x(o) { var r = {}; for (var k in TEST) r[k] = TEST[k]; for (k in o) r[k] = o[k]; return r; }
    A['relay-dgr'] = {
      title: 'DGR（地絡方向継電器）の結線と試験', tool: 'relay', extra: true, short: 'DGRの結線と試験',
      svg: SVG,
      items: { 'dgr-relay': { s4: 3, s5: 4, s6: 5, s7: 6, s8: 7, s9: 8, s10: 9 } },
      scenes: [
        { title: '結線：ZCT と ZPD から DGR へ', dur: 4600, text: '地絡すると3本の電流の合計が0でなくなる。その差（零相電流 Io）を ZCT が、大地との電圧（零相電圧 Vo）を ZPD が拾って、DGR に入れる。',
          update: function (s, t) { var on = t > 0.2; pose(s, { flt: on, io: on, vo: on, ring: t < 0.6 ? [64, 38] : [128, 70], tag: t > 0.5 ? [[8, 58], 'Io は ZCT、Vo は ZPD から'] : null }, t); } },
        { title: '向きで、構内の地絡かを見分ける', dur: 5200, text: 'Io と Vo の向き（位相）で、構内の地絡か外の地絡かを見分ける。構内のときだけ動き、外の地絡では動かない（もらい事故を防ぐ）。図の範囲は例。',
          update: function (s, t) { var inn = t < 0.5; pose(s, { flt: inn, io: true, vo: true, ph: inn ? 45 : 225, phText: inn ? '構内の地絡＝動く' : '外の地絡＝動かない', tag: [[8, 58], inn ? '構内の地絡 → 動く' : '外の地絡 → 動かない'] }, t); } },
        { title: '準備：連動・ZPD の線の外し方', dur: 3800, text: '前回の記録と整定表（Io・Vo・時間）を用意。連動の有無と停電の範囲を決める。ZPD からの線を外す位置と極性を、写真と記録に残す。',
          update: function (s, t) { pose(s, { main: false, vcb: false, ring: [110, 126], tag: [[8, 58], 'ZPD の線の位置・極性を記録', true] }, t); } },
        { title: '結線：試験器をつなぐ', dur: 5000, text: 'ZPD からの線を外す。試験器の Io を ZCT の試験用の端子（kt・lt）へ、Vo を DGR の Vo の端子へ、タイマーを a接点へつなぐ。',
          update: function (s, t) { pose(s, { main: false, vcb: false, zpdOff: t > 0.15, lI: S(t, 0.2, 0.48), lV: S(t, 0.5, 0.72), lT: S(t, 0.75, 1), lcd: ['Io 0.00 A', 'Vo   0 V', '位相 0°', '時間 0.00 s'], ring: t < 0.18 ? [110, 126] : t < 0.5 ? [100, 88] : t < 0.75 ? [114, 124] : [115, 210] }, t); } },
        { title: '動作電流（Io）', dur: 4800, text: 'Vo を十分にかけ（例 整定の150%）、位相をいちばん動きやすい角度にして、Io を少しずつ上げる。動き始めた Io を記録し、整定と比べる（数値は例）。',
          update: function (s, t) { var k = S(t, 0.05, 0.75), on = t > 0.75; pose(s, x({ inj: !on, io: true, dial: k * 0.5, f: on, lcd: ['Io ' + (0.2 * k).toFixed(2) + ' A', 'Vo 285 V', '位相 進み（例）', on ? '動作しました' : 'Io を上げる'], ring: on ? [85, 167] : [252, 194], tag: on ? [[8, 58], '動き始めた Io を記録（例 0.20A）'] : null }), t); } },
        { title: '動作電圧（Vo）', dur: 4800, text: 'Io を十分に流し、Vo を少しずつ上げる。動き始めた Vo を記録し、整定と比べる（数値は例）。',
          update: function (s, t) { var k = S(t, 0.05, 0.75), on = t > 0.75; pose(s, x({ inj: true, io: true, vo: true, dial: k * 0.5, f: on, lcd: ['Io 0.26 A', 'Vo ' + String(Math.round(190 * k)).padStart(3, ' ') + ' V', '位相 進み（例）', on ? '動作しました' : 'Vo を上げる'], ring: on ? [85, 167] : [252, 194], tag: on ? [[8, 58], '動き始めた Vo を記録（例 190V）'] : null }), t); } },
        { title: '位相特性：動く範囲', dur: 5600, text: 'Io の向き（位相）を少しずつ回し、動く・動かないの境目の角度を記録する。特性表と比べる（図の範囲は例）。',
          update: function (s, t) { var ang = L(-60, 160, S(t, 0.05, 0.95)); pose(s, x({ inj: true, io: true, vo: true, f: ang >= -15 && ang <= 105, ph: ang, tag: [[8, 58], '境目の角度を記録'] }), t); } },
        { title: '動作時間', dur: 5200, text: '決めた大きさの Io・Vo を一気にかけ、動くまでの時間を測る（倍率と時間は例。判定は特性表で）。',
          update: function (s, t) {
            var first = t < 0.5, u = first ? t / 0.5 : (t - 0.5) / 0.5, end = first ? 0.3 : 0.2, run = u > 0.15 && u < 0.85;
            var tm = u < 0.15 ? 0 : Math.min(end, (u - 0.15) / 0.7 * end);
            pose(s, x({ inj: run, io: run, vo: run, out: u > 0.08 && u < 0.2, f: u >= 0.85, lcd: ['Io ' + (first ? '130' : '400') + '%（例）', 'Vo 150%（例）', '位相 進み（例）', sec(tm)], ring: u < 0.2 ? [310, 192] : [285, 162] }), t);
          } },
        { title: '連動試験：本当に切れるか', dur: 4400, text: 'DGR を動かし、本当に PAS（または VCB）が切れることを確かめる。関係者に知らせてから。',
          update: function (s, t) { var on = t > 0.35; pose(s, x({ vcb: t < 0.6, inj: t > 0.15 && !on, out: t > 0.1 && t < 0.22, f: on, trip: on && t < 0.85, lcd: ['Io 130%（例）', 'Vo 150%（例）', '連動試験', sec(on ? 0.3 : 0)], ring: t < 0.6 ? [85, 167] : [190, 38], tag: t > 0.6 ? [[8, 58], '本当に遮断器が切れる', true] : null }), t); } },
        { title: '元に戻す', dur: 4600, text: '試験器を外し、ZPD の線を元どおり（極性も）につなぐ。動作表示を戻し、整定値が試験の前と同じかを2人で確かめる。',
          update: function (s, t) { pose(s, { main: false, vcb: false, lI: 1 - S(t, 0, 0.3), lV: 1 - S(t, 0.05, 0.35), lT: 1 - S(t, 0.1, 0.4), zpdOff: t < 0.6, f: t < 0.45, ring: t > 0.55 ? [110, 126] : null, tag: t > 0.65 ? [[8, 58], '極性も元どおりか確かめる'] : null }, t); } }
      ]
    };
  })();

  // ======================== SOG（PAS の制御装置） ========================
  (function () {
    var p = 'sg';
    var SVG = svg(p,
      // 変電所の遮断器（電力会社）→ ほかの家 → PAS → 構内
      box(14, 28, 36, 24, { fill: '#2b2f36', stroke: '#8d99a7' }) + tx(32, 44, '変電所', { mid: 1, size: 8.5, bold: 1 }) + tx(32, 64, '（電力会社）', { mid: 1, size: 8, fill: '#9fb3c1' }) + tx(32, 78, '入', { id: 'sg-ss', mid: 1, size: 10, bold: 1, fill: '#4be08a' }) +
      '<path d="M50 40H96M72 40V12H56M152 40H348" stroke="#cfd8df" stroke-width="3.4" fill="none"/>' + tx(53, 15, 'ほかの家へ', { end: 1, size: 9, fill: '#9fb3c1' }) +
      tx(250, 30, '構内（キュービクル）', { mid: 1, size: 9.5, fill: '#9fb3c1' }) +
      box(96, 24, 56, 32, { fill: '#3a3f46', stroke: '#cfd8df', sw: 1.6 }) + tx(124, 19, 'PAS', { mid: 1, size: 10, bold: 1 }) +
      '<path d="M96 40H124M138 40H152" stroke="#cfd8df" stroke-width="3"/><circle cx="108" cy="40" r="7" fill="none" stroke="#4a9dd6" stroke-width="2.4"/>' +
      '<g id="sg-bl"><path d="M124 40H139" stroke="#f6f8fa" stroke-width="3.4" stroke-linecap="round"/></g><circle cx="124" cy="40" r="2.4" fill="#f6f8fa"/>' + tx(146, 53, 'VT', { mid: 1, size: 7.5, fill: '#7ed38f' }) +
      tx(156, 68, '責任分界点の開閉器', { size: 9, fill: '#9fb3c1' }) +
      '<g id="sg-g" opacity="0"><path d="M280 40l8 12-10 6 8 14" fill="none" stroke="#ffe066" stroke-width="3"/><path d="M280 74h14M283 77h8M285 80h4" stroke="#ffe066" stroke-width="1.6"/>' + tx(298, 62, '地絡', { size: 10, bold: 1, fill: '#ffe066' }) + '</g>' +
      '<g id="sg-sc" opacity="0"><path d="M280 28l4 9 9 -3 -5 8 8 5 -10 1 1 10 -7 -7 -7 7 1 -10 -10 -1 8 -5 -5 -8 9 3Z" fill="#ff5a4a" stroke="#ffe066"/>' + tx(298, 66, '短絡', { size: 10, bold: 1, fill: '#ff8a7a' }) + '</g>' +
      K.flow('sg-fA', C.main) + K.flow('sg-fB', C.main) +
      // 制御の線（PAS ⇔ 制御装置）
      '<g id="sg-cab">' + wire('M112 56V90H50V120', 'pw') + wire('M124 56V98H80V120', 'ct') + wire('M140 56V106H110V120', 'trip') + '</g>' +
      K.flow('sg-ffP', '#7ed38f') + K.flow('sg-ffI', C.ct) + K.flow('sg-ffT', C.trip) +
      box(20, 120, 130, 86, { fill: '#e9edf1' }) + tx(85, 136, 'SOG 制御装置', { mid: 1, size: 10.5, bold: 1, fill: '#182a37' }) +
      '<circle id="sg-lG" cx="42" cy="154" r="7" fill="#2b2f36" stroke="#111"/>' + tx(42, 174, '地絡', { mid: 1, size: 9, bold: 1, fill: '#182a37' }) +
      '<circle id="sg-lS" cx="85" cy="154" r="7" fill="#2b2f36" stroke="#111"/>' + tx(85, 174, '過電流', { mid: 1, size: 9, bold: 1, fill: '#182a37' }) +
      '<circle id="sg-lP" cx="128" cy="154" r="7" fill="#2b2f36" stroke="#111"/>' + tx(128, 174, '電源', { mid: 1, size: 9, bold: 1, fill: '#182a37' }) +
      box(30, 182, 110, 8, { fill: '#cfd8df', stroke: '#8d99a7', rx: 3 }) + '<rect id="sg-cap" x="31" y="183" width="0" height="6" rx="2" fill="#f0c419"/>' + tx(85, 200, 'ためた力（蓄勢）', { mid: 1, size: 8.5, fill: '#5c6e7b' }) +
      dot(40, 206, '#c3ccd6') + dot(80, 206, '#c3ccd6') + dot(120, 206, '#c3ccd6') +
      K.flow('sg-if', C.test) +
      tester(p, { pw: true }) +
      lead('sg-Lpw', 'M222 108C200 108 200 240 170 240H40V212', '#3fae5a', [40, 212]) +
      lead('sg-Lio', 'M222 124C206 124 204 232 176 232H80V212', '#3b82f6', [80, 212]) +
      lead('sg-Lt', 'M222 196C212 196 210 222 186 222H120V212', '#f0c419', [120, 212]) +
      '<circle cx="222" cy="108" r="4.5" fill="#3fae5a" stroke="#111"/><circle cx="222" cy="124" r="4.5" fill="#3b82f6" stroke="#111"/><circle cx="222" cy="196" r="4.5" fill="#f0c419" stroke="#111"/>' +
      tx(214, 250, '電源・Io・タイマー', { end: 1, size: 8.5, fill: '#9fb3c1' }));
    function pose(s, st, t) {
      var sub = st.sub !== false, pas = st.pas !== false;
      var e = K.$(s, 'sg-ss'); e.textContent = sub ? '入' : '切'; e.setAttribute('fill', sub ? '#4be08a' : '#ff5a4a');
      K.$(s, 'sg-bl').setAttribute('transform', pas ? '' : 'rotate(-38 124 40)');
      K.flowOn(s, 'sg-fA', 'M50 40H96M72 40V12H56', st.main !== false && sub, t * (st.big ? 7 : 3));
      K.flowOn(s, 'sg-fB', 'M96 40H280', st.main !== false && sub && pas, t * (st.big ? 7 : 3));
      K.show(s, 'sg-g', st.g ? 1 : 0); K.show(s, 'sg-sc', st.sc ? 1 : 0);
      K.show(s, 'sg-cab', st.cabOff ? 0.2 : 1);
      K.flowOn(s, 'sg-ffP', 'M112 56V90H50V120', st.fp, t * 3); K.flowOn(s, 'sg-ffI', 'M124 56V98H80V120', st.fi, t * 3); K.flowOn(s, 'sg-ffT', 'M110 120V106H140V56', st.ft, t * 4);
      K.flowOn(s, 'sg-if', 'M222 124C206 124 204 232 176 232H80V212', st.inj, t * 4);
      lamp(s, 'sg-lG', st.lG, '#ffb347'); lamp(s, 'sg-lS', st.lS, '#ff5a4a'); lamp(s, 'sg-lP', st.lP, '#4be08a');
      K.$(s, 'sg-cap').setAttribute('width', (108 * (st.cap || 0)).toFixed(1));
      reveal(s, 'sg-Lpw', st.lp || 0); reveal(s, 'sg-Lio', st.li || 0); reveal(s, 'sg-Lt', st.lt || 0);
      K.$(s, 'sg-pw').querySelector('rect').setAttribute('fill', st.pw ? '#3fae5a' : '#5a616b');
      lcd(s, p, st.lcd || []); press(s, 'sg-out', st.out);
      K.ringAt(s, p, st.ring); K.markAt(s, p + '-ok', st.ok || null); tagOf(s, p, st);
    }
    var TEST = { main: false, sub: true, pas: true, cabOff: true, lp: 1, li: 1, lt: 1, pw: true, lP: true, cap: 1 };
    function x(o) { var r = {}; for (var k in TEST) r[k] = TEST[k]; for (k in o) r[k] = o[k]; return r; }
    A['relay-sog'] = {
      title: 'SOG（PAS の制御装置）の結線と試験', tool: 'relay', extra: true, short: 'SOGの結線と試験',
      svg: SVG,
      scenes: [
        { title: '結線：PAS と制御装置', dur: 4400, text: 'PAS（責任分界点の開閉器）の中の ZCT が地絡を拾い、SOG 制御装置が PAS を開く。制御装置の電源は PAS の中の変圧器（VT）からもらう（機種による）。',
          update: function (s, t) { pose(s, { fp: true, lP: true, cap: 1, ring: t < 0.5 ? [124, 40] : [85, 136], tag: t > 0.5 ? [[180, 84], '電源は PAS の中の VT'] : null }, t); } },
        { title: '地絡（G）：PAS だけ開く', dur: 4600, text: '構内で地絡すると、制御装置が PAS だけを開いて切り離す。電力会社の線は止まらず、ほかの家に迷惑をかけない（波及事故を防ぐ）。',
          update: function (s, t) { var on = t > 0.25; pose(s, { g: on, fp: true, lP: true, cap: 1, fi: on && t < 0.6, lG: t > 0.4, ft: t > 0.45 && t < 0.7, pas: t < 0.6, ring: t < 0.6 ? [42, 154] : [124, 40], tag: t > 0.65 ? [[180, 84], 'PAS だけ開く・ほかは止まらない'] : null }, t); } },
        { title: '過電流（SO）：電気がない間に開く', dur: 7000, text: '短絡の大きな電流は PAS では切れない。制御装置は「ためた力」で待ち、電力会社の遮断器が切れて電気がない間に PAS を開く。電力会社が入れ直すと、ほかの家は戻る。',
          update: function (s, t) {
            var sub = t < 0.32 || t > 0.72, pas = t < 0.5;
            var tag = t < 0.3 ? 'PAS は開かずに待つ' : t < 0.48 ? '変電所の遮断器が切れる' : t < 0.7 ? '電気がない間に PAS を開く' : '入れ直す → ほかの家は戻る';
            pose(s, { sc: t < 0.5, big: true, sub: sub, pas: pas, fp: sub && pas, lP: sub && pas || t < 0.5, lS: t > 0.12, cap: t < 0.5 ? 1 : 1 - S(t, 0.5, 0.6), ft: t > 0.5 && t < 0.62, ring: t < 0.3 ? [85, 154] : t < 0.48 ? [32, 40] : t < 0.7 ? [124, 40] : [32, 40], tag: [[180, 84], tag, t > 0.3 && t < 0.48] }, t);
          } },
        { title: '準備：停電と電力会社との調整', dur: 3800, text: 'PAS を開く試験は、構内が停電になる。PAS を実際に開く試験は、電力会社との調整が要ることがある（要確認）。前回の記録と整定値を用意する。',
          update: function (s, t) { pose(s, { main: false, fp: false, ring: [124, 40], tag: [[180, 84], '電力会社との調整（要確認）', true] }, t); } },
        { title: '結線：試験器をつなぐ', dur: 5000, text: 'PAS からの制御の線を外す（機種の手順で）。試験器の電源を制御装置の電源の端子へ、Io を試験用の端子（kt・lt）へ、タイマーを引き外しの出力へつなぐ。',
          update: function (s, t) { pose(s, { main: false, cabOff: t > 0.15, lp: S(t, 0.2, 0.45), li: S(t, 0.48, 0.72), lt: S(t, 0.75, 1), pw: false, lcd: ['Io 0.00 A', '電源 切', '時間 0.00 s'], ring: t < 0.18 ? [124, 80] : t < 0.47 ? [40, 210] : t < 0.74 ? [80, 210] : [120, 210] }, t); } },
        { title: '制御装置に電源を入れる', dur: 3600, text: '試験器から制御装置に電源を入れる（例 AC100V。機種で確かめる）。電源の表示がつき、ためた力が満ちるのを待つ。',
          update: function (s, t) { var on = t > 0.2; pose(s, x({ pw: on, lP: on, cap: S(t, 0.25, 0.85), lcd: ['Io 0.00 A', on ? '電源 入（例）' : '電源 切', '時間 0.00 s'], ring: t < 0.3 ? [253, 192] : [85, 186] }), t); } },
        { title: '地絡の動作電流', dur: 4600, text: 'Io を少しずつ上げ、地絡の表示がついた電流を記録する。整定と比べる（数値は例）。',
          update: function (s, t) { var k = S(t, 0.05, 0.75), on = t > 0.75; pose(s, x({ inj: !on, lG: on, lcd: ['Io ' + (0.2 * k).toFixed(2) + ' A', '電源 入', '時間 0.00 s', on ? '動作しました' : 'Io を上げる'], ring: on ? [42, 154] : [285, 120], tag: on ? [[180, 84], '動き始めた Io を記録（例 0.20A）'] : null }), t); } },
        { title: '地絡の動作時間', dur: 4400, text: '決めた大きさの Io を一気に流し、引き外しが出るまでの時間を測る（倍率と時間は例）。',
          update: function (s, t) { var run = t > 0.15 && t < 0.8, tm = t < 0.15 ? 0 : Math.min(0.25, (t - 0.15) / 0.65 * 0.25); pose(s, x({ inj: run, out: t > 0.08 && t < 0.2, lG: t >= 0.8, lcd: ['Io 130%（例）', '電源 入', sec(tm)], ring: t < 0.2 ? [310, 192] : [285, 148] }), t); } },
        { title: 'SO：電源が切れてから開くか', dur: 5600, text: '過電流の信号を入れて「過電流」の表示を確かめ、試験器の電源を切る。電気がなくなってから引き外しが出るかを見る（方法は機種で違う。説明書で）。',
          update: function (s, t) {
            var off = t > 0.4, trip = t > 0.62, tm = !off ? 0 : Math.min(0.6, (t - 0.4) / 0.22 * 0.6);
            pose(s, x({ out: t > 0.08 && t < 0.2, lS: t > 0.15, pw: !off, lP: !off, cap: trip ? 1 - S(t, 0.62, 0.75) : 1, lcd: ['過電流の信号', off ? '電源 切' : '電源 入', sec(tm), trip ? '引き外しが出た' : ''], ring: t < 0.25 ? [85, 154] : t < 0.5 ? [253, 192] : [120, 210], ok: trip ? [336, 112] : null, tag: t > 0.62 ? [[180, 84], '電気がなくなってから開く'] : null }), t);
          } },
        { title: '元に戻す', dur: 4600, text: '試験器を外し、PAS からの制御の線を元どおりにつなぐ。表示を戻し、PAS の状態と整定値を2人で確かめる。',
          update: function (s, t) { pose(s, { main: false, pw: false, lp: 1 - S(t, 0, 0.3), li: 1 - S(t, 0.05, 0.35), lt: 1 - S(t, 0.1, 0.4), cabOff: t < 0.55, lS: t < 0.45, ring: t > 0.55 ? [124, 80] : null, tag: t > 0.65 ? [[180, 84], '2人で元どおりか確かめる'] : null }, t); } }
      ]
    };
  })();
})();
