// 動きで見る：道具の使い方（その1）テスター・検電器・クランプ・接地抵抗計・サーモカメラ・放射温度計・放電棒。
// 道具はメーカーを特定しない一般的な形。表示の数値・電圧・間隔は「例」。判定の値は書かない（説明書・資料で確かめる）。
(function () {
  var K = window.GK_ANIM_KIT, A = window.GK_ANIM;
  var S = K.span, L = K.lerp, LP = K.lerpPt;
  function rot(pt, deg) { var a = deg * Math.PI / 180; return [pt[0] * Math.cos(a) - pt[1] * Math.sin(a), pt[0] * Math.sin(a) + pt[1] * Math.cos(a)]; }
  function add(a, b) { return [a[0] + b[0], a[1] + b[1]]; }
  function pulse(t, n) { return 0.5 + 0.5 * Math.sin(t * Math.PI * 2 * (n || 6)); }
  function svg(p, inner) { return '<svg viewBox="0 0 360 260" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' + K.defs(p) + K.bench + inner + K.ring(p) + K.ok(p) + K.ng(p) + K.tag(p) + '</svg>'; }
  function block(x, y, w, h) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="2" fill="#c98a3a" stroke="#7a4f17"/>'; }
  function earthBar(x, y, w) {
    var s = '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="12" rx="2" fill="#2f9e44"/>', d = '';
    for (var i = x + 8; i < x + w; i += 12) d += 'M' + i + ' ' + y + 'v12';
    return s + '<path d="' + d + '" stroke="#f0d43a" stroke-width="3"/>';
  }
  // 検電器（ペン形）。先端が 0,0。光る所＝id-led、波＝id-wave、試験ボタン＝id-btn
  function pen(id) {
    return '<g id="' + id + '"><rect x="-1.6" y="-16" width="3.2" height="16" fill="#c3ccd6"/><path d="M-8 -30 L-2 -16 H2 L8 -30Z" fill="#2b2f36"/>' +
      '<rect x="-9" y="-118" width="18" height="90" rx="7" fill="#ffd84d" stroke="#6b5210" stroke-width="1.5"/>' +
      '<circle id="' + id + '-led" cx="0" cy="-102" r="6" fill="#3a3f46" stroke="#111"/>' +
      '<g id="' + id + '-wave" opacity="0" fill="none" stroke="#ff6b5a" stroke-width="2.2" stroke-linecap="round"><path d="M10 -110a12 12 0 0 1 0 16M-10 -110a12 12 0 0 0 0 16"/><path d="M16 -116a20 20 0 0 1 0 28M-16 -116a20 20 0 0 0 0 28"/></g>' +
      '<rect id="' + id + '-btn" x="-5" y="-76" width="10" height="12" rx="2" fill="#d8453a"/></g>';
  }
  function penState(svg, id, at, rotDeg, lit, t) {
    K.move(svg, id, at, rotDeg);
    K.$(svg, id + '-led').setAttribute('fill', lit ? '#ff4d4d' : '#3a3f46');
    K.show(svg, id + '-wave', lit ? 0.4 + 0.6 * pulse(t, 5) : 0);
  }

  // ---------------- テスター ----------------
  (function () {
    var p = 'ts', KN = [95, 164];
    var TK = [['OFF', -110], ['DCV', -50], ['ACV', -5], ['Ω', 40], ['導通', 85]];
    function ang(n) { return TK.filter(function (x) { return x[0] === n; })[0][1]; }
    var TERM = { R: [170, 92], B: [170, 128] }, HOME = { R: [214, 238], B: [246, 242] }, ZERO = { R: [214, 196], B: [222, 198] };
    var PLUS = [300, 92], MINUS = [300, 172];
    var SVG = svg(p,
      K.panel(p, 252, 40, 96, 182, '直流の端子（例）') +
      '<rect x="296" y="62" width="8" height="26" fill="#b03a2e"/>' + block(286, 88, 28, 18) + '<text x="324" y="102" font-size="14" font-weight="800" fill="#b03a2e">＋</text>' +
      '<rect x="296" y="186" width="8" height="36" fill="#24272c"/>' + block(286, 168, 28, 18) + '<text x="324" y="182" font-size="14" font-weight="800" fill="#24272c">－</text>' +
      '<path id="ts-leadB" fill="none" stroke="#24272c" stroke-width="5" stroke-linecap="round"/><path id="ts-leadR" fill="none" stroke="#d8453a" stroke-width="5" stroke-linecap="round"/>' +
      K.body(p, 18, 38, 156, 196, '#ff9f43', '#dc7413', '#7a3f08') + K.lcd(p, 40, 58, 112, 46, 26) + K.knob(p, KN[0], KN[1], 24, TK) +
      '<circle cx="170" cy="92" r="7" fill="#d8453a" stroke="#7a1f18" stroke-width="2"/><text x="159" y="96" text-anchor="end" font-size="9.5" font-weight="700" fill="#f6f8fa">VΩ</text>' +
      '<circle cx="170" cy="128" r="7" fill="#24272c" stroke="#000" stroke-width="2"/><text x="159" y="132" text-anchor="end" font-size="9.5" font-weight="700" fill="#f6f8fa">COM</text>' +
      '<g id="ts-beep" opacity="0" fill="none" stroke="#ffe066" stroke-width="2.4" stroke-linecap="round"><path d="M182 52a10 10 0 0 1 0 14"/><path d="M188 46a18 18 0 0 1 0 26"/></g>' +
      K.probe('ts-tipR', '#d8453a', '#7a1f18') + K.probe('ts-tipB', '#2b2f36', '#000'));
    function pose(svg, s) {
      K.turn(svg, p, s.knob, KN[0], KN[1]);
      K.txt(svg, p + '-lcd', s.lcd); K.txt(svg, p + '-unit', s.unit); K.txt(svg, p + '-sub', s.sub);
      K.move(svg, 'ts-tipR', s.R); K.move(svg, 'ts-tipB', s.B);
      K.$(svg, 'ts-leadR').setAttribute('d', K.lead(TERM.R, s.R)); K.$(svg, 'ts-leadB').setAttribute('d', K.lead(TERM.B, s.B));
      K.show(svg, 'ts-beep', s.beep || 0);
      K.ringAt(svg, p, s.ring); K.markAt(svg, p + '-ok', s.ok ? [138, 72] : null);
      K.tagAt(svg, p, s.tag ? s.tag[0] : null, s.tag ? s.tag[1] : '', s.tag && s.tag[2]);
    }
    function base() { return { knob: ang('OFF'), R: HOME.R, B: HOME.B, lcd: '', unit: '', sub: '' }; }
    function dcv(s) { s.knob = ang('DCV'); s.lcd = '0.0'; s.unit = 'V'; s.sub = '直流電圧'; return s; }
    A['tester-use'] = {
      title: 'テスター（回路計）の使い方', tool: 'tester',
      svg: SVG,
      scenes: [
        { title: '測るものを選ぶ', dur: 3000, text: 'つまみで、直流（DCV）か交流（ACV）か、抵抗か導通かを選ぶ。蓄電池・PCSの直流側は直流。',
          update: function (svg, t) { var s = base(); s.knob = L(ang('OFF'), ang('DCV'), S(t, 0.15, 0.6)); if (t > 0.6) dcv(s); s.ring = KN; pose(svg, s); } },
        { title: '線を正しい穴に挿す', dur: 3000, text: '赤は「VΩ」、黒は「COM」。電流の穴（A）に挿したまま電圧を測ると壊れる。',
          update: function (svg, t) { var s = dcv(base()); s.ring = t < 0.5 ? TERM.R : TERM.B; s.tag = [[60, 12], '赤＝VΩ　黒＝COM']; pose(svg, s); } },
        { title: '黒を－、赤を＋に当てる', dur: 4200, text: '黒を先に－へ、次に赤を＋へ。表示が落ち着いたら読む（数値は例）。測る前に、直流側の最大電圧まで測れる型か確かめる。',
          update: function (svg, t) {
            var s = dcv(base());
            s.B = LP(HOME.B, MINUS, S(t, 0, 0.38)); s.R = LP(HOME.R, PLUS, S(t, 0.45, 0.8));
            if (t > 0.82) s.lcd = K.count(t, 0.82, 0.98, 52.1);
            s.ring = t < 0.42 ? MINUS : PLUS; s.ok = t > 0.95; pose(svg, s);
          } },
        { title: '逆に当てると「－」が付く', dur: 3800, text: '赤と黒を逆に当てると、数字の前に「－」が出る。極性（＋と－）を確かめるのに使える。',
          update: function (svg, t) {
            var s = dcv(base()), k = S(t, 0.05, 0.5);
            s.B = LP(MINUS, PLUS, k); s.R = LP(PLUS, MINUS, k);
            s.lcd = k < 0.05 ? '52.1' : k < 0.99 ? '----' : '-52.1';
            s.ring = [96, 81]; if (t > 0.55) s.tag = [[52, 12], '－＝逆向きに当てている']; pose(svg, s);
          } },
        { title: '導通は電気のない所で', dur: 3800, text: 'つまみを「導通」にして先を合わせると「ピッ」と鳴る。電気の来ている所では使わない。',
          update: function (svg, t) {
            var s = base(); s.knob = L(ang('DCV'), ang('導通'), S(t, 0, 0.3)); s.unit = 'Ω'; s.sub = '導通';
            var k = S(t, 0.3, 0.6); s.R = LP(HOME.R, ZERO.R, k); s.B = LP(HOME.B, ZERO.B, k);
            s.lcd = t > 0.62 ? '0.2' : 'OL'; s.beep = t > 0.62 ? pulse(t, 4) : 0;
            s.ring = t < 0.3 ? KN : ZERO.R; if (t > 0.62) s.tag = [[60, 12], 'ピッ＝つながっている']; pose(svg, s);
          } },
        { title: '終わったら OFF', dur: 2600, text: '線を外し、つまみを OFF に戻す。次に使う人が、間違ったレンジのまま当てないように。',
          update: function (svg, t) { var s = base(); s.knob = L(ang('導通'), ang('OFF'), S(t, 0.2, 0.7)); s.ring = KN; s.ok = t > 0.8; pose(svg, s); } }
      ]
    };
  })();

  // ---------------- 検電器 ----------------
  (function () {
    var p = 'dt', R = -18, HR = 90, HOME = [126, 244], PA = [64, 146], PB = [180, 146], PC = [296, 146];
    function box(x, label, sub) {
      return K.panel(p, x, 56, 100, 150, label) + '<rect x="' + (x + 46) + '" y="78" width="8" height="56" fill="#2b2f36"/>' + block(x + 36, 134, 28, 16) +
        (sub ? '<text x="' + (x + 50) + '" y="190" text-anchor="middle" font-size="10" font-weight="700" fill="#182a37">' + sub + '</text>' : '');
    }
    var SVG = svg(p, box(14, '電気が来ている所', '試す所（例）') + box(130, '停電させた所', '作業する所') + box(246, '蓄電池（直流）', '切り離し後も') +
      '<text x="296" y="204" text-anchor="middle" font-size="10" font-weight="700" fill="#b03a2e">電気を持つ</text>' + pen('dt-pen'));
    var BTN = add(HOME, rot([0, -70], HR));
    function pose(svg, s, t) {
      penState(svg, 'dt-pen', s.at, s.r == null ? R : s.r, s.lit, t);
      K.$(svg, 'dt-pen-btn').setAttribute('fill', s.press ? '#8f2a22' : '#d8453a');
      K.ringAt(svg, p, s.ring); K.markAt(svg, p + '-ok', s.ok || null); K.markAt(svg, p + '-ng', s.ng || null);
      K.tagAt(svg, p, s.tag ? s.tag[0] : null, s.tag ? s.tag[1] : '', s.tag && s.tag[2]);
    }
    A['detector-use'] = {
      title: '検電器の使い方', tool: 'detector',
      svg: SVG,
      scenes: [
        { title: '試験ボタンで光るか', dur: 3000, text: '使う前に、試験ボタンを押して光る・鳴るかを確かめる（ボタンのない型は次の方法だけ）。',
          update: function (svg, t) { var on = t > 0.2 && t < 0.85; pose(svg, { at: HOME, r: HR, press: on, lit: on, ring: BTN }, t); } },
        { title: '電気が来ている所で試す', dur: 3400, text: '電気が来ていると分かっている所に当て、正しく反応するかを確かめる。',
          update: function (svg, t) { var on = t > 0.5; pose(svg, { at: LP(HOME, PA, S(t, 0, 0.45)), r: L(HR, R, S(t, 0, 0.45)), lit: on, ring: PA, ok: on ? [104, 76] : null }, t); } },
        { title: '作業する所に当てる', dur: 3600, text: '停電させた所に当てる。反応しなければ電気なし。',
          update: function (svg, t) { pose(svg, { at: LP(PA, PB, S(t, 0, 0.45)), lit: t < 0.08, ring: PB, ok: t > 0.6 ? [220, 76] : null, tag: t > 0.6 ? [[124, 14], '反応なし＝電気なし'] : null }, t); } },
        { title: '直流は直流用で', dur: 4200, text: '蓄電池は系統から切り離しても電気を持っている。直流に使える検電器か必ず確かめる（交流用だけでは反応しない）。',
          update: function (svg, t) { var on = t > 0.5; pose(svg, { at: LP(PB, PC, S(t, 0, 0.45)), lit: on, ring: PC, ng: on ? [336, 76] : null, tag: on ? [[206, 14], '電気あり！触らない', true] : null }, t); } },
        { title: 'もう一度、試す所で', dur: 3400, text: '終わったら、もう一度電気が来ている所で反応するかを確かめる。途中で検電器が壊れていなかったことが分かる。',
          update: function (svg, t) { var on = t > 0.55; pose(svg, { at: LP(PC, PA, S(t, 0, 0.5)), lit: on || t < 0.06, ring: PA, ok: on ? [104, 76] : null }, t); } }
      ]
    };
  })();

  // ---------------- クランプ ----------------
  (function () {
    var p = 'cl', HOME = [110, 96], ONE = [250, 108], BOTH = [267, 108];
    var TK = [['OFF', -95], ['A~', -35], ['A=', 35]];
    var SVG = svg(p,
      K.panel(p, 226, 26, 86, 196, '盤の中（例）') +
      '<text x="250" y="56" text-anchor="middle" font-size="10" font-weight="700" fill="#182a37">行き</text><text x="285" y="56" text-anchor="middle" font-size="10" font-weight="700" fill="#182a37">帰り</text>' +
      '<rect x="247" y="62" width="6" height="160" fill="#2b2f36"/><rect x="282" y="62" width="6" height="160" fill="#2b2f36"/>' +
      K.flow('cl-f1') + K.flow('cl-f2') +
      '<g id="cl-cm"><path d="M-26 0A26 26 0 0 0 26 0" fill="none" stroke="#2b2f36" stroke-width="8"/>' +
      '<g id="cl-jaw"><path d="M-26 0A26 26 0 0 1 26 0" fill="none" stroke="#d8453a" stroke-width="8" stroke-linecap="round"/></g>' +
      '<rect x="-32" y="24" width="64" height="132" rx="12" fill="#ffd84d" stroke="#6b5210" stroke-width="2"/><rect x="-26" y="30" width="52" height="120" rx="8" fill="#2b2f36"/>' +
      '<rect x="-22" y="35" width="44" height="28" rx="4" fill="#cfe3c4" stroke="#7e9a72"/>' +
      '<text id="cl-lcd" x="19" y="56" text-anchor="end" font-size="15" font-weight="700" fill="#1e2a1a" font-family="ui-monospace, Menlo, monospace"></text>' +
      '<text id="cl-unit" x="20" y="44" text-anchor="end" font-size="8.5" font-weight="700" fill="#1e2a1a"></text>' +
      '<text id="cl-sub" x="-19" y="44" font-size="8.5" fill="#1e2a1a"></text>' +
      K.knob(p, 0, 98, 12, TK) +
      '<g id="cl-zero"><rect x="-20" y="126" width="40" height="15" rx="4" fill="#5a616b"/><text x="0" y="137" text-anchor="middle" font-size="9" font-weight="700" fill="#fff">ZERO</text></g></g>');
    function pose(svg, s, t) {
      K.move(svg, 'cl-cm', s.at);
      K.$(svg, 'cl-jaw').setAttribute('transform', 'rotate(' + (-42 * (s.open || 0)) + ' -26 0)');
      K.turn(svg, p, s.knob, 0, 98);
      K.txt(svg, 'cl-lcd', s.lcd); K.txt(svg, 'cl-unit', s.unit); K.txt(svg, 'cl-sub', s.sub || '');
      K.$(svg, 'cl-zero').setAttribute('transform', s.zero ? 'translate(0 1.5)' : '');
      K.flowOn(svg, 'cl-f1', 'M250 64V222', s.flow, t * 3); K.flowOn(svg, 'cl-f2', 'M285 222V64', s.flow, t * 3);
      K.ringAt(svg, p, s.ring); K.markAt(svg, p + '-ok', s.ok || null);
      K.tagAt(svg, p, s.tag ? s.tag[0] : null, s.tag ? s.tag[1] : '', s.tag && s.tag[2]);
    }
    function base() { return { at: HOME, knob: -35, lcd: '0.00', unit: 'A', sub: 'AC', flow: true }; }
    function go(from, to, t) { return { at: LP(from, to, S(t, 0.15, 0.55)), open: t < 0.15 ? S(t, 0, 0.15) : 1 - S(t, 0.55, 0.7) }; }
    A['clamp-use'] = {
      title: 'クランプメーターの使い方', tool: 'clamp',
      svg: SVG,
      scenes: [
        { title: '交流か直流かを選ぶ', dur: 3000, text: 'つまみで交流（A~）か直流（A=）かを選ぶ。直流側は、直流を測れる型で（絵は交流の例）。',
          update: function (svg, t) { var s = base(); s.knob = L(-95, -35, S(t, 0.15, 0.6)); if (t < 0.6) { s.lcd = ''; s.unit = ''; s.sub = ''; } s.ring = [HOME[0], HOME[1] + 98]; pose(svg, s, t); } },
        { title: 'はさむ前に 0 に合わせる', dur: 3000, text: '何もはさまずに「ZERO」を押して 0 にする（直流では特に大事。型による）。',
          update: function (svg, t) { var s = base(); s.zero = t > 0.3 && t < 0.55; s.lcd = t < 0.45 ? '0.03' : '0.00'; s.ring = [HOME[0], HOME[1] + 133]; s.ok = t > 0.6 ? [HOME[0] + 44, HOME[1] + 48] : null; pose(svg, s, t); } },
        { title: '1本だけはさむ＝流れている電流', dur: 4200, text: '流れている電流（負荷電流）は、電線を1本だけはさむ（数値は例）。',
          update: function (svg, t) { var s = base(), g = go(HOME, ONE, t); s.at = g.at; s.open = g.open; if (t > 0.72) s.lcd = K.count(t, 0.72, 0.95, 12.4, 2); s.ring = t > 0.5 ? ONE : null; if (t > 0.8) s.tag = [[16, 14], '流れている電流（例）']; pose(svg, s, t); } },
        { title: '行きと帰りをまとめて＝漏れ電流', dur: 4600, text: '漏れ電流は、行きと帰りを一緒にはさむ。打ち消し合って、漏れた分だけが残る（数値は例）。',
          update: function (svg, t) { var s = base(), g = go(ONE, BOTH, t); s.at = g.at; s.open = g.open; s.unit = 'mA'; s.lcd = t > 0.72 ? K.count(t, 0.72, 0.95, 0.8, 1) : '----'; s.ring = t > 0.5 ? BOTH : null; if (t > 0.8) s.tag = [[16, 14], '漏れている電流（例）']; pose(svg, s, t); } },
        { title: '記録して、前回と比べる', dur: 3400, text: '値を記録して前回と比べる。充電部に近づくときは絶縁手袋を着ける。',
          update: function (svg, t) { var s = base(), g = go(BOTH, HOME, t); s.at = g.at; s.open = g.open; s.unit = 'mA'; s.lcd = '0.8'; s.sub = 'HOLD'; s.tag = t > 0.7 ? [[16, 14], '前回の値と比べる'] : null; pose(svg, s, t); } }
      ]
    };
  })();

  // ---------------- 接地抵抗計 ----------------
  (function () {
    var p = 'ea', KN = [150, 84], GND = 168;
    var TK = [['OFF', -100], ['電池', -40], ['地電圧', 30], ['Ω', 95]];
    function ang(n) { return TK.filter(function (x) { return x[0] === n; })[0][1]; }
    var TE = [150, 116], TP = [185, 116], TC = [220, 116], XE = 50, XP = 230, XC = 330;
    function rod(id, lbl) { return '<g id="' + id + '"><rect x="-3" y="-22" width="6" height="66" fill="#aeb6bf" stroke="#5a616b"/><rect x="-6" y="-26" width="12" height="6" rx="2" fill="#5a616b"/><text x="10" y="-12" font-size="11" font-weight="800" fill="#eef2f4">' + lbl + '</text></g>'; }
    var SVG = svg(p,
      '<rect x="0" y="' + GND + '" width="360" height="92" fill="#5b3d26"/><rect x="0" y="' + (GND - 5) + '" width="360" height="6" fill="#3f8f3a"/>' +
      '<rect x="' + (XE - 4) + '" y="' + (GND - 20) + '" width="8" height="90" fill="#c98a3a" stroke="#7a4f17"/><text x="' + (XE + 10) + '" y="' + (GND + 22) + '" font-size="10" font-weight="700" fill="#eef2f4">接地極（測る相手）</text>' +
      rod('ea-P', 'P') + rod('ea-C', 'C') +
      '<g id="ea-dim" opacity="0" stroke="#eef2f4" stroke-width="1.4" fill="#eef2f4"><path d="M' + XE + ' 214H' + XP + 'M' + XP + ' 214H' + XC + 'M' + XE + ' 208v12M' + XP + ' 208v12M' + XC + ' 208v12" fill="none"/>' +
      '<text x="' + ((XE + XP) / 2) + '" y="208" text-anchor="middle" font-size="10" stroke="none">約10m（例）</text><text x="' + ((XP + XC) / 2) + '" y="208" text-anchor="middle" font-size="10" stroke="none">約10m（例）</text></g>' +
      K.flow('ea-fl', '#ffe066') +
      '<path id="ea-lE" pathLength="1" stroke-dasharray="1 1" fill="none" stroke="#2f9e44" stroke-width="4" stroke-linecap="round" d="M' + TE[0] + ' ' + TE[1] + 'C' + TE[0] + ' 150 ' + (XE + 30) + ' 120 ' + XE + ' ' + (GND - 20) + '"/>' +
      '<path id="ea-lP" pathLength="1" stroke-dasharray="1 1" fill="none" stroke="#f0c419" stroke-width="4" stroke-linecap="round" d="M' + TP[0] + ' ' + TP[1] + 'C' + TP[0] + ' 150 ' + (XP - 20) + ' 130 ' + XP + ' ' + (GND - 26) + '"/>' +
      '<path id="ea-lC" pathLength="1" stroke-dasharray="1 1" fill="none" stroke="#d8453a" stroke-width="4" stroke-linecap="round" d="M' + TC[0] + ' ' + TC[1] + 'C' + TC[0] + ' 140 ' + (XC - 40) + ' 120 ' + XC + ' ' + (GND - 26) + '"/>' +
      K.body(p, 102, 2, 166, 116, '#7ec8e3', '#4a9dc0', '#1d5a75') + K.lcd(p, 116, 14, 138, 36, 22) + K.knob(p, KN[0], KN[1], 13, TK) +
      '<g id="ea-btn"><rect x="212" y="68" width="38" height="28" rx="5" fill="#d8453a" stroke="#7a1f18"/><text x="231" y="86" text-anchor="middle" font-size="10" font-weight="700" fill="#fff">測定</text></g>' +
      '<circle cx="150" cy="116" r="6" fill="#2f9e44" stroke="#111" stroke-width="1.5"/><circle cx="185" cy="116" r="6" fill="#f0c419" stroke="#111" stroke-width="1.5"/><circle cx="220" cy="116" r="6" fill="#d8453a" stroke="#111" stroke-width="1.5"/>' +
      '<text x="150" y="134" text-anchor="middle" font-size="10" font-weight="800" fill="#eef2f4">E</text><text x="185" y="134" text-anchor="middle" font-size="10" font-weight="800" fill="#eef2f4">P</text><text x="220" y="134" text-anchor="middle" font-size="10" font-weight="800" fill="#eef2f4">C</text>' +
      '<g id="ea-tbl" opacity="0"><rect x="96" y="176" width="200" height="74" rx="8" fill="#0f2232" stroke="#e6c063" stroke-width="1.6"/>' +
      '<text x="110" y="196" font-size="11" fill="#9fb3c1">竣工のとき</text><text x="282" y="196" text-anchor="end" font-size="12" font-weight="700" fill="#eef2f4">7.9 Ω</text>' +
      '<text x="110" y="215" font-size="11" fill="#9fb3c1">前回</text><text x="282" y="215" text-anchor="end" font-size="12" font-weight="700" fill="#eef2f4">8.0 Ω</text>' +
      '<text x="110" y="236" font-size="11" fill="#e6c063">今回（数値は例）</text><text x="282" y="236" text-anchor="end" font-size="13" font-weight="800" fill="#e6c063">8.2 Ω</text></g>');
    function pose(svg, s, t) {
      K.turn(svg, p, s.knob, KN[0], KN[1]);
      K.txt(svg, p + '-lcd', s.lcd); K.txt(svg, p + '-unit', s.unit); K.txt(svg, p + '-sub', s.sub);
      var xp = XP + (s.dx || 0);
      K.move(svg, 'ea-P', [xp, GND - 70 * (1 - s.rp)]);
      K.$(svg, 'ea-lP').setAttribute('d', 'M' + TP[0] + ' ' + TP[1] + 'C' + TP[0] + ' 150 ' + (xp - 20) + ' 130 ' + xp + ' ' + (GND - 26)); K.move(svg, 'ea-C', [XC, GND - 70 * (1 - s.rc)]);
      K.show(svg, 'ea-dim', s.dim);
      ['E', 'P', 'C'].forEach(function (k) { K.$(svg, 'ea-l' + k).setAttribute('stroke-dashoffset', String(1 - s['l' + k])); });
      K.$(svg, 'ea-btn').setAttribute('transform', s.press ? 'translate(0 1.5)' : '');
      K.flowOn(svg, 'ea-fl', 'M' + TC[0] + ' ' + TC[1] + 'C' + TC[0] + ' 140 ' + (XC - 40) + ' 120 ' + XC + ' ' + (GND - 20) + 'L' + XC + ' ' + (GND + 30) + 'Q190 250 ' + XE + ' ' + (GND + 30), s.press, t * 4);
      K.show(svg, 'ea-tbl', s.tbl);
      K.ringAt(svg, p, s.ring); K.markAt(svg, p + '-ok', s.ok ? [258, 18] : null);
      K.tagAt(svg, p, s.tag ? s.tag[0] : null, s.tag ? s.tag[1] : '', s.tag && s.tag[2]);
    }
    function base(lv) { var l = lv == null ? 0 : lv; return { knob: ang('OFF'), lcd: '', unit: '', sub: '', rp: l ? 1 : 0, rc: l ? 1 : 0, dim: 0, lE: l, lP: l, lC: l }; }
    A['earth-use'] = {
      title: '接地抵抗計の使い方', tool: 'earth',
      svg: SVG,
      scenes: [
        { title: '電池を確かめる', dur: 2800, text: 'つまみを「電池」にして、電池の残りを確かめる。',
          update: function (svg, t) { var s = base(); s.knob = L(ang('OFF'), ang('電池'), S(t, 0.15, 0.55)); if (t > 0.55) { s.lcd = 'OK'; s.sub = '電池'; s.ok = t > 0.7; } s.ring = KN; pose(svg, s, t); } },
        { title: '補助の棒（P・C）を一直線に打つ', dur: 5200, text: '接地極から一直線に、P と C の補助の棒を打つ。間隔は多くの機種で約10mずつ（例。説明書で）。近すぎると値が狂う。湿った土に深く打つ。乾いていたら補助の棒に水をかける（接地極にはかけない）。',
          update: function (svg, t) { var s = base(); s.rp = S(t, 0.05, 0.35); s.rc = S(t, 0.38, 0.65); s.dim = S(t, 0.68, 0.8); s.ring = t < 0.37 ? [XP, GND - 10] : t < 0.66 ? [XC, GND - 10] : null; if (t > 0.7) s.tag = [[10, 10], t < 0.85 ? '一直線・約10mずつ（例）' : '乾いた土なら補助の棒に水']; pose(svg, s, t); } },
        { title: '線をつなぐ（E・P・C）', dur: 4800, text: '緑（E）を接地極、黄（P）と赤（C）を補助の棒へ。色と記号を合わせる。わにぐちは、さびのない金属にしっかり。P と C の線は、ぴったり並べたり巻いたままにしたりせず、離して広げる。',
          update: function (svg, t) { var s = base(); s.rp = s.rc = 1; s.lE = S(t, 0, 0.25); s.lP = S(t, 0.28, 0.53); s.lC = S(t, 0.56, 0.81); s.ring = t < 0.27 ? [XE, GND - 20] : t < 0.55 ? [XP, GND - 26] : t < 0.82 ? [XC, GND - 26] : [260, 132]; if (t > 0.84) s.tag = [[10, 10], 'P と C の線は離して広げる']; pose(svg, s, t); } },
        { title: '地電圧を確かめる', dur: 3200, text: 'つまみを「地電圧」に。大地に電圧があると正しく測れない（どこまでよいかは説明書で）。',
          update: function (svg, t) { var s = base(1); s.knob = L(ang('電池'), ang('地電圧'), S(t, 0.1, 0.45)); if (t > 0.45) { s.lcd = '0.3'; s.unit = 'V'; s.sub = '地電圧（例）'; s.ok = t > 0.65; } s.ring = KN; pose(svg, s, t); } },
        { title: '測って値を読む', dur: 4400, text: 'つまみを「Ω」にして「測定」を押す。C から大地を通って電流が流れ、値が出る（数値は例）。',
          update: function (svg, t) { var s = base(1); s.knob = L(ang('地電圧'), ang('Ω'), S(t, 0, 0.18)); s.unit = 'Ω'; s.press = t > 0.22 && t < 0.88; s.lcd = t > 0.25 ? K.count(t, 0.25, 0.8, 8.2) : '----'; s.sub = s.press ? '測定中' : ''; s.ring = [231, 82]; s.ok = t > 0.9; pose(svg, s, t); } },
        { title: 'P をずらして確かめる', dur: 6000, text: 'P の棒だけを前と後ろに少し（例 1〜2m）ずらして、もう一度測る。値がほとんど変わらなければ、間隔は足りている。大きく変わるなら、間隔が足りないか、まわりの影響がある（数値は例）。',
          update: function (svg, t) {
            var s = base(1); s.knob = ang('Ω'); s.unit = 'Ω';
            var ph = t < 0.33 ? 0 : t < 0.66 ? 1 : 2;
            s.dx = ph === 0 ? 0 : ph === 1 ? -18 * S(t, 0.33, 0.43) : -18 + 36 * S(t, 0.66, 0.76);
            var lt = (t % 0.33) / 0.33;
            s.press = lt > 0.35 && lt < 0.85;
            s.lcd = lt > 0.4 ? ['8.2', '8.3', '8.1'][ph] : '----';
            s.sub = ['P そのまま', 'P を前へ', 'P を後ろへ'][ph];
            s.ring = [XP + s.dx, GND - 10];
            if (t > 0.86) s.tag = [[10, 10], 'ほとんど同じ → 間隔は足りている'];
            s.ok = t > 0.9;
            pose(svg, s, t);
          } },
        { title: '竣工・前回の値と比べる', dur: 4200, text: '値を記録し、竣工・前回と比べて大きく変わっていないかを見る。天気・地面の乾き湿り・棒の間隔・測り方（3極法か）・接地線を外したかも書いておくと、比べやすい。基準の値は接地の種類で変わる（資料で確かめる）。',
          update: function (svg, t) { var s = base(1); s.knob = ang('Ω'); s.lcd = '8.2'; s.unit = 'Ω'; s.tbl = S(t, 0.1, 0.4); pose(svg, s, t); } }
      ]
    };
  })();

  // ---------------- サーモカメラ ----------------
  (function () {
    var p = 'th', TERMS = [[61, 136], [91, 136], [121, 136]], BLOB = [[234, 92], [267, 92], [300, 92]];
    var COOL = [46, 79, 168], WARM = [224, 160, 32], HOT = [255, 90, 31];
    function mix(a, b, k) { return 'rgb(' + a.map(function (v, i) { return Math.round(v + (b[i] - v) * k); }).join(',') + ')'; }
    var SVG = svg(p,
      K.panel(p, 16, 30, 150, 192, '盤の中（例）') +
      '<rect x="46" y="62" width="90" height="62" rx="4" fill="#3a3f46"/><rect x="84" y="72" width="14" height="26" rx="2" fill="#d9dde2"/><text x="91" y="116" text-anchor="middle" font-size="9" fill="#cfd8df">ブレーカー</text>' +
      TERMS.map(function (q) { return '<rect x="' + (q[0] - 3) + '" y="140" width="6" height="82" fill="#24272c"/><circle cx="' + q[0] + '" cy="' + q[1] + '" r="6.5" fill="#c98a3a" stroke="#7a4f17"/>'; }).join('') +
      K.flow('th-f1') + K.flow('th-f2') + K.flow('th-f3') +
      '<rect x="40" y="168" width="102" height="10" rx="2" fill="#e9edf1" stroke="#9aa5ae"/><text x="91" y="194" text-anchor="middle" font-size="10" fill="#5c6e7b">光る金属の板</text>' +
      '<rect x="180" y="84" width="16" height="26" rx="3" fill="#2b2f36"/><circle cx="180" cy="97" r="9" fill="#111" stroke="#5a616b" stroke-width="2"/>' +
      '<g filter="url(#th-sh)"><rect x="194" y="36" width="150" height="150" rx="12" fill="#2b2f36" stroke="#e6c063" stroke-width="2"/></g>' +
      '<rect x="204" y="46" width="130" height="104" rx="4" fill="#0b1a3a"/>' +
      BLOB.map(function (b) { return '<rect x="' + (b[0] - 3) + '" y="' + (b[1] + 10) + '" width="6" height="22" fill="#1d2f66"/>'; }).join('') +
      BLOB.map(function (b, i) { return '<circle id="th-b' + i + '" cx="' + b[0] + '" cy="' + b[1] + '" r="11" fill="rgb(46,79,168)"/><text id="th-r' + i + '" x="' + b[0] + '" y="78" text-anchor="middle" font-size="10" font-weight="700" fill="#eef2f4"></text>'; }).join('') +
      '<rect id="th-bus" x="222" y="132" width="92" height="7" rx="2" fill="#16245a"/><text id="th-busr" x="318" y="146" text-anchor="end" font-size="10" font-weight="700" fill="#eef2f4"></text>' +
      '<text id="th-max" x="210" y="60" font-size="10.5" font-weight="700" fill="#ffe066"></text>' +
      '<g id="th-x" opacity="0" stroke="#fff" stroke-width="1.6"><circle r="9" fill="none"/><path d="M-14 0h8M6 0h8M0 -14v8M0 6v8"/></g>' +
      '<g id="th-rec" opacity="0"><circle cx="322" cy="58" r="5" fill="#ef4444"/><text x="314" y="62" text-anchor="end" font-size="9.5" fill="#fff">保存</text></g>' +
      '<rect x="234" y="186" width="52" height="34" rx="6" fill="#2b2f36"/><circle cx="214" cy="168" r="7" fill="#d8453a"/><circle cx="324" cy="168" r="7" fill="#5a616b"/>');
    function pose(svg, s, t) {
      TERMS.forEach(function (q, i) { K.flowOn(svg, 'th-f' + (i + 1), 'M' + q[0] + ' 142V222', s.flow, t * 3); });
      [0, 1, 2].forEach(function (i) {
        var h = s.heat[i];
        K.$(svg, 'th-b' + i).setAttribute('fill', h < 0.5 ? mix(COOL, WARM, h * 2) : mix(WARM, HOT, (h - 0.5) * 2));
        K.$(svg, 'th-b' + i).setAttribute('r', 10 + h * 4);
        K.txt(svg, 'th-r' + i, s.read ? s.read[i] : '');
      });
      K.txt(svg, 'th-max', s.max || ''); K.txt(svg, 'th-busr', s.bus || '');
      if (s.x) { K.move(svg, 'th-x', s.x); K.show(svg, 'th-x', true); } else K.show(svg, 'th-x', false);
      K.show(svg, 'th-rec', s.rec);
      K.ringAt(svg, p, s.ring);
      K.markAt(svg, p + '-ok', null); K.markAt(svg, p + '-ng', s.ng || null);
      K.tagAt(svg, p, s.tag ? s.tag[0] : null, s.tag ? s.tag[1] : '', s.tag && s.tag[2]);
    }
    A['thermo-use'] = {
      title: 'サーモカメラの使い方', tool: 'thermo',
      svg: SVG,
      scenes: [
        { title: '電流が流れているときに見る', dur: 3200, text: '充電・放電で電流が流れているときに見ると、熱の差が分かりやすい。',
          update: function (svg, t) { pose(svg, { flow: true, heat: [0.15, 0.18, 0.15 + 0.2 * S(t, 0.3, 1)], tag: [[16, 6], '充電・放電中に見る'] }, t); } },
        { title: '画面で熱い所を探す', dur: 3800, text: '画面の明るい（熱い）所を探し、十字をそこに合わせる。盤の実物のどこかを確かめる。',
          update: function (svg, t) { var k = S(t, 0, 0.5); pose(svg, { flow: true, heat: [0.15, 0.18, 0.35 + 0.65 * k], x: LP(BLOB[0], BLOB[2], S(t, 0.3, 0.75)), max: t > 0.75 ? '最高 62.0℃（例）' : '', ring: t > 0.75 ? TERMS[2] : null }, t); } },
        { title: '同じ所どうしを比べる', dur: 4000, text: '3本の端子のように、同じ種類の所どうしを比べる。1つだけ熱いのは、緩み・焼けの合図。',
          update: function (svg, t) { pose(svg, { flow: true, heat: [0.15, 0.18, 1], x: BLOB[2], max: '最高 62.0℃（例）', read: t > 0.2 ? ['34', '35', '62'] : null, ring: TERMS[2], ng: t > 0.5 ? [138, 136] : null, tag: t > 0.5 ? [[10, 6], '1つだけ熱い＝緩み・焼けの合図', true] : null }, t); } },
        { title: '光る金属は低く出る', dur: 3800, text: '光る金属の面は、熱を跳ね返すので実際より低く出やすい。塗った面や樹脂の部分も見て判断する。',
          update: function (svg, t) { pose(svg, { flow: true, heat: [0.15, 0.18, 1], read: ['34', '35', '62'], x: [267, 135], bus: t > 0.3 ? '25℃？' : '', ring: [91, 173], tag: t > 0.3 ? [[10, 6], '光る金属は実際より低く出る'] : null }, t); } },
        { title: '画を残して、前後で比べる', dur: 3200, text: '画を保存して記録する。締め直しのあとにもう一度撮って、熱が下がったかを比べる。',
          update: function (svg, t) { pose(svg, { flow: true, heat: [0.15, 0.18, 1], read: ['34', '35', '62'], x: BLOB[2], max: '最高 62.0℃（例）', rec: t > 0.2 ? pulse(t, 3) : 0, tag: t > 0.4 ? [[10, 6], '締め直しの前後で比べる'] : null }, t); } }
      ]
    };
  })();

  // ---------------- 放射温度計 ----------------
  (function () {
    var p = 'ir', AIM = [71, 124], FAR = 268, NEAR = 160;
    var SVG = svg(p,
      K.panel(p, 16, 40, 110, 182, '端子（例）') + block(46, 110, 50, 28) + '<circle cx="60" cy="124" r="4" fill="#e8c27a" stroke="#7a4f17"/><circle cx="82" cy="124" r="4" fill="#e8c27a" stroke="#7a4f17"/>' +
      '<rect x="68" y="62" width="6" height="48" fill="#24272c"/><rect x="68" y="138" width="6" height="84" fill="#24272c"/>' +
      '<line id="ir-las" stroke="#ff3b30" stroke-width="1.6" stroke-dasharray="4 3" opacity="0"/>' +
      '<circle id="ir-spot" cx="' + AIM[0] + '" cy="' + AIM[1] + '" fill="rgba(255,59,48,.12)" stroke="#ff3b30" stroke-width="2" opacity="0"/>' +
      '<g id="ir-dist" opacity="0" stroke="#9fb3c1" stroke-width="1.4"><line id="ir-dl" y1="236" y2="236"/></g><text id="ir-dt" y="252" text-anchor="middle" font-size="10" fill="#9fb3c1"></text>' +
      '<g id="ir-gun"><rect x="0" y="-10" width="74" height="20" rx="6" fill="#2b2f36" stroke="#0d0f12"/><circle cx="2" cy="0" r="6" fill="#111" stroke="#5a616b" stroke-width="2"/>' +
      '<path d="M44 10 L56 62 H72 L66 10Z" fill="#3a3f46" stroke="#0d0f12"/><path d="M40 12 q-4 12 6 16" fill="none" stroke="#e6c063" stroke-width="3"/>' +
      '<rect x="14" y="-44" width="58" height="32" rx="4" fill="#ffd84d" stroke="#6b5210"/><rect x="18" y="-40" width="50" height="24" rx="3" fill="#cfe3c4"/>' +
      '<text id="ir-lcd" x="64" y="-22" text-anchor="end" font-size="14" font-weight="700" fill="#1e2a1a" font-family="ui-monospace, Menlo, monospace"></text>' +
      '<text id="ir-unit" x="66" y="-33" text-anchor="end" font-size="8" font-weight="700" fill="#1e2a1a"></text></g>');
    function pose(svg, s) {
      var gx = s.gx, muzzle = [gx - 4, AIM[1]];
      K.move(svg, 'ir-gun', [gx, AIM[1]]);
      K.txt(svg, 'ir-lcd', s.lcd); K.txt(svg, 'ir-unit', s.unit);
      var las = K.$(svg, 'ir-las');
      las.setAttribute('x1', muzzle[0]); las.setAttribute('y1', muzzle[1]); las.setAttribute('x2', AIM[0]); las.setAttribute('y2', AIM[1]); las.setAttribute('opacity', s.on ? 1 : 0);
      var sp = K.$(svg, 'ir-spot'); sp.setAttribute('r', ((gx - AIM[0]) * 0.13).toFixed(1)); sp.setAttribute('opacity', s.on ? 1 : 0);
      K.$(svg, 'ir-dl').setAttribute('x1', AIM[0]); K.$(svg, 'ir-dl').setAttribute('x2', gx);
      K.show(svg, 'ir-dist', s.on); var dt = K.$(svg, 'ir-dt'); dt.setAttribute('x', (AIM[0] + gx) / 2); dt.textContent = s.on ? 'きょり' : '';
      K.ringAt(svg, p, s.ring); K.markAt(svg, p + '-ok', s.ok ? [gx + 80, AIM[1] - 30] : null); K.markAt(svg, p + '-ng', s.ng ? [gx + 80, AIM[1] - 30] : null);
      K.tagAt(svg, p, s.tag ? s.tag[0] : null, s.tag ? s.tag[1] : '', s.tag && s.tag[2]);
    }
    A['irthermo-use'] = {
      title: '放射温度計の使い方', tool: 'irthermo',
      svg: SVG,
      scenes: [
        { title: '放射率を合わせる', dur: 3000, text: '測る面に合わせて放射率を設定する（値は説明書で確かめる。絵の 0.95 は例）。',
          update: function (svg, t) { pose(svg, { gx: FAR, lcd: 'ε.95', unit: '設定', ring: [FAR + 43, AIM[1] - 28], tag: [[140, 12], '放射率（例 0.95）'] }); } },
        { title: '遠いと円が大きい', dur: 3800, text: '離れるほど測る範囲（円）が広がり、まわりの温度がまざって低く出る。',
          update: function (svg, t) { var on = t > 0.15; pose(svg, { gx: FAR, on: on, lcd: on ? '31.0' : '----', unit: '℃', ng: t > 0.5, tag: t > 0.5 ? [[140, 12], '円が大きい→まわりがまざる', true] : null }); } },
        { title: '近づいて円を小さく', dur: 4200, text: 'ねらう所より円が小さくなるまで近づく（距離と範囲の比 D:S は説明書で）。充電部には近づきすぎない。',
          update: function (svg, t) { var k = S(t, 0.05, 0.65); pose(svg, { gx: L(FAR, NEAR, k), on: true, lcd: L(31, 48.5, k).toFixed(1), unit: '℃', ok: t > 0.7, tag: t > 0.7 ? [[140, 12], '近づいて円を小さく'] : null }); } },
        { title: '記録して、前回と比べる', dur: 3200, text: '決めた場所の温度を記録して、前回と比べる（数値は例）。',
          update: function (svg, t) { pose(svg, { gx: NEAR, on: t < 0.2, lcd: '48.5', unit: '℃', tag: [[140, 12], '前回 46.0 → 今回 48.5（例）'] }); } }
      ]
    };
  })();

  // ---------------- 放電棒 ----------------
  (function () {
    var p = 'dc', TIP = [288, 100], RHOME = [214, 176], CHOME = [56, 250], EARTH = [92, 204], PHOME = [348, 250];
    var SVG = svg(p,
      K.panel(p, 232, 36, 114, 156, '測った機器（例）') + '<rect x="284" y="58" width="8" height="34" fill="#24272c"/>' + block(274, 92, 28, 18) +
      '<g id="dc-q" font-size="13" font-weight="800" fill="#f0c419"><text x="252" y="88">＋</text><text x="306" y="84">＋</text><text x="250" y="130">＋</text><text x="310" y="128">＋</text><text x="282" y="146">＋</text></g>' +
      earthBar(32, 204, 120) + '<text x="150" y="198" text-anchor="middle" font-size="10" font-weight="700" fill="#eef2f4">接地</text>' +
      '<text id="dc-v" x="16" y="30" font-size="12" font-weight="700" fill="#ffe066"></text>' +
      '<path id="dc-lead" fill="none" stroke="#2f9e44" stroke-width="4" stroke-linecap="round"/>' + K.flow('dc-fl', '#ffe066') +
      '<g id="dc-rod"><path d="M0 0l-10 10" stroke="#c3ccd6" stroke-width="4" stroke-linecap="round"/><path d="M0 0q8 -2 6 -10" fill="none" stroke="#c3ccd6" stroke-width="3"/>' +
      '<path d="M-10 10L-80 80" stroke="#f39c12" stroke-width="9" stroke-linecap="round"/><circle cx="-80" cy="80" r="9" fill="#d8453a" stroke="#7a1f18"/>' +
      '<path d="M-86 86L-140 140" stroke="#2b2f36" stroke-width="11" stroke-linecap="round"/></g>' +
      K.clip('dc-clip', '#2f9e44') +
      '<g id="dc-spark" opacity="0" stroke="#fff6a8" stroke-width="2"><path d="M290 96l-8 -10M292 98l10 -8M286 100l-10 2"/></g>' +
      pen('dc-pen'));
    var ROD_LEAD = [-14, 14];
    function pose(svg, s, t) {
      K.move(svg, 'dc-rod', s.rod); K.move(svg, 'dc-clip', s.clip);
      var from = add(s.rod, ROD_LEAD), to = [s.clip[0], s.clip[1] - 26];
      var d = 'M' + from[0] + ' ' + from[1] + 'C' + (from[0] - 30) + ' ' + (from[1] + 60) + ' ' + (to[0] + 40) + ' ' + (to[1] + 40) + ' ' + to[0] + ' ' + to[1];
      K.$(svg, 'dc-lead').setAttribute('d', d);
      K.flowOn(svg, 'dc-fl', d, s.flow, t * 4);
      K.show(svg, 'dc-q', s.q); K.show(svg, 'dc-spark', s.spark || 0);
      K.txt(svg, 'dc-v', s.v == null ? '' : '残っている電圧 ' + s.v + ' V（例）');
      penState(svg, 'dc-pen', s.pen || PHOME, -10, false, t); K.show(svg, 'dc-pen', s.pen ? 1 : 0);
      K.ringAt(svg, p, s.ring); K.markAt(svg, p + '-ok', s.ok || null);
      K.tagAt(svg, p, s.tag ? s.tag[0] : null, s.tag ? s.tag[1] : '', s.tag && s.tag[2]);
    }
    A['discharge-use'] = {
      title: '放電棒の使い方', tool: 'discharge',
      svg: SVG,
      scenes: [
        { title: '接地側を先につなぐ', dur: 3200, text: '放電の線のわにぐちを、先に接地へつなぐ。充電部に当てるのは、そのあと。',
          update: function (svg, t) { pose(svg, { rod: RHOME, clip: LP(CHOME, EARTH, S(t, 0.1, 0.6)), q: 1, v: 500, ring: EARTH }, t); } },
        { title: '棒を充電部に当てる', dur: 4000, text: '持ち手の決められた所（赤い鍔より手前）を持ち、測った所に当てる。たまった電気が接地へ流れる。',
          update: function (svg, t) { var k = S(t, 0, 0.45), on = t > 0.45; pose(svg, { rod: LP(RHOME, TIP, k), clip: EARTH, q: on ? 1 - S(t, 0.45, 1) : 1, flow: on, spark: on && t < 0.6 ? 1 : 0, v: on ? Math.round(500 - 300 * S(t, 0.45, 1)) : 500, ring: TIP }, t); } },
        { title: '当てたまま待つ', dur: 3600, text: '決められた時間、当てたままにする（時間は説明書・社内ルールで確かめる）。',
          update: function (svg, t) { pose(svg, { rod: TIP, clip: EARTH, q: 0, flow: t < 0.7, v: Math.round(200 * (1 - S(t, 0, 0.7))), tag: [[150, 40], '時間は説明書・社内ルールで'] }, t); } },
        { title: '外すのは充電部側から', dur: 3600, text: '外すときは逆の順番。先に棒を充電部から離し、最後に接地側のわにぐちを外す。',
          update: function (svg, t) { pose(svg, { rod: LP(TIP, RHOME, S(t, 0, 0.45)), clip: LP(EARTH, CHOME, S(t, 0.55, 0.95)), q: 0, v: 0, ring: t < 0.5 ? TIP : EARTH, tag: [[150, 40], '充電部側 → 接地側の順'] }, t); } },
        { title: '検電して確かめる', dur: 3400, text: '放電のあとも検電して、電気がないことを確かめてから触る。',
          update: function (svg, t) { var on = t > 0.55; pose(svg, { rod: RHOME, clip: CHOME, q: 0, pen: LP(PHOME, [TIP[0], TIP[1] - 2], S(t, 0, 0.5)), ring: TIP, ok: on ? [330, 64] : null, tag: on ? [[150, 40], '反応なし＝電気なし'] : null }, t); } }
      ]
    };
  })();
})();
