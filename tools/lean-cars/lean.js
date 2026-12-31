  /* LEAN CARS (tools/lean-cars). A car is stored as loose triangles: a corner that six triangles share is there six times, bit for bit the same. The graphics chip gets each different corner once, plus the list that says which triangle uses which;
     the picture is the same to the last bit. The game's own numbers (dents, paint, fitting) stay as they are: these copies are on the model only inside renderer.render(). What a dent changes is carried over; corners that no longer agree get a place
     of their own from a small reserve, and if that runs out the model is simply drawn the old way. ?fatcar=1: the old way for all */
  var LEAN = { on: !/[?&]fatcar=1\b/.test(location.search), n: 0, full: 0, lean: 0, fat: 0, split: 0, sync: 0, ms: 0 };
  function lnCar(o) { for (; o; o = o.parent) if (o._car9) return true; return false; }
  function lnV(A) { return A.BYTES_PER_ELEMENT < 4 && A.byteOffset % 4 === 0 && A.byteLength % 4 === 0 ? A : A.BYTES_PER_ELEMENT === 4 ? new Uint32Array(A.buffer, A.byteOffset, A.length) : A; }       /* (compared as bits, not as numbers) */
  function lnDrop() { var a = this; if (!LEAN.keep) { a._len = a.array.length; a.array = new a.array.constructor(0); } }       /* (once it is on the graphics chip this copy is not needed here; it can be made again from the game's own numbers) */
  function lnFill(S, k) { var Q = S.L, a = Q.at[k], s = a.itemSize, src = S.g.attributes[k].array, d = a.array.length ? a.array : new src.constructor(Q.cap * s); lnPut(d, src, s, Q.rep, LEAN.one && LEAN.one.length >= Q.cap ? LEAN.one : (LEAN.one = new Uint8Array(Q.cap).fill(1)), 1, Q.u, []); a.array = d; }
  function lnMake(S, w) {
    var g = S.g, n = S.n, id = new Int32Array(n), rep, i, c = 0, u = w.n, cap = n <= 6000 ? n : Math.min(u + 64 + Math.ceil(u * (u < 10000 ? 0.6 : 0.12)), n), big = cap > 65535, ix = big ? new Uint32Array(n) : new Uint16Array(n), Q, k; if (big && !renderer.capabilities.isWebGL2) return false;
    rep = new Int32Array(cap); for (i = 0; i < n; i++) if (w.ix[i] === i) { id[i] = c; rep[c] = i; ix[i] = c++; } else ix[i] = id[i] = id[w.ix[i]]; Q = { u: u, cap: cap, rep: rep, nx: null, ix: new THREE.BufferAttribute(ix, 1), at: {}, src: {}, kind: {}, tag: new Uint8Array(cap) };
    S.L = Q; if (!g.boundingSphere) g.computeBoundingSphere();
    for (k in g.attributes) { var a = g.attributes[k], b = new THREE.BufferAttribute(new a.array.constructor(cap * a.itemSize), a.itemSize, a.normalized); Q.at[k] = b; Q.kind[k] = a.array.constructor; Q.src[k] = { a: a, v: a.version }; lnFill(S, k); b.onUploadCallback = lnDrop; LEAN.full += a.array.byteLength; LEAN.lean += cap * a.itemSize * a.array.BYTES_PER_ELEMENT; } LEAN.lean += ix.byteLength; LEAN.n++;
    if (!LEAN.bad || LEAN.bad.length < n) LEAN.bad = new Uint8Array(n); Q.tag.fill(1); var no = 0; for (k in g.attributes) { a = g.attributes[k]; no += a.itemSize === 3 ? lnBad3(lnV(a.array), ix, rep, Q.tag, 1, n, LEAN.bad) : lnBad(lnV(a.array), a.itemSize, ix, rep, Q.tag, 1, n, LEAN.bad); } if (no) { LEAN.bad.fill(0); LEAN.wrong = (LEAN.wrong || 0) + 1; return false; }       /* (checked corner by corner; it also gets the loops up to speed before the first hit) */
    return true;
  }
  function lnFat(S) { var g = S.g, A = g.attributes, Q = S.L; S.L = null; S.fat = true; LEAN.fat++; g.attributes = Q.at; g.index = Q.ix; try { S.d0.call(g); } finally { g.attributes = A; g.index = null; } }
  /* (the inner loops, each on its own so that the browser makes them fast: this runs in the frame of a hit) */
  function lnTag(tag, ix, a, z, m) { for (var i = a; i < z; i++) tag[ix[i]] |= m; }
  function lnBad3(v, ix, rep, tag, m, n, bad) { var k = 0, i, c, p, q; for (i = 0; i < n; i++) { c = ix[i]; if ((tag[c] & m) === 0) continue; q = rep[c]; if (q === i) continue; p = i * 3; q *= 3; if (v[p] !== v[q] || v[p + 1] !== v[q + 1] || v[p + 2] !== v[q + 2]) { bad[i] = 1; k++; } } return k; }
  function lnBad(v, s, ix, rep, tag, m, n, bad) { var k = 0, i, c, e, p, q; for (i = 0; i < n; i++) { c = ix[i]; if ((tag[c] & m) === 0) continue; q = rep[c]; if (q === i) continue; p = i * s; q *= s; for (e = 0; e < s; e++) if (v[p + e] !== v[q + e]) { bad[i] = 1; k++; break; } } return k; }
  function lnPut(d, src, s, rep, tag, m, u, L) { var c, j, x, y, e = null; for (c = 0; c < u; c++) { if ((tag[c] & m) === 0) continue; y = c * s; x = rep[c] * s; for (j = 0; j < s; j++) d[y + j] = src[x + j]; if (e !== null && y <= e[1] + 1536) e[1] = y + s; else L.push(e = [y, y + s]); } return L; }
  function lnAll(tag, u, m) { for (var c = 0; c < u; c++) tag[c] |= m; }
  function lnSame(all, i, r) { for (var j = 0; j < all.length; j++) { var v = all[j].v, s = all[j].s, p = i * s, q = r * s; for (var e = 0; e < s; e++) if (v[p + e] !== v[q + e]) return false; } return true; }
  function lnSplit(Q, all, bad, n) { var ix = Q.ix.array, nx = Q.nx, rep = Q.rep, tag = Q.tag, o = { lo: Infinity, hi: -1, more: false, full: false }, i, j, c; for (i = 0; i < n; i++) { if (bad[i] === 0) continue; bad[i] = 0; if (o.full) continue; c = ix[i]; for (j = nx[c]; j >= 0; j = nx[j]) if (lnSame(all, i, rep[j])) break;
      if (j < 0) { if (Q.u >= Q.cap) { o.full = true; continue; } j = Q.u++; rep[j] = i; nx[j] = nx[c]; nx[c] = j; tag[j] = 255; LEAN.split++; o.more = true; } ix[i] = j; if (i < o.lo) o.lo = i; o.hi = i; } return o; }
  /** what the game changed in its own numbers goes to the copy. false: it can not */
  function lnSync(S) {
    var g = S.g, Q = S.L, ch = [], k, a, t = 0, m = 0, n = S.n, G = g.attributes; for (k in G) { t++; if (!Q.src[k]) return false; a = G[k]; if (a !== Q.src[k].a || a.version !== Q.src[k].v) { if (a.count !== n || a.itemSize !== Q.at[k].itemSize || a.array.constructor !== Q.kind[k]) return false; ch.push(k); } } for (k in Q.src) m++; if (m !== t || ch.length > 6) return false; if (!ch.length) return true;
    var t0 = performance.now(), ix = Q.ix.array, rep = Q.rep, tag = Q.tag.fill(0), nb = 0, bad = LEAN.bad && LEAN.bad.length >= n ? LEAN.bad : (LEAN.bad = new Uint8Array(n)), C = ch.map(function (k, z) { return { v: lnV(G[k].array), s: G[k].itemSize, a: G[k], b: Q.at[k], k: k, m: 1 << z }; });
    C.forEach(function (q) { var whole = q.a !== Q.src[q.k].a, R = q.a.updateRange, A = q.a.array._rg9; if (whole || R.count < 0) q.all = true; else (A && A.length ? A : [[R.offset, R.offset + R.count]]).forEach(function (e) { lnTag(tag, ix, Math.floor(e[0] / q.s), Math.min(n, Math.ceil(e[1] / q.s)), q.m); }); R.count = -1; q.a.array._rg9 = null; Q.src[q.k] = { a: q.a, v: q.a.version }; });
    C.forEach(function (q) { if (q.all) lnAll(tag, Q.u, q.m); }); C.forEach(function (q) { nb += q.s === 3 ? lnBad3(q.v, ix, rep, tag, q.m, n, bad) : lnBad(q.v, q.s, ix, rep, tag, q.m, n, bad); });
    if (nb) { var all = [], lo = Infinity, hi = -1, more = false, full = false; for (k in G) all.push({ v: lnV(G[k].array), s: G[k].itemSize }); if (!Q.nx) Q.nx = new Int32Array(Q.cap).fill(-1);
      var q9 = lnSplit(Q, all, bad, n); lo = q9.lo; hi = q9.hi; more = q9.more; full = q9.full;
      if (full) return false; var X = Q.ix, r = X.updateRange; if (r.count >= 0) { lo = Math.min(lo, r.offset); hi = Math.max(hi, r.offset + r.count - 1); } r.offset = lo; r.count = hi - lo + 1; X.needsUpdate = true;
      if (more) for (k in G) if (ch.indexOf(k) < 0) C.push({ a: G[k], b: Q.at[k], k: k, s: G[k].itemSize, m: 128 }); }       /* (128: only the corners that just got a place of their own) */
    C.forEach(function (q) { var b = q.b, R = b.updateRange, L, a0, b0; if (!b.array.length) lnFill(S, q.k); var d = b.array; L = lnPut(d, q.a.array, q.s, rep, tag, q.m, Q.u, []);
      if (!L.length) return; a0 = L[0][0]; b0 = L[L.length - 1][1]; if (R.count >= 0) { L = (d._rg9 || [[R.offset, R.offset + R.count]]).concat(L); a0 = Math.min(a0, R.offset); b0 = Math.max(b0, R.offset + R.count); } R.offset = a0; R.count = b0 - a0; d._rg9 = L; b.needsUpdate = true; });
    LEAN.sync++; LEAN.last = performance.now() - t0; LEAN.ms = Math.max(LEAN.ms, LEAN.last); return true;
  }
  /** just before a picture: the copy goes on. S.A: the game's own set, put back right after */
  function lnIn(S) { if (LEAN.again) { for (var k in S.L.at) lnFill(S, k); } var ok = false; try { ok = lnSync(S); } catch (e) { LEAN.err = String(e && e.stack || e); } if (!ok) { lnFat(S); return; } S.A = S.g.attributes; S.g.attributes = S.L.at; S.g.index = S.L.ix; S.put = true; }
