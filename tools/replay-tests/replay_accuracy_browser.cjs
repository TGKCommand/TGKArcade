// LOCAL browser test (Chromium + SwiftShader; NOT a phone, NOT a manual drive). Server MOCKED. For Arcade, Real and Drift:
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
// served copy only: expose the recorder and the replay launcher to the test (the shipped file is unchanged by this)
const HOOKS = [['  var recorder = {', '  var recorder = window.__rec = {'], ['  function openReplay(run) {', '  window.__openReplay = function (r) { return openReplay(r); }; window.__rvState = function () { return rv ? { ended: rv.ended, endTick: rv.endTick, goTick: rv.goTick } : null; };\n  function openReplay(run) {']];
const srv = http.createServer((q, r) => { let h = fs.readFileSync(INDEX, 'utf8'); for (const [a, b] of HOOKS) { if (!h.includes(a)) { r.end('NOHOOK ' + a); return; } h = h.replace(a, b); } r.setHeader('content-type', 'text/html'); r.end(h); });
const TODAY = new Date(Date.now() - 6 * 3600e3).toISOString().slice(0, 10), D1 = new Date(Date.parse(TODAY + 'T12:00:00Z') - 864e5).toISOString().slice(0, 10);
let pass = 0, fail = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  ' + (x || ''))); c ? pass++ : fail++; };
const DRIVE_MS = +(process.env.DRIVE_MS || 40000), results = [];
srv.listen(PORT, async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const code = fs.readFileSync(ARC, 'utf8');
  async function scenario(mode, enter) {
    const ctx = await b.newContext({ viewport: { width: 480, height: 300 } }), pg = await ctx.newPage(), errs = [];
    pg.on('pageerror', e => errs.push(String(e)));
    await pg.addInitScript(() => { try { localStorage.setItem('tgk.session', JSON.stringify({ token: 'test.token', name: 'Tester', exp: Math.floor(Date.now() / 1000) + 86400 })); localStorage.setItem('tgk.ghost', '0'); localStorage.setItem('tgk.quality', 'low'); } catch (e) { } });
    await pg.route('**/three.min.js', r => r.fulfill({ path: '/tmp/work/node_modules/three/build/three.min.js', contentType: 'text/javascript' })); await pg.route(/fonts\.g/, r => r.abort());
    await pg.route('https://keltorhzisxuzbzdamfw.supabase.co/**', async r => { const rq = r.request(), u = new URL(rq.url()), n = u.pathname.split('/').pop(); const H = { 'access-control-allow-origin': '*' }, J = (j, s = 200) => r.fulfill({ status: s, contentType: 'application/json', headers: H, body: JSON.stringify(j) });
      if (rq.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: { ...H, 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } });
      let body = {}; try { body = JSON.parse(rq.postData() || '{}'); } catch (e) { }
      if (n === 'preview-core') return J({ status: 'ok', code }); if (n === 'drift_course') return J('abcd'); if (n === 'game_counts') return J([]);
      if (n === 'submit-mode') { if (body.action === 'course' || body.action === 'pastCourse') { const D = body.raceDate, phys = { arcade: D >= '2026-12-05' ? 'arcade-a-stable.1' : 'arcade-a-dec3-exact.1', real: 'gt3-8e944eb7' }[body.mode]; return J({ status: 'ok', mode: body.mode, raceDate: D, attempt: (courseFor(body.mode, D) || {}).attempt, salt: 'abcd', physics: phys, courseId: (courseFor(body.mode, D) || {}).courseId, practice: body.action === 'pastCourse' }); } return J({ status: 'ok', rows: [], total: 0 }); }
      return J({}, 404); });
    await pg.goto('http://localhost:' + PORT + '/'); await pg.waitForTimeout(6000);
    const R = { mode };
    try {
      await enter(pg);
      // trace every physics step of the live drive (instance wrapper: reads the state after each step, changes nothing)
      await pg.waitForFunction(() => { const s = window.__tgk.simRef(); return s && s.phase === 'countdown' && document.body.classList.contains('racing'); }, null, { timeout: 40000 });
      R.track = await pg.evaluate(() => { const s = window.__tgk.simRef(); window.__T = []; window.__hook = function (s) { if (s.__hooked) return; s.__hooked = 1; const o = s.step; s.step = function (bits) { const ev = o.call(this, bits); window.__T.push([this.tick, bits, this.x, this.z, this.yaw, this.u, this.v, this.r, this.phase]); return ev; }; }; window.__hook(s); return { mode: s.track.mode || (s.track.drift ? 'drift' : '?'), physics: s.track.physics || null, cd: s.cdTicks }; });
      // the scripted driver: real keydown/keyup events. Rapid left/right corrections every 2-5 frames, throttle lifts, brake and handbrake taps.
      await pg.evaluate((ms) => new Promise(res => { let seed = 12345; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648; const held = {}; const set = (c, on) => { if (!!held[c] === on) return; held[c] = on; window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code: c, bubbles: true })); };
        const t0 = performance.now(); let steer = 0, until = 0; const iv = setInterval(() => { const t = performance.now() - t0; if (t > ms) { clearInterval(iv); ['KeyW', 'KeyS', 'KeyA', 'KeyD', 'Space'].forEach(c => set(c, false)); res(); return; }
          if (t > until) { steer = rnd() < 0.15 ? 0 : (rnd() < 0.5 ? -1 : 1); until = t + 25 + rnd() * 60; } set('KeyA', steer < 0); set('KeyD', steer > 0);
          const ph = (t % 2400) / 2400; set('KeyW', ph < 0.75 || (ph > 0.9 && rnd() < 0.5)); set('KeyS', ph > 0.78 && ph < 0.86); set('Space', ph > 0.86 && ph < 0.9 || rnd() < 0.03); }, 7); }), DRIVE_MS + 3000);
      const live = await pg.evaluate(() => { const T = window.__T; window.__T = []; const s0 = window.__tgk.simRef(); window.__liveTrack = s0.track; return { T, log: window.__rec.log.map(e => e.slice()), cd: s0.cdTicks, sig: s0.track.sig }; });
      await pg.keyboard.press('Escape'); await pg.waitForTimeout(500); await pg.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => /quit to menu/i.test(x.innerText) && x.offsetParent); if (b) b.click(); }); await pg.waitForTimeout(2500);
      // open that recording in the real replay viewer and let the real game loop play it to the end
      await pg.evaluate(([log, cd, drift]) => { window.__T = []; window.__openReplay({ log, cd, ms: 60000, score: 0, drift: !!drift, name: 'Accuracy test', hex: '#336699', car: 'sentinel', garage: null }); window.__hook(window.__tgk.simRef()); }, [live.log, live.cd, mode === 'drift']);
      await pg.waitForFunction(() => { const r = window.__rvState(); return r && window.__tgk.simRef().tick >= r.endTick; }, null, { timeout: DRIVE_MS + 60000 }).catch(() => { });
      const rep = await pg.evaluate(() => window.__T); R.sameTrack = await pg.evaluate(() => window.__tgk.simRef().track === window.__liveTrack); R.sigLive = live.sig; R.sigReplay = await pg.evaluate(() => window.__tgk.simRef().track.sig); 
      // the same recording re-driven on a brand-new simulation (what the server verifies and what ghosts use)
      const HT = await pg.evaluate(([log, cd, end]) => { const s0 = window.__tgk.simRef(), h = new s0.constructor(window.__liveTrack); h.cdTicks = cd; h.reset(); const o = []; let li = 0, b = 0; for (let k = 1; k <= end; k++) { while (li < log.length && log[li][0] <= k) { b = log[li][1]; li++; } h.step(b); o.push([h.tick, b, h.x, h.z, h.yaw, h.u]); } return o; }, [live.log, live.cd, live.T[live.T.length - 1][0]]);
      { const L0 = new Map(live.T.map(e => [e[0], e])); let f = null; for (const e of HT) { const a = L0.get(e[0]); if (a && (a[2] !== e[2] || a[3] !== e[3] || a[4] !== e[4] || a[5] !== e[5])) { f = { tick: e[0], live: a.slice(0, 6), fresh: e }; break; } } R.freshVsLive = f; }
      // compare tick by tick over every tick both traces cover
      const L = new Map(live.T.map(e => [e[0], e])), cmp = rep.filter(e => L.has(e[0]));
      let first = null, maxd = 0, bitsDiff = 0; for (const e of cmp) { const a = L.get(e[0]); if (a[1] !== e[1]) bitsDiff++; const d = Math.max(Math.abs(a[2] - e[2]), Math.abs(a[3] - e[3])); if (d > maxd) maxd = d; if (first === null && (d > 0 || a[4] !== e[4] || a[5] !== e[5] || a[1] !== e[1])) first = { tick: e[0], live: a, replay: e }; }
      const racing = live.T.filter(e => e[8] === 'racing').length, changes = live.log.length, steerFlips = live.log.filter((e, i) => i && ((e[1] & 12) !== (live.log[i - 1][1] & 12))).length;
      Object.assign(R, { log: live.log, cdBits: live.T.filter(e => e[8] === 'countdown').map(e => [e[0], e[1]]), repFirst: rep.slice(0, 3), liveTicks: live.T.length, racingTicks: racing, recordedChanges: changes, steerChanges: steerFlips, hb: live.log.some(e => e[1] & 16), brk: live.log.some(e => e[1] & 2), compared: cmp.length, bitsDiff, maxPosDiffM: maxd, first, liveEnd: live.T[live.T.length - 1], repAtSameTick: rep.find(e => e[0] === live.T[live.T.length - 1][0]) });
      ok(mode + ': drive was really driven (racing ticks > 1000, >60 steering changes, brake and handbrake used)', racing > 1000 && steerFlips > 60 && R.hb && R.brk, JSON.stringify({ racing, steerFlips, hb: R.hb, brk: R.brk }));
      // the green-light tick itself is stepped inside the viewer's jump to the start, before the trace is attached, so the comparison starts the tick after it
      const need = live.T.filter(e => e[8] !== 'countdown' && e[0] > live.cd).length; ok(mode + ': replay compared on every tick from the green light to the end of the drive (' + cmp.length + ' ticks)', cmp.length >= need, cmp.length + ' of ' + need);
      ok(mode + ': replay fed the physics the same input on every tick', bitsDiff === 0, bitsDiff + ' ticks differ');
      ok(mode + ': replay position/heading/speed identical to the original drive on every tick', first === null, JSON.stringify(first));
      ok(mode + ': same course object for drive and replay', R.sameTrack === true);
      ok(mode + ': original drive identical to a fresh re-drive of its recording (the server check)', R.freshVsLive === null, JSON.stringify(R.freshVsLive));
    } catch (e) { ok(mode + ' (harness error)', false, String(e).slice(0, 400)); }
    ok(mode + ': no page errors', errs.length === 0, errs.join(';').slice(0, 300)); results.push(R); await ctx.close();
  }
  const viaBoard = g => async pg => { await pg.evaluate(([g, d]) => window.__tgkOpenBoard(g, false, d), [g, D1]); await pg.waitForTimeout(1200); await pg.evaluate(() => document.getElementById('dbDrive').click()); await pg.waitForFunction(() => { const x = document.getElementById('demoGo'); return x && x.offsetParent !== null; }, null, { timeout: 45000 }); await pg.waitForTimeout(500); await pg.evaluate(() => document.getElementById('demoGo').click()); };
  const only = (process.env.MODES || 'arcade,real,drift').split(',');
  if (only.includes('arcade')) await scenario('arcade', viaBoard('arcade'));
  if (only.includes('real')) await scenario('real', viaBoard('real'));
  if (only.includes('drift')) await scenario('drift', async pg => { await pg.evaluate(() => window.__tgk.setDriftTest()); await pg.waitForTimeout(3000); await pg.keyboard.press('Enter'); });
  fs.writeFileSync(process.env.OUT || '/tmp/rp/replay_accuracy.json', JSON.stringify(results.map(r => ({ ...r })), null, 1));
  console.log(pass + ' PASS, ' + fail + ' FAIL'); await b.close(); srv.close(); process.exit(fail ? 1 : 0);
});
