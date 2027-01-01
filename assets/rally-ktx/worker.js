/* Turns packed pictures (KTX2) into the form this device's graphics chip reads, away from the game's own thread. Transcoder: Basis Universal (Apache 2.0). */
importScripts('basis_transcoder.js');
var M = null, READY = fetch('basis_transcoder.wasm').then(function (r) { if (!r.ok) throw new Error('wasm ' + r.status); return r.arrayBuffer(); }).then(function (b) { return BASIS({ wasmBinary: b }); }).then(function (m) { m.initializeBasis(); M = m; });
onmessage = function (e) { var q = e.data; Promise.all([READY, fetch(q.url).then(function (r) { if (!r.ok) throw new Error(q.url + ' ' + r.status); return r.arrayBuffer(); })]).then(function (a) {
  var t0 = performance.now(), f = new M.KTX2File(new Uint8Array(a[1])), n, k, L = [], tr = []; try { if (!f.isValid() || !f.startTranscoding()) throw new Error('bad file ' + q.url); n = f.getLevels();
    for (k = 0; k < n; k++) { var i = f.getImageLevelInfo(k, 0, 0), d = new Uint8Array(f.getImageTranscodedSizeInBytes(k, 0, 0, q.fmt)); if (!f.transcodeImage(d, k, 0, 0, q.fmt, 0, -1, -1)) throw new Error('transcode ' + q.url); L.push({ data: d, width: i.origWidth, height: i.origHeight }); tr.push(d.buffer); } } finally { f.close(); f.delete(); }
  postMessage({ id: q.id, L: L, ms: performance.now() - t0, size: a[1].byteLength }, tr); }).catch(function (x) { postMessage({ id: q.id, err: String(x && x.message || x) }); }); };
