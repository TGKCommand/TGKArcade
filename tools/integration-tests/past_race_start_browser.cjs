// LOCAL browser test (Chromium + SwiftShader; NOT a phone). Server MOCKED (nothing reaches Supabase). Checks the past-race practice flow of the demo menu.
// INDEX=<index.html under test>  ARC=<arcade-a core js>  NODE_PATH=<global node_modules>
const { chromium } = require('playwright'); const fs = require('fs'), http = require('http');
const INDEX = process.env.INDEX || '/home/claude/integ/index.html', ARC = process.env.ARC || '/tmp/live_arcade-a.js', PORT = 8500 + Math.floor(Math.random() * 90);
// the mock server must hand out the course number the generator really finds, as the real server does
const HTML = fs.readFileSync(INDEX, 'utf8'), ex = (a, b, t) => { const i = HTML.indexOf(a); let j = HTML.indexOf(b, i); return HTML.slice(i, j + (t || 0)); };
const vm = require('vm'), sbx = {}; vm.createContext(sbx); vm.runInContext(ex('var TGKCore = (function () {', '\n})();', 6) + '\n' + ex('/*TGKMODES-BEGIN*/', '/*TGKMODES-END*/') + '\nthis.TGKCore=TGKCore;this.TGKModes=TGKModes;', sbx);
const ARCC = (() => { const m = { exports: {} }; new Function('module', fs.readFileSync(process.env.ARC || '/tmp/live_arcade-a.js', 'utf8'))(m); return m.exports; })();
const courseFor = (mode, D) => { const t = sbx.TGKModes.course(mode === 'arcade' ? ARCC : sbx.TGKCore, mode, D, 'abcd', 0); return t && { attempt: t.attempt, courseId: t.courseId }; };
const srv = http.createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end(fs.readFileSync(INDEX)); });
const TODAY = new Date(Date.now() - 6 * 3600e3).toISOString().slice(0, 10), shift = n => new Date(Date.parse(TODAY + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10), D1 = shift(-1), D2 = shift(-2);
let pass = 0, fail = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  ' + (x || ''))); c ? pass++ : fail++; };
srv.listen(PORT, async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } }), pg = await ctx.newPage(), errs = [], calls = [];
  pg.on('pageerror', e => errs.push(String(e)));
  await pg.addInitScript(() => { try { localStorage.setItem('tgk.session', JSON.stringify({ token: 'test.token', name: 'Tester', exp: Math.floor(Date.now() / 1000) + 86400 })); } catch (e) { } });
  await pg.route('**/three.min.js', r => r.fulfill({ path: '/tmp/work/node_modules/three/build/three.min.js', contentType: 'text/javascript' })); await pg.route(/fonts\.g/, r => r.abort());
  const code = fs.readFileSync(ARC, 'utf8');
  await pg.route('https://keltorhzisxuzbzdamfw.supabase.co/**', async r => { const rq = r.request(), u = new URL(rq.url()), n = u.pathname.split('/').pop(); const H = { 'access-control-allow-origin': '*' }, J = (j, s = 200) => r.fulfill({ status: s, contentType: 'application/json', headers: H, body: JSON.stringify(j) });
    if (rq.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: { ...H, 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } });
    let body = {}; try { body = JSON.parse(rq.postData() || '{}'); } catch (e) { }
    if (n === 'preview-core') { calls.push('core'); return J({ status: 'ok', code }); }
    if (n === 'drift_course') return J('abcd'); if (n === 'game_counts') return J([]);
    if (n === 'submit-mode') { calls.push(body.action); if (body.action === 'course' || body.action === 'pastCourse') { const D = body.raceDate, phys = { arcade: D >= '2026-12-05' ? 'arcade-a-stable.1' : 'arcade-a-dec3-exact.1', real: 'gt3-8e944eb7' }[body.mode]; return J({ status: 'ok', mode: body.mode, raceDate: D, attempt: (courseFor(body.mode, D) || {}).attempt, salt: 'abcd', physics: phys, courseId: (courseFor(body.mode, D) || {}).courseId, practice: body.action === 'pastCourse' }); } return J({ status: 'ok', rows: [], total: 0 }); }
    return J({}, 404); });
  await pg.goto('http://localhost:' + PORT + '/'); await pg.waitForTimeout(6000);
  const snap = () => pg.evaluate(() => { const g = id => document.getElementById(id); return { homeShown: g('demoPick').style.display !== 'none', goVis: g('demoGo').offsetParent !== null, panel: g('demoPanel').className, name: g('dpName').textContent, small: (g('dpMode').querySelector('small') || {}).textContent, phase: (window.__tgk.simRef() || {}).phase, mode: (window.__tgk.simRef() || {}).track && window.__tgk.simRef().track.mode }; });
  const wait = ms => pg.waitForTimeout(ms);
  const board = (g, date) => pg.evaluate(([g, d]) => { window.__tgkOpenBoard(g, false, d); }, [g, date]);
  const driveIt = async (g, date, ms = 5500) => { await board(g, date); await wait(1200); const has = await pg.evaluate(() => !!document.getElementById('dbDrive')); if (has) { await pg.evaluate(() => document.getElementById('dbDrive').click()); await wait(1500); await pg.waitForFunction(() => { const g = document.getElementById('demoGo'); return g && g.offsetParent !== null; }, null, { timeout: 45000 }).catch(() => { }); await wait(500); } return has; };
  const toGames = async () => { await pg.evaluate(() => { const b = document.getElementById('demoBack'); if (b.offsetParent) b.click(); }); await wait(2500); };
  const startPractice = async () => { await pg.evaluate(() => document.getElementById('demoGo').click()); await pg.waitForFunction(() => { const s = window.__tgk.simRef(); return s && s.phase === 'racing'; }, null, { timeout: 40000 }).then(() => true, () => false); return pg.evaluate(() => (window.__tgk.simRef() || {}).phase); };
  const quit = async () => { await pg.keyboard.press('Escape'); await wait(500); await pg.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => /quit to menu/i.test(x.innerText) && x.offsetParent); if (b) b.click(); }); await wait(2500); };
  // 1. the supported route (Leaderboards > Drive it), Arcade then Real, two different days, repeated
  for (const [g, D] of [['arcade', D1], ['real', D1], ['arcade', D2], ['real', D2], ['arcade', D1]]) {
    const had = await driveIt(g, D); ok(g + ' ' + D + ': Drive it offered', had);
    const s = await snap(); ok(g + ' ' + D + ': Race now button visible, mode panel shown', s.goVis && !s.homeShown && s.panel === g, JSON.stringify(s));
    ok(g + ' ' + D + ': course is labeled as a practice course for that day', /^PRACTICE COURSE/.test(s.small || ''), s.small);
    const ph = await startPractice(); ok(g + ' ' + D + ': practice race starts (phase racing)', ph === 'racing', ph);
    await quit(); await toGames();
  }
  // 2. rapid selection of different past days: last one wins, button visible
  await board('arcade', D1); await wait(900); await pg.evaluate(() => document.getElementById('dbDrive').click()); await wait(150); await board('arcade', D2); await wait(700); await pg.evaluate(() => { const d = document.getElementById('dbDrive'); d && d.click(); }); await wait(8000);
  { const s = await snap(); ok('rapid: two different past days picked quickly -> still a usable panel with Race now', s.goVis && s.panel === 'arcade', JSON.stringify(s)); await quit(); await toGames(); }
  // 3. (entered the way a player does: a game is selected first, as in production)
  await pg.evaluate(() => document.querySelector('#demoPick .enter.arcade').click()); await wait(7000);
  // 3. the older Past races sheet (hidden in this menu, reachable only by script): must never leave a dead panel
  await pg.evaluate(d => { document.getElementById('pastBtn').click(); }, D1); await wait(1500);
  await pg.evaluate(() => { const li = document.querySelector('#pastList li'); li && li.click(); }); await wait(500); await pg.evaluate(() => { const b = document.querySelector('#pastList .act button.go'); b && b.click(); }); await wait(6000);
  { const s = await snap(); ok('older Past races list: after Past races with a game selected, the panel shows the game list or Race now (never blank)', s.homeShown || s.goVis, JSON.stringify(s)); }
  // 4. normal entry for today, all three games
  await toGames();
  for (const m of ['arcade', 'real', 'drift']) {
    await pg.evaluate(m => { const b = document.querySelector('#demoPick .enter.' + m); b.click(); }, m); await wait(7000); const s = await snap();
    ok('today ' + m + ': Race now visible, "TODAY\'S COURSE" label, panel ' + m, s.goVis && s.panel === m && /^TODAY/.test(s.small || ''), JSON.stringify(s));
    const ph = await startPractice(); ok('today ' + m + ': race starts (countdown or racing)', ph === 'racing' || ph === 'countdown', ph);
    await quit(); await toGames();
  }
  ok('no page errors', errs.length === 0, errs.join(';').slice(0, 300)); console.log(pass + ' PASS, ' + fail + ' FAIL'); await b.close(); srv.close(); process.exit(fail ? 1 : 0);
});
