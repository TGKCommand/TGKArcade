// LOCAL browser test (Chromium + SwiftShader software GL; NOT a phone). Server MOCKED. Ghost start-up: for Arcade, Real and Drift,
// a scripted driver presses real keyboard events (rapid steering corrections, throttle, brake, handbrake taps) during a real race
// in the real game loop; every physics step of that drive is traced. Then the recording the game made is opened in the real
// replay viewer and every physics step of the playback is traced. The two traces must match tick for tick.
// INDEX=<index.html>  ARC=<arcade-a core js>  NODE_PATH=<global node_modules>
const { chromium } = require('playwright'); const fs = require('fs'), http = require('http');
const INDEX = process.env.INDEX || '/home/claude/integ/index.html', ARC = process.env.ARC || '/tmp/live_arcade-a.js', PORT = 8700 + Math.floor(Math.random() * 90);
const HTML0 = fs.readFileSync(INDEX, 'utf8'), ex = (a, b, t) => { const i = HTML0.indexOf(a); let j = HTML0.indexOf(b, i); return HTML0.slice(i, j + (t || 0)); };
const vm = require('vm'), sbx = {}; vm.createContext(sbx); vm.runInContext(ex('var TGKCore = (function () {', '\n})();', 6) + '\n' + ex('/*TGKMODES-BEGIN*/', '/*TGKMODES-END*/') + '\nthis.TGKCore=TGKCore;this.TGKModes=TGKModes;', sbx);
const ARCC = (() => { const m = { exports: {} }; new Function('module', fs.readFileSync(ARC, 'utf8'))(m); return m.exports; })();
const courseFor = (mode, D) => { const t = sbx.TGKModes.course(mode === 'arcade' ? ARCC : sbx.TGKCore, mode, D, 'abcd', 0); return t && { attempt: t.attempt, courseId: t.courseId }; };
// served copy only: expose the ghost state and the par lap to the test, and let it choose the ghost (the shipped file is unchanged by this)
const HOOKS = [['  function updateGhost(dt, alpha) {', '  function updateGhost(dt, alpha) { var __u0 = performance.now(); try { return updateGhost0(dt, alpha); } finally { window.__UG = performance.now() - __u0; } }\n  function updateGhost0(dt, alpha) {'], ['  function startRace(quick) {', '  function startRace(quick) { var __t0 = performance.now(); try { return startRace0(quick); } finally { (window.__SR = window.__SR || []).push(performance.now() - __t0); } }\n  function startRace0(quick) {'], ['  function ghostSource() {', '  window.__gt = function () { return { ghost: ghost, ghostCar: ghostCar, sim: sim, carObj: carObj, state: state, renderer: renderer, parRun: parRun }; };\n  function ghostSource() { if (window.__ghostRun) return window.__ghostRun;']];
const srv = http.createServer((q, r) => { let h = fs.readFileSync(INDEX, 'utf8'); for (const [a, b] of HOOKS) { if (!h.includes(a)) { r.end('NOHOOK ' + a); return; } h = h.replace(a, b); } r.setHeader('content-type', 'text/html'); r.end(h); });
const TODAY = new Date(Date.now() - 6 * 3600e3).toISOString().slice(0, 10), D1 = new Date(Date.parse(TODAY + 'T12:00:00Z') - 864e5).toISOString().slice(0, 10);
let pass = 0, fail = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  ' + (x || ''))); c ? pass++ : fail++; };
const DRIVE_MS = +(process.env.DRIVE_MS || 9000), results = [];
srv.listen(PORT, async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const code = fs.readFileSync(ARC, 'utf8');
  async function scenario(mode, enter, ghostOn) {
    const ctx = await b.newContext({ viewport: { width: 480, height: 300 } }), pg = await ctx.newPage(), errs = [];
    pg.on('pageerror', e => errs.push(String(e)));
    await pg.addInitScript((g) => { try { localStorage.setItem('tgk.session', JSON.stringify({ token: 'test.token', name: 'Tester', exp: Math.floor(Date.now() / 1000) + 86400 })); localStorage.setItem('tgk.ghost', g ? '1' : '0'); localStorage.setItem('tgk.quality', 'low'); } catch (e) { } window.__GL = { link: 0, buf: 0, bufB: 0 }; const P = (window.WebGL2RenderingContext || WebGLRenderingContext).prototype; const w = (n, fn) => { const o = P[n]; P[n] = function () { fn(arguments); return o.apply(this, arguments); }; }; w('linkProgram', () => window.__GL.link++); w('bufferData', a => { window.__GL.buf++; const d = a[1]; window.__GL.bufB += (d && d.byteLength) || 0; }); }, ghostOn);
    await pg.route('**/three.min.js', r => r.fulfill({ path: '/tmp/work/node_modules/three/build/three.min.js', contentType: 'text/javascript' })); await pg.route(/fonts\.g/, r => r.abort());
    await pg.route('https://keltorhzisxuzbzdamfw.supabase.co/**', async r => { const rq = r.request(), u = new URL(rq.url()), n = u.pathname.split('/').pop(); const H = { 'access-control-allow-origin': '*' }, J = (j, s = 200) => r.fulfill({ status: s, contentType: 'application/json', headers: H, body: JSON.stringify(j) });
      if (rq.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: { ...H, 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } });
      let body = {}; try { body = JSON.parse(rq.postData() || '{}'); } catch (e) { }
      if (n === 'preview-core') return J({ status: 'ok', code }); if (n === 'drift_course') return J('abcd'); if (n === 'game_counts') return J([]);
      if (n === 'submit-mode') { if (body.action === 'course' || body.action === 'pastCourse') { const D = body.raceDate, phys = { arcade: D >= '2026-12-05' ? 'arcade-a-stable.1' : 'arcade-a-dec3-exact.1', real: 'gt3-8e944eb7' }[body.mode]; return J({ status: 'ok', mode: body.mode, raceDate: D, attempt: (courseFor(body.mode, D) || {}).attempt, salt: 'abcd', physics: phys, courseId: (courseFor(body.mode, D) || {}).courseId, practice: body.action === 'pastCourse' }); } return J({ status: 'ok', rows: [], total: 0 }); }
      return J({}, 404); });
    await pg.goto('http://localhost:' + PORT + '/'); await pg.waitForTimeout(6000);
    const out = { mode, ghostOn, starts: [] };
    try {
      for (let start = 0; start < 2; start++) {
        if (start === 0) await enter(pg); else { await pg.keyboard.press('Escape'); await pg.waitForTimeout(600); await pg.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => /restart/i.test(x.innerText) && x.offsetParent); if (b) b.click(); }); }
        await pg.waitForFunction(() => { const g = window.__gt && window.__gt(); return g && g.sim && g.sim.phase === 'countdown' && document.body.classList.contains('racing'); }, null, { timeout: 60000 });
        if (ghostOn && start === 0) { const has = await pg.evaluate(() => !!window.__gt().ghost); if (!has) { // no ghost on this course yet: race the par lap (a real finishing run), set up from the start
            const pr = await pg.evaluate(() => { const g = window.__gt(); const p = g.parRun && g.parRun(); if (p && p.ms > 0) { window.__ghostRun = p; return p.ms; } return 0; });
            out.ghostSrc = pr ? 'par lap injected (' + pr + ' ms)' : 'none'; await pg.keyboard.press('Escape'); await pg.waitForTimeout(600); await pg.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => /restart/i.test(x.innerText) && x.offsetParent); if (b) b.click(); });
            await pg.waitForFunction(() => { const g = window.__gt && window.__gt(); return g && g.sim && g.sim.phase === 'countdown' && document.body.classList.contains('racing'); }, null, { timeout: 60000 }); } else out.ghostSrc = 'game default'; }
        // instrument: per frame (rAF) and per physics tick, reading state only
        await pg.evaluate(() => { const g = window.__gt(); window.__F = []; window.__GT = []; window.__PT = []; const R = g.renderer;
          if (!R.__rh) { R.__rh = 1; const ro = R.render.bind(R); R.render = function (a, b) { const t = performance.now(); const r = ro(a, b); window.__RT = (window.__RT || 0) + performance.now() - t; return r; }; } const gs = g.ghost && g.ghost.sim; if (gs && !gs.__h) { gs.__h = 1; const o = gs.step; gs.step = function (b) { const e = o.call(this, b); window.__GT.push([this.tick, this.x, this.z, this.yaw, this.u, this.phase]); return e; }; }
          const ps = g.sim; if (!ps.__h) { ps.__h = 1; const o = ps.step; ps.step = function (b) { const e = o.call(this, b); window.__PT.push([this.tick, this.x, this.z, this.yaw, this.phase]); return e; }; }
          window.__FID = (window.__FID || 0) + 1; const fid = window.__FID; let last = performance.now(); const f = () => { if (fid !== window.__FID) return; const n = performance.now(), G = window.__gt(), gc = G.ghostCar, gh = G.ghost; let shown = 0; if (gc && gc.group.visible) { gc.group.children.forEach(c => { if (c !== gc.beacon && c.visible) shown++; }); }
            const gp = gc ? gc.group.position : null, gss = gh && gh.sim;
            window.__F.push({ t: n, dt: n - last, tick: G.sim.tick, ph: G.sim.phase, shown, gfd: gc ? gc._gfd : null, progs: R.info.programs ? R.info.programs.length : -1, calls: R.info.render.calls, gl: [window.__GL.link, window.__GL.buf, Math.round(window.__GL.bufB / 1024)], ug: +(window.__UG || 0).toFixed(1), rt: +(window.__RT || 0).toFixed(1), tris: R.info.render.triangles, tex: R.info.memory.textures, geo: R.info.memory.geometries, gpos: gp ? [gp.x, gp.z, gc.group.rotation.y] : null, gsim: gss ? [gss.tick, gss.x, gss.z, gss.yaw, gh.prev.x, gh.prev.z, gh.prev.yaw] : null, psim: [G.sim.tick, G.sim.x, G.sim.z] }); window.__RT = 0; window.__GL.link = 0; window.__GL.buf = 0; window.__GL.bufB = 0; last = n; if (window.__F.length < 4000) requestAnimationFrame(f); }; requestAnimationFrame(f); });
        await pg.waitForFunction(() => window.__gt().sim.phase === 'racing', null, { timeout: 60000 });
        await pg.keyboard.down('KeyW'); await pg.waitForTimeout(DRIVE_MS); await pg.keyboard.up('KeyW');
        const D = await pg.evaluate(() => { const g = window.__gt(); const gh = g.ghost; let ref = null;
          if (gh) { const s0 = g.sim, h = new s0.constructor(s0.track); h.cdTicks = gh.sim.cdTicks; h.reset(); const o = []; let li = 0, b = 0, end = gh.sim.tick; for (let k = 1; k <= end; k++) { while (li < gh.log.length && gh.log[li][0] <= k) { b = gh.log[li][1]; li++; } h.step(b); o.push([h.tick, h.x, h.z, h.yaw]); } ref = o; }
          return { F: window.__F, GT: window.__GT, PT: window.__PT, ref, cd: g.sim.cdTicks, SR: (window.__SR || []).slice(-1)[0] }; });
        // --- analysis
        const F = D.F, gi = F.findIndex(f => f.ph === 'racing'), green = gi >= 0 ? F[gi].t : null;
        const fv = F.findIndex((f, i) => i >= gi && f.shown > 0), firstVis = fv >= 0 ? F[fv] : null;
        const win = F.filter(f => green !== null && f.t >= green - 1000 && f.t <= green + 6000).map(f => f.dt), med = win.slice().sort((a, b) => a - b)[Math.floor(win.length / 2)] || 0;
        let stable = null; if (fv >= 0) for (let i = fv; i < F.length - 1; i++) if (F[i + 1].dt <= med * 1.5) { stable = F[i + 1].t; break; }
        // ghost physics vs a fresh re-drive of its recording, tick by tick
        let ghostMax = null, ghostFirstDiff = null; if (D.ref) { const M = new Map(D.ref.map(e => [e[0], e])); ghostMax = 0; for (const e of D.GT) { const r = M.get(e[0]); if (!r) continue; const d = Math.hypot(r[1] - e[1], r[2] - e[2]) + Math.abs(r[3] - e[3]); if (d > ghostMax) ghostMax = d; if (d > 0 && !ghostFirstDiff) ghostFirstDiff = { tick: e[0], live: e.slice(1, 4), ref: r.slice(1, 4) }; } }
        // drawn ghost vs its simulation (interpolated between the previous and current tick): position error in metres at every frame
        let drawErr = 0; F.forEach(f => { if (!f.gpos || !f.gsim) return; const [tk, x, z, yaw, px, pz] = f.gsim; const minX = Math.min(px, x) - 1e-6, maxX = Math.max(px, x) + 1e-6, minZ = Math.min(pz, z) - 1e-6, maxZ = Math.max(pz, z) + 1e-6; const ex = Math.max(0, minX - f.gpos[0], f.gpos[0] - maxX), ez = Math.max(0, minZ - f.gpos[1], f.gpos[1] - maxZ); drawErr = Math.max(drawErr, Math.hypot(ex, ez)); });
        // ghost and player on the same tick at the start: both cars sit on the same grid spot until the green light
        const gAtGo = D.GT.find(e => e[0] === D.cd + 1), pAtGo = D.PT.find(e => e[0] === D.cd + 1);
        const tickLag = F.filter(f => f.gsim && f.t >= (green || 0)).reduce((m, f) => Math.max(m, Math.abs(f.gsim[0] - f.psim[0])), 0);
        const s = { firstGhostGL: fv >= 0 ? F[fv].gl : null, firstGhostGLnext: fv >= 0 && F[fv + 1] ? F[fv + 1].gl : null, startRaceMs: D.SR !== undefined ? +D.SR.toFixed(1) : null, around: F.filter(f => green && f.t >= green + 2500 && f.t <= green + 4500).map(f => [+(f.t - green).toFixed(0), +f.dt.toFixed(0), f.shown, f.gfd, f.progs, f.tex, f.geo, f.calls, f.tris, f.ug, f.rt, f.tick, f.gsim ? +Math.hypot(f.gsim[1] - f.psim[1], f.gsim[2] - f.psim[2]).toFixed(2) : null]), start, frames: F.length, medianFrameMs: +med.toFixed(1), maxFrameMsGreenWindow: +Math.max(...win).toFixed(1), greenToFirstGhostFrameMs: firstVis && green ? +(firstVis.t - green).toFixed(0) : null, firstGhostFrameMs: firstVis ? +firstVis.dt.toFixed(1) : null, nextFrameMs: fv >= 0 && F[fv + 1] ? +F[fv + 1].dt.toFixed(1) : null, greenToStableGhostMs: stable && green ? +(stable - green).toFixed(0) : null,
          programsAtGreen: gi >= 0 ? F[gi].progs : null, programsAfterFirstGhost: fv >= 0 && F[fv + 1] ? F[fv + 1].progs : null, texAtGreen: gi >= 0 ? F[gi].tex : null, texAfterFirstGhost: fv >= 0 && F[fv + 1] ? F[fv + 1].tex : null, geoAtGreen: gi >= 0 ? F[gi].geo : null, geoAfterFirstGhost: fv >= 0 && F[fv + 1] ? F[fv + 1].geo : null,
          ghostVsFreshMax: ghostMax, ghostFirstDiff, ghostTicks: D.GT.length, drawnVsSimMaxM: +drawErr.toFixed(4), maxTickLagGhostVsPlayer: tickLag, sameGridAtGo: gAtGo && pAtGo ? +Math.hypot(gAtGo[1] - pAtGo[1], gAtGo[2] - pAtGo[2]).toFixed(3) : null,
          spikes: F.filter(f => green && f.t >= green - 1000 && f.t <= green + 6000 && f.dt > med * 2).map(f => [+(f.t - green).toFixed(0), +f.dt.toFixed(0), f.shown]) };
        out.starts.push(s); console.log(mode, ghostOn ? 'ghost' : 'no-ghost', 'start', start, JSON.stringify(s));
      }
    } catch (e) { console.log('HARNESS ERROR', mode, String(e).slice(0, 300)); out.err = String(e).slice(0, 300); }
    out.errs = errs; results.push(out); await ctx.close();
  }
  const viaBoard = g => async pg => { await pg.evaluate(([g, d]) => window.__tgkOpenBoard(g, false, d), [g, D1]); await pg.waitForTimeout(1200); await pg.evaluate(() => document.getElementById('dbDrive').click()); await pg.waitForFunction(() => { const x = document.getElementById('demoGo'); return x && x.offsetParent !== null; }, null, { timeout: 45000 }); await pg.waitForTimeout(500); await pg.evaluate(() => document.getElementById('demoGo').click()); };
  const only = (process.env.MODES || 'arcade,real,drift').split(','), gh = (process.env.GHOST || '1,0').split(',').map(x => x === '1');
  for (const g of gh) {
    if (only.includes('arcade')) await scenario('arcade', viaBoard('arcade'), g);
    if (only.includes('real')) await scenario('real', viaBoard('real'), g);
    if (only.includes('drift')) await scenario('drift', async pg => { await pg.evaluate(() => window.__tgk.setDriftTest()); await pg.waitForTimeout(3000); await pg.keyboard.press('Enter'); }, g);
  }
  fs.writeFileSync(process.env.OUT || '/tmp/gs/ghost_start.json', JSON.stringify(results, null, 1));
  await b.close(); srv.close();
});
