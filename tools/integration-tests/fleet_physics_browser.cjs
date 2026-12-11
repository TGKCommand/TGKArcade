// LOCAL desktop browser test (Chromium + SwiftShader software GL, NOT a phone): for each of the seven vehicles, load the real index.html in practice mode
// (no login, no server: every Supabase request is aborted), start the daily race, hold throttle for a fixed time and record the physics state.
// Physics must not depend on the vehicle: every car must end in the same place at the same speed, with no page errors. Also records load/start time and frame time.
// usage: INDEX=<index.html> NODE_PATH=<global node_modules> node fleet_physics_browser.cjs
const { chromium } = require('playwright'); const fs = require('fs'), http = require('http');
const INDEX = process.env.INDEX || '/home/claude/integ/index.html', TJS = process.env.THREE || '/tmp/work/node_modules/three/build/three.min.js';
const CARS = ['sentinel', 'kestrel', 'phantom', 'bastion', 'ember', 'drover', 'corvid', 'starter'];
const srv = http.createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end(fs.readFileSync(INDEX)); }), PORT = 8800 + Math.floor(Math.random() * 90);
srv.listen(PORT, async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] }); const out = []; let fail = 0;
  for (const car of CARS) {
    const pg = await b.newPage({ viewport: { width: 1000, height: 640 } }); const errs = []; pg.on('pageerror', e => errs.push(String(e)));
    await pg.route('**/three.min.js', r => r.fulfill({ path: TJS, contentType: 'text/javascript' })); await pg.route(/fonts\.g|supabase/, r => r.abort());
    await pg.addInitScript(c => { window.__fleet2 = true; window.__mood = 'day'; localStorage.setItem('tgk.garage', JSON.stringify({ v: 1, car: c, decals: [], customs: [], acc: {} })); }, car);
    const t0 = Date.now(); await pg.goto('http://localhost:' + PORT + '/index.html?unlockall'); await pg.waitForSelector('#startBtn', { state: 'attached', timeout: 60000 }); await pg.waitForTimeout(4500); const tLoad = Date.now() - t0;
    const t1 = Date.now(); await pg.evaluate(() => document.getElementById('startBtn').click()); await pg.waitForFunction(() => window.__tgk && window.__tgk.simRef && window.__tgk.simRef(), null, { timeout: 90000 }); const tStart = Date.now() - t1;
    const carId = await pg.evaluate(() => { try { return JSON.parse(localStorage.getItem('tgk.garage')).car; } catch (e) { return '?'; } });
    // wait for the countdown to finish, then hold throttle for 8 s of game time
    await pg.waitForFunction(() => { const s = window.__tgk.simRef(); return s && s.phase === 'racing'; }, null, { timeout: 60000 }); await pg.keyboard.down('ArrowUp');
    const frames = await pg.evaluate(() => new Promise(res => { let n = 0, t = performance.now(), worst = 0, last = t; const f = () => { const now = performance.now(); worst = Math.max(worst, now - last); last = now; n++; if (now - t < 3000) requestAnimationFrame(f); else res({ fps: n / ((now - t) / 1000), worstMs: worst }); }; requestAnimationFrame(f); }));
    // capture the state at an exact tick (the page runs at 2 fps under software GL, so sampling by wall clock would compare different ticks)
    const st = await pg.evaluate(() => new Promise(res => { const s = window.__tgk.simRef(); const orig = s.step.bind(s), T = 600; let done = false; s.step = function (b) { const r = orig(b); if (!done && s.raceTick >= T) { done = true; s.step = orig; res({ ticks: s.raceTick, x: +s.x.toFixed(4), z: +s.z.toFixed(4), u: +s.u.toFixed(4), yaw: +s.yaw.toFixed(5) }); } return r; }; setTimeout(() => { if (!done) res({ ticks: -1, x: 0, z: 0, u: 0, yaw: 0 }); }, 120000); }));
    await pg.keyboard.up('ArrowUp'); out.push({ car: carId, tLoad, tStart, fps: +frames.fps.toFixed(1), worstMs: +frames.worstMs.toFixed(0), st, errs }); await pg.close();
  }
  await b.close(); srv.close(); let ok = true; const ref = out[0];
  for (const o of out) { const same = o.st.x === ref.st.x && o.st.z === ref.st.z && o.st.u === ref.st.u && o.st.yaw === ref.st.yaw && o.st.ticks === ref.st.ticks; if (!same || o.errs.length || o.car !== CARS[out.indexOf(o)]) ok = false; console.log((same && !o.errs.length ? 'PASS ' : 'FAIL ') + o.car.padEnd(9) + ' load ' + o.tLoad + ' ms, start ' + o.tStart + ' ms, ' + o.fps + ' fps (worst frame ' + o.worstMs + ' ms), after ' + o.st.ticks + ' ticks x ' + o.st.x + ' z ' + o.st.z + ' u ' + o.st.u + (o.errs.length ? '  ERRORS ' + o.errs.join(' | ').slice(0, 200) : '')); }
  console.log(ok ? 'ALL ' + CARS.length + ' VEHICLES IDENTICAL PHYSICS, NO PAGE ERRORS' : 'FAILED'); process.exit(ok ? 0 : 1);
});
