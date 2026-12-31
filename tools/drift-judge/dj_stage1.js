/* TGK DRIFT JUDGE, STAGE 1 (staff preview only). Design: "Drift judging system technical design v2.1" (2026-12-30).
 * What this file does: works out the corner sections of a Drift course, places clipping points, outside zones, touch-and-go
 * marks and the initiation zone, draws them, and WATCHES the car to show debug overlays and record angle telemetry.
 * What it does NOT do: it changes no score, no physics, no course and no run. Nothing it computes is sent anywhere.
 *
 * INPUT RULE (Jon, 2026-12-30): the judge reads vehicle behavior only. The observer is handed a COPY of the fields in
 * VEHICLE_FIELDS below and nothing else. Throttle, brake, handbrake, clutch, steering and the input bits are never copied,
 * so no code in this file can read them. tools/drift-judge/test_stage1.mjs checks this.
 */
var TGKDJ = (function () {
  'use strict';
  var VERSION = 'dj1-stage1';
  var D2R = Math.PI / 180, R2D = 180 / Math.PI;
  /* the only sim fields the observer ever sees */
  var VEHICLE_FIELDS = ['x', 'z', 'y', 'yaw', 'u', 'v', 'r', 'idx', 's', 'lat', 'grounded', 'phase', 'rolled', 'crashes', 'recoveries', 'raceTick'];
  /* standard scoring footprint, the same for every car (physics are identical; cosmetic bodies are not) */
  var FP = { a1: 1.34, a2: 1.57, halfTrack: 0.81, tireHalfW: 0.12, tireHalfL: 0.16, front: 2.30, rear: 2.50, halfW: 0.95 };
  var KERB_W = 1.1;          /* the Drift kerb band beyond each road edge counts as track (same band the physics uses) */
  var ZONE_DEPTH = 2.5, ZONE_FULL = 0.5, IC_FULL = 0.4, IC_ZERO = 2.5, IC_EDGE = 0.5, TG_LEN = 6, TG_DEPTH = 1.0;

  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function lerp(a, b, t) { return a + (b - a) * t; }

  /* ---------- A. sections and targets ---------- */
  /** lateral-sign of the inside of the road's turn between samples i and j (+1: toward the road's +lat side). Same formula the game uses. */
  function turnSide(t, i, j) { return ((t.TX[j] - t.TX[i]) * t.TZ[i] - (t.TZ[j] - t.TZ[i]) * t.TX[i]); }
  function turnAngle(t, i) { var a = Math.atan2(t.TX[i], t.TZ[i]), b = Math.atan2(t.TX[i + 1], t.TZ[i + 1]), d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; }
  /** angle profile of a section: how much angle is "enough" for this corner. The high end (full to 80, high-angle credit to 90) is the same everywhere. */
  function angleProfile(Rmin, thetaDeg) {
    var p = Rmin < 30 || thetaDeg > 160 ? { cls: 'tight', a90: 35, aFull: 50 } : Rmin < 45 ? { cls: 'medium', a90: 30, aFull: 45 } : Rmin < 65 ? { cls: 'open', a90: 25, aFull: 40 } : { cls: 'sweeper', a90: 22, aFull: 35 };
    return p;
  }
  /** v2.1 angle quality curve (telemetry only in Stage 1). a = |beta| in degrees, prof = the section's low end. */
  function angleQuality(a, prof) {
    var a90 = prof ? prof.a90 : 45, aF = prof ? prof.aFull : 45;
    if (a < 10) return 0;
    if (a < 20) return lerp(0, 0.5, (a - 10) / 10);
    if (a < a90) return lerp(0.5, 0.9, (a - 20) / Math.max(1, a90 - 20));
    if (a < aF) return lerp(0.9, 1.0, (a - a90) / Math.max(1, aF - a90));
    if (a <= 80) return 1;
    if (a <= 90) return lerp(1.0, 0.95, (a - 80) / 10);
    if (a <= 105) return lerp(0.95, 0.3, (a - 90) / 15);
    return 0;
  }

  function plan(t) {
    if (t._dj && t._dj.v === VERSION) return t._dj;
    var N = t.N, half = t.width / 2, i0 = Math.max(1, t.startIdx + 4), i1 = Math.min(N - 2, t.finishIdx), K = t.K, DEAD = 1 / 400;
    /* 1) direction per sample: +1/-1 by which side the road turns to; near-straight samples take the direction of the next corner (the driver sets up for it) */
    var dir = new Array(N).fill(0), i, nxt = 0;
    for (i = i1; i >= i0; i--) { if (Math.abs(K[i]) >= DEAD) { var sd = turnSide(t, i, Math.min(N - 1, i + 1)); nxt = sd > 0 ? 1 : sd < 0 ? -1 : nxt; } dir[i] = nxt; }
    /* 2) runs of the same direction = sections; very short runs (under 12 m) are merged into the previous section */
    var secs = [], a = i0;
    for (i = i0 + 1; i <= i1 + 1; i++) { if (i > i1 || dir[i] !== dir[a]) { secs.push({ a: a, b: i - 1, c: dir[a] }); a = i; } }
    for (i = secs.length - 1; i > 0; i--) { if (secs[i].b - secs[i].a + 1 < 4) { secs[i - 1].b = secs[i].b; secs.splice(i, 1); } }
    for (i = secs.length - 1; i > 0; i--) { if (secs[i].c === secs[i - 1].c) { secs[i - 1].b = secs[i].b; secs.splice(i, 1); } }
    secs.forEach(function (S, n) {
      var th = 0, km = 0, k; for (k = S.a; k < S.b; k++) { th += turnAngle(t, k); if (Math.abs(K[k]) > km) km = Math.abs(K[k]); }
      S.id = n; S.theta = Math.abs(th) * R2D; S.Rmin = km > 0 ? 1 / km : 1e9; S.len = (S.b - S.a) * t.ds; S.corner = S.theta >= 25 && S.Rmin < 120;
      S.prof = angleProfile(S.Rmin, S.theta); S.s0 = t.S[S.a]; S.s1 = t.S[S.b];
      S.e = S.a; while (S.e < S.b && Math.abs(K[S.e]) < 1 / 100) S.e++; if (S.b - S.e < 4) S.e = S.a;       /* where the bend really starts (a section can begin on the straight that leads into it) */
    });
    /* 3) transitions: a boundary between two corner sections that turn opposite ways */
    var trans = [];
    for (i = 1; i < secs.length; i++) if (secs[i].c !== secs[i - 1].c) trans.push({ id: trans.length, at: secs[i].a, s: t.S[secs[i].a], from: secs[i - 1].id, to: secs[i].id, cNew: secs[i].c });
    /* 4) targets */
    var T = [], corners = secs.filter(function (S) { return S.corner; });
    var at = function (S, f) { return Math.round(S.e + f * (S.b - S.e)); };
    if (corners.length) {
      /* initiation: on the run-up, ending about 10 m before the first real bend (first sample tighter than 100 m radius) */
      var c0 = corners[0], ent = c0.e;
      var iz1 = Math.max(i0, ent - 3), iz0 = Math.max(i0, iz1 - 8);
      if (iz1 - iz0 >= 4) T.push({ type: 'init', i0: iz0, i1: iz1 });
    }
    corners.forEach(function (S, n) {
      var big = S.theta >= 120;
      if (n === 0) { T.push({ type: 'oz', sec: S.id, i0: at(S, 0.05), i1: at(S, 0.60), side: -S.c, weight: 1.5 }); if (big) T.push({ type: 'ic', sec: S.id, i: at(S, 0.75), side: S.c, weight: 1.0 }); return; }
      if (big) { T.push({ type: 'oz', sec: S.id, i0: at(S, 0.10), i1: at(S, 0.45), side: -S.c, weight: 1.5 }); T.push({ type: 'ic', sec: S.id, i: at(S, 0.62), side: S.c, weight: 1.0 }); }
      else if (S.theta >= 60) T.push({ type: 'ic', sec: S.id, i: at(S, 0.55), side: S.c, weight: 1.0 });
      else { var nx = corners[n + 1]; if (nx && nx.c !== S.c && nx.a - S.b < 8) T.push({ type: 'tg', sec: S.id, i0: Math.max(S.a, S.b - Math.round(TG_LEN / t.ds)), i1: S.b, side: -S.c, weight: 0.5 }); }
    });
    T.forEach(function (x) { x.key = x.type === 'ic' ? x.i : x.i0; });
    T.sort(function (p, q) { return p.key - q.key; });
    /* spacing: two targets of the same kind at least 25 m apart (an outside zone and the inside point of the same hairpin may sit close: the
       rear works the zone while the nose goes for the point, as on real courses). Cap 10: drop touch-and-go first, then the targets of the smallest corners. */
    var keep = [], lastBy = {}; T.forEach(function (x) { if (x.type === 'init') { keep.push(x); return; } var s0 = t.S[x.key], pv = lastBy[x.type]; if (pv && s0 - pv.end < 25) return; keep.push(x); lastBy[x.type] = { end: t.S[x.type === 'ic' ? x.i : x.i1] }; });
    /* cap of 10 scoring targets: never drop Outside Zone 1 (first corner); drop touch-and-go first, then the inside point of the smallest
       two-target corners, and only then a whole corner's last target, smallest corners first, so no long stretch is left unmarked */
    var firstSec = corners.length ? corners[0].id : -1, score = keep.filter(function (x) { return x.type !== 'init'; });
    while (score.length > 10) { var perSec = {}; score.forEach(function (y) { perSec[y.sec] = (perSec[y.sec] || 0) + 1; });
      var nOZ = score.filter(function (y) { return y.type === 'oz'; }).length, nIC = score.filter(function (y) { return y.type === 'ic'; }).length, more = nOZ > nIC ? 'oz' : 'ic';       /* keep zones and points balanced */
      var rank = function (y) { if (y.sec === firstSec && y.type === 'oz') return 1e9; if (y.type === 'tg') return 0; return (perSec[y.sec] > 1 ? (y.type === more ? 1000 : 1500) : 3000) + secs[y.sec].theta; };
      var lo = score.reduce(function (m, y) { return rank(y) < rank(m) ? y : m; }, score[0]); score.splice(score.indexOf(lo), 1); keep.splice(keep.indexOf(lo), 1); }
    var cnt = { oz: 0, ic: 0, tg: 0 };
    keep.forEach(function (x, n) {
      x.seq = n; if (x.type !== 'init') { cnt[x.type]++; x.label = (x.type === 'oz' ? 'OZ ' : x.type === 'ic' ? 'IC ' : 'TG ') + cnt[x.type]; } else x.label = 'INITIATE';
      if (x.type === 'ic') { x.lat = x.side * (half - IC_EDGE); x.px = t.X[x.i] + x.lat * t.TZ[x.i]; x.pz = t.Z[x.i] - x.lat * t.TX[x.i]; x.wA = Math.max(0, x.i - 5); x.wB = Math.min(N - 1, x.i + 5); x.ref = 'front'; }
      else if (x.type === 'oz' || x.type === 'tg') { x.depth = x.type === 'oz' ? ZONE_DEPTH : TG_DEPTH; x.wA = x.i0; x.wB = x.i1; x.ref = 'rear'; x.s0 = t.S[x.i0]; x.s1 = t.S[x.i1]; x.bins = Math.max(1, Math.round(x.s1 - x.s0)); }
      else { x.s0 = t.S[x.i0]; x.s1 = t.S[x.i1]; }
    });
    t._dj = { v: VERSION, half: half, secs: secs, trans: trans, targets: keep, judgedFrom: keep.length && keep[0].type === 'init' ? t.S[keep[0].i0] : (secs[0] ? secs[0].s0 : 0) };
    return t._dj;
  }
  function sectionAt(P, idx) { var S = P.secs, lo = 0, hi = S.length - 1; if (!S.length) return null; if (idx < S[0].a) return S[0]; while (lo < hi) { var m = (lo + hi + 1) >> 1; if (S[m].a <= idx) lo = m; else hi = m - 1; } return S[lo]; }

  /* ---------- geometry helpers (all from the copied vehicle state) ---------- */
  function carPoint(st, a, b) { var fx = Math.sin(st.yaw), fz = Math.cos(st.yaw); return [st.x + fx * a + fz * b, st.z + fz * a - fx * b]; }       /* a forward, b toward the car's +lateral side (the same convention as the physics' wheel offsets) */
  function wheels(st) { return [carPoint(st, FP.a1, FP.halfTrack), carPoint(st, FP.a1, -FP.halfTrack), carPoint(st, -FP.a2, FP.halfTrack), carPoint(st, -FP.a2, -FP.halfTrack)]; }
  function corners4(st) { return { fl: carPoint(st, FP.front, FP.halfW), fr: carPoint(st, FP.front, -FP.halfW), rl: carPoint(st, -FP.rear, FP.halfW), rr: carPoint(st, -FP.rear, -FP.halfW) }; }
  /** lateral offset of a world point against the road, using the nearest sample around hint */
  function latOf(t, px, pz, hint) { var best = hint, bd = 1e18, k, lo = Math.max(0, hint - 6), hi = Math.min(t.N - 1, hint + 6); for (k = lo; k <= hi; k++) { var dx = px - t.X[k], dz = pz - t.Z[k], d = dx * dx + dz * dz; if (d < bd) { bd = d; best = k; } } return { k: best, lat: (px - t.X[best]) * t.TZ[best] - (pz - t.Z[best]) * t.TX[best], s: t.S[best] + (px - t.X[best]) * t.TX[best] + (pz - t.Z[best]) * t.TZ[best] }; }

  /* ---------- the observer: vehicle behavior in, telemetry out ---------- */
  function copyVehicle(sim) { var o = {}; for (var k = 0; k < VEHICLE_FIELDS.length; k++) o[VEHICLE_FIELDS[k]] = sim[VEHICLE_FIELDS[k]]; return o; }

  function makeObserver(t) {
    var P = plan(t), half = P.half, H = 1 / 120;
    var O = { P: P, tick: 0, last: null, rec: [], prevBeta: null, betaRate: 0, runT: 0, tgt: {}, trans: {}, secStat: {}, events: [], furthest: -1e9, offState: { n: 0, t: 0, worst: 0 }, cur: null, done: false };
    P.targets.forEach(function (x) { O.tgt[x.seq] = { seq: x.seq, label: x.label, type: x.type, open: false, closed: false, best: null, bins: x.bins ? new Array(x.bins).fill(null) : null }; });
    P.secs.forEach(function (S) { O.secStat[S.id] = { id: S.id, c: S.c, cls: S.prof.cls, theta: Math.round(S.theta), Rmin: Math.round(S.Rmin), hist: new Array(24).fill(0), correctT: 0, wrongT: 0, wrongOutsideGraceT: 0, noDriftT: 0, t65: 0, t80: 0, t90: 0, ctl65: 0, failFwd: 0, failPath: 0, failRun: 0, maxCtl: 0, qSum: 0, qT: 0 }; });
    P.trans.forEach(function (tr) { O.trans[tr.id] = { id: tr.id, s: Math.round(tr.s), toDir: tr.cNew, passed: false, tPass: 0, settled: false, settleT: null, lastOldFullT: null, firstNewFullT: null, vIn: null, vOut: null }; });

    O.observe = function (st) {
      /* st is the COPY made by copyVehicle: it has no input fields */
      if (st.phase !== 'racing' && st.phase !== 'finished') return;
      if (st.phase === 'finished') { O.done = true; return; }
      O.tick++; O.runT += H;
      var sp = Math.sqrt(st.u * st.u + st.v * st.v), idx = clamp(st.idx, 0, t.N - 1), Tx = t.TX[idx], Tz = t.TZ[idx];
      var fx = Math.sin(st.yaw), fz = Math.cos(st.yaw), vx = st.u * fx + st.v * fz, vz = st.u * fz - st.v * fx;
      var beta = sp > 3 ? Math.atan2(-st.v, st.u) * R2D : null;       /* signed slip angle: + when the nose points to the +lateral side of the velocity */
      var vT = vx * Tx + vz * Tz, vL = vx * Tz - vz * Tx, pathAng = sp > 3 ? Math.atan2(vL, vT) * R2D : 0;       /* how far the car's actual path is from the road direction */
      if (beta !== null && O.prevBeta !== null) { var db = beta - O.prevBeta; if (db > 180) db -= 360; if (db < -180) db += 360; O.betaRate = O.betaRate * 0.85 + (db / H) * 0.15; }
      O.prevBeta = beta;
      var S = sectionAt(P, idx), ss = S ? O.secStat[S.id] : null, newRoad = st.s >= O.furthest - 0.5; if (st.s > O.furthest) O.furthest = st.s;
      /* required direction and the transition grace window */
      var grace = false, trNow = null, k, behind = -1;
      for (k = 0; k < P.trans.length; k++) if (P.trans[k].s <= st.s) behind = k;
      for (k = 0; k < behind; k++) { var old = O.trans[P.trans[k].id]; if (!old.settled) { old.passed = true; old.settled = true; if (old.vOut === null) old.vOut = sp; } }       /* only the latest transition behind the car can still be open */
      for (k = Math.max(0, behind); k < Math.min(P.trans.length, behind + 2); k++) { var tr = P.trans[k], ts = O.trans[tr.id], pre = Math.max(10, 0.8 * sp);
        if (st.s >= tr.s - pre && st.s < tr.s) { grace = true; trNow = ts; if (ts.vIn === null) ts.vIn = sp; }
        else if (st.s >= tr.s && !ts.settled) { if (!ts.passed) { ts.passed = true; ts.tPass = O.runT; if (ts.vIn === null) ts.vIn = sp; } if (beta !== null && Math.sign(beta) === tr.cNew && Math.abs(beta) >= 10) { ts.settled = true; ts.settleT = O.runT; ts.vOut = sp; } else if (O.runT - ts.tPass > 1.5 || st.s > tr.s + Math.max(15, 1.5 * sp)) { ts.settled = true; ts.settleT = null; ts.vOut = sp; } else { grace = true; trNow = ts; } } }
      var need = S ? S.c : 0, ab = beta === null ? 0 : Math.abs(beta), sgn = beta === null || ab < 10 ? 0 : (beta > 0 ? 1 : -1);
      var correct = sgn !== 0 && (sgn === need || grace), wrong = sgn !== 0 && !correct;
      /* transition timing (telemetry): last tick at the old corner's full angle, first tick at the new one's */
      if (trNow && S) { var oldS = P.secs[Math.max(0, P.trans[trNow.id].from)], newS = P.secs[P.trans[trNow.id].to];
        if (sgn === oldS.c && ab >= oldS.prof.aFull) trNow.lastOldFullT = O.runT; if (sgn === newS.c && ab >= newS.prof.aFull && trNow.firstNewFullT === null && trNow.lastOldFullT !== null) trNow.firstNewFullT = O.runT; }
      /* controlled high angle (part D): forward progress, path follows the road, angle not running away */
      var fwdOK = vT >= 6, pathOK = Math.abs(pathAng) <= 35, runaway = ab > 65 && Math.sign(O.betaRate) === Math.sign(beta || 0) && Math.abs(O.betaRate) > 60, runOK = true;
      O.runawayT = runaway ? (O.runawayT || 0) + H : 0; if (O.runawayT >= 0.3) runOK = false;
      var controlled = fwdOK && pathOK && runOK;
      var q = correct && newRoad ? angleQuality(ab, S ? S.prof : null) * (ab > 65 && !controlled ? 0.5 : 1) : 0;
      if (ss && newRoad) { if (correct) { ss.correctT += H; ss.hist[Math.min(23, Math.floor(ab / 5))] += H; if (ab >= 65) { ss.t65 += H; if (controlled) { ss.ctl65 += H; if (ab > ss.maxCtl) ss.maxCtl = ab; } if (!fwdOK) ss.failFwd += H; if (!pathOK) ss.failPath += H; if (!runOK) ss.failRun += H; } if (ab >= 80) ss.t80 += H; if (ab >= 90) ss.t90 += H; } else if (wrong) { ss.wrongT += H; if (!grace) ss.wrongOutsideGraceT += H; } else ss.noDriftT += H; ss.qSum += q * H; ss.qT += H; }
      /* tires against the drivable boundary (road + kerb band) */
      var W = wheels(st), wl = [], nOff = 0, nKerb = 0;
      for (k = 0; k < 4; k++) { var L = latOf(t, W[k][0], W[k][1], idx), over = Math.abs(L.lat) - half; var state = over <= 0 ? 0 : over <= KERB_W + FP.tireHalfW ? 1 : 2; if (state === 2) nOff++; if (state === 1) nKerb++; wl.push({ x: W[k][0], z: W[k][1], over: over, state: state }); }
      var os = O.offState; if (nOff !== os.n) { if (os.n > 0) O.events.push({ t: +O.runT.toFixed(2), s: Math.round(st.s), kind: os.worst >= 4 ? 'all four off' : os.worst >= 2 ? 'multiple tires off' : 'one tire off', tires: os.worst, dur: +os.t.toFixed(2) }); os.n = nOff; os.t = 0; os.worst = nOff; } else if (nOff) { os.t += H; if (nOff > os.worst) os.worst = nOff; }
      /* clipping targets (measured, NOT scored in Stage 1): windows open in order, forward only, and latch */
      var C4 = corners4(st), tick = { ab: ab, correct: correct, newRoad: newRoad, nOff: nOff };
      P.targets.forEach(function (x) { if (x.type === 'init') return; var g = O.tgt[x.seq]; if (g.closed) return;
        var sA = t.S[x.wA], sB = t.S[x.wB];
        if (!g.open && st.s >= sA + 0.5 && vT > 2) g.open = true;
        if (g.open && (st.s >= sB + 0.5 || O.furthest > sB + 6)) { g.closed = true; g.open = false; }
        if (!g.open) return;
        var counts = correct && newRoad && ab >= 10 && vT > 6 && nOff <= 1;
        if (x.type === 'ic') { var d1 = Math.hypot(C4.fl[0] - x.px, C4.fl[1] - x.pz), d2 = Math.hypot(C4.fr[0] - x.px, C4.fr[1] - x.pz), d = Math.min(d1, d2); g.live = d; if (counts && (g.best === null || d < g.best)) g.best = d; }
        else { var ra = latOf(t, C4.rl[0], C4.rl[1], idx), rb = latOf(t, C4.rr[0], C4.rr[1], idx), pick = (ra.lat * x.side > rb.lat * x.side) ? ra : rb, e = half - pick.lat * x.side; g.live = e;
          var bin = Math.floor(pick.s - x.s0); if (bin >= 0 && bin < x.bins && g.bins[bin] === null && pick.s >= O.furthest - 3) g.bins[bin] = counts ? (e < -0.0 ? -1 : e) : 'x'; } });
      O.cur = { st: st, beta: beta, ab: ab, sp: sp, vT: vT, pathAng: pathAng, betaRate: O.betaRate, sec: S, need: need, grace: grace, correct: correct, wrong: wrong, controlled: controlled, fwdOK: fwdOK, pathOK: pathOK, runOK: runOK, q: q, wheels: wl, nOff: nOff, nKerb: nKerb, corners: C4, newRoad: newRoad };
      if (O.tick % 4 === 0) O.rec.push([+O.runT.toFixed(3), +st.s.toFixed(1), S ? S.id : -1, beta === null ? null : +beta.toFixed(1), +sp.toFixed(2), +vT.toFixed(2), +pathAng.toFixed(1), +O.betaRate.toFixed(0), nOff, (correct ? 1 : 0) | (wrong ? 2 : 0) | (grace ? 4 : 0) | (controlled ? 8 : 0) | (fwdOK ? 16 : 0) | (pathOK ? 32 : 0) | (runOK ? 64 : 0) | (newRoad ? 128 : 0)]);
    };
    O.summary = function () {
      var secs = P.secs.map(function (S) { var s = O.secStat[S.id]; return { id: s.id, dir: s.c > 0 ? '+' : '-', cls: s.cls, theta: s.theta, Rmin: s.Rmin, correctS: +s.correctT.toFixed(2), wrongS: +s.wrongT.toFixed(2), wrongOutsideGraceS: +s.wrongOutsideGraceT.toFixed(2), noDriftS: +s.noDriftT.toFixed(2), above65S: +s.t65.toFixed(2), above80S: +s.t80.toFixed(2), above90S: +s.t90.toFixed(2), controlledAbove65S: +s.ctl65.toFixed(2), maxControlledDeg: Math.round(s.maxCtl), fail65: { forward: +s.failFwd.toFixed(2), path: +s.failPath.toFixed(2), runaway: +s.failRun.toFixed(2) }, angleQualityPreview: s.qT ? +(s.qSum / s.qT).toFixed(2) : null, histogram5deg: s.hist.map(function (x) { return +x.toFixed(2); }) }; });
      var tg = P.targets.filter(function (x) { return x.type !== 'init'; }).map(function (x) { var g = O.tgt[x.seq]; var r = { label: x.label, type: x.type, reached: g.open || g.closed };
        if (x.type === 'ic') r.closestFrontCornerM = g.best === null ? null : +g.best.toFixed(2);
        else { var b = g.bins, f = b.filter(function (v) { return v !== null && v !== 'x' && v >= 0 && v <= x.depth; }).length, over = b.filter(function (v) { return v === -1; }).length, out = b.filter(function (v) { return v === 'x'; }).length; r.binsFilled = f; r.bins = b.length; r.binsPastEdge = over; r.binsNotDrifting = out; r.coveragePct = Math.round(100 * f / b.length); }
        return r; });
      var tr = P.trans.map(function (x) { var s = O.trans[x.id]; return { id: s.id, atM: s.s, settledS: s.settleT === null ? null : +(s.settleT - s.tPass).toFixed(2), fullToFullS: s.firstNewFullT !== null && s.lastOldFullT !== null ? +(s.firstNewFullT - s.lastOldFullT).toFixed(2) : null, speedKeptPct: s.vIn && s.vOut ? Math.round(100 * s.vOut / s.vIn) : null }; });
      return { version: VERSION, course: t.seedStr || t.name, raceDate: t.raceDate, runS: +O.runT.toFixed(2), sections: secs, targets: tg, transitions: tr, trackLimitEvents: O.events };
    };
    return O;
  }

  /* ---------- browser part: markers, overlays, HUD ---------- */
  var live = { obs: null, track: null, dbg: true, grp: null, dyn: null, drawnH: null };
  function attach(sim, track) {
    if (!track || track.drift !== true) { live.obs = null; return; }
    live.track = track;
    /* the game's reset copies a fresh simulation into this object and drops any extra own property (our step wrapper too),
       so the wrapper is put back after every reset, with a fresh observer for the new run */
    var install = function (s) { var O = makeObserver(track), step0 = s.constructor.prototype.step; live.obs = O;
      s.step = function (bits) { var r = step0.call(this, bits); try { O.observe(copyVehicle(this)); } catch (e) { } return r; };       /* bits go to the physics untouched and never reach the observer */
      hudReset(); };
    var reset0 = sim.reset; sim.reset = function () { var r = reset0.apply(this, arguments); install(this); return r; }; if (reset0 && reset0.plain) sim.reset.plain = reset0.plain;
    install(sim);
  }

  function build(THREE, track, drawnH) {
    var P = plan(track), half = P.half, g = new THREE.Group(); g.name = 'djStage1'; live.drawnH = drawnH; live.track = track;
    /* paint sits on the road surface (the road's own height, as the old markers did); posts stand on whichever is higher, road or terrain */
    /* the road surface height at a sample and lateral offset: center line plus the road's own crown/bank slope (RD2), as the physics uses it; kerb band a little higher */
    var ry = function (k, lat) { var P2 = track.rd2, y = track.Y[k]; if (P2 && P2.sR && P2.sL) { var sl = lat >= 0 ? P2.sR[k] : P2.sL[k]; y += sl * Math.min(Math.abs(lat), half); } return y + (Math.abs(lat) > half ? 0.06 : 0); };
    var gpost = function (x, z, k, lat) { var y = drawnH(track, x, z), r = ry(k, lat); return y > -1e8 ? Math.max(r - 0.6, y) : r; };
    var at = function (k, lat) { return [track.X[k] + lat * track.TZ[k], track.Z[k] - lat * track.TX[k]]; };
    var ribbon = function (k0, k1, latA, latB, mat, lift, step) {       /* paint between two lateral offsets, split across the road every metre so it follows the crown and bank */
      var pos = [], idx = [], k, c, nc = Math.max(1, Math.ceil(Math.abs(latB - latA) / 1.0)), row = 0; step = step || 1;
      for (k = k0; k <= k1; k += step) { for (c = 0; c <= nc; c++) { var l = latA + (latB - latA) * c / nc, a = at(k, l); pos.push(a[0], ry(k, l) + lift, a[1]); }
        if (row > 0) for (c = 0; c < nc; c++) { var p0 = (row - 1) * (nc + 1) + c, p1 = row * (nc + 1) + c; idx.push(p0, p0 + 1, p1, p0 + 1, p1 + 1, p1); } row++; }
      var geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); geo.setIndex(idx); var m = new THREE.Mesh(geo, mat); m.renderOrder = 3; return m; };
    var paint = function (col, op) { return new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }); };
    var mOr = new THREE.MeshLambertMaterial({ color: 0xff6a13 }), mWh = new THREE.MeshLambertMaterial({ color: 0xffffff }), mGr = new THREE.MeshLambertMaterial({ color: 0x14b88a });
    var postG = new THREE.CylinderGeometry(0.14, 0.18, 1.6, 10), bandG = new THREE.CylinderGeometry(0.155, 0.165, 0.28, 10);
    var post = function (x, z, k, mat, tall, lat) { var y = gpost(x, z, k, lat || 0), p = new THREE.Mesh(postG, mat || mOr), b = new THREE.Mesh(bandG, mWh); p.position.set(x, y + 0.8 * (tall || 1), z); p.scale.y = tall || 1; b.position.set(x, y + 1.1 * (tall || 1), z); g.add(p); g.add(b); };
    var label = function (text, x, y, z, col) { var cv = document.createElement('canvas'); cv.width = 256; cv.height = 64; var c = cv.getContext('2d'); c.fillStyle = 'rgba(0,0,0,0.55)'; c.fillRect(0, 0, 256, 64); c.fillStyle = col || '#fff'; c.font = 'bold 40px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 128, 34); var tx = new THREE.CanvasTexture(cv); var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, depthTest: false, transparent: true })); sp.position.set(x, y, z); sp.scale.set(3.2, 0.8, 1); sp.renderOrder = 9; g.add(sp); };
    P.targets.forEach(function (x) {
      if (x.type === 'init') { [x.i0, Math.round((x.i0 + x.i1) / 2), x.i1].forEach(function (k) { g.add(ribbon(k, k + 1, -half, half, paint(0xff2bd6, 0.75), 0.04)); }); var m = at(x.i1, 0); label('INITIATE', m[0], ry(x.i1, 0) + 3.2, m[1], '#ff7be9'); return; }
      if (x.type === 'ic') {
        var disc = new THREE.Mesh(new THREE.CircleGeometry(IC_FULL, 28), paint(0xff6a13, 0.95)); disc.rotation.x = -Math.PI / 2; disc.position.set(x.px, ry(x.i, x.lat) + 0.05, x.pz); disc.renderOrder = 4; g.add(disc);
        var ring = new THREE.Mesh(new THREE.RingGeometry(IC_FULL, IC_FULL + 0.12, 28), paint(0xffffff, 0.95)); ring.rotation.x = -Math.PI / 2; ring.position.copy(disc.position); ring.position.y += 0.01; ring.renderOrder = 4; g.add(ring);
        var e = at(x.i, x.side * (half + 0.35)); post(e[0], e[1], x.i, mOr, 1, x.side * (half + 0.35)); label(x.label, e[0], ry(x.i, x.side * half) + 3.0, e[1], '#ffb27a'); return; }
      var outer = x.side * half, inner = x.side * (half - x.depth), full = x.side * (half - ZONE_FULL);
      if (x.type === 'oz') { g.add(ribbon(x.i0, x.i1, outer, inner, paint(0xffd21f, 0.38), 0.04)); g.add(ribbon(x.i0, x.i1, outer, full, paint(0xffd21f, 0.55), 0.045)); g.add(ribbon(x.i0, x.i1, outer + x.side * 0.12, outer, paint(0xe11d2a, 0.9), 0.05));
        var p0 = at(x.i0, x.side * (half + 0.4)), p1 = at(x.i1, x.side * (half + 0.4)); post(p0[0], p0[1], x.i0, mOr, 1.4, x.side * (half + 0.4)); post(p1[0], p1[1], x.i1, mOr, 1.4, x.side * (half + 0.4)); var km = Math.round((x.i0 + x.i1) / 2), mid = at(km, x.side * (half + 0.4)); label(x.label, mid[0], ry(km, x.side * half) + 3.4, mid[1], '#ffe15a'); }
      else { g.add(ribbon(x.i0, x.i1, outer, inner, paint(0x14b88a, 0.6), 0.045)); var pt = at(x.i1, x.side * (half + 0.4)); post(pt[0], pt[1], x.i1, mGr, 1, x.side * (half + 0.4)); label(x.label, pt[0], ry(x.i1, x.side * half) + 3.0, pt[1], '#5ff0c6'); }
    });
    /* debug: road edges (white) and the drivable boundary (red, edge + kerb band) along the whole course */
    var dbg = new THREE.Group(); dbg.name = 'djDebug';
    var i0 = Math.max(0, track.startIdx - 2), i1 = Math.min(track.N - 2, track.finishIdx + 2);
    [1, -1].forEach(function (sd) { dbg.add(ribbon(i0, i1, sd * (half - 0.05), sd * (half + 0.05), paint(0xffffff, 0.9), 0.06, 1)); dbg.add(ribbon(i0, i1, sd * (half + KERB_W - 0.06), sd * (half + KERB_W + 0.06), paint(0xff2a2a, 0.95), 0.07, 1)); });
    /* debug: section boundaries (thin cyan lines across the road) */
    P.secs.forEach(function (S) { if (S.a > i0) dbg.add(ribbon(S.a, S.a + 1, -half, half, paint(0x34d6ff, 0.35), 0.035)); });
    /* dynamic: four tire patches, four reference corners, heading and velocity arrows */
    var dyn = new THREE.Group(); dyn.name = 'djDyn';
    var tireG = new THREE.PlaneGeometry(FP.tireHalfW * 2, FP.tireHalfL * 2); tireG.rotateX(-Math.PI / 2);
    var tires = [0, 1, 2, 3].map(function () { var m = new THREE.Mesh(tireG, new THREE.MeshBasicMaterial({ color: 0x22ff66, depthTest: false, transparent: true, opacity: 0.95 })); m.renderOrder = 10; dyn.add(m); return m; });
    var ballG = new THREE.SphereGeometry(0.16, 12, 8);
    var refs = ['fl', 'fr', 'rl', 'rr'].map(function (k) { var m = new THREE.Mesh(ballG, new THREE.MeshBasicMaterial({ color: k[0] === 'f' ? 0x00e5ff : 0xff3df2, depthTest: false })); m.renderOrder = 11; m.userData.k = k; dyn.add(m); return m; });
    var arrH = new THREE.ArrowHelper(new THREE.Vector3(0, 0, 1), new THREE.Vector3(), 4, 0xffffff, 0.6, 0.35), arrV = new THREE.ArrowHelper(new THREE.Vector3(0, 0, 1), new THREE.Vector3(), 4, 0xffe14a, 0.6, 0.35);
    [arrH, arrV].forEach(function (a) { a.traverse(function (o) { if (o.material) { o.material.depthTest = false; o.renderOrder = 12; } }); dyn.add(a); });
    dyn.userData = { tires: tires, refs: refs, arrH: arrH, arrV: arrV };
    g.add(dbg); g.add(dyn); live.grp = g; live.dbgGrp = dbg; live.dyn = dyn; setDebug(live.dbg);
    /* the overlay is moved at DRAW time, after the game has placed the car for this frame (no frame of lag behind the drawn car):
       every overlay mesh calls sync once per frame from its onBeforeRender, before its own matrices are used */
    var lastF = -1, sync = function (renderer) { var f = renderer && renderer.info ? renderer.info.render.frame : -2; if (f === lastF) return; lastF = f; try { frame(THREE); dyn.updateMatrixWorld(true); } catch (e) { } };
    dyn.traverse(function (o) { if (o.isMesh || o.isLine) { o.frustumCulled = false; o.onBeforeRender = sync; } });
    if (!live.raf) { live.raf = true; (function loop() { try { hudDraw(); } catch (e) { } requestAnimationFrame(loop); })(); }
    return g;
  }
  function setDebug(on) { live.dbg = on; if (live.dbgGrp) live.dbgGrp.visible = on; if (live.dyn) live.dyn.visible = on; var p = document.getElementById('djPanel'); if (p) p.style.display = on ? '' : 'none'; var b = document.getElementById('djTog'); if (b) b.textContent = on ? 'Debug on' : 'Debug off'; }
  var _v = null;
  function frame(THREE) {
    var O = live.obs, d = live.dyn; if (!O || !d || !O.cur || !live.dbg) return;
    var c = O.cur, st = c.st, t = live.track, Y = function () { return st.y; };       /* overlays drawn at the car's own ground height, always on top */
    var cols = [0x22ff66, 0xffb300, 0xff2020];
    c.wheels.forEach(function (w, k) { var m = d.userData.tires[k]; m.position.set(w.x, Y(w.x, w.z) + 0.08, w.z); m.rotation.y = st.yaw; m.material.color.setHex(cols[w.state]); });
    d.userData.refs.forEach(function (m) { var p = c.corners[m.userData.k]; m.position.set(p[0], Y(p[0], p[1]) + 0.25, p[1]); });
    if (!_v) _v = new THREE.Vector3(); var y0 = st.y + 1.6;
    d.userData.arrH.position.set(st.x, y0, st.z); _v.set(Math.sin(st.yaw), 0, Math.cos(st.yaw)); d.userData.arrH.setDirection(_v);
    var fx = Math.sin(st.yaw), fz = Math.cos(st.yaw), vx = st.u * fx + st.v * fz, vz = st.u * fz - st.v * fx, vl = Math.hypot(vx, vz) || 1; d.userData.arrV.position.set(st.x, y0, st.z); _v.set(vx / vl, 0, vz / vl); d.userData.arrV.setDirection(_v); d.userData.arrV.setColor(new THREE.Color(c.wrong ? 0xff2020 : c.correct ? 0x22ff66 : 0xffe14a));
  }

  /* ---------- HUD panel ---------- */
  function el(tag, css, html) { var e = document.createElement(tag); if (css) e.style.cssText = css; if (html !== undefined) e.innerHTML = html; return e; }
  function hudEnsure() {
    if (typeof document === 'undefined' || document.getElementById('djPanel')) return;
    var p = el('div', 'position:fixed;left:6px;top:calc(64px + env(safe-area-inset-top,0px));z-index:72;background:rgba(10,14,20,.78);color:#e9f1f7;font:12px/1.35 ui-monospace,Menlo,Consolas,monospace;padding:7px 9px;border-radius:8px;min-width:210px;max-width:46vw;pointer-events:none;white-space:pre'); p.id = 'djPanel'; document.body.appendChild(p);
    var bar = el('div', 'position:fixed;left:6px;bottom:calc(26px + env(safe-area-inset-bottom,0px));z-index:73;display:flex;gap:6px');
    var b1 = el('button', 'font:700 11px system-ui;padding:6px 9px;border-radius:6px;border:0;background:#0d6e63;color:#fff'); b1.id = 'djTog'; b1.onclick = function () { setDebug(!live.dbg); };
    var b2 = el('button', 'font:700 11px system-ui;padding:6px 9px;border-radius:6px;border:0;background:#7a3b1f;color:#fff', 'Telemetry'); b2.onclick = function () { download(); };
    bar.appendChild(b1); bar.appendChild(b2); document.body.appendChild(bar); setDebug(live.dbg);
    document.addEventListener('keydown', function (e) { if (e.key === 'j' || e.key === 'J') setDebug(!live.dbg); });
  }
  function hudReset() { hudEnsure(); live.shownEnd = false; var r = document.getElementById('djEnd'); if (r) r.remove(); }
  function f1(x) { return (x >= 0 ? ' ' : '') + x.toFixed(0); }
  function hudDraw() {
    if (typeof document === 'undefined') return; hudEnsure(); var p = document.getElementById('djPanel'), O = live.obs; if (!p) return;
    if (!O || !O.cur) { p.textContent = 'DRIFT JUDGE STAGE 1\nwaiting for a Drift run'; return; }
    var c = O.cur, S = c.sec, dirTxt = function (s) { return s > 0 ? 'L' : s < 0 ? 'R' : '-'; };
    var openT = null; O.P.targets.forEach(function (x) { var g = O.tgt[x.seq]; if (g && g.open && !openT) openT = { x: x, g: g }; });
    var lines = [
      'DRIFT JUDGE STAGE 1  (not scored)',
      'angle ' + (c.beta === null ? '  --' : f1(c.beta) + '\u00b0') + '   rate ' + f1(c.betaRate) + '\u00b0/s',
      'slide ' + (c.beta === null || c.ab < 10 ? 'no drift' : c.wrong ? 'WRONG WAY' : c.grace ? 'transition' : 'correct') + '   need ' + dirTxt(c.need) + (c.grace ? ' (grace)' : ''),
      'speed ' + (c.sp * 2.23694).toFixed(0) + ' mph  along road ' + (c.vT * 2.23694).toFixed(0),
      'path vs road ' + f1(c.pathAng) + '\u00b0',
      c.ab > 65 ? ('high angle: ' + (c.controlled ? 'CONTROLLED' : 'unstable (' + [c.fwdOK ? '' : 'progress', c.pathOK ? '' : 'path', c.runOK ? '' : 'runaway'].filter(Boolean).join(', ') + ')')) : 'high angle: -',
      'angle quality ' + c.q.toFixed(2) + (S ? '  (' + S.prof.cls + ', full from ' + S.prof.aFull + '\u00b0)' : ''),
      'section ' + (S ? S.id + ' ' + dirTxt(S.c) + ' ' + Math.round(S.theta) + '\u00b0 R' + Math.round(S.Rmin) : '-'),
      'tires off ' + c.nOff + '  on kerb ' + c.nKerb,
      openT ? (openT.x.label + (openT.x.type === 'ic' ? ': front corner ' + (openT.g.live === undefined ? '-' : openT.g.live.toFixed(2) + ' m') + '  best ' + (openT.g.best === null ? '-' : openT.g.best.toFixed(2) + ' m') : ': rear corner ' + (openT.g.live === undefined ? '-' : openT.g.live.toFixed(2) + ' m') + ' in from edge')) : 'no target window open'
    ];
    p.textContent = lines.join('\n');
    if (O.done && !live.shownEnd) { live.shownEnd = true; endCard(O.summary()); }
  }
  function endCard(sum) {
    var box = el('div', 'position:fixed;right:8px;top:calc(60px + env(safe-area-inset-top,0px));z-index:80;max-width:min(420px,92vw);max-height:70vh;overflow:auto;background:rgba(10,14,20,.92);color:#e9f1f7;font:12px/1.4 system-ui,sans-serif;padding:10px 12px;border-radius:10px');
    box.id = 'djEnd';
    var h = '<b>Drift judge Stage 1: what was measured (not scored)</b><br>';
    h += '<br><b>Targets</b><br>' + sum.targets.map(function (x) { return x.label + ': ' + (!x.reached ? 'not reached' : x.type === 'ic' ? (x.closestFrontCornerM === null ? 'no drifting pass' : 'front corner ' + x.closestFrontCornerM + ' m') : x.coveragePct + '% filled' + (x.binsPastEdge ? ', ' + x.binsPastEdge + ' m past edge' : '') + (x.binsNotDrifting ? ', ' + x.binsNotDrifting + ' m not drifting' : '')); }).join('<br>');
    h += '<br><br><b>Angle by section</b> (seconds correct / wrong outside transitions / &ge;65&deg; / controlled &ge;65&deg; / &ge;80&deg; / max controlled)<br>' + sum.sections.map(function (s) { return '#' + s.id + ' ' + s.cls + ': ' + s.correctS + ' / ' + s.wrongOutsideGraceS + ' / ' + s.above65S + ' / ' + s.controlledAbove65S + ' / ' + s.above80S + ' / ' + s.maxControlledDeg + '\u00b0'; }).join('<br>');
    h += '<br><br><b>Transitions</b> (settled after inflection, full-to-full, speed kept)<br>' + (sum.transitions.length ? sum.transitions.map(function (x) { return '#' + x.id + ': ' + (x.settledS === null ? 'not settled' : x.settledS + ' s') + ', ' + (x.fullToFullS === null ? '-' : x.fullToFullS + ' s') + ', ' + (x.speedKeptPct === null ? '-' : x.speedKeptPct + '%'); }).join('<br>') : 'none');
    h += '<br><br><b>Track limits</b><br>' + (sum.trackLimitEvents.length ? sum.trackLimitEvents.map(function (e) { return e.kind + ' at ' + e.s + ' m for ' + e.dur + ' s'; }).join('<br>') : 'none');
    h += '<br><br><button id="djDl" style="font:700 12px system-ui;padding:7px 10px;border-radius:6px;border:0;background:#7a3b1f;color:#fff">Download telemetry</button> <button id="djX" style="font:700 12px system-ui;padding:7px 10px;border-radius:6px;border:0;background:#333;color:#fff">Close</button>';
    box.innerHTML = h; document.body.appendChild(box); document.getElementById('djDl').onclick = download; document.getElementById('djX').onclick = function () { box.remove(); };
  }
  function download() {
    var O = live.obs; if (!O) return; var data = { summary: O.summary(), plan: { sections: O.P.secs.map(function (S) { return { id: S.id, dir: S.c, from: Math.round(S.s0), to: Math.round(S.s1), theta: Math.round(S.theta), Rmin: Math.round(S.Rmin), cls: S.prof.cls }; }), targets: O.P.targets.map(function (x) { return { label: x.label, type: x.type, at: Math.round(live.track.S[x.type === 'ic' ? x.i : x.i0]), side: x.side }; }) },
      columns: ['t', 's', 'section', 'betaDeg', 'speed', 'alongRoad', 'pathDeg', 'betaRate', 'tiresOff', 'flags(1 correct,2 wrong,4 grace,8 controlled,16 fwdOK,32 pathOK,64 runOK,128 newRoad)'], ticks30hz: O.rec };
    var blob = new Blob([JSON.stringify(data)], { type: 'application/json' }), a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'drift-judge-telemetry-' + (live.track.raceDate || 'run') + '-' + Date.now() + '.json'; document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); }, 500);
  }

  return { VERSION: VERSION, VEHICLE_FIELDS: VEHICLE_FIELDS, FP: FP, KERB_W: KERB_W, plan: plan, angleQuality: angleQuality, makeObserver: makeObserver, copyVehicle: copyVehicle, attach: attach, build: build, wheels: wheels, corners4: corners4, latOf: latOf };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = TGKDJ;
