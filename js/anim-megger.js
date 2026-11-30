// 動きで見る：メガ（絶縁抵抗計）の使い方。模型風の絵（SVG）。
// 測定器はメーカーを特定しない一般的な形。表示の数値・電圧は「例」。
// 部品（測定器・赤と黒の線・測る電線・接地）は id で動かす。ほかの道具のアニメを作るときの見本にする。
(function () {
  var U = window.GK_ANIM_UTIL;
  var KNOB = [95, 164];                       // つまみの中心
  // つまみの目盛り（上を0度として右回り）。電圧は例
  var TICKS = [['OFF', -110], ['125V', -60], ['250V', -20], ['500V', 20], ['1000V', 60]];
  var TERM = { L: [170, 92], E: [170, 128] }; // 測定器の端子
  var HOME = { L: [214, 238], E: [246, 242] }; // 線を置いておく所
  var ZERO = { L: [214, 196], E: [222, 198] }; // 先を合わせる所
  var TARGET = { L: [298, 104], E: [300, 206] }; // 測る電線・接地

  var SVG = '<svg viewBox="0 0 360 260" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
    '<defs>' +
      '<linearGradient id="mg-body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd84d"/><stop offset="1" stop-color="#e3ae18"/></linearGradient>' +
      '<linearGradient id="mg-panel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef2f5"/><stop offset="1" stop-color="#cfd8df"/></linearGradient>' +
      '<radialGradient id="mg-knob" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#5a616b"/><stop offset="1" stop-color="#1e2228"/></radialGradient>' +
      '<filter id="mg-shadow" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#000" flood-opacity=".35"/></filter>' +
    '</defs>' +
    // 作業台
    '<rect x="0" y="0" width="360" height="260" fill="#173246"/>' +
    '<rect x="0" y="222" width="360" height="38" fill="#122838"/>' +
    // 測る相手（分電盤の例）
    '<g filter="url(#mg-shadow)"><rect x="252" y="40" width="96" height="182" rx="6" fill="url(#mg-panel)" stroke="#8d99a7"/></g>' +
    '<text x="300" y="56" text-anchor="middle" font-size="9" fill="#5c6e7b">盤の中（例）</text>' +
    '<rect x="296" y="36" width="8" height="58" fill="#2b2f36"/>' +                       // 電線
    '<rect x="288" y="92" width="24" height="18" rx="2" fill="#c98a3a" stroke="#7a4f17"/>' + // 端子（銅）
    '<circle cx="300" cy="101" r="3.2" fill="#e8c27a" stroke="#7a4f17"/>' +
    '<text x="300" y="126" text-anchor="middle" font-size="10" font-weight="700" fill="#182a37">測る電線</text>' +
    '<rect x="268" y="198" width="64" height="12" rx="2" fill="#2f9e44"/>' +              // 接地の棒
    '<path d="M276 198v12M288 198v12M300 198v12M312 198v12M324 198v12" stroke="#f0d43a" stroke-width="3"/>' +
    '<text x="300" y="220" text-anchor="middle" font-size="10" font-weight="700" fill="#182a37">接地</text>' +
    // 線（後ろに置く）
    '<path id="mg-leadE" fill="none" stroke="#24272c" stroke-width="5" stroke-linecap="round"/>' +
    '<path id="mg-leadL" fill="none" stroke="#d8453a" stroke-width="5" stroke-linecap="round"/>' +
    '<path id="mg-flow" fill="none" stroke="#ffe066" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="3 9" opacity="0"/>' +
    '<path id="mg-flowE" fill="none" stroke="#ffe066" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="3 9" opacity="0"/>' +
    '<path id="mg-flowI" d="M318 196 V112" fill="none" stroke="#e8890c" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="2 7" opacity="0"/>' +
    '<g id="mg-pol" opacity="0"><text x="182" y="86" font-size="13" font-weight="700" fill="#ffe066">−</text><text x="180" y="148" font-size="13" font-weight="700" fill="#ffe066">＋</text>' +
    '<text x="322" y="150" font-size="8.5" font-weight="700" fill="#9a5a00">絶縁を</text><text x="322" y="161" font-size="8.5" font-weight="700" fill="#9a5a00">通る</text></g>' +
    // 測定器
    '<g filter="url(#mg-shadow)"><rect x="18" y="38" width="156" height="196" rx="16" fill="url(#mg-body)" stroke="#6b5210" stroke-width="2"/></g>' +
    '<rect x="30" y="50" width="132" height="172" rx="10" fill="#2b2f36"/>' +
    '<rect x="40" y="58" width="112" height="46" rx="5" fill="#cfe3c4" stroke="#7e9a72"/>' +   // 表示
    '<g id="mg-batt" opacity="0"><rect x="46" y="62" width="16" height="8" rx="1.5" fill="none" stroke="#24272c"/><rect x="62" y="64.5" width="2" height="3" fill="#24272c"/><rect x="48" y="64" width="12" height="4" fill="#24272c"/></g>' +
    '<text id="mg-lcd" x="140" y="92" text-anchor="end" font-size="26" font-weight="700" fill="#1e2a1a" font-family="ui-monospace, Menlo, monospace"></text>' +
    '<text id="mg-unit" x="146" y="70" text-anchor="end" font-size="10" font-weight="700" fill="#1e2a1a"></text>' +
    '<text id="mg-sub" x="46" y="101" font-size="9" fill="#1e2a1a"></text>' +
    '<g id="mg-ticks"></g>' +
    '<circle cx="95" cy="164" r="26" fill="url(#mg-knob)" stroke="#0d0f12" stroke-width="2"/>' +
    '<g id="mg-knob"><rect x="92" y="140" width="6" height="21" rx="3" fill="#f6f8fa"/></g>' +
    '<g id="mg-btn"><rect x="40" y="194" width="58" height="20" rx="6" fill="#d8453a" stroke="#7a1f18"/><text x="69" y="208" text-anchor="middle" font-size="10" font-weight="700" fill="#fff">測定</text></g>' +
    // 端子
    '<circle cx="170" cy="92" r="7" fill="#d8453a" stroke="#7a1f18" stroke-width="2"/><text x="152" y="95" font-size="9" font-weight="700" fill="#f6f8fa">L</text>' +
    '<circle cx="170" cy="128" r="7" fill="#24272c" stroke="#000" stroke-width="2"/><text x="152" y="131" font-size="9" font-weight="700" fill="#f6f8fa">E</text>' +
    // 線の先（赤＝棒の先、黒＝わにぐち）
    '<g id="mg-tipL"><rect x="-3" y="-30" width="6" height="22" rx="2" fill="#d8453a" stroke="#7a1f18"/><rect x="-1.2" y="-9" width="2.4" height="9" fill="#c3ccd6"/></g>' +
    '<g id="mg-tipE"><path d="M-10 -26h20l-3 18h-14Z" fill="#24272c"/><path d="M-6 -8 0 2 6 -8" fill="none" stroke="#c3ccd6" stroke-width="2.4"/></g>' +
    // いま操作している所の目印
    '<circle id="mg-ring" r="18" fill="none" stroke="#e6c063" stroke-width="3" opacity="0"/>' +
    '<g id="mg-ok" opacity="0"><circle cx="116" cy="67" r="6.5" fill="#4be08a"/><path d="M112.8 67l2.3 2.3 4.2-4.6" fill="none" stroke="#0f2232" stroke-width="2"/></g>' +
    '</svg>';

  function $(svg, id) { return svg.getElementById ? svg.getElementById(id) : svg.querySelector('#' + id); }
  function leadPath(term, tip) {
    return 'M' + term[0] + ' ' + term[1] + ' C' + (term[0] + 46) + ' ' + (term[1] + 70) + ' ' + (tip[0] - 40) + ' ' + (tip[1] + 50) + ' ' + tip[0] + ' ' + (tip[1] - 26);
  }
  function knobAngle(name) { return TICKS.filter(function (x) { return x[0] === name; })[0][1]; }

  // 1つの形をまとめて描く
  function pose(svg, s) {
    $(svg, 'mg-knob').setAttribute('transform', 'rotate(' + s.knob + ' ' + KNOB[0] + ' ' + KNOB[1] + ')');
    $(svg, 'mg-batt').setAttribute('opacity', s.on ? 1 : 0);
    $(svg, 'mg-lcd').textContent = s.lcd || '';
    $(svg, 'mg-unit').textContent = s.unit || '';
    $(svg, 'mg-sub').textContent = s.sub || '';
    $(svg, 'mg-btn').setAttribute('transform', s.press ? 'translate(0 2)' : '');
    $(svg, 'mg-btn').querySelector('rect').setAttribute('fill', s.press ? '#a8322a' : '#d8453a');
    $(svg, 'mg-tipL').setAttribute('transform', 'translate(' + s.L[0] + ' ' + s.L[1] + ')');
    $(svg, 'mg-tipE').setAttribute('transform', 'translate(' + s.E[0] + ' ' + s.E[1] + ')');
    $(svg, 'mg-leadL').setAttribute('d', leadPath(TERM.L, s.L));
    $(svg, 'mg-leadE').setAttribute('d', leadPath(TERM.E, s.E));
    var flow = $(svg, 'mg-flow');
    flow.setAttribute('d', leadPath(TERM.L, s.L));
    flow.setAttribute('opacity', s.flow ? 1 : 0);
    flow.setAttribute('stroke-dashoffset', String((s.flowT || 0) * 120));   // L へは戻ってくる向き
    var fE = $(svg, 'mg-flowE');
    fE.setAttribute('d', leadPath(TERM.E, s.E));
    fE.setAttribute('opacity', s.flow ? 1 : 0);
    fE.setAttribute('stroke-dashoffset', String(-(s.flowT || 0) * 120)); // E から出ていく向き
    var fI = $(svg, 'mg-flowI');
    fI.setAttribute('opacity', s.flow ? 1 : 0);
    fI.setAttribute('stroke-dashoffset', String(-(s.flowT || 0) * 60));  // 接地 → 絶縁 → 電線
    $(svg, 'mg-pol').setAttribute('opacity', s.flow ? 1 : 0);
    var ring = $(svg, 'mg-ring');
    if (s.ring) { ring.setAttribute('cx', s.ring[0]); ring.setAttribute('cy', s.ring[1]); ring.setAttribute('opacity', 1); }
    else ring.setAttribute('opacity', 0);
    $(svg, 'mg-ok').setAttribute('opacity', s.ok ? 1 : 0);
  }
  function base() { return { knob: knobAngle('OFF'), on: false, L: HOME.L, E: HOME.E }; }
  function at500(s) { s.knob = knobAngle('500V'); s.on = true; return s; }

  window.GK_ANIM = window.GK_ANIM || {};
  window.GK_ANIM['megger-use'] = {
    title: 'メガ（絶縁抵抗計）の使い方',
    svg: SVG,
    setup: function (svg) {
      var g = $(svg, 'mg-ticks'), html = '';
      TICKS.forEach(function (tk) {
        var a = (tk[1] - 90) * Math.PI / 180;
        var x1 = KNOB[0] + Math.cos(a) * 29, y1 = KNOB[1] + Math.sin(a) * 29;
        var x2 = KNOB[0] + Math.cos(a) * 43, y2 = KNOB[1] + Math.sin(a) * 41;
        html += '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + (KNOB[0] + Math.cos(a) * 33) + '" y2="' + (KNOB[1] + Math.sin(a) * 33) + '" stroke="#f6f8fa" stroke-width="1.6"/>' +
          '<text x="' + x2 + '" y="' + (y2 + 3) + '" text-anchor="middle" font-size="8.5" font-weight="700" fill="' + (tk[0] === 'OFF' ? '#9fb3c1' : '#f6f8fa') + '">' + tk[0] + '</text>';
      });
      g.innerHTML = html;
    },
    // 手順書から飛ぶ先（絶縁抵抗測定：手順5＝点検と電圧、手順6＝測る、手順7＝放電）
    items: { 'insulation-test': { s5: 0, s6: 3, s7: 5 } },
    scenes: [
      {
        title: '電源を入れて電池を確かめる', dur: 2800,
        text: 'つまみを回して電源を入れ、表示の電池の残りを確かめる。',
        update: function (svg, t) {
          var s = base();
          var k = U.span(t, 0.2, 0.55);
          s.knob = U.lerp(knobAngle('OFF'), knobAngle('125V'), k);
          s.on = k > 0.6; s.lcd = s.on ? '----' : ''; s.unit = s.on ? 'MΩ' : '';
          s.sub = s.on ? '電池 よし' : '';
          s.ring = KNOB;
          pose(svg, s);
        }
      },
      {
        title: '測る電圧を選ぶ', dur: 3000,
        text: '測る電圧は、メーカーの指示に従って選ぶ（絵の「500V」は例）。',
        update: function (svg, t) {
          var s = base(); s.on = true; s.lcd = '----'; s.unit = 'MΩ';
          s.knob = U.lerp(knobAngle('125V'), knobAngle('500V'), U.span(t, 0.15, 0.6));
          s.sub = t > 0.6 ? '測定電圧 500V（例）' : '';
          s.ring = KNOB;
          pose(svg, s);
        }
      },
      {
        title: '0を確かめる', dur: 3800,
        text: '赤と黒の線の先を合わせて「測定」を押す。0 MΩ になれば線と測定器は正常。',
        update: function (svg, t) {
          var s = at500(base()); s.unit = 'MΩ';
          var k = U.span(t, 0, 0.4);
          s.L = U.lerpPt(HOME.L, ZERO.L, k); s.E = U.lerpPt(HOME.E, ZERO.E, k);
          s.press = t > 0.5 && t < 0.9;
          s.lcd = t > 0.55 ? '0.00' : '----';
          s.ring = t < 0.45 ? ZERO.L : [69, 204];
          s.ok = t > 0.75;
          pose(svg, s);
        }
      },
      {
        title: '黒を接地に、赤を測る電線に', dur: 3800,
        text: '先に黒（E）を接地につなぎ、次に赤（L）を測る電線に当てる。',
        update: function (svg, t) {
          var s = at500(base()); s.unit = 'MΩ'; s.lcd = '----';
          s.E = U.lerpPt(ZERO.E, TARGET.E, U.span(t, 0, 0.42));
          s.L = U.lerpPt(ZERO.L, TARGET.L, U.span(t, 0.5, 0.92));
          s.ring = t < 0.46 ? TARGET.E : TARGET.L;
          pose(svg, s);
        }
      },
      {
        title: '測って値を読む', dur: 4400,
        text: '「測定」を押し続け、表示が落ち着いたら値を記録する（数値は例）。電流は E（黒・＋）から出て、絶縁を通り、L（赤・−）に戻る。',
        update: function (svg, t) {
          var s = at500(base()); s.unit = 'MΩ'; s.L = TARGET.L; s.E = TARGET.E;
          s.press = t > 0.1 && t < 0.92;
          s.flow = s.press; s.flowT = t * 4;
          var k = U.span(t, 0.15, 0.7);
          var v = 52.3 * k + Math.sin(k * Math.PI) * 6;
          s.lcd = t > 0.15 ? v.toFixed(1) : '----';   // 離したあとも値は残る
          s.sub = s.press ? '測定中 500V（例）' : (t > 0.15 ? '値を記録する' : '');
          s.ring = [69, 204];
          s.ok = t > 0.75;
          pose(svg, s);
        }
      },
      {
        title: '放電が終わるまで待つ', dur: 3600,
        text: '「測定」を離すと放電が始まる。表示が 0V になるまで線を外さない。',
        update: function (svg, t) {
          var s = at500(base()); s.L = TARGET.L; s.E = TARGET.E;
          var v = Math.max(0, Math.round(500 * (1 - U.span(t, 0.05, 0.75))));
          s.lcd = v + ''; s.unit = 'V'; s.sub = v > 0 ? '放電中' : '放電おわり';
          s.ring = [96, 81];
          s.ok = v === 0;
          pose(svg, s);
        }
      }
    ]
  };
})();
