// 動きで見る：通信のしくみ（3つの章）。
// ① LAN・ハブ・ルーター・IPアドレス ② SIM とモバイル通信 ③ 現場の全体図（低圧の系統用蓄電所の例）。
// 一般的な考え方を、分かりやすくした模型の図で見せる。この現場の本当のつながり方は図面・担当に確かめる（要確認）。
// 住所（IPアドレス）は説明用の例。現場の本当の住所・機器名・会社名は書かない。
(function () {
  var K = window.GK_ANIM_KIT, A = window.GK_ANIM;
  var S = K.span;
  var COL = { pk: '#ffe066', cmd: '#ff8a5c', data: '#7fd3ff' };

  function tx(x, y, s, o) { o = o || {}; return '<text' + (o.id ? ' id="' + o.id + '"' : '') + ' x="' + x + '" y="' + y + '"' + (o.mid !== false ? ' text-anchor="middle"' : '') + ' font-size="' + (o.size || 9.5) + '"' + (o.bold ? ' font-weight="700"' : '') + ' fill="' + (o.fill || '#182a37') + '">' + s + '</text>'; }
  // 機械の箱。label＝名前、sub＝下の小さい字（id は 頭-名前-s）
  function dev(p, n) {
    var cx = n.x + n.w / 2;
    return '<g id="' + p + '-' + n.id + '">' +
      (n.ant ? '<path d="M' + (n.x + 12) + ' ' + n.y + 'v-14M' + (n.x + n.w - 12) + ' ' + n.y + 'v-14" stroke="#cfd8df" stroke-width="2.4" stroke-linecap="round"/>' : '') +
      '<rect id="' + p + '-' + n.id + '-r" x="' + n.x + '" y="' + n.y + '" width="' + n.w + '" height="' + n.h + '" rx="' + (n.cloud ? n.h / 2 : 5) + '" fill="' + (n.cloud ? '#2c4a63' : n.fill || '#e9edf1') + '" stroke="' + (n.cloud ? '#7fa6c4' : '#8d99a7') + '" stroke-width="1.4"/>' +
      tx(cx, n.y + (n.sub != null ? n.h / 2 - 1 : n.h / 2 + 3.5), n.label, { bold: 1, size: n.size || 10, fill: n.cloud ? '#eef2f4' : '#182a37' }) +
      (n.sub != null ? tx(cx, n.y + n.h / 2 + 11, n.sub, { id: p + '-' + n.id + '-s', size: 8.5, fill: n.cloud ? '#cfe0ee' : '#3d5566' }) : '') +
      (n.extra || '') + '</g>';
  }
  function link(p, id, d, kind) {
    var st = kind === 'radio' ? 'stroke="#e6c063" stroke-dasharray="2 5" stroke-linecap="round"' :
      kind === 'fiber' ? 'stroke="#9fb3c1" stroke-dasharray="6 4"' :
      kind === 'serial' ? 'stroke="#3fae5a" stroke-dasharray="5 3"' :
      kind === 'closed' ? 'stroke="#7fd3ff" stroke-dasharray="6 3"' : 'stroke="#4a9dd6"';
    return '<path id="' + p + '-' + id + '" d="' + d + '" fill="none" stroke-width="3" ' + st + '/>';
  }
  function packet(p, i) {
    return '<g id="' + p + '-pk' + i + '" opacity="0"><rect id="' + p + '-pk' + i + 'r" x="-10" y="-7" width="20" height="14" rx="2" fill="' + COL.pk + '" stroke="#5a4500"/>' +
      '<path d="M-10 -7 0 1 10 -7" fill="none" stroke="#5a4500"/>' +
      '<text id="' + p + '-pk' + i + 't" y="-11" text-anchor="middle" font-size="9" font-weight="700" fill="#fff3b0" stroke="#0f2232" stroke-width="2.6" paint-order="stroke"></text></g>';
  }
  function frame(p, inner) {
    return '<svg viewBox="0 0 360 260" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' + K.defs(p) +
      '<rect x="0" y="0" width="360" height="260" fill="#173246"/>' + inner +
      packet(p, 0) + packet(p, 1) + packet(p, 2) + K.ring(p) + K.ok(p) + K.ng(p) + K.tag(p) + '</svg>';
  }
  // 折れ線の上を k（0〜1）の割合だけ進んだ点
  function along(pts, k) {
    var seg = [], tot = 0, i;
    for (i = 1; i < pts.length; i++) { var l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(l); tot += l; }
    var d = Math.max(0, Math.min(1, k)) * tot;
    for (i = 0; i < seg.length; i++) {
      if (d <= seg[i] || i === seg.length - 1) { var f = seg[i] ? Math.min(1, d / seg[i]) : 0; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f]; }
      d -= seg[i];
    }
    return pts[pts.length - 1];
  }
  // 共通の形づくり。st.on＝見せる部品、st.hi＝強調、st.pk＝[[道, k, 文字, 色]]、st.sub＝{部品: 下の字}
  function poser(p, ALL, SUB0) {
    return function (s, st, t) {
      var on = {}, hi = {};
      (st.on || []).forEach(function (id) { on[id] = 1; });
      (st.hi || []).forEach(function (id) { hi[id] = 1; });
      ALL.forEach(function (id) {
        var v = on[id] ? 1 : st.dim && st.dim.indexOf(id) >= 0 ? 0.25 : 0;
        K.show(s, p + '-' + id, v);
        var r = K.$(s, p + '-' + id + '-r');
        if (r) { r.setAttribute('stroke', hi[id] ? '#e6c063' : r.getAttribute('fill') === '#2c4a63' ? '#7fa6c4' : '#8d99a7'); r.setAttribute('stroke-width', hi[id] ? 3.2 : 1.4); }
      });
      Object.keys(SUB0).forEach(function (id) { K.txt(s, p + '-' + id + '-s', st.sub && st.sub[id] != null ? st.sub[id] : SUB0[id]); });
      (st.run || []).forEach(function (r) { var e = K.$(s, p + '-' + r[0]); if (e) e.setAttribute('stroke-dashoffset', String(-(r[1] || 1) * t * 60)); });
      for (var i = 0; i < 3; i++) {
        var pk = st.pk && st.pk[i], g = K.$(s, p + '-pk' + i);
        if (!pk || pk[1] < 0 || pk[1] > 1) { g.setAttribute('opacity', 0); continue; }
        K.move(s, p + '-pk' + i, along(pk[0], pk[1])); g.setAttribute('opacity', 1);
        K.txt(s, p + '-pk' + i + 't', pk[2] || '');
        K.$(s, p + '-pk' + i + 'r').setAttribute('fill', pk[3] || COL.pk);
      }
      K.ringAt(s, p, st.ring || null, st.ringR);
      K.markAt(s, p + '-ok', st.ok || null); K.markAt(s, p + '-ng', st.ng || null);
      K.tagAt(s, p, st.tag ? st.tag[0] : null, st.tag ? st.tag[1] : '', st.tag && st.tag[2]);
      if (st.after) st.after(s, t);
    };
  }
  function seq(t, list) { // [[切り替わる t, 値], …] の中から今の値
    var v = list[0][1]; list.forEach(function (x) { if (t >= x[0]) v = x[1]; }); return v;
  }
  var TAGPT = [10, 8];

  // ======================== ① LAN・ハブ・ルーター・IPアドレス ========================
  (function () {
    var p = 'c1';
    var N = [
      { id: 'a', x: 14, y: 176, w: 64, h: 40, label: '機械A', sub: '' },
      { id: 'b', x: 98, y: 176, w: 64, h: 40, label: '機械B', sub: '' },
      { id: 'c', x: 182, y: 176, w: 64, h: 40, label: '機械C', sub: '' },
      { id: 'hub', x: 30, y: 122, w: 200, h: 24, label: 'ハブ（線の口を増やす）', size: 9.5,
        extra: [46, 130, 214].map(function (x) { return '<rect x="' + (x - 5) + '" y="140" width="10" height="5" fill="#5c6e7b"/>'; }).join('') },
      { id: 'rt', x: 252, y: 112, w: 92, h: 44, label: 'ルーター', sub: '中と外の境目', ant: true },
      { id: 'net', x: 252, y: 26, w: 92, h: 46, label: 'インターネット', sub: '（外）', cloud: true }
    ];
    var L = [['ab', 'M78 196H182'], ['ha', 'M46 146V176'], ['hb', 'M130 146V176'], ['hc', 'M214 146V176'], ['hr', 'M230 134H252'], ['rn', 'M298 112V72']];
    var inner = '<rect id="c1-lan" x="6" y="110" width="244" height="142" rx="10" fill="none" stroke="#5c7d96" stroke-dasharray="4 4" opacity="0"/>' +
      '<text id="c1-lant" x="12" y="246" font-size="9" fill="#9fb3c1" opacity="0">建物の中（LAN）</text>' +
      L.map(function (l) { return link(p, l[0], l[1]); }).join('') + N.map(function (n) { return dev(p, n); }).join('') +
      // LAN ケーブルの中（8本）
      '<g id="c1-cab" opacity="0"><rect x="96" y="60" width="150" height="46" rx="8" fill="#0f2232" stroke="#4a9dd6"/>' +
      ['#f39c12', '#e67e22', '#3fae5a', '#2e86de', '#5dade2', '#58d68d', '#a04000', '#dc7633'].map(function (c, i) { return '<path d="M104 ' + (68 + i * 4) + 'H238" stroke="' + c + '" stroke-width="2"/>'; }).join('') +
      '<text x="171" y="56" text-anchor="middle" font-size="9" fill="#cfe0ee">LANケーブルの中：細い線が8本</text></g>';
    var SVG = frame(p, inner);
    var ALL = ['a', 'b', 'c', 'hub', 'rt', 'net', 'ab', 'ha', 'hb', 'hc', 'hr', 'rn', 'cab', 'lan', 'lant'];
    var SUB0 = { a: '', b: '', c: '', rt: '中と外の境目', net: '（外）' };
    var pose = poser(p, ALL, SUB0);
    var IP = { a: '192.168.1.10', b: '192.168.1.11', c: '192.168.1.12' };
    var LANP = ['a', 'b', 'c', 'hub', 'ha', 'hb', 'hc', 'lan', 'lant'];
    var WAN = LANP.concat(['rt', 'net', 'hr', 'rn']);
    var A2C = [[78, 196], [182, 196]], H_A2C = [[46, 176], [46, 134], [214, 134], [214, 176]];
    var OUT = [[46, 176], [46, 134], [298, 134], [298, 72], [298, 50]];
    A['comm-basic'] = {
      title: '通信の基本：LAN・ハブ・ルーター・IPアドレス', topic: 'comm', short: '① ハブ・ルーター・IPアドレス', thumb: 4,
      svg: SVG,
      scenes: [
        { title: '通信は「包み」のやりとり', dur: 4200, text: '機械どうしは、データを小さな包みに分けて送り合う。包みには「どこへ」「どこから」が書いてある。',
          update: function (s, t) { pose(s, { on: ['a', 'c', 'ab'], pk: [[A2C, S(t, 0.1, 0.7), 'データ']], hi: t > 0.7 ? ['c'] : [], tag: [TAGPT, t < 0.5 ? '包みに宛先を書いて送る' : '届いた'] }, t); } },
        { title: 'LANケーブルでつなぐ', dur: 4000, text: 'LANケーブルの中には細い線が8本ある。1本でも切れると通信が不安定になる（LAN試験器で確かめる）。',
          update: function (s, t) { pose(s, { on: ['a', 'c', 'ab', 'cab'], run: [['ab', 1]], ring: [130, 196], tag: [TAGPT, '1本切れると不安定'] }, t); } },
        { title: 'IPアドレス＝機械の住所', dur: 4600, text: 'それぞれの機械には住所（IPアドレス）がある。同じ建物の中で重ならないように決める（数字は例）。',
          update: function (s, t) { pose(s, { on: ['a', 'c', 'ab'], sub: { a: t > 0.15 ? IP.a : '', c: t > 0.35 ? IP.c : '' }, hi: t > 0.15 ? ['a', 'c'] : [], pk: [[A2C, S(t, 0.5, 0.95), '→ .12']], tag: [TAGPT, '住所が重なると届かない', t > 0.75] }, t); } },
        { title: 'ハブ：線の口を増やす', dur: 4800, text: '3台以上をつなぐときはハブを使う。ハブは包みの宛先を見て、その機械の口へ送る。',
          update: function (s, t) { pose(s, { on: LANP, sub: IP, hi: t < 0.3 ? ['hub'] : t > 0.8 ? ['c'] : [], pk: [[H_A2C, S(t, 0.25, 0.85), 'A→C']], tag: [TAGPT, 'ハブは中の分かれ道'] }, t); } },
        { title: 'ルーター：中と外の境目', dur: 4800, text: 'ルーターは、建物の中（LAN）と外（インターネット）の境目にいる門番。外へ行く包みだけを外へ出す。',
          update: function (s, t) { pose(s, { on: WAN, sub: IP, hi: t > 0.3 && t < 0.7 ? ['rt'] : [], pk: [[OUT, S(t, 0.1, 0.9), '外へ']], tag: [TAGPT, '外へ出る口はルーター'] }, t); } },
        { title: '外から見える住所は1つ', dur: 5200, text: '外からは、ルーターの住所しか見えない。中の機械の住所は外へは出ない。外の住所は回線の会社から借りる（数字は例）。',
          update: function (s, t) {
            var k = S(t, 0.1, 0.9);
            pose(s, { on: WAN, sub: { a: IP.a, b: IP.b, c: IP.c, rt: t > 0.45 ? '外 203.0.113.5' : '中と外の境目' }, hi: t > 0.45 ? ['rt'] : ['a'],
              pk: [[OUT, k, k < 0.55 ? 'from .10' : 'from 203…']], tag: [TAGPT, t < 0.45 ? '中の住所：192.168.1.10' : '外へはルーターの住所で出る'] }, t);
          } },
        { title: '外から勝手に入れない', dur: 5400, text: '外から来た包みは、ルーターが許した物だけ通す。何でも通すと、外から機械を操作される危険がある。',
          update: function (s, t) {
            var bad = S(t, 0.05, 0.35), ok = S(t, 0.55, 0.95);
            pose(s, { on: WAN, sub: IP, hi: ['rt'], pk: [[[[298, 40], [298, 108]], t < 0.45 ? bad : -1, '?', '#ef7a6a'], [[[298, 50], [298, 134], [46, 134], [46, 176]], t > 0.5 ? ok : -1, '返事']],
              ng: t > 0.3 && t < 0.5 ? [326, 98] : null, ok: t > 0.92 ? [46, 166] : null, tag: [TAGPT, t < 0.5 ? '知らない包みは止める' : '頼んだ返事だけ通す', t < 0.5] }, t);
          } },
        { title: '切れたときは順に確かめる', dur: 6000, text: 'つながらないときは、近い所から順に見る。①機械のランプ ②ケーブル ③ハブ ④ルーター ⑤外の回線（順は例。機器の説明書で）。',
          update: function (s, t) {
            var i = Math.min(4, Math.floor(t * 5));
            var R = [[[46, 196], '① 機械のランプ'], [[46, 160], '② ケーブル'], [[130, 134], '③ ハブ'], [[298, 134], '④ ルーター'], [[298, 50], '⑤ 外の回線']];
            pose(s, { on: WAN, sub: IP, ring: R[i][0], ringR: i === 2 ? 26 : 20, tag: [TAGPT, R[i][1]] }, t);
          } }
      ]
    };
  })();

  // ======================== ② SIM とモバイル通信 ========================
  (function () {
    var p = 'c2';
    var bars = [0, 1, 2, 3].map(function (i) { return '<rect id="c2-b' + (i + 1) + '" x="' + (88 + i * 6) + '" y="' + (196 - (i + 1) * 4) + '" width="4" height="' + ((i + 1) * 4) + '" fill="#2f9e44"/>'; }).join('');
    var N = [
      { id: 'rt', x: 20, y: 150, w: 100, h: 52, label: 'SIM ルーター', sub: '', ant: true,
        extra: '<rect x="28" y="182" width="56" height="16" rx="3" fill="#d5dbe0" stroke="#8d99a7"/><text x="70" y="194" text-anchor="middle" font-size="8" fill="#5c6e7b">SIMの口</text>' +
          '<circle id="c2-lamp" cx="110" cy="160" r="3.6" fill="#4be08a"/>' + bars },
      { id: 'tw', x: 150, y: 120, w: 52, h: 20, label: '基地局', size: 9.5,
        extra: '<path d="M164 118 L176 62 L188 118 M168 100H184 M171 86H181" stroke="#cfd8df" stroke-width="2.2" fill="none"/><circle cx="176" cy="58" r="3.4" fill="#e6c063"/>' },
      { id: 'mn', x: 214, y: 134, w: 96, h: 40, label: '携帯会社の網', cloud: true },
      { id: 'net', x: 254, y: 30, w: 98, h: 40, label: 'インターネット', cloud: true },
      { id: 'mon', x: 226, y: 206, w: 128, h: 34, label: '会社の監視の画面', sub: '（例）' },
      { id: 'onu', x: 20, y: 72, w: 92, h: 34, label: '光の箱（ONU）', sub: '光回線の出入口' },
      { id: 'box', x: 12, y: 120, w: 116, h: 92, label: '', fill: '#6b7785' }
    ];
    var SVG = frame(p,
      link(p, 'radio', 'M108 134 Q140 84 172 66', 'radio') + link(p, 'tm', 'M186 104 L238 134') + link(p, 'mi', 'M290 134 L304 70') +
      link(p, 'cl', 'M262 174 V206', 'closed') + '<text id="c2-clt" x="268" y="194" font-size="9" font-weight="700" fill="#7fd3ff" opacity="0">閉域網</text>' +
      link(p, 'fb', 'M0 89 H20', 'fiber') + link(p, 'fr', 'M66 106 V136', 'fiber') +
      '<g id="c2-fx" opacity="0"><path d="M60 114l12 12M72 114l-12 12" stroke="#ef7a6a" stroke-width="3"/><text x="78" y="124" font-size="9" font-weight="700" fill="#ef7a6a" text-anchor="start">未開通</text></g>' +
      N.map(function (n) { return n.id === 'box' ? '' : dev(p, n); }).join('') +
      '<g id="c2-sim"><rect x="30" y="184" width="22" height="12" rx="2" fill="#e8c27a" stroke="#7a4f17"/><rect x="34" y="187" width="8" height="6" fill="#c98a3a"/></g>' +
      [0, 1, 2].map(function (i) { return '<path id="c2-w' + i + '" d="M' + (114 + i * 7) + ' ' + (130 - i * 6) + ' q8 -8 2 -16" fill="none" stroke="#e6c063" stroke-width="2" opacity="0"/>'; }).join('') +
      // 金属の盤（扉）と外のアンテナ
      '<g id="c2-box" opacity="0"><rect x="12" y="120" width="116" height="92" rx="4" fill="#6b7785" fill-opacity=".9" stroke="#3b4b5c" stroke-width="2"/><text x="70" y="168" text-anchor="middle" font-size="10" font-weight="700" fill="#eef2f4">金属の盤の中</text></g>' +
      '<g id="c2-ext" opacity="0"><path d="M120 176 H134 V110" stroke="#24272c" stroke-width="3" fill="none"/><path d="M134 110 v-22" stroke="#cfd8df" stroke-width="3.4" stroke-linecap="round"/><text x="16" y="112" font-size="9" font-weight="700" fill="#eef2f4">外付けアンテナ →</text></g>');
    var ALL = ['rt', 'tw', 'mn', 'net', 'mon', 'onu', 'radio', 'tm', 'mi', 'cl', 'clt', 'fb', 'fr', 'fx', 'box', 'ext', 'sim'];
    var SUB0 = { rt: '', mon: '（例）', onu: '光回線の出入口' };
    var base = poser(p, ALL, SUB0);
    function pose(s, st, t) {
      var after = st.after;
      st.after = function (svg, tt) {
        var n = st.bars == null ? 4 : st.bars;
        for (var i = 1; i <= 4; i++) K.$(svg, 'c2-b' + i).setAttribute('fill', i <= n ? '#2f9e44' : '#b9c2ca');
        K.$(svg, 'c2-lamp').setAttribute('fill', st.lamp === false ? '#5a616b' : n > 0 ? '#4be08a' : '#f39c12');
        K.move(svg, 'c2-sim', [0, (st.simOut || 0) * 36]);
        for (i = 0; i < 3; i++) K.show(svg, 'c2-w' + i, n > 0 && st.waves ? 0.35 + 0.65 * ((Math.sin(tt * 18 - i * 1.4) + 1) / 2) : 0);
        if (after) after(svg, tt);
      };
      st.on = (st.on || []).concat(['sim']);
      base(s, st, t);
    }
    var R2T = [[108, 134], [140, 96], [172, 66]], T2M = [[172, 66], [186, 104], [238, 134], [262, 154]];
    var MOB = ['rt', 'tw', 'radio'];
    var FULL = MOB.concat(['mn', 'net', 'tm', 'mi']);
    A['comm-mobile'] = {
      title: '通信の基本：SIM とモバイル通信', topic: 'comm', short: '② SIM とモバイル通信', thumb: 4,
      svg: SVG,
      scenes: [
        { title: '携帯電話と同じ電波', dur: 4400, text: 'SIM ルーターは、スマホと同じように、近くの基地局と電波でつながる。電線を引かなくても外とつながる。',
          update: function (s, t) { pose(s, { on: MOB, waves: true, pk: [[R2T, S(t, 0.15, 0.8), '電波']], hi: t > 0.8 ? ['tw'] : ['rt'], tag: [TAGPT, 'スマホと同じしくみ'] }, t); } },
        { title: 'SIM＝使ってよいという札', dur: 5000, text: 'SIM は「この回線を使ってよい」という契約の札。抜くと、電波があってもつながらない。',
          update: function (s, t) { var out = S(t, 0.45, 0.7); pose(s, { on: MOB, waves: true, simOut: out, bars: out > 0.5 ? 0 : 4, ring: [41, 190], tag: [TAGPT, out > 0.5 ? 'SIM がないとつながらない' : 'SIM は契約の札', out > 0.5] }, t); } },
        { title: '基地局 → 携帯会社の網 → インターネット', dur: 5200, text: '包みは基地局から携帯会社の網を通り、インターネットへ出ていく。',
          update: function (s, t) { pose(s, { on: FULL, waves: true, pk: [[R2T.concat(T2M.slice(1)).concat([[304, 70], [304, 50]]), S(t, 0.05, 0.92), '包み']], tag: [TAGPT, '携帯会社の網を通って外へ'] }, t); } },
        { title: '電波の強さとアンテナ', dur: 6400, text: '金属の盤の中では電波が弱くなる。弱いときは、外付けのアンテナを盤の外に出すことがある（機器による）。',
          update: function (s, t) {
            var shut = t > 0.2, ext = t > 0.58;
            pose(s, { on: FULL.concat(shut ? ['box'] : []).concat(ext ? ['ext'] : []), waves: true, bars: !shut ? 4 : ext ? 4 : 1,
              ring: !shut ? [100, 188] : !ext ? [70, 166] : [134, 92], tag: [TAGPT, !shut ? '電波 4本' : !ext ? '盤を閉めると 1本に' : '外のアンテナで戻る', shut && !ext] }, t);
          } },
        { title: '閉域網：インターネットを通らない道', dur: 5400, text: '監視や制御の通信は、携帯会社の網から、インターネットに出ずに会社へ直接届く「専用の道（閉域網）」を使うことがある。',
          update: function (s, t) { pose(s, { on: MOB.concat(['mn', 'tm', 'cl', 'clt', 'mon']), dim: ['net', 'mi'], waves: true, hi: t > 0.8 ? ['mon'] : [], pk: [[R2T.concat(T2M.slice(1)).concat([[262, 206], [262, 222]]), S(t, 0.05, 0.9), '包み']], tag: [TAGPT, '外の人が入りにくい道'] }, t); } },
        { title: '光回線との違い', dur: 5400, text: '光回線は線で届き、光の箱（ONU）から中へつなぐ。光が開通するまでの間、SIM ルーターで仮につなぐことがある。PCS に SIM の通信モジュールを差して、直接つなぐ形もある（③で見る。この現場の形は要確認）。',
          update: function (s, t) { pose(s, { on: FULL.concat(['onu', 'fb', 'fr', 'fx']), waves: true, hi: t < 0.5 ? ['onu'] : ['rt'], tag: [TAGPT, t < 0.5 ? '光回線：まだ開通していない' : '開通までは SIM で（要確認）', t > 0.5] }, t); } },
        { title: 'つながらないときに見る所', dur: 6400, text: '①電源のランプ ②電波の本数 ③SIM がしっかり入っているか ④契約が止まっていないか（④は担当に確かめる）。順は例。',
          update: function (s, t) {
            var i = Math.min(3, Math.floor(t * 4));
            var R = [[[110, 160], '① 電源のランプ', 12], [[100, 188], '② 電波の本数', 16], [[41, 190], '③ SIM の差し込み', 16], [[70, 176], '④ 契約（担当に）', 56]];
            pose(s, { on: FULL, waves: true, ring: R[i][0], ringR: R[i][2], tag: [TAGPT, R[i][1]] }, t);
          } }
      ]
    };
  })();

  // ======================== ③ 現場の全体図（低圧の系統用蓄電所の例） ========================
  // 系統用の蓄電所でよくある形の例。機器の名前は役目で書く（メーカー・型番は書かない）。
  (function () {
    var p = 'c3';
    var TAG3 = [10, 230];
    var N = [
      { id: 'mc', x: 6, y: 8, w: 112, h: 34, label: 'PCSメーカーのクラウド', sub: 'アプリで見る', cloud: true, size: 9 },
      { id: 'ag', x: 140, y: 8, w: 110, h: 34, label: 'アグリゲーターの', sub: 'システム', cloud: true, size: 9.5 },
      { id: 'mk', x: 262, y: 8, w: 94, h: 34, label: '市場・広域機関', sub: 'など', cloud: true, size: 9.5 },
      { id: 'pcs', x: 14, y: 112, w: 62, h: 36, label: 'PCS', sub: '直流⇔交流',
        extra: '<g id="c3-stick"><rect x="50" y="98" width="9" height="15" rx="1" fill="#2f7d4a" stroke="#14532d"/><path d="M52 101v9M55 101v9" stroke="#e8c27a" stroke-width="1"/></g>' },
      { id: 'gw', x: 94, y: 112, w: 86, h: 36, label: 'アグリの箱', sub: '（GW）現場に置く', size: 9.5 },
      { id: 'hub', x: 196, y: 116, w: 76, h: 28, label: 'ハブ', size: 10 },
      { id: 'vpn', x: 284, y: 112, w: 70, h: 36, label: 'VPN', sub: 'ルーター', ant: false },
      { id: 'bat', x: 14, y: 170, w: 62, h: 40, label: '蓄電池', sub: '',
        extra: '<rect x="22" y="200" width="46" height="6" rx="2" fill="#2b2f36"/><rect id="c3-bf" x="23" y="201" width="22" height="4" rx="1.5" fill="#4be08a"/>' },
      { id: 'mtr', x: 94, y: 170, w: 76, h: 40, label: '計測メーター', sub: '電力・電圧', size: 9.5 },
      { id: 'cv', x: 182, y: 170, w: 80, h: 40, label: '変換器', sub: '485 → LAN' },
      { id: 'pc', x: 272, y: 170, w: 82, h: 40, label: 'パルス', sub: 'カウンター', size: 9.5 }
    ];
    var Ls = [['bp', 'M45 170V148', 'power'], ['pg', 'M76 130H94', 'cmd'], ['gh', 'M180 130H196'], ['hv', 'M272 130H284'],
      ['mcv', 'M170 190H182', 'serial'], ['ch', 'M222 170V144'], ['ph', 'M313 170V158H262V144'],
      ['va', 'M319 112V62H226V42', 'closed'], ['am', 'M250 25H262'], ['rad', 'M54 98 Q46 70 62 42', 'radio'],
      ['wm', 'M313 220V210', 'serial']];
    function lk(l) {
      if (l[2] === 'power') return '<path id="c3-' + l[0] + '" d="' + l[1] + '" stroke="#9fb3c1" stroke-width="5" fill="none"/>';
      if (l[2] === 'cmd') return '<path id="c3-' + l[0] + '" d="' + l[1] + '" stroke="#ff8a5c" stroke-width="3" fill="none"/>';
      return link(p, l[0], l[1], l[2]);
    }
    var SVG = frame(p,
      '<rect id="c3-site" x="4" y="54" width="352" height="166" rx="10" fill="#1c3b52" stroke="#5c7d96" stroke-dasharray="4 4"/><text id="c3-sitet" x="12" y="68" font-size="9.5" font-weight="700" fill="#9fb3c1">現場（例）</text>' +
      '<text id="c3-vpnt" x="234" y="58" font-size="8.5" font-weight="700" fill="#7fd3ff" opacity="0">VPN：鍵つきの専用の道</text>' +
      '<text id="c3-simt" x="64" y="76" font-size="8.5" font-weight="700" fill="#e6c063" opacity="0">SIM の電波</text>' +
      Ls.map(lk).join('') + N.map(function (n) { return dev(p, n); }).join('') +
      '<g id="c3-q" opacity="0"><circle cx="70" cy="100" r="8" fill="#ef7a6a"/><text x="70" y="104" text-anchor="middle" font-size="11" font-weight="700" fill="#fff">?</text></g>' +
      '<g id="c3-thief" opacity="0"><circle cx="150" cy="78" r="9" fill="#5a2a2a" stroke="#ef7a6a" stroke-width="2"/><text x="150" y="82" text-anchor="middle" font-size="11" font-weight="700" fill="#ef7a6a">!</text></g>');
    var ALL = ['site', 'sitet', 'vpnt', 'simt', 'mc', 'ag', 'mk', 'pcs', 'gw', 'hub', 'vpn', 'bat', 'mtr', 'cv', 'pc', 'stick', 'q', 'thief'].concat(Ls.map(function (l) { return l[0]; }));
    var SUB0 = { mc: 'アプリで見る', ag: 'システム', mk: 'など', pcs: '直流⇔交流', gw: '（GW）現場に置く', vpn: 'ルーター', bat: '', mtr: '電力・電圧', cv: '485 → LAN', pc: 'カウンター' };
    var base = poser(p, ALL, SUB0);
    function pose(s, st, t) {
      var after = st.after;
      st.after = function (svg, tt) { K.$(svg, 'c3-bf').setAttribute('width', String(Math.round(44 * (st.soc == null ? 0.5 : st.soc)))); if (after) after(svg, tt); };
      st.on = ['site', 'sitet'].concat(st.on || []);
      if (st.tag && !st.tag[0]) st.tag[0] = TAG3;
      base(s, st, t);
    }
    function T(text, warn) { return [TAG3, text, warn]; }
    var POW = ['bat', 'pcs', 'bp', 'stick'];
    var MEAS = POW.concat(['mtr', 'cv', 'pc', 'mcv', 'wm']);
    var LAN = MEAS.concat(['hub', 'ch', 'ph', 'gw', 'gh']);
    var OUT = LAN.concat(['vpn', 'hv', 'va', 'ag', 'vpnt']);
    var AGG = OUT.concat(['mk', 'am', 'pg']);
    var ALLV = AGG.concat(['mc', 'rad', 'simt']);
    var M2H = [[132, 190], [222, 190], [222, 130]], P2H = [[313, 210], [313, 158], [262, 158], [262, 144]];
    var H2A = [[222, 130], [319, 130], [319, 62], [226, 62], [226, 30]];
    var CMD = [[200, 30], [226, 42], [226, 62], [319, 62], [319, 130], [234, 130], [137, 130], [45, 130], [45, 186]];
    A['comm-site'] = {
      title: '現場の全体図：低圧の系統用蓄電所の例', topic: 'comm', short: '③ 現場の全体図（系統用の例）', thumb: 6,
      svg: SVG,
      scenes: [
        { title: '電気の通り道', dur: 4400, text: '蓄電池の直流を、PCS（パワコン）が交流に変えて電力会社の線へ送る。充電のときは逆向き。ここから先は、それを動かすための「通信」の話。',
          update: function (s, t) { pose(s, { on: POW, hi: t < 0.5 ? ['bat'] : ['pcs'], run: [['bp', 1]], soc: 0.5, tag: T('電気：蓄電池 ⇔ PCS ⇔ 電力会社の線') }, t); } },
        { title: '測る機械', dur: 5000, text: '計測メーターが受電点の電力・電圧などを測る。電力会社の電力量計からはパルス（数の信号）が出て、パルスカウンターが数える。',
          update: function (s, t) { pose(s, { on: MEAS, hi: t < 0.5 ? ['mtr'] : ['pc'], run: [['wm', -1]], tag: T(t < 0.5 ? '計測メーター：電力・電圧など' : '電力量計のパルスを数える') }, t); } },
        { title: '変換器＝言葉の通訳', dur: 5000, text: '計測メーターは RS-485 という細い線の言葉で話す。変換器が LAN の言葉に通訳する（Modbus の RTU → TCP）。',
          update: function (s, t) { pose(s, { on: MEAS.concat(['hub', 'ch']), hi: ['cv'], run: [['mcv', 1]], pk: [[M2H, S(t, 0.1, 0.9), t < 0.5 ? '485' : 'LAN', COL.data]], tag: T('細い線の言葉 → LAN の言葉') }, t); } },
        { title: 'ハブに集まる', dur: 5000, text: '変換器・パルスカウンター・アグリゲーターの箱が、ハブ（線の口を増やす分かれ道）でつながる。',
          update: function (s, t) { pose(s, { on: LAN, hi: ['hub'], pk: [[M2H, S(t, 0.05, 0.6), 'データ', COL.data], [P2H, S(t, 0.3, 0.85), 'パルス', COL.data]], tag: T('中の分かれ道＝ハブ') }, t); } },
        { title: 'VPN ルーターで外へ', dur: 5400, text: 'VPN ルーターは、インターネットの中に「鍵つきの専用の道（VPN）」を作り、アグリゲーターのシステムとだけつなぐ。',
          update: function (s, t) { pose(s, { on: OUT, hi: t < 0.5 ? ['vpn'] : ['ag'], run: [['va', 1]], pk: [[H2A, S(t, 0.1, 0.9), 'データ', COL.data]], tag: T('鍵つきの専用の道＝VPN') }, t); } },
        { title: 'アグリゲーターと市場', dur: 5600, text: 'アグリゲーターは、たくさんの蓄電池をまとめて、市場に入札したり、計画を出したりする。いつ充電・放電するかを決めて、指令を出す。',
          update: function (s, t) { pose(s, { on: AGG, hi: ['ag', 'mk'], run: [['am', 1]], pk: [[[[200, 42], [200, 49], [309, 49], [309, 42]], S(t, 0.1, 0.5), '入札'], [[[309, 42], [309, 49], [200, 49], [200, 42]], S(t, 0.55, 0.95), '結果']], tag: T('入札・計画・実績のやりとり') }, t); } },
        { title: '指令が蓄電池を動かす', dur: 6400, text: '指令は VPN を通ってハブへ、アグリゲーターの箱から PCS へ届き、蓄電池が充電・放電する。PCS は「外の指令に従う設定」にしておく。',
          update: function (s, t) { var k = S(t, 0.05, 0.8); pose(s, { on: AGG, hi: t > 0.8 ? ['bat'] : k > 0.55 ? ['gw', 'pcs'] : ['ag'], pk: [[CMD, k, '指令', COL.cmd]], soc: t > 0.8 ? 0.5 + 0.4 * S(t, 0.8, 1) : 0.5, sub: { bat: t > 0.8 ? '充電中（例）' : '' }, tag: T('指令＝電池を動かす') }, t); } },
        { title: 'PCS に差していた部品', dur: 6000, text: 'PCS の資料では、SIM を入れる通信モジュールを PCS に差して使うことがある。PCS メーカーのクラウドとつながり、アプリで状態を見たり設定したりする。差していた基板の棒がこれかは要確認。',
          update: function (s, t) { pose(s, { on: ALLV, dim: [], hi: t < 0.5 ? ['pcs'] : ['mc'], ring: [54, 106], ringR: 14, q: true, pk: [[[[54, 98], [50, 70], [62, 42]], t > 0.4 ? S(t, 0.45, 0.9) : -1, 'SIM']], tag: T('通信モジュール？（要確認）', true) }, t); K.show(s, 'c3-q', 1); } },
        { title: '道は2つある', dur: 6400, text: '①アグリゲーターの道（VPN）は電池を「動かす」。②PCS メーカーの道（SIM）は「見る・設定する」。道を分けると、片方が狙われても、もう片方へ入りにくい。自分たちの遠隔監視がどちらの道かは要確認。',
          update: function (s, t) { var a = t < 0.5; pose(s, { on: ALLV.concat(t > 0.7 ? [] : []), hi: a ? ['vpn', 'ag'] : ['mc'], run: a ? [['va', 1]] : [['rad', 1]], pk: [[CMD, a ? S(t, 0.05, 0.45) : -1, '①指令', COL.cmd], [[[54, 98], [50, 70], [62, 42]], a ? -1 : S(t, 0.55, 0.9), '②見る', COL.data]], tag: T(a ? '① 動かす道（VPN）' : '② 見る道（SIM）。監視はどちら？要確認', !a) }, t); } },
        { title: '点検で線を抜くとき', dur: 5600, text: 'ハブ・VPN ルーター・アグリゲーターの箱・PCS の通信の線を抜くと、指令もデータも止まる。抜く前に、アグリゲーターや監視の担当への連絡が要るかを確かめる（要確認）。',
          update: function (s, t) { var off = t > 0.35; pose(s, { on: off ? ALLV.filter(function (x) { return x !== 'gh' && x !== 'hv'; }) : ALLV, ng: off ? [234, 120] : null, ring: [234, 130], sub: off ? { ag: '届かない', gw: '指令が来ない' } : {}, tag: T(off ? '指令もデータも止まる' : '抜く前に連絡が要るか', true) }, t); } }
      ]
    };
  })();
})();
