import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
import fs from 'fs';
// node bench.mjs <repo index url path> <outdir> [quality=high] [looks=all] [shots=1] [time=1]
const file = process.argv[2] || 'index.html', out = process.argv[3] || '/tmp/wb/base', qn = process.argv[4] || 'high', only = (process.argv[5] || 'all'), SH = process.argv[6] !== '0', TM = process.argv[7] !== '0', EX = process.env.EXTRA || '';
fs.mkdirSync(out, { recursive: true });
const br = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox'] });
const ctx = await br.newContext({ viewport: { width: 640, height: 360 } });
await ctx.addInitScript(() => { window.requestAnimationFrame = () => 0; });
await ctx.route(url => !/^(http:\/\/localhost|data:|blob:)/.test(url.toString()), r => /three(\.min)?\.js/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync('/tmp/br/three.min.js') }) : r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '[]' }));
const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message.slice(0, 200))); page.on('console', m => { if (/THREE\.WebGLProgram|shader error|ERROR:/i.test(m.text())) errs.push(m.text().slice(0, 700)); });
await page.goto('http://localhost:8765/' + file + EX, { waitUntil: 'domcontentloaded', timeout: 90000 }); await page.waitForTimeout(3500);
const looks = await page.evaluate((only) => {
  window.requestAnimationFrame = () => 0;        // stop the game loop; the bench draws on its own
  const C = window.TGKCore, W = window.TGKWorld, M = window.TGKModes; const got = {}; window.__T = got;
  for (let d = 0; d < 60; d++) { const date = new Date(Date.parse('2026-12-23T12:00:00Z') + d * 864e5).toISOString().slice(0, 10); let t; try { t = M.course(C, 'real', date, 'wb1abc', 0); } catch (e) { continue; } if (!t) continue; const k = t.look || t.theme || t.biome; if (!got[k]) { got[k] = t; t.__d = date; } if (Object.keys(got).length >= 11) break; }
  return Object.keys(got).map(k => [k, got[k].__d, got[k].biome]);
}, only);
console.log('looks', JSON.stringify(looks));
const res = {};
for (const [k] of looks) { if (only !== 'all' && !only.split(',').includes(k)) continue;
  const r = await page.evaluate(async ([k, qn, SH, TM]) => {
    const T = window.THREE, W = window.TGKWorld, C = window.TGKCore, t = window.__T[k], Q = { low: { scenery: 160, stride: 1, shadows: false, fogFar: 700 }, medium: { scenery: 420, stride: 1, shadows: false, fogFar: 950 }, high: { scenery: 700, stride: 1, shadows: true, fogFar: 1200 } }[qn];
    const q = Object.assign({ look: 2, scn2: true }, Q); window.__real = true;
    if (!window.__R) { const cv = document.createElement('canvas'); cv.width = 1280; cv.height = 720; window.__cv = cv; const R = new T.WebGLRenderer({ canvas: cv, antialias: false, preserveDrawingBuffer: true }); R.setSize(1280, 720, false); R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 0.98; R.info.autoReset = false; window.__R = R; }
    const R = window.__R; R.shadowMap.enabled = false; const t0 = performance.now(); const w = W.buildWorld(T, t, q); const buildMs = performance.now() - t0;
    const sc = new T.Scene(); sc.add(w.root); sc.add(w.lights); sc.add(w.sky); if (w.ridges) sc.add(w.ridges); sc.background = new T.Color(w.pal.horizon); sc.fog = new T.Fog(w.pal.fog, w.fogNear || 120, q.fogFar * (w.fogMul || 1));
    const cam = new T.PerspectiveCamera(62, 1280 / 720, 0.6, 2600); const outp = { buildMs: Math.round(buildMs), shots: [], cams: [] };
    const px = 0, P = t.props, half = t.width / 2, m4 = new T.Matrix4(), tg = [];
    const nearest = (kind) => { let best = null, bd = 1e9; for (let i = 0; i < P.n; i++) { if ((P.kind[i] === 1) !== kind) continue; const k = C.nearest(t, P.x[i], P.z[i]), d = Math.hypot(P.x[i] - t.X[k], P.z[i] - t.Z[k]); if (d < bd && k > 40) { bd = d; best = [P.x[i], P.y[i], P.z[i], k, P.r[i]]; } } return best; };
    const tr = nearest(false), rk = nearest(true); if (tr) tg.push([tr, 11, 3.2, 4.2]); if (rk) tg.push([rk, 6 + rk[4] * 2, 1.9, 0.9]);
    let bb = null, bd = 1e9; sc.updateMatrixWorld(true); w.root.traverse(o => { if (!o.isInstancedMesh || !o.material.customProgramCacheKey || !/built3/.test(o.material.customProgramCacheKey())) return; for (let q = 0; q < o.count; q++) { o.getMatrixAt(q, m4); const e = m4.elements, k = C.nearest(t, e[12], e[14]), d = Math.hypot(e[12] - t.X[k], e[14] - t.Z[k]); if (d < bd && o.geometry.userData.bk !== 0) { bd = d; bb = [e[12], e[13], e[14], k, 6]; } } }); if (bb) tg.push([bb, 24, 5, 4]);
    let ms = null; w.root.traverse(o => { if (o.userData.d2 && !ms) { const c = o.geometry.boundingSphere.center; ms = [c.x, W.drawnH ? 0 : t.Y[0], c.z, C.nearest(t, c.x, c.z), 6]; } });
    let ki = -1; const K = t.surf; for (let i = 60; K && i < t.N - 60; i++) if ((K.kL[i] || K.kR[i]) && (K.kL[i + 4] || K.kR[i + 4])) { ki = i; break; }
    if (ki > 0) { const sd = K.kL[ki] ? 1 : -1, l = sd * (half - 2.2), f = sd * (half + 0.4); tg.push([[t.X[ki + 2] + f * t.TZ[ki + 2], t.Y[ki + 2], t.Z[ki + 2] - f * t.TX[ki + 2]], 0, 1.25, 0.0, [t.X[ki - 2] + l * t.TZ[ki - 2], t.Z[ki - 2] - l * t.TX[ki - 2]]]); }
    for (const [o, dist, up, look, from] of tg) { let cx, cz; if (from) { cx = from[0]; cz = from[1]; } else { const k = o[3], dx = t.X[k] - o[0], dz = t.Z[k] - o[2], l = Math.hypot(dx, dz) || 1; const a = 0.6, ux = (dx * Math.cos(a) - dz * Math.sin(a)) / l, uz = (dx * Math.sin(a) + dz * Math.cos(a)) / l; cx = o[0] + ux * dist; cz = o[2] + uz * dist; }
      const g = w.terrain.heightAt(cx, cz), gy = g > -1e8 ? Math.max(g, from ? o[1] : -1e9) : o[1]; cam.position.set(-cx, gy + up, cz); cam.lookAt(-o[0], o[1] + look, o[2]); cam.updateMatrixWorld(true); w.sky.position.copy(cam.position); if (w.ridges) { w.ridges.position.x = cam.position.x; w.ridges.position.z = cam.position.z; }
      sc.updateMatrixWorld(true); if (w.cells && W.cullScenery) W.cullScenery(w, cam, q.fogFar * (w.fogMul || 1)); R.info.reset(); R.render(sc, cam); outp.cams.push({ calls: R.info.render.calls, tris: R.info.render.triangles }); outp.shots.push(window.__cv.toDataURL('image/jpeg', 0.9)); }
    outp.progs = R.info.programs.length; outp.geos = R.info.memory.geometries;
    sc.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => m.dispose()); }); return outp;
  }, [k, qn, SH, TM]).catch(e => ({ err: String(e).slice(0, 400) }));
  if (r.err) { console.log(k, r.err); continue; }
  r.shots.forEach((s, i) => fs.writeFileSync(`${out}/${k}_${i}.jpg`, Buffer.from(s.split(',')[1], 'base64'))); delete r.shots; res[k] = r;
  console.log(k.padEnd(12), 'build', r.buildMs, '|', r.cams.map(c => `${c.calls}c ${(c.tris / 1000).toFixed(0)}k ${c.ms || '-'}ms`).join(' | '));
}
fs.writeFileSync(`${out}/m_${qn}.json`, JSON.stringify(res)); console.log('errors', JSON.stringify([...new Set(errs)].slice(0, 5))); await br.close();
