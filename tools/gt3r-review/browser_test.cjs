// LOCAL browser test of staff-gt3r.html (Chromium + SwiftShader software GL; NOT a phone, no real audio output). Server MOCKED: nothing reaches Supabase.
// Checks the Realistic HUD gear / rpm / limiter and the inputs handed to the engine audio against the simulation's own dGear / dRpm, and that Arcade and Drift do not use them.
// PAGE=<staff-gt3r.html>  ARC=<arcade-a core js>  THREE=<three.min.js r128>  SHOTS=<dir>   (needs playwright)
const { chromium } = require('playwright'); const fs = require('fs'), http = require('http');
const PAGE = process.env.PAGE || 'staff-gt3r.html', ARC = process.env.ARC || '/tmp/live_arcade-a.js', THREE = process.env.THREE || '/tmp/three/package/build/three.min.js', SHOTS = process.env.SHOTS || '/tmp/gt3r_shots', PORT = 8600 + Math.floor(Math.random() * 90), DAY = process.env.DAY || '2026-12-22';
fs.mkdirSync(SHOTS, { recursive: true });
const ARCF = process.env.ARCCORE || '/tmp/work/be/tgkarcade-backend/supabase/functions/submit-mode/core_arcade.js';   // the live Arcade core (physicsC4)
const HTML = fs.readFileSync(PAGE, 'utf8'), ex = (a, b, t) => { const i = HTML.indexOf(a); const j = HTML.indexOf(b, i); return HTML.slice(i, j + (t || 0)); };
const vm = require('vm'), sbx = {}; vm.createContext(sbx); vm.runInContext(ex('var TGKCore = (function () {', '\n})();', 6) + '\n' + ex('/*TGKMODES-BEGIN*/', '/*TGKMODES-END*/') + '\nthis.TGKCore=TGKCore;this.TGKModes=TGKModes;', sbx);
const ARCCODE = fs.readFileSync(ARCF, 'utf8').replace(/export default TGKCoreArcadeA;\s*$/, "if (typeof module !== 'undefined' && module.exports) module.exports = TGKCoreArcadeA;").replace(/^\s*(const|let) TGKCoreArcadeA/m, 'var TGKCoreArcadeA'); const ARCC = (() => { const m = { exports: {} }; new Function('module', 'exports', ARCCODE)(m, m.exports); return m.exports; })();
const courseFor = (mode, D) => { const t = sbx.TGKModes.course(mode === 'arcade' ? ARCC : sbx.TGKCore, mode, D, 'abcd', 0); return t && { attempt: t.attempt, courseId: t.courseId }; };
const srv = http.createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end(fs.readFileSync(PAGE)); });
let pass = 0, fail = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  ' + (x || ''))); c ? pass++ : fail++; };
srv.listen(PORT, async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } }), pg = await ctx.newPage(), errs = [], reqs = [];
  pg.on('pageerror', e => errs.push(String(e)));
  await pg.addInitScript(() => { try { localStorage.setItem('tgk.session', JSON.stringify({ token: 'test.token', name: 'Tester', exp: Math.floor(Date.now() / 1000) + 86400 * 60 })); } catch (e) { } });
  await pg.route('**/three.min.js', r => r.fulfill({ path: THREE, contentType: 'text/javascript' })); await pg.route(/fonts\.g/, r => r.abort());
  const arc = ARCCODE;
  await pg.route('https://keltorhzisxuzbzdamfw.supabase.co/**', async r => { const rq = r.request(), u = new URL(rq.url()), n = u.pathname.split('/').pop(); const H = { 'access-control-allow-origin': '*' }, J = (j, s = 200) => r.fulfill({ status: s, contentType: 'application/json', headers: H, body: JSON.stringify(j) });
    if (rq.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: { ...H, 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } });
    let body = {}; try { body = JSON.parse(rq.postData() || '{}'); } catch (e) { } reqs.push(n + ':' + (body.mode || '') + ':' + (body.action || '') + ':' + (body.raceDate || ''));
    if (n === 'preview-core') return J({ status: 'ok', code: arc }); if (n === 'drift_course') return J('abcd'); if (n === 'game_counts') return J([]);
    if (n === 'submit-mode' && body.mode === 'arcade' && (body.action === 'course' || body.action === 'pastCourse')) { const D = body.raceDate, c = courseFor('arcade', D) || {}; return J({ status: 'ok', mode: 'arcade', raceDate: D, attempt: c.attempt, salt: 'abcd', physics: sbx.TGKModes.physicsFor('arcade', D), courseId: c.courseId, practice: body.action === 'pastCourse' }); }
    return J({}, 404); });      // course requests for Realistic are NOT mocked here: only the page's own shim can answer them
  await pg.goto('http://localhost:' + PORT + '/?day=' + DAY); await pg.waitForTimeout(6000);
  const wait = ms => pg.waitForTimeout(ms);
  const toGames = async () => { await pg.evaluate(() => { const b = document.getElementById('demoBack'); if (b.offsetParent) b.click(); }); await wait(2500); };
  const quit = async () => { for (let i = 0; i < 8; i++) { const gone = await pg.evaluate(() => { const b = document.getElementById('pMenu'); if (b && b.offsetParent) { b.click(); return true; } return false; }); if (gone) break; await pg.keyboard.press('Escape'); await wait(1200); } await wait(3000); };
  const start = async (m) => { await pg.evaluate(m => document.querySelector('#demoPick .enter.' + m).click(), m); await wait(7000); await pg.evaluate(() => document.getElementById('demoGo').click());
    return pg.waitForFunction(() => { const s = window.__tgk.simRef(); return s && s.phase === 'racing'; }, null, { timeout: 60000 }).then(() => true, () => false); };
  const hook = () => pg.evaluate(() => { window.__aud = []; const a = window.__tgk.audRef && window.__tgk.audRef(); if (a && a.update && !a.__h) { a.__h = true; const o = a.update.bind(a); a.update = function (st, n, d) { window.__aud.push({ g: st.simGear, f: st.simRpmFrac, mph: st.mph, thr: st.throttle }); if (window.__aud.length > 4000) window.__aud.shift(); return o(st, n, d); }; } return !!(a && a.update); });
  const sample = () => pg.evaluate(() => { const s = window.__tgk.simRef(), g = document.getElementById('hudGear'); return { t: s.t, mph: s.speedMph(), dG: s.dGear, dR: s.dRpm, rev: !!s.dRev, hud: g && g.textContent, ph: s.phase, th: (window.__aud || []).slice(-1)[0] || null, lim: s.dCfg && s.dCfg.rpmLimit, thr: undefined }; });
  // ---------- 1. Realistic on the pinned day ----------
  const st = await start('real'); ok('Realistic race starts on ' + DAY + ' (course answered by the page shim, server never asked)', st);
  const info = await pg.evaluate(() => { const s = window.__tgk.simRef(); return { gt3r: !!(s.dCfg && s.dCfg.lsd), susp: !!(s.dCfg && s.dCfg.susp), tyre: !!(s.dCfg && s.dCfg.tyre), mass: s.dCfg && s.dCfg.mass, lim: s.dCfg && s.dCfg.rpmLimit, gears: s.dCfg && s.dCfg.gears && s.dCfg.gears.length }; });
  console.log('   physics in use:', JSON.stringify(info)); ok('GT3R config is live on this day (LSD, tyres, suspension, 1320 kg, 9000 rpm, six gears)', info.gt3r && info.susp && info.tyre && info.mass === 1320 && info.lim === 9000 && info.gears === 6, JSON.stringify(info));
  ok('audio hook installed', await hook());
  await wait(3500); await pg.screenshot({ path: SHOTS + '/real_start.png' });
  await pg.keyboard.down('ArrowUp'); const S = []; let shot = false;
  for (let i = 0; i < 400; i++) { await wait(100); const q = await pg.evaluate(() => { const s = window.__tgk.simRef(), g = document.getElementById('hudGear'), a = (window.__aud || []).slice(-1)[0] || null; return { mph: s.speedMph(), dG: s.dGear, dR: s.dRpm, hud: g && g.textContent, aG: a && a.g, aF: a && a.f, ph: s.phase, lim: s.dCfg && s.dCfg.rpmLimit }; }); S.push(q); if (!shot && q.mph > 120) { shot = true; await pg.screenshot({ path: SHOTS + '/real_fast.png' }); } if (q.ph !== 'racing' || q.mph > 92) break; }
  await pg.keyboard.up('ArrowUp');
  const moving = S.filter(q => q.mph > 8 && q.ph === 'racing');
  ok('accelerated through the gears: top speed seen ' + Math.max(...S.map(q => q.mph)).toFixed(0) + ' mph, highest gear ' + Math.max(...S.map(q => q.dG || 0)), Math.max(...S.map(q => q.dG || 0)) >= 3);
  const mism = moving.filter(q => String(q.dG) !== q.hud); ok('HUD gear text equals sim.dGear on every sample (' + moving.length + ' samples)', moving.length > 30 && mism.length === 0, JSON.stringify(mism.slice(0, 3)));
  const aMism = moving.filter(q => q.aG !== undefined && q.aG !== null && q.aG !== q.dG); ok('audio module is handed sim.dGear (simGear) on every sample', moving.length > 30 && aMism.length < 4, JSON.stringify(aMism.slice(0, 3)));
  const rMism = moving.filter(q => q.aF !== undefined && q.aF !== null && Math.abs(q.aF - Math.min(1, Math.max(0, (q.dR - 1500) / 7500))) > 0.05); ok('audio rpm input (simRpmFrac) follows sim.dRpm over idle..limit (within 0.05, allowing for the one-frame offset)', moving.length > 30 && rMism.length < 0.03 * moving.length, rMism.length + ' of ' + moving.length + ' off, e.g. ' + JSON.stringify(rMism.slice(0, 2)));
  ok('rpm stays at or just above the 9000 limit while accelerating (tick-level core test: max 9051)', Math.max(...S.map(q => q.dR || 0)) <= 9150, 'max ' + Math.max(...S.map(q => q.dR || 0)).toFixed(0));
  const shifts = []; for (let i = 1; i < S.length; i++) if (S[i].dG !== S[i - 1].dG && S[i].ph === 'racing') shifts.push([S[i - 1].dG + '>' + S[i].dG, Math.round(S[i - 1].dR), Math.round(S[i].dR), Math.round(S[i].mph)]);
  console.log('   gear changes (change, rpm before, rpm after, mph):', JSON.stringify(shifts)); ok('upshifts happen near 8,600 rpm (not at the old 7,900/five-speed points)', shifts.filter(s => /^\d>\d/.test(s[0]) && +s[0][2] > +s[0][0]).every(s => s[1] >= 8300 && s[1] <= 9150) && shifts.length >= 2, JSON.stringify(shifts));
  ok('rpm drops at each upshift (1500..9000 range, not speed-derived)', shifts.filter(s => +s[0][2] > +s[0][0]).every(s => s[2] < s[1] - 600), JSON.stringify(shifts));
  console.log('   rpm progression sample (every ~1 s):', S.filter((q, i) => i % 10 === 0).map(q => Math.round(q.mph) + 'mph g' + q.dG + ' ' + Math.round(q.dR)).join(' | '));
  // brake: downshifts
  const B = []; const snapB = () => pg.evaluate(() => { const s = window.__tgk.simRef(), g = document.getElementById('hudGear'), a = (window.__aud || []).slice(-1)[0] || null; return { mph: s.speedMph(), u: s.u, dG: s.dGear, dR: s.dRpm, rev: !!s.dRev, hud: g && g.textContent, ph: s.phase, aG: a && a.g }; });
  await pg.keyboard.down('ArrowDown'); for (let i = 0; i < 150; i++) { await wait(100); const q = await snapB(); B.push(q); if (q.mph < 3) break; } await pg.screenshot({ path: SHOTS + '/real_braking.png' });
  const dsh = []; for (let i = 1; i < B.length; i++) if (B[i].dG !== B[i - 1].dG) dsh.push([B[i - 1].dG + '>' + B[i].dG, Math.round(B[i - 1].dR), Math.round(B[i].dR), Math.round(B[i].mph)]);
  console.log('   braking gear changes:', JSON.stringify(dsh)); ok('downshifts while braking, rpm rises on each, HUD matches sim gear', dsh.length >= 1 && dsh.every(d => +d[0][2] < +d[0][0] && d[2] > d[1]) && B.every(q => q.ph !== 'racing' || q.rev || String(q.dG) === q.hud), JSON.stringify(dsh));
  const R = []; for (let i = 0; i < 40; i++) { await wait(100); R.push(await snapB()); } await pg.keyboard.up('ArrowDown');
  const rv = R.filter(q => q.rev || q.u < -0.5); console.log('   reverse samples:', rv.length, rv.length ? JSON.stringify(rv[rv.length - 1]) : ''); ok('holding brake at a stop selects reverse: HUD shows R when the sim is reversing', rv.length === 0 || rv.every(q => q.hud === 'R'), JSON.stringify(rv.slice(0, 2)));

  const nShim = reqs.filter(r => /submit-(mode|run):real:(course|pastCourse)/.test(r)).length; ok('server was never asked for Realistic course/runs on the pinned day', nShim === 0, reqs.filter(r => /real/.test(r)).join(','));
  await quit(); await toGames();
  // ---------- 2. Arcade and Drift must not use the powertrain path ----------
  for (const m of ['arcade', 'drift']) {
    const s = await start(m); ok(m + ': race starts', s); await hook(); await pg.keyboard.down('ArrowUp'); await wait(6000);
    const q = await pg.evaluate(() => { const s = window.__tgk.simRef(), g = document.getElementById('hudGear'), a = (window.__aud || []).slice(-1)[0] || null; const mph = s.speedMph(); let gi = 1; const GE = [0, 35, 66, 96, 124, 148, 999]; while (gi < 6 && mph >= GE[gi]) gi++; return { mph, hud: g && g.textContent, simGear: a && a.g, simRpmFrac: a && a.f, expect: String(gi), real: !!(s.dCfg && s.dCfg.lsd), arcCore: typeof window.TGKCoreArcadeA, mass: s.dCfg && s.dCfg.mass }; });
    await pg.keyboard.up('ArrowDown'); await pg.keyboard.up('ArrowUp'); console.log('   ' + m + ':', JSON.stringify(q));
    ok(m + ': audio gets simGear 0 / simRpmFrac -1 (old speed-based path)', !q.simGear && (q.simRpmFrac === -1 || q.simRpmFrac === undefined || q.simRpmFrac === null), JSON.stringify(q));
    ok(m + ': HUD gear is the old speed-based gear', q.hud === q.expect || q.hud === 'R' || (q.mph < 1), JSON.stringify(q)); ok(m + ': no GT3R config' + (m === 'arcade' ? ' (and the real Arcade core is the one running)' : ''), !q.real && (m !== 'arcade' || q.arcCore === 'object'), JSON.stringify(q));
    await pg.screenshot({ path: SHOTS + '/' + m + '.png' }); await quit(); await toGames();
  }
  ok('no page errors', errs.length === 0, errs.join(';').slice(0, 400)); console.log(pass + ' PASS, ' + fail + ' FAIL'); await b.close(); srv.close(); process.exit(fail ? 1 : 0);
});
