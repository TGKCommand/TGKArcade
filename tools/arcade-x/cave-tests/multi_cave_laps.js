/* Phase 3 headless check: for every cave on many generated tracks, one identical pure-pursuit driver laps the plain route and the route through that cave.
   Reports time saved, crashes, airborne steps inside the cave segment, checkpoint distance from the bore, cave spacing and overlap between caves.
   Env knobs: LOOK (lookahead scale), CAP (speed cap, m/s), LATOFF (shift the cave route sideways, metres), ONLY=<day><salt>, ROWS, DBG, DBGC.
   Usage: node tools/arcade-x/cave-tests/multi_cave_laps.js [core.js] [dayFrom] [dayTo] [salts]   (node, no browser; a driving bot, NOT a human) */
const fs = require('fs');
const X = (new Function('var module={exports:{}};' + fs.readFileSync(process.argv[2] || 'tools/arcade-x/review/arcade_x_cave_core.js', 'utf8') + ';return TGKCoreArcadeX')());
const [d0, d1] = [+(process.argv[3] || 20), +(process.argv[4] || 31)], salts = (process.argv[5] || 'abcdefghij').split('');
const THR = 1, BRK = 2, L = 4, R = 8;
function lap(t, pts, i0, cut) {
  const s = new X.Sim(t); s.cdTicks = 6; s.reset(); let dev = 0, pi = 0, air = 0, airAll = 0, airIn = 0, crashIn = 0, crash0 = 0, inCave = false, tIn = null, tOut = null, stuck = 0, maxDev = 0;
  for (let k = 0; k < 120 * 260 && s.phase !== 'finished'; k++) {
    let b = 0; if (s.phase === 'racing') {
      let best = 1e9, bi = pi; for (let m = Math.max(0, pi - 3); m < Math.min(pts.length, pi + 25); m++) { const d = Math.hypot(pts[m][0] - s.x, pts[m][1] - s.z); if (d < best) { best = d; bi = m; } } pi = bi; dev = best;
      const look = (10 + s.u * 0.45) * (+process.env.LOOK || 1); let j = pi, acc = 0; while (j < pts.length - 1 && acc < look) { acc += Math.hypot(pts[j + 1][0] - pts[j][0], pts[j + 1][1] - pts[j][1]); j++; }
      const dx = pts[j][0] - s.x, dz = pts[j][1] - s.z, fx = Math.sin(s.yaw), fz = Math.cos(s.yaw), ang = Math.atan2(dx * fz - dz * fx, dx * fx + dz * fz); b = ang > 0.04 ? R : (ang < -0.04 ? L : 0);
      let kap = 0; for (let m = 0; m < 14; m++) { const a = pts[Math.min(pts.length - 1, pi + m * 3)], bb = pts[Math.min(pts.length - 1, pi + m * 3 + 3)], c = pts[Math.min(pts.length - 1, pi + m * 3 + 6)]; let d = Math.atan2(c[0] - bb[0], c[1] - bb[1]) - Math.atan2(bb[0] - a[0], bb[1] - a[1]); d = Math.atan2(Math.sin(d), Math.cos(d)); kap = Math.max(kap, Math.abs(d) / 3); }
      const vT = Math.max(14, Math.min(+process.env.CAP || 80, Math.sqrt(12 / Math.max(kap, 1e-4)))); b |= s.u > vT + 1.5 ? BRK : (s.u < vT ? THR : 0); if (s.rolled || s.stuck) b |= 32;
      if (cut) { const was = inCave; inCave = pi >= i0 && pi <= i0 + cut.length; if (inCave && !was) { tIn = s.finishMs; crash0 = s.crashes; } if (!inCave && was) tOut = 1; if (inCave) { if (!s.grounded) airIn++; maxDev = Math.max(maxDev, best); } if (inCave) crashIn = s.crashes - crash0; }
    }
    const ev = s.step(b); if (process.env.DBGC && s.crashes > (s._lc || 0)) { s._lc = s.crashes; console.log('CRASH k', k, 'dev', (typeof dev !== 'undefined' ? dev : -1), 'rel pi', pi - i0, 'of', cut ? cut.length : '-', 'u', s.u.toFixed(1), 'x z', s.x.toFixed(0), s.z.toFixed(0), 'ev', JSON.stringify(ev), 'lat', s.lat && s.lat.toFixed(1)); } if (!s.grounded && s.phase === 'racing') airAll++; if (s.u < 0.5 && s.phase === 'racing' && k > 600) { if (++stuck > 600) { if (process.env.DBG) console.log('STUCK at k', k, 'pi', pi, 'of', pts.length, 'i0', i0, 'xz', s.x.toFixed(0), s.z.toFixed(0), 'u', s.u.toFixed(1), 's', s.s.toFixed(0), 'rolled', !!s.rolled, 'idx', s.idx); break; } } else stuck = 0;
  }
  if (process.env.DBG && s.phase !== 'finished') console.log('END phase', s.phase, 's', s.s.toFixed(0), 'idx', s.idx, 'pi', pi, '/', pts.length, 'u', s.u.toFixed(1), 'nextCk', s.nextCk, 'missed', !!s.missed, 'lastCk', s.lastCkIdx, 'cr', s.crashes, 'rolled', !!s.rolled, 'x z', s.x.toFixed(0), s.z.toFixed(0));
  return { t: s.phase === 'finished' ? s.finishMs / 1000 : null, crashes: s.crashes, airAll, airIn, crashIn, maxDev };
}
const rows = []; const R0 = { tracks: 0, caves: 0, help: 0, decoy: 0, helpFaster: 0, decoySlower: 0, dnf: 0, minSave: 1e9, maxSave: -1e9, minDecoy: 1e9, maxDecoy: -1e9, crashInCave: 0, airInCave: 0, airMain: 0, minCkBore: 1e9, minSpacing: 1e9, overlap: 0, depth: {}, three: 0 };
function segd(P, a, b, x, z) { let m = 1e9; for (let k = a; k < b; k++) { const ax = P[k][0], az = P[k][1], dx = P[k + 1][0] - ax, dz = P[k + 1][1] - az, l2 = dx * dx + dz * dz || 1; let u = ((x - ax) * dx + (z - az) * dz) / l2; u = Math.max(0, Math.min(1, u)); m = Math.min(m, Math.hypot(x - (ax + dx * u), z - (az + dz * u))); } return m; }
for (let d = d0; d <= d1; d++) for (const sl of salts) {
  if (process.env.ONLY && process.env.ONLY !== d + sl) continue;
  const t = X.generateTrack('2026-12-' + d, { salt: sl, arcadeX: 1, axJ2: 1, axCave: 1 }); R0.tracks++; const cv = t.caves || []; if (cv.length === 3) R0.three++;
  for (let a = 0; a < cv.length; a++) for (let b = a + 1; b < cv.length; b++) {
    const sp = Math.abs(t.S[cv[a].i] - t.S[cv[b].i]); R0.minSpacing = Math.min(R0.minSpacing, sp);
    const A = cv[a].c || t.cuts[cv[a].cut], B = cv[b].c || t.cuts[cv[b].cut]; let md = 1e9;       /* closest approach between the two underground bores (q0..q1 of each cut) */
    for (let p = cv[a].q0; p <= cv[a].q1; p++) for (let q = cv[b].q0; q <= cv[b].q1; q++) md = Math.min(md, Math.hypot(A.pts[p][0] - B.pts[q][0], A.pts[p][1] - B.pts[q][1]));
    R0.minBoreGap = Math.min(R0.minBoreGap === undefined ? 1e9 : R0.minBoreGap, md); if (md < 60) { R0.overlap++; rows.push([d, sl, 'BORE-GAP<60m', md.toFixed(1)]); }
  }
  const main = []; for (let k = 0; k < t.N; k++) main.push([t.X[k], t.Z[k]]);
  const m = lap(t, main, 0, null); if (m.t === null) { R0.mainDnf = (R0.mainDnf || 0) + 1; rows.push([d, sl, 'mainDNF']); continue; }
  for (const c of cv) {
    R0.caves++; const cut = c.c || t.cuts[c.cut]; R0.depth[c.dip] = (R0.depth[c.dip] || 0) + 1; const LO = +process.env.LATOFF || 0, cp = cut.pts.map((p, q) => { if (!LO || q === 0 || q === cut.pts.length - 1) return [p[0], p[1]]; const a = cut.pts[Math.max(0, q - 1)], b = cut.pts[Math.min(cut.pts.length - 1, q + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, w = Math.sin(Math.PI * q / (cut.pts.length - 1)); return [p[0] - dz / l * LO * w, p[1] + dx / l * LO * w]; }); const pts = main.slice(0, c.i + 1).concat(cp, main.slice(c.j)); const r = lap(t, pts, c.i, cut.pts);
    c.help ? R0.help++ : R0.decoy++; if (m.t === null || r.t === null) { R0.dnf++; rows.push([d, sl, c.help ? 'H' : 'D', 'DNF']); continue; }
    const save = m.t - r.t; if (c.help) { R0.minSave = Math.min(R0.minSave, save); R0.maxSave = Math.max(R0.maxSave, save); if (save > 0) R0.helpFaster++; } else { R0.minDecoy = Math.min(R0.minDecoy, save); R0.maxDecoy = Math.max(R0.maxDecoy, save); if (save <= 0) R0.decoySlower++; }
    R0.crashInCave += r.crashIn; R0.airInCave += r.airIn; const aEx = r.airAll - m.airAll, cEx = r.crashes - m.crashes; R0.airExtraSteps = (R0.airExtraSteps || 0) + Math.max(0, aEx); if (aEx > 24) R0.airExtraOver24 = (R0.airExtraOver24 || 0) + 1; if (cEx > 0) R0.extraCrashLaps = (R0.extraCrashLaps || 0) + 1; R0.maxAirExtra = Math.max(R0.maxAirExtra || 0, aEx);
    for (const k of (t.checkpoints || [])) { const idx = typeof k === 'number' ? k : (k.i !== undefined ? k.i : k.idx); if (idx === undefined) continue; R0.minCkBore = Math.min(R0.minCkBore, segd(cut.pts, 0, cut.pts.length - 1, t.X[idx], t.Z[idx])); }
    rows.push([d, sl, c.help ? 'H' : 'D', +save.toFixed(2), +c.g1.toFixed(1), r.crashIn, aEx, r.crashes - m.crashes]);
  }
}
console.log(JSON.stringify(R0)); if (process.env.ROWS) console.log(rows.map(r => r.join(' ')).join('\n'));
