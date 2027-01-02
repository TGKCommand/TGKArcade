/* Force feedback for Logitech wheels that speak HID++ (G920, G923 for Xbox), through the browser's WebHID (Chrome or Edge on a computer). Feel only: nothing here is read by the driving model.
   The wheel runs the forces itself: a spring, a damper and a hum, each in its own slot. The page only changes their numbers, one command at a time, newest wins. Command numbers and layouts as documented by the open-source Linux driver (hid-logitech-hidpp.c, feature 0x8123). */
window.TGKLogi = (function () {
  'use strict';
  var VID = 0x046d, PIDS = [0xc262, 0xc26e, 0xc26d], SW = 0x0b, LONG = 0x11, VLONG = 0x12;
  function cl(v, a, b) { return v < a ? a : v > b ? b : v; }
  function u16(v) { v = Math.round(v) & 65535; return [v >> 8, v & 255]; }
  function sizes(d) { var R = {}; (function go(L) { (L || []).forEach(function (c) { (c.outputReports || []).forEach(function (r) { var b = 0; (r.items || []).forEach(function (it) { b += (it.reportSize || 0) * (it.reportCount || 0); }); R[r.reportId] = Math.max(R[r.reportId] || 0, b >> 3); }); go(c.children); }); })(d.collections); return R; }
  /** does this device entry take the motor commands? One wheel can show up as several entries */
  function usable(d) { if (!d || d.vendorId !== VID) return false; var z = sizes(d); return !!(z[LONG] && z[VLONG]); }
  function condition(type, sat, coef, center) { var s = u16(cl(sat, 0, 1) * 32767), k = u16(cl(coef, 0, 1) * 32767), c = u16(cl(center || 0, -1, 1) * 32767); return [0, type | 0x80, 0, 0, 0, 0].concat(s, k, [0, 0], c, k, s); }
  function hum(amt, hz) { return [0, 0x81, 0, 0, 0, 0].concat(u16(cl(amt, 0, 1) * 32767), [0, 0], u16(1000 / cl(hz || 25, 5, 60)), [0, 0, 0, 0, 0, 0, 0, 0]); }
  function open(dev) {
    var z = sizes(dev), W = { dev: dev, name: dev.productName, ok: false, range: 0, gain: 0, slots: 0, sent: 0, err: 0, last: '' }, wait = null, busy = false, next = {}, slot = {}, was = {}, feat = 0, gen = 0, closed = false, NS = 1, dead = {};
    function onIn(e) { var d = e.data, b = [], i; if (e.reportId < 0x10 || e.reportId > VLONG || !wait) return; for (i = 0; i < d.byteLength; i++) b.push(d.getUint8(i)); var w = wait;
      if (b[1] === w.f && b[2] === w.c) { wait = null; clearTimeout(w.t); w.ok(b.slice(3)); } else if ((b[1] === 0xff || b[1] === 0x8f) && b[2] === w.f && b[3] === w.c) { wait = null; clearTimeout(w.t); w.no(new Error('the wheel said no, code ' + b[4])); } }
    function cmd(f, fn, p) { p = p || []; var id = p.length > 16 ? VLONG : LONG, n = Math.max(z[id] || 0, p.length + 3), B = new Uint8Array(n); B[0] = 0xff; B[1] = f; B[2] = (fn << 4) | SW; B.set(p, 3);
      return new Promise(function (ok, no) { var w = wait = { f: f, c: B[2], ok: ok, no: no }; w.t = setTimeout(function () { if (wait === w) { wait = null; no(new Error('the wheel did not answer')); } }, 600); W.sent++; dev.sendReport(id, B).catch(function (e) { if (wait === w) { wait = null; clearTimeout(w.t); no(e); } }); }); }
    function pump() { if (busy || closed || !W.ok) return; var k, q = null; for (k in next) { q = k; break; } if (!q) return; var p = next[q]; delete next[q]; p[0] = slot[q] || 0; busy = true; var g = gen;
      (q === 'gain' ? cmd(feat, 8, p.slice(1)) : cmd(feat, 2, p)).then(function (r) { if (g !== gen) return; if (q !== 'gain' && r[0] > 0) slot[q] = r[0]; was[q] = p.slice(1).join(); W.err = 0; }, function (e) { if (g !== gen) return; W.last = String(e && e.message || e); delete was[q]; if (!/said no/.test(W.last) || q === 'spring0') { W.err++; return; } dead[q] = 1; delete next[q]; var sn = /^spring([1-9]\d?)$/.exec(q); if (sn) { NS = Math.min(NS, +sn[1]); was = {}; for (var x in next) if (/^spring[1-9]/.test(x) && +x.slice(6) >= NS) delete next[x]; } }).then(function () { busy = false; if (W.err < 8) pump(); else { W.off(); W.ok = false; W.last = 'stopped: ' + W.last; } }); }
    function put(k, p) { if (dead[k]) return; var h = p.slice(1).join(); if (next[k] ? next[k].slice(1).join() === h : was[k] === h) return; if (was[k] === h) { delete next[k]; return; } next[k] = p; pump(); }
    /** f: { sat, coef, center: the spring; damp; hum, hz }, all 0 to 1 (center -1 to 1, the wheel's own travel) */
    W.set = function (f) { if (!W.ok) return; var g9 = f.g === undefined ? 1 : cl(f.g, 0, 1); put('gain', [0].concat(u16(Math.round(g9 * 25) / 25 * 0xffff), [0, 0]));       /* (more) what changes all the time is one command: the motor's own gain. The springs stay as they are */ var S = function (i) { put('spring' + i, condition(6, f.sat / NS, f.coef, f.center)); }; S(0); put('damper', condition(7, f.damp > 0 ? 1 : 0, f.damp, 0)); put('hum', hum(f.hum, f.hum > 0 ? f.hz : 25)); put('grip', condition(8, f.fric > 0 ? f.fric : 0, f.fric > 0 ? 1 : 0, 0)); for (var i = 1; i < NS; i++) S(i);       /* the springs share the limit */ };
    W.bytes = function (f) { return { spring: condition(6, f.sat, f.coef, f.center), damper: condition(7, f.damp > 0 ? 1 : 0, f.damp, 0), hum: hum(f.hum, f.hz) }; };
    /** everything off, at once: also when the page is being closed, so it does not wait for anything */
    W.off = function () { gen++; next = {}; was = {}; slot = {}; if (!dev.opened || !feat) return; var B = new Uint8Array(z[LONG]); B[0] = 0xff; B[1] = feat; B[2] = (1 << 4) | SW; var G = new Uint8Array(z[LONG]); G[0] = 0xff; G[1] = feat; G[2] = (8 << 4) | SW; G[3] = G[4] = 0xff; try { dev.sendReport(LONG, B).catch(function () { }); dev.sendReport(LONG, G).catch(function () { }); } catch (e) { } };       /* (the gain goes back to full, for other games) */
    W.close = function () { W.off(); closed = true; W.ok = false; dev.removeEventListener('inputreport', onIn); };
    return (dev.opened ? Promise.resolve() : dev.open()).then(function () { dev.addEventListener('inputreport', onIn); return cmd(0, 0, [0x81, 0x23]); })
      .then(function (r) { feat = r[0]; if (!feat) throw new Error('this wheel has no force feedback the browser can use'); return cmd(feat, 0); })
      .then(function (r) { W.slots = r[0]; NS = 20; W.springs = function () { return NS; }; return cmd(feat, 1); })
      .then(function () { return cmd(feat, 5).then(function (r) { W.range = r[0] << 8 | r[1]; }, function () { }); })
      .then(function () { return cmd(feat, 7).then(function (r) { W.gain = r[0] << 8 | r[1]; if (W.gain < 0xffff) return cmd(feat, 8, [0xff, 0xff, 0, 0]); }).catch(function () { }); })
      .then(function () { W.ok = true; return W; }, function (e) { W.close(); throw e; });
  }
  return { VID: VID, PIDS: PIDS, filters: PIDS.map(function (p) { return { vendorId: VID, productId: p }; }), usable: usable, open: open, known: function (id) { return /046d/i.test(id || '') && /c262|c26e|c26d/i.test(id || ''); } };
})();
