// 資料のファイル本体（PDF・写真）を、この端末の中に置く（ブラウザの IndexedDB）。
// どこにも送らない。項目や資料の記録（名前・種類・つながり）は今までどおり localStorage（store.js）に置く。
// 写真は大きいので、長い辺を 2000px までに縮めて JPEG にする（読めない形式ならそのまま置く）。
(function () {
  var DB = 'gijutsugura-files', STORE = 'files', db = null;
  function open() {
    if (db) return Promise.resolve(db);
    return new Promise(function (res, rej) {
      if (!window.indexedDB) { rej(new Error('no-idb')); return; }
      var rq;
      try { rq = indexedDB.open(DB, 1); } catch (e) { rej(e); return; }
      rq.onupgradeneeded = function () { rq.result.createObjectStore(STORE); };
      rq.onsuccess = function () { db = rq.result; res(db); };
      rq.onerror = function () { rej(rq.error); };
    });
  }
  function tx(mode, fn) {
    return open().then(function (d) {
      return new Promise(function (res, rej) {
        var t = d.transaction(STORE, mode), st = t.objectStore(STORE), out;
        var rq = fn(st);
        if (rq) rq.onsuccess = function () { out = rq.result; };
        t.oncomplete = function () { res(out); };
        t.onerror = t.onabort = function () { rej(t.error || new Error('idb')); };
      });
    });
  }
  // 写真を縮める。縮めない方が小さいとき・読めないときは、元のまま返す
  function shrink(file) {
    if (!/^image\//.test(file.type) || /svg|gif/.test(file.type)) return Promise.resolve(file);
    return new Promise(function (res) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var max = 2000, w = img.naturalWidth, h = img.naturalHeight, k = Math.min(1, max / Math.max(w, h));
        var c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(function (b) { res(b && b.size < file.size ? b : file); }, 'image/jpeg', 0.85);
      };
      img.onerror = function () { URL.revokeObjectURL(url); res(file); };
      img.src = url;
    });
  }
  window.GK_FILES = {
    put: function (key, blob) { return tx('readwrite', function (st) { return st.put(blob, key); }); },
    get: function (key) { return tx('readonly', function (st) { return st.get(key); }); },
    del: function (key) { return tx('readwrite', function (st) { return st.delete(key); }); },
    shrink: shrink,
    // 使っている容量の目安（ブラウザが教えてくれるときだけ）
    usage: function () {
      if (!navigator.storage || !navigator.storage.estimate) return Promise.resolve(null);
      return navigator.storage.estimate().catch(function () { return null; });
    }
  };
})();
