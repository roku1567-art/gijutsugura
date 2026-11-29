// 動きで見る：道具の使い方（その2）漏電試験器・継電器試験器・検相器・スマホ/PC・トルクレンチ・LAN試験器・保護具。
// 道具はメーカーを特定しない一般的な形。表示の数値・電流・時間は「例」。判定の値は書かない（説明書・資料で確かめる）。
(function () {
  var K = window.GK_ANIM_KIT, A = window.GK_ANIM;
  var S = K.span, L = K.lerp, LP = K.lerpPt;
  function pulse(t, n) { return 0.5 + 0.5 * Math.sin(t * Math.PI * 2 * (n || 6)); }
  function svg(p, inner) { return '<svg viewBox="0 0 360 260" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' + K.defs(p) + K.bench + inner + K.ring(p) + K.ok(p) + K.ng(p) + K.tag(p) + '</svg>'; }
  function t10(x, y, s, o) { o = o || {}; return '<text x="' + x + '" y="' + y + '"' + (o.mid ? ' text-anchor="middle"' : o.end ? ' text-anchor="end"' : '') + ' font-size="' + (o.size || 10) + '"' + (o.bold ? ' font-weight="700"' : '') + ' fill="' + (o.fill || '#eef2f4') + '">' + s + '</text>'; }
  // 左へ伸びる線（測定器の左の端子から、左にある相手へ）
  function leadL(a, b) { return 'M' + a[0] + ' ' + a[1] + 'C' + (a[0] - 40) + ' ' + (a[1] + 60) + ' ' + (b[0] + 30) + ' ' + (b[1] + 30) + ' ' + b[0] + ' ' + (b[1] - 26); }
  function tagOf(svg, p, s) { K.tagAt(svg, p, s.tag ? s.tag[0] : null, s.tag ? s.tag[1] : '', s.tag && s.tag[2]); }
  function screw(x, y) { return '<circle cx="' + x + '" cy="' + y + '" r="6.5" fill="#c98a3a" stroke="#7a4f17"/><path d="M' + (x - 3.5) + ' ' + y + 'h7" stroke="#7a4f17" stroke-width="1.5"/>'; }

  // ---------------- 漏電試験器 ----------------
  (function () {
    var p = 'el', KN = [252, 152];
    var TK = [['OFF', -100], ['15', -40], ['30', 20], ['100', 80]];
    function ang(n) { return TK.filter(function (x) { return x[0] === n; })[0][1]; }
    var T1 = [198, 112], T2 = [198, 136], S1 = [66, 156], S2 = [106, 156], H1 = [214, 244], H2 = [246, 246];
    var SVG = svg(p,
      K.panel(p, 16, 30, 140, 192, '分電盤（例）') +
      '<rect x="46" y="56" width="80" height="96" rx="5" fill="#dfe5ea" stroke="#8d99a7"/>' + t10(86, 70, '漏電ブレーカー', { mid: 1, size: 9, fill: '#5c6e7b' }) +
      '<rect x="76" y="78" width="20" height="48" rx="3" fill="#3a3f46"/><g id="el-lev"><rect x="79" y="80" width="14" height="20" rx="2" fill="#f6f8fa" stroke="#5a616b"/></g>' +
      '<text id="el-st" x="110" y="106" font-size="12" font-weight="800" fill="#2f9e44"></text>' +
      '<rect x="100" y="134" width="16" height="8" rx="2" fill="#f0c419"/>' +
      [66, 86, 106].map(function (x) { return '<rect x="' + (x - 3) + '" y="160" width="6" height="62" fill="#24272c"/>' + screw(x, 156); }).join('') +
      '<path id="el-l1" fill="none" stroke="#d8453a" stroke-width="4.5" stroke-linecap="round"/><path id="el-l2" fill="none" stroke="#24272c" stroke-width="4.5" stroke-linecap="round"/>' +
      K.body(p, 196, 36, 150, 178, '#9be3a4', '#55b866', '#1f6b2c') + K.lcd(p, 210, 48, 122, 44, 24) +
      t10(252, 122, '感度電流 mA', { mid: 1, size: 9, fill: '#cfd8df' }) + K.knob(p, KN[0], KN[1], 15, TK) +
      '<g id="el-btn"><rect x="292" y="168" width="42" height="28" rx="6" fill="#d8453a" stroke="#7a1f18"/>' + t10(313, 186, '試験', { mid: 1, bold: 1, fill: '#fff' }) + '</g>' +
      '<circle cx="198" cy="112" r="6" fill="#d8453a" stroke="#111" stroke-width="1.5"/><circle cx="198" cy="136" r="6" fill="#24272c" stroke="#111" stroke-width="1.5"/>' +
      K.clip('el-c1', '#d8453a') + K.clip('el-c2', '#24272c'));
    function pose(svg, s) {
      K.turn(svg, p, s.knob, KN[0], KN[1]);
      K.txt(svg, p + '-lcd', s.lcd); K.txt(svg, p + '-unit', s.unit); K.txt(svg, p + '-sub', s.sub);
      K.move(svg, 'el-c1', s.c1); K.move(svg, 'el-c2', s.c2);
      K.$(svg, 'el-l1').setAttribute('d', leadL(T1, s.c1)); K.$(svg, 'el-l2').setAttribute('d', leadL(T2, s.c2));
      K.$(svg, 'el-lev').setAttribute('transform', 'translate(0 ' + (26 * s.off) + ')');
      var st = K.$(svg, 'el-st'); st.textContent = s.off > 0.5 ? '切' : '入'; st.setAttribute('fill', s.off > 0.5 ? '#d8453a' : '#2f9e44');
      K.$(svg, 'el-btn').setAttribute('transform', s.press ? 'translate(0 1.5)' : '');
      K.ringAt(svg, p, s.ring); K.markAt(svg, p + '-ok', s.ok || null); tagOf(svg, p, s);
    }
    function base() { return { knob: ang('OFF'), lcd: '', unit: '', sub: '', c1: H1, c2: H2, off: 0 }; }
    function set30(s) { s.knob = ang('30'); s.lcd = '30'; s.unit = 'mA'; s.sub = '感度電流（例）'; return s; }
    A['elb-use'] = {
      title: '漏電ブレーカーの試験器の使い方', tool: 'elb',
      svg: SVG,
      scenes: [
        { title: '止めてよい時間か確かめる', dur: 3200, text: '試験すると、漏電ブレーカーが落ちて電気が止まる。止めてよい時間か前もって調整し、関係する人に知らせる。',
          update: function (svg, t) { var s = base(); s.tag = [[10, 6], '試験で電気が止まります', true]; s.ring = [86, 102]; pose(svg, s); } },
        { title: '試験器をつなぐ', dur: 3800, text: '説明書のとおりに、漏電ブレーカーの負荷側（下側）の端子につなぐ。',
          update: function (svg, t) { var s = base(); s.c1 = LP(H1, S1, S(t, 0, 0.42)); s.c2 = LP(H2, S2, S(t, 0.5, 0.92)); s.ring = t < 0.46 ? S1 : S2; pose(svg, s); } },
        { title: '感度電流を選ぶ', dur: 3000, text: 'ブレーカーに書かれた感度電流に合わせる（絵の 30mA は例）。',
          update: function (svg, t) { var s = base(); s.c1 = S1; s.c2 = S2; s.knob = L(ang('OFF'), ang('30'), S(t, 0.1, 0.55)); if (t > 0.55) set30(s); s.ring = KN; pose(svg, s); } },
        { title: '試験ボタン→落ちるまでの時間', dur: 4400, text: '「試験」を押すとブレーカーが落ちる。落ちるまでの時間を記録する（数値は例。判定の値は機種の仕様で確かめる）。',
          update: function (svg, t) {
            var s = set30(base()); s.c1 = S1; s.c2 = S2; s.press = t > 0.12 && t < 0.35; s.off = S(t, 0.3, 0.38);
            if (t > 0.3) { s.lcd = '28'; s.unit = 'ms'; s.sub = '落ちるまでの時間'; }
            s.ring = t < 0.32 ? [313, 182] : [86, 102]; s.ok = t > 0.5 ? [336, 56] : null; if (t > 0.5) s.tag = [[10, 6], '落ちた時間を記録（例 28ms）'];
            pose(svg, s);
          } },
        { title: '線を外して、元に戻す', dur: 3800, text: '試験器を外し、ブレーカーを入れて、電気が戻ったことを確かめる。',
          update: function (svg, t) {
            var s = base(); s.knob = L(ang('30'), ang('OFF'), S(t, 0, 0.3));
            s.c1 = LP(S1, H1, S(t, 0, 0.35)); s.c2 = LP(S2, H2, S(t, 0.1, 0.45)); s.off = 1 - S(t, 0.55, 0.7);
            s.ring = t > 0.5 ? [86, 102] : null; s.ok = t > 0.75 ? [140, 90] : null; pose(svg, s);
          } }
      ]
    };
  })();

  // ---------------- 継電器試験器 ----------------
  (function () {
    var p = 'rl', T1 = [186, 120], T2 = [186, 144], R1 = [124, 96], R2 = [124, 124], H1 = [212, 244], H2 = [244, 246], BAR = [74, 194], BH = [190, 250];
    var SVG = svg(p,
      K.panel(p, 14, 30, 120, 122, '保護継電器（例）') +
      '<rect x="30" y="52" width="72" height="36" rx="4" fill="#2b2f36"/><rect id="rl-flag" x="38" y="94" width="56" height="16" rx="3" fill="#5a616b"/>' + t10(66, 106, '動作表示', { mid: 1, size: 9, fill: '#fff' }) +
      '<text id="rl-rly" x="66" y="76" text-anchor="middle" font-size="12" font-weight="700" fill="#cfe3c4" font-family="ui-monospace, Menlo, monospace">OCR</text>' +
      screw(124, 96) + screw(124, 124) +
      K.panel(p, 14, 160, 120, 60, '試験端子（CT）') + screw(40, 194) + screw(74, 194) + screw(108, 194) +
      '<g id="rl-bar"><rect x="-44" y="-5" width="88" height="10" rx="3" fill="#d9dde2" stroke="#5a616b"/></g>' +
      '<path id="rl-l1" fill="none" stroke="#d8453a" stroke-width="4.5" stroke-linecap="round"/><path id="rl-l2" fill="none" stroke="#24272c" stroke-width="4.5" stroke-linecap="round"/>' +
      K.flow('rl-fl') +
      K.body(p, 184, 30, 162, 180, '#b7c4d1', '#8496a8', '#3b4b5c') + K.lcd(p, 198, 42, 134, 44, 22) +
      '<text id="rl-tm" x="265" y="118" text-anchor="middle" font-size="18" font-weight="800" fill="#ffe066" font-family="ui-monospace, Menlo, monospace"></text>' + t10(265, 134, '動くまでの時間', { mid: 1, size: 9, fill: '#cfd8df' }) +
      '<g id="rl-btn"><rect x="282" y="160" width="48" height="28" rx="6" fill="#d8453a" stroke="#7a1f18"/>' + t10(306, 178, '出力', { mid: 1, bold: 1, fill: '#fff' }) + '</g>' +
      '<circle cx="186" cy="120" r="6" fill="#d8453a" stroke="#111" stroke-width="1.5"/><circle cx="186" cy="144" r="6" fill="#24272c" stroke="#111" stroke-width="1.5"/>' +
      K.clip('rl-c1', '#d8453a') + K.clip('rl-c2', '#24272c'));
    function pose(svg, s, t) {
      K.txt(svg, p + '-lcd', s.lcd); K.txt(svg, p + '-unit', s.unit); K.txt(svg, p + '-sub', s.sub); K.txt(svg, 'rl-tm', s.tm);
      K.move(svg, 'rl-c1', s.c1); K.move(svg, 'rl-c2', s.c2); K.move(svg, 'rl-bar', s.bar);
      var d1 = leadL(T1, s.c1); K.$(svg, 'rl-l1').setAttribute('d', d1); K.$(svg, 'rl-l2').setAttribute('d', leadL(T2, s.c2));
      K.flowOn(svg, 'rl-fl', d1, s.flow, t * 4);
      K.$(svg, 'rl-flag').setAttribute('fill', s.flag ? '#f39c12' : '#5a616b');
      K.$(svg, 'rl-btn').setAttribute('transform', s.press ? 'translate(0 1.5)' : '');
      K.ringAt(svg, p, s.ring); K.markAt(svg, p + '-ok', s.ok || null); tagOf(svg, p, s);
    }
    function base() { return { lcd: '', unit: '', sub: '', tm: '', c1: H1, c2: H2, bar: BH }; }
    function on(s) { s.lcd = '3.0'; s.unit = '倍'; s.sub = '整定の何倍か（例）'; return s; }
    A['relay-use'] = {
      title: '継電器試験器の使い方（参考）', tool: 'relay',
      svg: SVG,
      scenes: [
        { title: 'キュービクルのある現場用', dur: 3400, text: '低圧だけの蓄電所では、ふつう使わない（参考）。連動試験では本当に遮断器が切れる。停電の範囲と手順を確かめる。',
          update: function (svg, t) { var s = base(); s.tag = [[10, 6], '参考：キュービクルのある現場']; pose(svg, s, t); } },
        { title: 'CT の二次側を短絡する', dur: 3800, text: 'CT の二次側は開けたままにしない。試験端子で短絡してから、継電器を切り離す。',
          update: function (svg, t) { var s = base(); s.bar = LP(BH, BAR, S(t, 0.1, 0.6)); s.ring = BAR; if (t > 0.6) s.tag = [[150, 222], '開けたままにしない', true]; pose(svg, s, t); } },
        { title: '試験器をつなぐ', dur: 3600, text: '試験器の線を、継電器の試験用の端子につなぐ。',
          update: function (svg, t) { var s = base(); s.bar = BAR; s.c1 = LP(H1, R1, S(t, 0, 0.42)); s.c2 = LP(H2, R2, S(t, 0.5, 0.92)); s.ring = t < 0.46 ? R1 : R2; pose(svg, s, t); } },
        { title: '電流を流して時間を測る', dur: 4600, text: '整定の何倍かの電流を流すと、時間が進む。継電器が動くと止まる（数値は例）。',
          update: function (svg, t) {
            var s = on(base()); s.bar = BAR; s.c1 = R1; s.c2 = R2; s.press = t > 0.08 && t < 0.25;
            var run = t > 0.15 && t < 0.85; s.flow = run; s.tm = t < 0.15 ? '0.00 s' : (Math.min(1.2, (t - 0.15) / 0.7 * 1.2)).toFixed(2) + ' s';
            s.flag = t >= 0.85; s.ring = t < 0.3 ? [306, 174] : [66, 102]; pose(svg, s, t);
          } },
        { title: '動いた時間を記録する', dur: 3400, text: '動いた時間を記録し、メーカーの特性・整定の表と比べる。',
          update: function (svg, t) { var s = on(base()); s.bar = BAR; s.c1 = R1; s.c2 = R2; s.tm = '1.20 s'; s.flag = true; s.ok = [330, 58]; s.tag = [[10, 6], '動いた時間を記録（例 1.20秒）']; pose(svg, s, t); } },
        { title: '元に戻す', dur: 3800, text: '試験器の線を外し、継電器をつなぎ直してから短絡を外す。元どおりかを2人で確かめる。',
          update: function (svg, t) { var s = base(); s.c1 = LP(R1, H1, S(t, 0, 0.35)); s.c2 = LP(R2, H2, S(t, 0.08, 0.42)); s.bar = LP(BAR, BH, S(t, 0.55, 0.9)); s.ring = t > 0.5 ? BAR : null; s.tag = t > 0.6 ? [[10, 6], '2人で元どおりか確かめる'] : null; pose(svg, s, t); } }
      ]
    };
  })();

  // ---------------- 検相器 ----------------
  (function () {
    var p = 'ph', TERM = [[56, 100], [91, 100], [126, 100]], NAME = ['R', 'S', 'T'], DISC = [270, 104];
    var COL = ['#d8453a', '#f6f8fa', '#3b82f6'], HOME = [[214, 236], [240, 240], [266, 244]], OUT = [[196, 124], [196, 146], [196, 168]];
    var SVG = svg(p,
      K.panel(p, 16, 30, 150, 192, '受電の端子（例）') +
      TERM.map(function (q, i) { return '<rect x="' + (q[0] - 3) + '" y="48" width="6" height="44" fill="#24272c"/>' + screw(q[0], q[1] - 4) + t10(q[0], 128, NAME[i], { mid: 1, size: 12, bold: 1, fill: '#182a37' }); }).join('') + t10(91, 146, '（名前は例）', { mid: 1, size: 10, fill: '#5c6e7b' }) +
      '<path id="ph-l0" fill="none" stroke="#d8453a" stroke-width="4" stroke-linecap="round"/><path id="ph-l1" fill="none" stroke="#cfd8df" stroke-width="4" stroke-linecap="round"/><path id="ph-l2" fill="none" stroke="#3b82f6" stroke-width="4" stroke-linecap="round"/>' +
      K.body(p, 194, 36, 152, 174, '#ffd84d', '#e3ae18', '#6b5210') +
      '<circle cx="270" cy="104" r="40" fill="#f6f8fa" stroke="#5a616b" stroke-width="2"/>' +
      '<g id="ph-disc"><path d="M270 70a34 34 0 0 1 30 18" fill="none" stroke="#24272c" stroke-width="5" stroke-linecap="round"/><path d="M270 138a34 34 0 0 1 -30 -18" fill="none" stroke="#24272c" stroke-width="5" stroke-linecap="round"/>' +
      '<path d="M304 86l-2 12-9-7Z" fill="#24272c"/><path d="M236 122l2 -12 9 7Z" fill="#24272c"/><circle cx="270" cy="104" r="6" fill="#24272c"/></g>' +
      '<circle id="ph-g" cx="236" cy="172" r="9" fill="#2a4a3a" stroke="#111"/>' + t10(236, 197, '正相', { mid: 1, bold: 1 }) +
      '<circle id="ph-r" cx="304" cy="172" r="9" fill="#4a2a2a" stroke="#111"/>' + t10(304, 197, '逆相', { mid: 1, bold: 1 }) +
      OUT.map(function (q, i) { return '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="6" fill="' + COL[i] + '" stroke="#111" stroke-width="1.5"/>'; }).join('') +
      K.clip('ph-c0', COL[0]) + K.clip('ph-c1', COL[1]) + K.clip('ph-c2', COL[2]));
    function pose(svg, s, t) {
      [0, 1, 2].forEach(function (i) { K.move(svg, 'ph-c' + i, s.c[i]); K.$(svg, 'ph-l' + i).setAttribute('d', leadL(OUT[i], s.c[i])); });
      K.$(svg, 'ph-disc').setAttribute('transform', 'rotate(' + (s.spin || 0) + ' ' + DISC[0] + ' ' + DISC[1] + ')');
      K.$(svg, 'ph-g').setAttribute('fill', s.g ? '#4be08a' : '#2a4a3a'); K.$(svg, 'ph-r').setAttribute('fill', s.r ? '#ff5a4a' : '#4a2a2a');
      K.ringAt(svg, p, s.ring); K.markAt(svg, p + '-ok', s.ok || null); K.markAt(svg, p + '-ng', s.ng || null); tagOf(svg, p, s);
    }
    function on() { return TERM.map(function (q) { return [q[0], q[1] - 2]; }); }
    A['phase-use'] = {
      title: '検相器の使い方', tool: 'phase',
      svg: SVG,
      scenes: [
        { title: '保護具を着ける', dur: 3000, text: '電気が来ている所で使う。絶縁手袋・保護めがねを着ける。',
          update: function (svg, t) { pose(svg, { c: HOME, tag: [[10, 6], '絶縁手袋・保護めがね', true] }, t); } },
        { title: 'クリップを順につなぐ', dur: 4200, text: '赤・白・青のクリップを、決めた順番どおり端子につなぐ（名前と色は例）。',
          update: function (svg, t) { var tg = on(), c = [0, 1, 2].map(function (i) { return LP(HOME[i], tg[i], S(t, i * 0.3, i * 0.3 + 0.28)); }); pose(svg, { c: c, ring: TERM[Math.min(2, Math.floor(t / 0.3))] }, t); } },
        { title: '右回り＝正相', dur: 3800, text: '円板が右回りに回り「正相」が光れば、三相の順番は正しい。',
          update: function (svg, t) { pose(svg, { c: on(), spin: t * 540, g: t > 0.1, ring: [236, 172], ok: t > 0.4 ? [336, 52] : null, tag: t > 0.4 ? [[10, 6], '右回り・正相＝よし'] : null }, t); } },
        { title: '左回りなら逆相', dur: 4200, text: '左回りで「逆相」が光ったら、つなぎ方を見直す。直すときは停電してから、責任者と確かめる。',
          update: function (svg, t) { var tg = on(), k = S(t, 0, 0.3); var c = [tg[0], LP(tg[1], tg[2], k), LP(tg[2], tg[1], k)]; pose(svg, { c: c, spin: -(t > 0.32 ? (t - 0.32) * 540 : 0), r: t > 0.35, ring: [304, 172], ng: t > 0.45 ? [336, 52] : null, tag: t > 0.45 ? [[10, 6], '逆相：つなぎ方を見直す', true] : null }, t); } },
        { title: '外して記録する', dur: 3200, text: 'クリップを外し、結果を記録する。',
          update: function (svg, t) { var tg = on(), c = [0, 1, 2].map(function (i) { return LP(tg[i], HOME[i], S(t, i * 0.15, i * 0.15 + 0.4)); }); pose(svg, { c: c }, t); } }
      ]
    };
  })();

  // ---------------- スマホ・PC ----------------
  (function () {
    var p = 'ap';
    function row(y, a, b, hi, id) { return '<g' + (id ? ' id="' + id + '"' : '') + '><rect x="126" y="' + y + '" width="108" height="24" rx="4" fill="' + (hi ? '#3a2a1a' : '#1a2b3c') + '"' + (hi ? ' stroke="#f2b84b"' : '') + '/>' + t10(132, y + 16, a, { size: 9, fill: '#9fb3c1' }) + t10(158, y + 16, b, { size: 10, bold: 1, fill: hi ? '#ffd08a' : '#eef2f4' }) + '</g>'; }
    var bars = '', hs = [86, 88, 85, 87, 64, 86, 88, 87];
    hs.forEach(function (h, i) { bars += '<rect x="' + (132 + i * 12.5) + '" y="' + (200 - h) + '" width="9" height="' + h + '" rx="2" fill="' + (h < 80 ? '#ef7a6a' : '#5ccf8f') + '"/>'; });
    var SVG = svg(p,
      K.panel(p, 272, 60, 76, 120, 'PCS（例）') + '<rect x="286" y="84" width="48" height="30" rx="3" fill="#2b2f36"/><circle cx="296" cy="130" r="4" fill="#4be08a"/><circle cx="310" cy="130" r="4" fill="#f2b84b"/>' +
      '<path id="ap-sig" d="M272 110 Q260 90 250 110" fill="none" stroke="#7fd3ff" stroke-width="2.4" stroke-dasharray="3 6" opacity="0"/>' +
      '<g filter="url(#ap-sh)"><rect x="110" y="12" width="140" height="240" rx="20" fill="#1e2228" stroke="#5a616b" stroke-width="2"/></g><rect x="120" y="30" width="120" height="206" rx="6" fill="#0f1c28"/>' +
      '<g id="ap-s0" opacity="0">' + t10(180, 56, 'メーカーのアプリ（例）', { mid: 1, size: 9.5, fill: '#9fb3c1' }) +
      '<g fill="none" stroke="#7fd3ff" stroke-width="4" stroke-linecap="round"><path d="M156 112a34 34 0 0 1 48 0"/><path d="M164 122a22 22 0 0 1 32 0"/></g><circle cx="180" cy="132" r="5" fill="#7fd3ff"/>' +
      t10(180, 160, 'PCS・蓄電池に接続', { mid: 1, size: 11, bold: 1 }) + '<text id="ap-cn" x="180" y="182" text-anchor="middle" font-size="11" font-weight="700" fill="#4be08a"></text></g>' +
      '<g id="ap-s1" opacity="0">' + t10(180, 50, '警報の記録', { mid: 1, size: 11, bold: 1 }) + row(62, '10:42', '系統の異常（例）', true, 'ap-hi') + row(92, '09:15', '通信の復帰（例）') + row(122, '昨日', '温度の注意（例）') + row(152, '3日前', '点検モード（例）') + '</g>' +
      '<g id="ap-s2" opacity="0">' + t10(180, 50, 'セルの電圧（例）', { mid: 1, size: 11, bold: 1 }) + '<line x1="128" y1="200" x2="232" y2="200" stroke="#5a616b"/>' + bars +
      t10(180, 222, '1つだけ低い＝ばらつき', { mid: 1, size: 10, bold: 1, fill: '#ef7a6a' }) + '</g>' +
      '<g id="ap-s3" opacity="0">' + t10(180, 50, '設定', { mid: 1, size: 11, bold: 1 }) + row(64, '出力', '上限 50.0 kW（例）', true) + row(94, '保護', '（メーカーの値）') +
      '<g id="ap-cam"><rect x="160" y="140" width="40" height="28" rx="5" fill="none" stroke="#e6c063" stroke-width="2.4"/><circle cx="180" cy="154" r="8" fill="none" stroke="#e6c063" stroke-width="2.4"/><rect x="168" y="135" width="12" height="6" rx="2" fill="#e6c063"/></g>' +
      t10(180, 190, '変える前に控える', { mid: 1, size: 11, bold: 1, fill: '#e6c063' }) + '</g>' +
      '<g id="ap-s4" opacity="0">' + t10(180, 50, '変えた記録', { mid: 1, size: 11, bold: 1 }) + row(70, '前', '50.0 kW（例）') + row(100, '後', '45.0 kW（例）', true) +
      t10(180, 150, '日時・理由・名前も', { mid: 1, size: 11, bold: 1 }) + t10(180, 170, '記録に残す', { mid: 1, size: 11, bold: 1 }) + '</g>');
    function show(svg, n, t) { for (var i = 0; i < 5; i++) K.show(svg, 'ap-s' + i, i === n ? 1 : 0); }
    function pose(svg, s, t) { show(svg, s.n, t); K.show(svg, 'ap-sig', s.sig ? 1 : 0); K.$(svg, 'ap-sig').setAttribute('stroke-dashoffset', String(-t * 60)); K.ringAt(svg, p, s.ring); K.markAt(svg, p + '-ok', s.ok || null); tagOf(svg, p, s); }
    A['app-use'] = {
      title: 'スマホ・PCで記録を見る', tool: 'app',
      svg: SVG,
      scenes: [
        { title: 'つなぐ', dur: 3000, text: 'メーカーのアプリや画面で、PCS・蓄電池につなぐ（つなぎ方は機種による）。',
          update: function (svg, t) { pose(svg, { n: 0, sig: true }, t); K.txt(svg, 'ap-cn', t > 0.5 ? '接続しました' : '接続中…'); if (t > 0.5) K.markAt(svg, 'ap-ok', [232, 26]); } },
        { title: '警報の記録を見る', dur: 3600, text: '警報の内容と時刻を見る。止まった時刻は、ほかの記録（電力会社・天気）と合わせて考える。',
          update: function (svg, t) { pose(svg, { n: 1, ring: t > 0.3 ? [180, 74] : null }, t); } },
        { title: 'セルの電圧のばらつきを見る', dur: 3600, text: '蓄電池の記録で、セルの電圧・温度・健全度を見る。1つだけ外れているものがないか。',
          update: function (svg, t) { pose(svg, { n: 2, ring: t > 0.3 ? [186, 168] : null }, t); } },
        { title: '設定を変える前に控える', dur: 3600, text: '設定を変えるときは、変える前の値を写真やメモで控える（値は例）。',
          update: function (svg, t) { pose(svg, { n: 3, ring: [180, 154], tag: t > 0.4 ? [[10, 6], '変える前の値を控える'] : null }, t); } },
        { title: '変えたあとも記録する', dur: 3400, text: '変えた後の値、日時、理由、変えた人を記録に残す。',
          update: function (svg, t) { pose(svg, { n: 4, ok: t > 0.4 ? [232, 26] : null }, t); } }
      ]
    };
  })();

  // ---------------- トルクレンチ ----------------
  (function () {
    var p = 'tq', BOLT = [100, 150];
    var SVG = svg(p,
      K.panel(p, 20, 70, 160, 150, '端子（例）') +
      '<rect x="36" y="124" width="128" height="52" rx="3" fill="#c98a3a" stroke="#7a4f17"/>' +
      '<rect x="36" y="170" width="128" height="40" fill="#24272c"/>' +
      
      '<g id="tq-w"><circle cx="0" cy="0" r="22" fill="#c3ccd6" stroke="#5a616b" stroke-width="2"/><polygon points="-10,-6 0,-12 10,-6 10,6 0,12 -10,6" fill="#8d99a7" stroke="#3a3f46"/>' +
      '<rect x="18" y="-8" width="180" height="16" rx="5" fill="#d9dde2" stroke="#5a616b"/><rect x="150" y="-11" width="70" height="22" rx="6" fill="#2b2f36"/>' +
      '<rect x="82" y="-7" width="54" height="14" rx="2" fill="#0f2232"/><text id="tq-val" x="132" y="4" text-anchor="end" font-size="10.5" font-weight="700" fill="#ffe066" font-family="ui-monospace, Menlo, monospace"></text></g>' +
      '<path id="tq-mark" pathLength="1" stroke-dasharray="1 1" d="M100 138V176" stroke="#ef4444" stroke-width="4" stroke-linecap="round"/>' +
      '<g id="tq-click" opacity="0" fill="none" stroke="#ffe066" stroke-width="2.6" stroke-linecap="round"><path d="M72 112a32 32 0 0 1 56 0"/><path d="M62 100a46 46 0 0 1 76 0"/></g>' +
      '<text id="tq-cl" x="100" y="86" text-anchor="middle" font-size="14" font-weight="800" fill="#ffe066"></text>');
    function pose(svg, s, t) {
      K.$(svg, 'tq-w').setAttribute('transform', 'translate(' + BOLT[0] + ' ' + BOLT[1] + ') rotate(' + s.ang + ')');
      K.txt(svg, 'tq-val', s.val.toFixed(1) + ' N·m');
      K.$(svg, 'tq-mark').setAttribute('stroke-dashoffset', String(1 - (s.mark || 0)));
      K.show(svg, 'tq-click', s.click || 0); K.txt(svg, 'tq-cl', s.click ? 'カチッ' : '');
      K.ringAt(svg, p, s.ring); K.markAt(svg, p + '-ok', s.ok || null); tagOf(svg, p, s);
    }
    A['torque-use'] = {
      title: 'トルクレンチの使い方', tool: 'torque',
      svg: SVG,
      scenes: [
        { title: '停電・検電してから', dur: 3000, text: '締める前に、停電して検電し、電気がないことを確かめる。',
          update: function (svg, t) { pose(svg, { ang: -14, val: 2, tag: [[10, 6], '停電・検電してから', true] }, t); } },
        { title: '決められた力に合わせる', dur: 3800, text: '目盛りを、メーカーの資料に書かれた力に合わせる（絵の 12 N·m は例）。',
          update: function (svg, t) { var a = -14; pose(svg, { ang: a, val: L(2, 12, S(t, 0.1, 0.7)), ring: [BOLT[0] + 109 * Math.cos(a * Math.PI / 180), BOLT[1] + 109 * Math.sin(a * Math.PI / 180)], tag: t > 0.7 ? [[10, 6], '値はメーカーの資料で（例）'] : null }, t); } },
        { title: '「カチッ」と鳴るまで締める', dur: 4000, text: '持ち手の真ん中を持ち、ゆっくり締める。「カチッ」と鳴ったら止める。それ以上は締めない。',
          update: function (svg, t) { var on = t > 0.7; pose(svg, { ang: L(-14, 16, S(t, 0.1, 0.7)), val: 12, click: on ? pulse(t, 4) * 0.6 + 0.4 : 0, ok: on ? [150, 104] : null }, t); } },
        { title: '合いマークを付ける', dur: 3400, text: 'ボルトと端子にまたがる線（合いマーク）を引く。次から、緩んだかが一目で分かる。',
          update: function (svg, t) { pose(svg, { ang: -38, val: 12, mark: S(t, 0.2, 0.7), ring: [100, 150], tag: t > 0.7 ? [[10, 6], '合いマーク＝緩みが一目で'] : null }, t); } },
        { title: 'しまうときは目盛りを戻す', dur: 3200, text: '使い終わったら、目盛りをいちばん低い所に戻してしまう（説明書で確かめる）。',
          update: function (svg, t) { pose(svg, { ang: -38, val: L(12, 2, S(t, 0.1, 0.7)), mark: 1, ok: t > 0.75 ? [150, 104] : null }, t); } }
      ]
    };
  })();

  // ---------------- LAN試験器 ----------------
  (function () {
    var p = 'ln';
    function unit(x, name, id) {
      var s = K.body(p + id, x, 60, 124, 130, id === 'm' ? '#7ec8e3' : '#b7c4d1', id === 'm' ? '#4a9dc0' : '#8496a8', '#1d3a55') + t10(x + 62, 92, name, { mid: 1, size: 12, bold: 1 });
      for (var i = 0; i < 8; i++) s += '<circle id="ln-' + id + i + '" cx="' + (x + 19 + i * 12.3) + '" cy="140" r="4.6" fill="#2a3a2a" stroke="#111"/>' + t10(x + 19 + i * 12.3, 160, String(i + 1), { mid: 1, size: 8.5, fill: '#cfd8df' });
      return s;
    }
    var SVG = svg(p,
      '<defs>' + K.defs(p + 'm').replace(/<\/?defs>/g, '') + K.defs(p + 'r').replace(/<\/?defs>/g, '') + '</defs>' +
      unit(14, '親機', 'm') + unit(222, '子機', 'r') +
      '<rect x="134" y="100" width="12" height="16" rx="2" fill="#111"/><rect x="214" y="100" width="12" height="16" rx="2" fill="#111"/>' +
      '<path d="M160 108 C170 30 190 30 200 108" fill="none" stroke="#3b82f6" stroke-width="6" stroke-linecap="round"/>' +
      '<g id="ln-p1"><rect x="-14" y="-7" width="16" height="14" rx="2" fill="#dfe8f0" stroke="#5a616b"/></g><g id="ln-p2"><rect x="-2" y="-7" width="16" height="14" rx="2" fill="#dfe8f0" stroke="#5a616b"/></g>' +
      t10(180, 244, 'LANケーブル（測る相手）', { mid: 1, size: 10, fill: '#9fb3c1' }));
    function pose(svg, s, t) {
      K.move(svg, 'ln-p1', [L(166, 152, s.plug), 108]); K.move(svg, 'ln-p2', [L(194, 208, s.plug), 108]);
      for (var i = 0; i < 8; i++) {
        K.$(svg, 'ln-m' + i).setAttribute('fill', s.lit === i ? '#4be08a' : '#2a3a2a');
        K.$(svg, 'ln-r' + i).setAttribute('fill', s.lit === i && s.broken !== i ? '#4be08a' : '#2a3a2a');
      }
      K.ringAt(svg, p, s.ring); K.markAt(svg, p + '-ok', s.ok || null); K.markAt(svg, p + '-ng', s.ng || null); tagOf(svg, p, s);
    }
    function seq(t) { var k = Math.floor(S(t, 0.05, 0.85) * 8.99); return t > 0.88 ? -1 : k; }
    A['lan-use'] = {
      title: 'LAN試験器の使い方', tool: 'lan',
      svg: SVG,
      scenes: [
        { title: '両方の端を挿す', dur: 3000, text: 'ケーブルの片方を親機、もう片方を子機に挿す。機械からは抜いておく。',
          update: function (svg, t) { pose(svg, { plug: S(t, 0.1, 0.7), lit: -1, ring: t < 0.5 ? [140, 108] : [220, 108] }, t); } },
        { title: '1から8が順に光る', dur: 4800, text: '試験を始めると1から8が順に光る。親機と子機が同じ順に光れば、8本ともつながっている。',
          update: function (svg, t) { pose(svg, { plug: 1, lit: seq(t), ok: t > 0.88 ? [180, 160] : null, tag: t > 0.88 ? [[10, 6], '同じ順に光る＝よし'] : null }, t); } },
        { title: '光らない番号＝切れている', dur: 4800, text: '子機で光らない番号があれば、その線が切れている（絵は3番の例）。',
          update: function (svg, t) { var l = seq(t); pose(svg, { plug: 1, lit: l, broken: 2, ring: l === 2 ? [272, 140] : null, ng: t > 0.88 ? [180, 160] : null, tag: t > 0.88 ? [[10, 6], '3番が光らない＝断線', true] : null }, t); } },
        { title: '線がよければ機械側', dur: 3200, text: '線がよければ、ハブや装置の設定など、機械の側を調べる。',
          update: function (svg, t) { pose(svg, { plug: 1 - S(t, 0.1, 0.5), lit: -1, tag: [[10, 6], '線がよい→機械側を調べる'] }, t); } }
      ]
    };
  })();

  // ---------------- 保護具 ----------------
  (function () {
    var p = 'pp', G = [92, 150];
    var GLOVE = 'M-30 60L-30 0Q-34 -10 -36 -40Q-37 -50 -29 -50Q-22 -50 -21 -40L-19 -14L-18 -62Q-18 -72 -10 -72Q-2 -72 -2 -62L-1 -16L0 -70Q1 -80 9 -80Q17 -80 17 -70L16 -14L18 -60Q19 -69 26 -69Q33 -69 33 -60L32 -8L40 -30Q44 -38 51 -34Q57 -30 53 -22L36 20Q30 40 30 60Z';
    function icon(i, x, y, draw, label) { return '<g id="pp-i' + i + '" opacity="0"><circle cx="' + x + '" cy="' + y + '" r="28" fill="#1a2b3c" stroke="#2a4a60"/>' + draw + t10(x, y + 44, label, { mid: 1, size: 10, bold: 1 }) + '</g>'; }
    var SVG = svg(p,
      '<g id="pp-gl"><g id="pp-glove"><path d="' + GLOVE + '" fill="#f2c94c" stroke="#8a6d1a" stroke-width="2"/><rect id="pp-roll" x="-31" y="60" width="62" height="10" rx="5" fill="#e0b43a" stroke="#8a6d1a"/></g>' +
      '<g id="pp-leak" opacity="0" fill="#cfe9ff"><circle cx="0" cy="0" r="3"/><circle cx="6" cy="-8" r="2.4"/><circle cx="-4" cy="-14" r="2"/></g></g>' +
      '<g id="pp-icons">' +
      icon(0, 54, 66, '<path d="M34 76a20 20 0 0 1 40 0Z" fill="#f6f8fa"/><rect x="30" y="74" width="48" height="6" rx="3" fill="#f6f8fa"/>', 'ヘルメット') +
      icon(1, 134, 66, '<circle cx="124" cy="66" r="8" fill="none" stroke="#9fd3ff" stroke-width="3"/><circle cx="144" cy="66" r="8" fill="none" stroke="#9fd3ff" stroke-width="3"/><path d="M132 66h4" stroke="#9fd3ff" stroke-width="3"/>', '保護めがね') +
      icon(2, 54, 172, '<g transform="translate(54 172) scale(.32)"><path d="' + GLOVE + '" fill="#f2c94c" stroke="#8a6d1a" stroke-width="5"/></g>', '絶縁手袋') +
      icon(3, 134, 172, '<path d="M124 156v22h22v-6l-10 -4v-12Z" fill="#f2c94c" stroke="#8a6d1a" stroke-width="1.5"/>', '絶縁の長靴') +
      [[54, 66], [134, 66], [54, 172], [134, 172]].map(function (q, i) { return '<g id="pp-c' + i + '" opacity="0" transform="translate(' + (q[0] + 22) + ' ' + (q[1] - 22) + ')"><circle r="9" fill="#4be08a"/><path d="M-4.5 0l3 3 6-6.5" fill="none" stroke="#0f2232" stroke-width="2.4"/></g>'; }).join('') + '</g>' +
      K.panel(p, 214, 36, 132, 184, 'スイッチ（例）') + '<rect x="248" y="70" width="64" height="96" rx="5" fill="#3a3f46"/>' +
      '<g id="pp-lev"><rect x="272" y="80" width="16" height="30" rx="3" fill="#f6f8fa" stroke="#5a616b"/></g>' +
      '<text id="pp-st" x="280" y="186" text-anchor="middle" font-size="12" font-weight="800" fill="#2f9e44"></text>' +
      '<g id="pp-lock" opacity="0"><path d="M272 150v-10a8 8 0 0 1 16 0v10" fill="none" stroke="#c3ccd6" stroke-width="3.5"/><rect x="268" y="148" width="24" height="20" rx="3" fill="#d8453a" stroke="#7a1f18"/><circle cx="280" cy="157" r="2.4" fill="#111"/></g>' +
      '<g id="pp-tagc" opacity="0"><path d="M286 166l16 10" stroke="#eef2f4" stroke-width="1.2"/><rect x="296" y="174" width="44" height="40" rx="3" fill="#fff" stroke="#d8453a" stroke-width="2"/>' +
      t10(318, 190, '作業中', { mid: 1, size: 10, bold: 1, fill: '#d8453a' }) + t10(318, 205, '入れるな', { mid: 1, size: 9.5, bold: 1, fill: '#182a37' }) + '</g>' +
      '<g id="pp-key" opacity="0"><circle cx="0" cy="0" r="6" fill="none" stroke="#f0c419" stroke-width="3"/><path d="M6 0h14M16 0v5M20 0v5" stroke="#f0c419" stroke-width="3"/></g>');
    function pose(svg, s, t) {
      K.show(svg, 'pp-gl', s.glove ? 1 : 0);
      K.$(svg, 'pp-glove').setAttribute('transform', 'translate(' + G[0] + ' ' + G[1] + ') scale(' + (0.95 * (1 + 0.1 * (s.inflate || 0))) + ')');
      K.$(svg, 'pp-roll').setAttribute('transform', 'translate(0 ' + (-12 * (s.roll || 0)) + ')');
      K.show(svg, 'pp-leak', s.leak ? 1 : 0); K.move(svg, 'pp-leak', [G[0] - 10 + (s.leak || 0) * 4, G[1] - 76 - (s.leak || 0) * 18]);
      K.show(svg, 'pp-icons', s.icons ? 1 : 0);
      for (var i = 0; i < 4; i++) { K.show(svg, 'pp-i' + i, s.icons ? 1 : 0); K.show(svg, 'pp-c' + i, s.icons && s.check > i ? 1 : 0); }
      K.$(svg, 'pp-lev').setAttribute('transform', 'translate(0 ' + (40 * s.off) + ')');
      var st = K.$(svg, 'pp-st'); st.textContent = s.off > 0.5 ? '切' : '入'; st.setAttribute('fill', s.off > 0.5 ? '#d8453a' : '#2f9e44');
      K.show(svg, 'pp-lock', s.lock || 0); K.$(svg, 'pp-lock').setAttribute('transform', 'translate(0 ' + (-30 * (1 - (s.lockIn == null ? 1 : s.lockIn))) + ')');
      K.show(svg, 'pp-tagc', s.tagc || 0);
      if (s.key) { K.move(svg, 'pp-key', s.key); K.show(svg, 'pp-key', 1); } else K.show(svg, 'pp-key', 0);
      K.ringAt(svg, p, s.ring); K.markAt(svg, p + '-ok', s.ok || null); K.markAt(svg, p + '-ng', s.ng || null); tagOf(svg, p, s);
    }
    A['ppe-use'] = {
      title: '保護具の使い方', tool: 'ppe',
      svg: SVG,
      scenes: [
        { title: '手袋に空気を入れて確かめる', dur: 3800, text: '絶縁手袋は使う前に、口を巻いて空気を閉じ込め、膨らむか・しぼまないかを確かめる。',
          update: function (svg, t) { var k = S(t, 0.1, 0.7); pose(svg, { glove: 1, roll: k, inflate: k, off: 0, ok: t > 0.8 ? [150, 70] : null, tag: t > 0.8 ? [[10, 6], 'しぼまない＝穴なし'] : null }, t); } },
        { title: '空気が漏れたら使わない', dur: 3600, text: '指先などから空気が漏れたら、穴や傷がある。その手袋は使わない。',
          update: function (svg, t) { pose(svg, { glove: 1, roll: 1, inflate: 1 - 0.6 * S(t, 0.2, 0.9), leak: t > 0.15 ? (t * 3) % 1 : 0, off: 0, ng: t > 0.5 ? [150, 70] : null, tag: t > 0.5 ? [[10, 6], '漏れる＝使わない', true] : null }, t); } },
        { title: '身につける', dur: 4000, text: 'ヘルメット・保護めがね・絶縁手袋・絶縁の長靴（または安全靴）。直流側の電圧に合った種類か確かめる。',
          update: function (svg, t) { pose(svg, { icons: 1, check: Math.floor(S(t, 0.1, 0.85) * 4.99), off: 0 }, t); } },
        { title: '鍵と札を付ける', dur: 4000, text: 'スイッチを切ったら、鍵と「作業中」の札を付ける。鍵は作業する人が持つ。',
          update: function (svg, t) { pose(svg, { icons: 0, off: S(t, 0, 0.25), lock: t > 0.3 ? 1 : 0, lockIn: S(t, 0.3, 0.55), tagc: S(t, 0.55, 0.75), key: t > 0.75 ? [150, 150] : null, ring: [280, 158], tag: t > 0.75 ? [[10, 6], '鍵は作業する人が持つ'] : null }, t); } },
        { title: '外すのは付けた本人', dur: 3800, text: '作業が終わり、全員が離れたのを確かめてから、付けた本人が外す。そのあとでスイッチを入れる。',
          update: function (svg, t) { pose(svg, { off: 1 - S(t, 0.7, 0.9), lock: 1 - S(t, 0.35, 0.5), lockIn: 1 - S(t, 0.2, 0.45), tagc: 1 - S(t, 0.35, 0.5), key: t < 0.35 ? LP([150, 150], [280, 158], S(t, 0, 0.25)) : null, tag: [[10, 6], '全員が離れたか確かめて'] }, t); } }
      ]
    };
  })();
})();
