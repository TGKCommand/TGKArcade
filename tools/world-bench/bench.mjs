import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
import fs from 'fs';
// node bench.mjs <repo index url path> <outdir> [quality=high] [looks=all] [shots=1] [time=1]
const file = process.argv[2] || 'index.html', out = process.argv[3] || '/tmp/wb/base', qn = process.argv[4] || 'high', only = (process.argv[5] || 'all'), SH = process.argv[6] !== '0', TM = process.argv[7] !== '0', EX = process.env.EXTRA || '';
fs.mkdirSync(out, { recursive: true });
const br = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox'] });
const ctx = await br.newContext({ viewport: { width: 640, height: 360 } });
await ctx.addInitScript(() => { window.requestAnimationFrame = () => 0; });
if (process.env.WX) await ctx.addInitScript(w => { if (w === 'dusk' || w === 'night') window.__benchMood = w; else window.__weather = w; }, process.env.WX);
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
    const q = Object.assign({ look: 2, scn2: true, mood: window.__benchMood }, Q); window.__real = true;
    if (!window.__R) { const cv = document.createElement('canvas'); cv.width = 1280; cv.height = 720; window.__cv = cv; const R = new T.WebGLRenderer({ canvas: cv, antialias: false, preserveDrawingBuffer: true }); R.setSize(1280, 720, false); R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 0.98; R.info.autoReset = false; window.__R = R; }
    const R = window.__R; R.shadowMap.enabled = false; const t0 = performance.now(); const w = W.buildWorld(T, t, q); const buildMs = performance.now() - t0;
    const sc = new T.Scene(); sc.add(w.root); sc.add(w.lights); sc.add(w.sky); if (w.ridges) sc.add(w.ridges); sc.background = new T.Color(w.pal.horizon); sc.fog = new T.Fog(w.pal.fog, w.fogNear || 120, q.fogFar * (w.fogMul || 1));
    const cam = new T.PerspectiveCamera(62, 1280 / 720, 0.6, 2600); const outp = { buildMs: Math.round(buildMs), shots: [], cams: [] };
    const N = t.N, WP = t.water && t.water[0], cams = [[0.22, 0, 2.6, 24], [0.55, 0, 2.6, 24], [0.4, 9.5, 2.2, 20], [0.75, 0, 0.9, 14], [0.33, 30, 16, 60]]; if (WP) cams.push('water');
    const px = new Uint8Array(4), gl = R.getContext();
    for (let ci = 0; ci < cams.length; ci++) { const wc = cams[ci] === 'water', [f, lat, up, ahead] = wc ? [0.4, 0, 2.6, 24] : cams[ci], i = Math.min(N - 40, Math.floor(N * f)), j = Math.min(N - 1, i + Math.round(ahead / (t.S[i + 1] - t.S[i])));
      const cx = t.X[i] + lat * t.TZ[i], cz = t.Z[i] - lat * t.TX[i]; let gy = t.Y[i]; if (lat) { const g = W.drawnH ? W.drawnH(t, cx, cz) : w.terrain.heightAt(cx, cz); if (g > -1e8) gy = Math.max(gy - 30, g); }
      cam.position.set(-cx, gy + up, cz); cam.lookAt(-t.X[j], t.Y[j] + 0.6, t.Z[j]); if (wc) { const k = C.nearest(t, WP.x, WP.z), dx = t.X[k] - WP.x, dz = t.Z[k] - WP.z, L = Math.hypot(dx, dz) || 1, q0 = Math.max(WP.rx, WP.rz) * 1.25, px0 = WP.x + dx / L * q0, pz0 = WP.z + dz / L * q0, g = w.terrain.heightAt(px0, pz0); cam.position.set(-px0, Math.max(g, WP.yw) + 2.4, pz0); cam.lookAt(-WP.x + dx / L * 8, WP.yw - 0.5, WP.z - dz / L * 8); }
      cam.updateMatrixWorld(true); w.sky.position.copy(cam.position); if (w.ridges) { w.ridges.position.x = cam.position.x; w.ridges.position.z = cam.position.z; } if (w.ridges && w.ridges.userData.track3) w.ridges.position.set(0,0,0);
      sc.updateMatrixWorld(true); if (w.cells && W.cullScenery) W.cullScenery(w, cam, q.fogFar * (w.fogMul || 1));
      R.info.reset(); R.render(sc, cam); const inf = { calls: R.info.render.calls, tris: R.info.render.triangles };
      if (TM) { const ms = []; for (let r = 0; r < 5; r++) { const a = performance.now(); R.render(sc, cam); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); ms.push(performance.now() - a); } ms.sort((a, b) => a - b); inf.ms = Math.round(ms[2]); }
      outp.cams.push(inf); if (SH) outp.shots.push(window.__cv.toDataURL('image/jpeg', 0.9)); }
    outp.progs = R.info.programs.length; outp.geos = R.info.memory.geometries;
    sc.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => m.dispose()); }); return outp;
  }, [k, qn, SH, TM]).catch(e => ({ err: String(e).slice(0, 400) }));
  if (r.err) { console.log(k, r.err); continue; }
  r.shots.forEach((s, i) => fs.writeFileSync(`${out}/${k}_${i}.jpg`, Buffer.from(s.split(',')[1], 'base64'))); delete r.shots; res[k] = r;
  console.log(k.padEnd(12), 'build', r.buildMs, '|', r.cams.map(c => `${c.calls}c ${(c.tris / 1000).toFixed(0)}k ${c.ms || '-'}ms`).join(' | '));
}
fs.writeFileSync(`${out}/m_${qn}.json`, JSON.stringify(res)); console.log('errors', JSON.stringify([...new Set(errs)].slice(0, 5))); await br.close();
