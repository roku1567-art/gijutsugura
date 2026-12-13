// まとめ集の読み込み：本人が書いたまとめ集（Markdown の文章）を、技術蔵の項目に変える。
// 読み込んだ中身は、この端末の中だけに入る（GitHubや公開先には出ない）。
//
// 読める形
//  ・「## 日常 → 通信 → 項目名」… 1つの項目。中の「**要点**」「**安全の注意**」「**手順**」「**大事な数値**」
//    「**確かめるところ**」「**過去事例**」「**元資料**」「**メモ**」「**道具の一覧**」などの見出しで区切る
//  ・「**日常 → PCS → 項目名**」のあとに「- 大事な数値に足す：」「- メモに足す：」… 今ある項目に足す
//  ・「# 第3部」など大きな見出しが来たら、項目の外とみなして読まない
//  ・「（該当なし）」「まだなし」「（資料に手順はない）」のような空の印は飛ばす
(function () {
  var FIELD = {
    daily: { 'パネル類': 'pv', '太陽光': 'pv', 'パネル': 'pv', 'PCS': 'pcs', 'パワコン': 'pcs', '蓄電池': 'battery', '分電盤': 'board', '通信': 'comm', '試験方法': 'test' },
    general: { 'キュービクル': 'cubicle', '開閉器': 'switchgear', '保護継電器': 'relay', '高圧の試験': 'hv-test', '試験方法': 'hv-test' }
  };
  var SHELF = { '日常': 'daily', '一般': 'general' };
  // 見出しの言葉 → 項目の欄
  var SECTION = [
    [/^要点/, 'summary'], [/^安全/, 'safety'], [/^道具|^身を守る/, 'toolList'], [/^手順/, 'steps'], [/^確かめる/, 'checks'],
    [/^大事な数値/, 'values'], [/^過去事例/, 'cases'], [/^元資料/, 'sources'], [/^メモ/, 'memo'], [/^AI/, 'ai']
  ];
  // 道具の名前 → 道具置き場の道具
  var TOOL = [
    [/絶縁抵抗計|メガ/, 'megger'], [/テスター|回路計/, 'tester'], [/検電器/, 'detector'], [/クランプ/, 'clamp'],
    [/接地抵抗計/, 'earth'], [/サーモ|温度/, 'thermo'], [/漏電.*試験器|漏電ブレーカーの試験器/, 'elb'], [/検相器/, 'phase'],
    [/パソコン|スマホ/, 'app'], [/トルクレンチ/, 'torque'], [/LAN/, 'lan'], [/手袋|長靴|安全靴|ヘルメット|めがね|札|鍵/, 'ppe']
  ];

  function isEmptyMark(t) {
    t = t.trim();
    return !t || /^[（(].*[)）]$/.test(t) || /^まだなし/.test(t) || /^なし$/.test(t);
  }
  function stripMd(t) { return t.replace(/\*\*/g, '').replace(/`/g, '').trim(); }
  function cells(line) {
    return line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(function (c) { return stripMd(c); });
  }
  function isRule(line) { return /^\|?\s*:?-{3,}/.test(line.trim()); }
  // 名前から変わらない id を作る（同じ名前なら何度読み込んでも同じ id）
  function idFor(name) {
    var h = 2166136261;
    for (var i = 0; i < name.length; i++) { h ^= name.charCodeAt(i); h = Math.imul(h, 16777619); }
    return 'n' + (h >>> 0).toString(36);
  }
  // 見出しの後ろのかっこ書き：（資料にあった分）は消す。（社内の傾向）は消して「社内の記録」の印にする
  var INTERNAL_MARK = /[（(]社内の傾向[)）]$/;
  function cleanName(n) { return stripMd(n).replace(/[（(]資料にあった分[)）]$/, '').replace(INTERNAL_MARK, '').trim(); }
  // 「大事な数値」の種類。決まった言葉にそろえ、かっこ書きは kindNote に残す
  var KINDS = window.GK_KINDS;
  function normalizeKind(t) {
    t = stripMd(t || '');
    var note = (t.match(/[（(]([^）)]*)[)）]/) || ['', ''])[1];
    var base = t.replace(/[（(][^）)]*[)）]/g, '').trim();
    if (/社内の?記録/.test(base)) base = '社内の記録';
    else if (/社内ルール|保安規程/.test(base)) base = '社内ルール';
    else if (/電力会社|広域|約款/.test(base)) base = '電力会社・広域機関の決まり';
    else if (/国の解釈|解釈|経済産業省/.test(base)) base = '国の解釈';
    else if (/法令|省令|法律/.test(base)) base = '法令';
    else if (/メーカー/.test(base)) base = 'メーカー';
    return KINDS.indexOf(base) >= 0 ? { kind: base, note: note } : { kind: t, note: '' };
  }
  // よく起きる度合い：「よく起きる度合い：多い」の行、または数値の表の同じ名前の行で決める
  var FREQ = { '多い': 'high', 'ふつう': 'mid', '普通': 'mid', '少ない': 'low' };
  function scenesOf(t) {
    var out = [];
    [['build', /竣工|使用前|施工検査/], ['annual', /年次/], ['daily', /日常|月次|巡視|見回り/], ['trouble', /トラブル|異常|臨時/]].forEach(function (m) { if (m[1].test(t)) out.push(m[0]); });
    return out;
  }
  function freqOf(t) { var m = String(t || '').match(/多い|ふつう|普通|少ない/); return m ? FREQ[m[0]] : ''; }
  function splitPath(t) {
    var parts = stripMd(t).split(/\s*(?:→|->|＞|>)\s*/);
    if (parts.length < 3) return null;
    var raw = stripMd(parts.slice(2).join(' → '));
    return { shelf: parts[0], field: parts[1], name: cleanName(raw), internal: INTERNAL_MARK.test(raw) };
  }
  function sectionKey(label) {
    label = stripMd(label).replace(/[:：]$/, '');
    for (var i = 0; i < SECTION.length; i++) if (SECTION[i][0].test(label)) return SECTION[i][1];
    return null;
  }
  function blank() { return { safety: [], toolList: [], checks: [], summary: [], steps: [], values: [], cases: [], sources: [], memo: [], ai: [] }; }

  // ---- 文章を読む（まだデータは変えない） ----
  function parse(text) {
    var lines = text.replace(/\r\n?/g, '\n').split('\n');
    var date = (text.match(/(\d{4})-(\d{2})-(\d{2})\s*作成/) || [])[0];
    var out = { entries: [], skipped: [], date: date ? date.slice(0, 10) : null };
    var cur = null, sec = null, scene = '', table = null, addMode = false;

    function flushTable() {
      if (!table || !cur) { table = null; return; }
      var head = table.head.join('|');
      table.rows.forEach(function (r) {
        if (cur.parts && sec === 'toolList' || /道具/.test(table.head[0] || '')) {
          var basisCol = table.head.indexOf('出どころ');
          var useCol = table.head.indexOf('何に使うか');
          cur.parts.toolList.push({ name: r[0], use: useCol >= 0 ? r[useCol] : '', scene: scene, basis: basisCol >= 0 ? (r[basisCol] || '').replace(/[（(].*$/, '') : '' });
        } else if (/値/.test(head)) {
          var ki = table.head.indexOf('種類'), si = table.head.indexOf('出どころ'), vi = table.head.indexOf('値');
          var src = si >= 0 ? r[si] : '';
          if (/よく起きる度合い/.test(r[0])) { cur.freq = freqOf(vi >= 0 ? r[vi] : r[1]); return; }
          var nk = normalizeKind(ki >= 0 ? r[ki] : '');
          if (nk.kind === '社内の記録') cur.internal = true;
          cur.parts.values.push({ name: r[0], value: vi >= 0 ? r[vi] : r[1], unit: '', kind: nk.kind, kindNote: nk.note, article: (src.match(/第\d+条(?:の\d+)?/) || [''])[0], source: src, checkedOn: null });
        } else {
          (cur.parts[sec || 'memo'] || cur.parts.memo).push(r.join(' ／ '));
        }
      });
      table = null;
    }
    function start(path, mode) {
      flushTable();
      cur = { path: path, mode: mode, parts: blank(), internal: !!path.internal, freq: '', scenes: null, nodes: [], nodeUnknown: [] };
      out.entries.push(cur);
      sec = null; scene = ''; addMode = mode === 'add';
    }

    lines.forEach(function (raw) {
      var line = raw.replace(/\s+$/, '');
      var t = line.trim();
      // 表
      if (/^\|/.test(t)) {
        if (!cur) return;
        if (!table) { table = { head: cells(t), rows: [] }; return; }
        if (isRule(t)) return;
        table.rows.push(cells(t));
        return;
      } else if (table) flushTable();

      if (/^#\s/.test(t)) { cur = null; sec = null; return; } // 大きな見出し（第1部など）
      var h2 = t.match(/^#{2,3}\s+(.+)$/);
      if (h2) {
        var p = splitPath(h2[1]);
        if (p) start(p, 'item'); else { if (/→/.test(h2[1])) out.skipped.push(stripMd(h2[1])); cur = null; }
        return;
      }
      // 「**日常 → PCS → 項目**」：今ある項目に足す
      var bold = t.match(/^\*\*(.+?)\*\*$/);
      if (bold && /→/.test(bold[1])) {
        var p2 = splitPath(bold[1]);
        if (p2) start(p2, 'add'); else out.skipped.push(stripMd(bold[1]));
        return;
      }
      if (!cur) return;
      var fq = t.replace(/\*\*/g, '').replace(/^[-*・]\s*/, '').match(/^よく起きる度合い[：:]\s*(.+)$/);
      if (fq) { cur.freq = freqOf(fq[1]); return; }
      // 場面：「場面：年次・トラブル」（竣工・年次・日常・トラブル）
      var sc = t.replace(/\*\*/g, '').replace(/^[-*・]\s*/, '').match(/^場面[：:]\s*(.+)$/);
      if (sc) { cur.scenes = scenesOf(sc[1]); return; }
      // 設備：「設備：PCS › 直流側、蓄電池」→ 設備の枝。見つからない言葉はメモに残す（推測で付けない）
      var nd = t.replace(/\*\*/g, '').replace(/^[-*・]\s*/, '').match(/^設備(?:の枝)?[：:]\s*(.+)$/);
      if (nd && window.GK_TREE) {
        var mt = window.GK_TREE.match(stripMd(nd[1]));
        mt.ids.forEach(function (id) { if (cur.nodes.indexOf(id) < 0) cur.nodes.push(id); });
        mt.unknown.forEach(function (w) { cur.nodeUnknown.push(w); });
        return;
      }
      // 区切りの見出し「**要点**」「**① 施工検査（使い始める前）**」
      if (bold) {
        var k = sectionKey(bold[1]);
        if (k) { sec = k; if (k === 'toolList' && /身を守る/.test(bold[1])) scene = '身を守る'; return; }
        var sc = bold[1].match(/[①②③④⑤]\s*([^（(]+)/);
        if (sc) { sec = 'toolList'; scene = sc[1].trim(); return; }
        return;
      }
      var li = t.match(/^(?:[-*・]|\d+[.)．])\s+(.+)$/);
      var sub = /^\s{2,}[-*]/.test(line);
      if (li) {
        var body = stripMd(li[1]);
        if (addMode && !sub) {
          // 「大事な数値に足す：」「確かめるところ（新しく区切りを作る）：…」
          var m = body.match(/^([^：:]+?)(?:に足す|を直す|（[^）]*）)?[：:]\s*(.*)$/);
          var k2 = m && sectionKey(m[1]);
          if (k2) { sec = k2; if (m[2] && !isEmptyMark(m[2])) cur.parts[k2 === 'values' ? 'memo' : k2].push(m[2]); return; }
        }
        if (isEmptyMark(body)) return;
        cur.parts[sec || 'memo'].push(body);
        return;
      }
      if (t && sec === 'memo') cur.parts.memo.push(stripMd(t));
    });
    flushTable();
    out.entries = out.entries.filter(function (e) {
      var n = 0; Object.keys(e.parts).forEach(function (k) { n += e.parts[k].length; });
      return n > 0 || e.mode === 'item';
    });
    return out;
  }

  // ---- 読んだ結果を、今のデータに当てはめる計画を作る（まだ変えない） ----
  function plan(data, parsed) {
    var res = { create: [], merge: [], conflict: [], docs: [], unknown: [], skipped: parsed.skipped };
    var docNames = {};
    data.docs.forEach(function (d) { docNames[d.name] = d.id; });
    parsed.entries.forEach(function (e) {
      var shelfId = SHELF[e.path.shelf];
      var fieldId = shelfId && (FIELD[shelfId][e.path.field] || null);
      if (!fieldId) { res.unknown.push(e.path.shelf + ' → ' + e.path.field + ' → ' + e.path.name); fieldId = 'unsorted'; }
      var hit = data.items.filter(function (it) { return it.field === fieldId && (it.name === e.path.name || cleanName(it.name) === e.path.name); })[0];
      e.fieldId = fieldId;
      e.target = hit || null;
      if (!hit) res.create.push(e);
      else if (e.mode === 'add') res.merge.push(e);
      else { e.choice = 'skip'; res.conflict.push(e); } // 上書きしない。どうするかを本人に選んでもらう
      e.parts.sources.forEach(function (s) {
        var nm = s.replace(/\s*[\d０-９]+(?:[〜~\-－][\d０-９]+)?ページ.*$/, '').trim();
        if (!docNames[nm] && res.docs.indexOf(nm) < 0) res.docs.push(nm);
      });
    });
    return res;
  }

  function uniqPush(arr, list, key) {
    list.forEach(function (x) {
      var k = key ? key(x) : x;
      if (!arr.some(function (y) { return (key ? key(y) : y) === k; })) arr.push(x);
    });
  }

  // ---- 当てはめる（ここで初めてデータを変える） ----
  function apply(data, parsed, pl, today) {
    var day = parsed.date || today;
    if (pl.unknown.length && !data.fields.some(function (f) { return f.id === 'unsorted'; })) {
      data.fields.push({ id: 'unsorted', shelf: 'daily', group: 'trouble', name: '未整理', icon: 'toolbox', order: 99, origin: 'user', edited: true });
    }
    function docRef(s) {
      var pages = (s.match(/[\d０-９]+(?:[〜~\-－][\d０-９]+)?ページ.*$/) || [''])[0];
      var nm = s.replace(/\s*[\d０-９]+(?:[〜~\-－][\d０-９]+)?ページ.*$/, '').trim();
      var d = data.docs.filter(function (x) { return x.name === nm; })[0];
      if (!d) {
        d = { id: 'd' + idFor(nm).slice(1), name: nm, kind: '資料', file: null, added: day, origin: 'user', edited: true, unsorted: true };
        data.docs.push(d);
      }
      return { doc: d.id, pages: pages.replace(/ページ$/, ''), text: s };
    }
    function steps(list, from) {
      return list.map(function (t, i) { return { id: 'm' + (from + i + 1), text: t, caution: '', photo: null }; });
    }
    function cases(list) { return list.map(function (t) { return { what: t, cause: '', action: '', url: '', checkedOn: day }; }); }
    function unknownNote(e) { return (e.nodeUnknown || []).length ? ['設備（枝が見つからなかった言葉）：' + e.nodeUnknown.join('・')] : []; }
    function linkTools(it) {
      it.tools = it.tools || [];
      it.toolList.forEach(function (t) {
        TOOL.some(function (m) { if (m[0].test(t.name)) { if (it.tools.indexOf(m[1]) < 0) it.tools.push(m[1]); return true; } return false; });
      });
    }

    // 同じ名前の項目への答え：add＝今の項目に足す / new＝別の項目として入れる / skip＝読み込まない
    pl.conflict.forEach(function (e) {
      if (e.choice === 'add') pl.merge.push(e);
      else if (e.choice === 'new') { e.path = Object.assign({}, e.path, { name: e.path.name + '（読み込み ' + day + '）' }); pl.create.push(e); }
    });
    function newId(e) {
      var id = idFor(e.fieldId + '/' + e.path.name), n = 2;
      while (data.items.some(function (x) { return x.id === id; })) id = idFor(e.fieldId + '/' + e.path.name + '#' + (n++));
      return id;
    }
    pl.create.forEach(function (e) {
      var p = e.parts;
      var it = {
        id: newId(e), field: e.fieldId, name: e.path.name, aliases: [], tools: [], internal: !!e.internal, freq: e.freq || '', scenes: e.scenes || null,
        safety: p.safety, toolList: p.toolList, checks: p.checks, summary: p.summary,
        steps: steps(p.steps, 0), values: p.values, valuesNote: '', ai: [], cases: cases(p.cases),
        sources: p.sources.map(docRef), memo: p.memo.concat(unknownNote(e)).join('\n'), nodes: (e.nodes || []).slice(), status: 'needs-check', updated: day,
        origin: 'user', edited: true, imported: day
      };
      if (!it.scenes) {
        var fg = (data.fields.filter(function (x) { return x.id === it.field; })[0] || {}).group;
        it.scenes = window.GK_SCENE_GUESS(it, fg);
      }
      linkTools(it);
      data.items.push(it);
    });
    pl.merge.forEach(function (e) {
      var it = e.target, p = e.parts;
      uniqPush(it.summary, p.summary);
      uniqPush(it.safety = it.safety || [], p.safety);
      uniqPush(it.checks = it.checks || [], p.checks);
      uniqPush(it.toolList = it.toolList || [], p.toolList, function (x) { return x.name + x.scene; });
      uniqPush(it.values, p.values, function (x) { return x.name + x.value; });
      uniqPush(it.steps, steps(p.steps.filter(function (t) { return !it.steps.some(function (s) { return s.text === t; }); }), it.steps.length), function (x) { return x.text; });
      uniqPush(it.cases, cases(p.cases), function (x) { return x.what; });
      uniqPush(it.sources, p.sources.map(docRef), function (x) { return x.doc + x.pages; });
      it.nodes = it.nodes || [];
      (e.nodes || []).forEach(function (id) { if (it.nodes.indexOf(id) < 0) it.nodes.push(id); });
      p.memo = p.memo.concat(unknownNote(e));
      if (p.memo.length) it.memo = (it.memo && !/第2段階/.test(it.memo) ? it.memo + '\n' : '') + p.memo.join('\n');
      it.status = 'needs-check';
      it.updated = day;
      it.edited = true; // 書き直した扱い（見本の更新で上書きしない）
      it.stub = false;
      if (e.internal) it.internal = true;
      if (e.freq) it.freq = e.freq;
      if (e.scenes) it.scenes = (it.scenes || []).concat(e.scenes.filter(function (x) { return (it.scenes || []).indexOf(x) < 0; }));
      linkTools(it);
    });
    return data;
  }

  window.GK_IMPORT = { parse: parse, plan: plan, apply: apply };
})();
