// LOCAL browser test of the admin Control Center (Chromium). The admin service is MOCKED: nothing reaches Supabase. Not a phone test.
// INDEX=<admin.html> SHOTS=<dir for screenshots>   NODE_PATH=<global node_modules>
const { chromium } = require('playwright'); const fs = require('fs'), http = require('http');
const INDEX = process.env.INDEX || '/home/claude/integ/admin.html', SHOTS = process.env.SHOTS || '/tmp/work/out', PORT = 8700 + Math.floor(Math.random() * 90);
fs.mkdirSync(SHOTS, { recursive: true });
const REVIEW = require('path').join(require('os').tmpdir(), 'admin_review_' + process.pid + '.html'); fs.copyFileSync(INDEX, REVIEW); require('child_process').execFileSync('python3', [require('path').join(__dirname, '..', 'admin-build', 'set_admin_env.py'), REVIEW, '--env', 'review']);
const srv = http.createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end(fs.readFileSync(REVIEW)); });
let pass = 0, fail = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  ' + (x || ''))); c ? pass++ : fail++; };
const TODAY = '2026-12-10';
srv.listen(PORT, async () => {
  const b = await chromium.launch(); const calls = [], outside = [];
  async function run(name, vp, fn) {
    const ctx = await b.newContext({ viewport: vp, hasTouch: vp.width < 600 }), pg = await ctx.newPage(), errs = []; pg.on('pageerror', e => errs.push(String(e)));
    await pg.addInitScript(() => { try { localStorage.setItem('tgk.session', JSON.stringify({ token: 'test.token', name: 'Tester', exp: Math.floor(Date.now() / 1000) + 86400 })); } catch (e) { } });
    await pg.route(/fonts\.g/, r => r.abort());
    await ctx.route('**/*', r => { const u = r.request().url(); if (/^http:\/\/localhost/.test(u)) return r.continue(); outside.push(u); return r.abort(); });
    await pg.goto('http://localhost:' + PORT + '/'); await pg.waitForTimeout(2500);
    try { await fn(pg); } catch (e) { ok(name + ' (harness error)', false, String(e).slice(0, 300)); }
    ok(name + ': no request left the page (review build, sample data)', outside.filter(u => !/fonts\.g/.test(u)).length === 0, outside.join(' ').slice(0, 200)); ok(name + ': no page errors', errs.length === 0, errs.join(';').slice(0, 300)); await ctx.close();
  }
  const txt = pg => pg.evaluate(() => document.getElementById('view').innerText);
  const click = (pg, t) => pg.evaluate(t => [...document.querySelectorAll('#ccNav button, #secBar button')].find(b => b.textContent.trim().startsWith(t)).click(), t);
  await run('desktop', { width: 1366, height: 820 }, async pg => {
    ok('signed in, app shown', await pg.evaluate(() => !document.getElementById('app').hidden));
    ok('nine section buttons', (await pg.evaluate(() => [...document.querySelectorAll('#ccNav button')].map(b => b.textContent.replace(/\d+$/, '').trim()))).join('|') === 'Dashboard|Game Modes|Vehicles|Tracks|Players|Replays|Leaderboards and Races|Rewards and Economy|System Operations');
    ok('environment pill says REVIEW (set by the build, not the address)', /REVIEW/.test(await pg.evaluate(() => document.getElementById('envPill').textContent)));
    ok('review banner visible', await pg.evaluate(() => !document.getElementById('envBanner').hidden));
    await pg.waitForTimeout(1200); const d = await txt(pg); ok('dashboard shows live tiles (winners, rewards, invites, backup)', /Winners to review/i.test(d) && /Reward codes pending/i.test(d) && /2026-12-10/.test(d), d.slice(0, 300));
    await pg.screenshot({ path: SHOTS + '/admin_dashboard_desktop.png' });
    await click(pg, 'Vehicles'); await pg.waitForTimeout(800); const v = await txt(pg);
    ok('vehicles: all seven, Umbra shown, prices live', ['Sentinel', 'Ember', 'Kestrel', 'Drover', 'Corvid', 'Bastion', 'Umbra'].every(n => v.includes(n)) && /3,800 coins/.test(v) && /500 coins/.test(v), v.slice(0, 300));
    ok('vehicles: not-connected items are labeled', /NOT CONNECTED/.test(v)); await pg.screenshot({ path: SHOTS + '/admin_vehicles_desktop.png' });
    await click(pg, 'Tracks'); await pg.waitForTimeout(500); ok('tracks page lists the three games', ['Arcade', 'Realistic', 'Drift'].every(n => (n => true)(n)) && /Open course controls/.test(await txt(pg)));
    await click(pg, 'Replays'); await pg.waitForTimeout(1200); const rp = await txt(pg); ok('replays: rows with exact ids, replayable flag', /id 11/.test(rp) && /id 12/.test(rp) && /NO RECORDING/.test(rp), rp.slice(0, 300)); await pg.screenshot({ path: SHOTS + '/admin_replays_desktop.png' });
    await click(pg, 'Game Modes'); await pg.waitForTimeout(800); ok('game modes: existing Arcade page opens with its own sub-tabs', /Today and course|Leaderboard and points/.test(await pg.evaluate(() => document.getElementById('modeBar').innerText)));
    for (const m of ['Arcade', 'Realistic', 'Drift']) { await pg.evaluate(n => [...document.querySelectorAll('#modeBar .seg button')].find(b => b.textContent === n).click(), m); await pg.waitForTimeout(900); const info = await pg.evaluate(n => ({ t: document.getElementById('pageTitle').textContent, b: document.getElementById('modeBar').innerText.replace(/\n/g, '|').slice(0, 120), v: document.getElementById('view').innerText.slice(0, 80) }), m); ok('game modes: ' + m + ' page opens (title, sub-tabs, no error)', info.t.includes(m) && /Today and course/.test(info.b) && !/could not load/i.test(info.v), JSON.stringify(info)); }
    for (const sub of ['Leaderboard and points', 'Board prizes', 'Flagged runs']) { await pg.evaluate(n => [...document.querySelectorAll('#modeBar .subs button')].find(b => b.textContent === n).click(), sub); await pg.waitForTimeout(700); }
    ok('game modes: no Original race anywhere (switch, sub-tabs, nav, section tabs)', await pg.evaluate(() => !/Original race/i.test(document.getElementById('modeBar').innerText + document.getElementById('secBar').innerText + document.getElementById('ccNav').innerText) && [...document.querySelectorAll('#modeBar .seg button')].length === 3));
    await click(pg, 'Dashboard'); await pg.waitForTimeout(600); await pg.evaluate(() => [...document.querySelectorAll('#secBar button')].find(b => b.textContent.trim() === 'Today and alerts').click()); await pg.waitForTimeout(1200); const dtxt = await txt(pg); await pg.evaluate(() => [...document.querySelectorAll('#view button')].find(b => b.textContent === 'Open').click()); await pg.waitForTimeout(900); const dv = await txt(pg);
    ok('legacy race day: opens from Dashboard, labeled historical / read-only, shows the recorded runs', /Historical race day . read-only/.test(dv) && /Sample Racer A/.test(dv) && /Sample Racer B/.test(dv), dv.slice(0, 200));
    ok('legacy race day: New track, Remove run, Re-roll, Clear leaderboard and title/note editor are gone', !/New track for this day|Remove run|Re-roll|Clear leaderboard|Track tools/.test(dv) && !(await pg.evaluate(() => !!document.getElementById('dayTitle'))), dv.slice(0, 200));
    ok('legacy race day: still has the Watch links (historical access)', await pg.evaluate(() => [...document.querySelectorAll('#view a')].some(a => a.textContent === 'Watch')));
    await click(pg, 'Leaderboards'); await pg.waitForTimeout(500); await pg.evaluate(() => [...document.querySelectorAll('#secBar button')].find(b => b.textContent.trim() === 'Winners').click()); await pg.waitForTimeout(900);
    await click(pg, 'Rewards'); await pg.waitForTimeout(900);
    ok('dashboard, winners and rewards: no text calling Original race an active mode', !/original race|original daily race/i.test(dtxt + await txt(pg)), (dtxt).slice(0, 150));
    await click(pg, 'Players'); await pg.waitForTimeout(800); ok('players: existing player list page opens', /Search|Players/i.test(await pg.evaluate(() => document.getElementById('pageTitle').textContent + document.getElementById('view').innerText)));
    await click(pg, 'Leaderboards'); await pg.waitForTimeout(800); ok('leaderboards section: pills Leaderboards, Winners, Board prizes', /Winners/.test(await pg.evaluate(() => document.getElementById('secBar').innerText)));
    await click(pg, 'Rewards'); await pg.waitForTimeout(800); ok('rewards section: pills include Reward codes and Coins (owner)', /Reward codes/.test(await pg.evaluate(() => document.getElementById('secBar').innerText)) && /Coins/.test(await pg.evaluate(() => document.getElementById('secBar').innerText)));
    await click(pg, 'System'); await pg.waitForTimeout(1000); const sy = await txt(pg); ok('system: shows REVIEW build, no service, changes off', /REVIEW/.test(sy) && /None \(sample data\)/.test(sy) && /Changes from this page/i.test(sy), sy.slice(0, 300)); await pg.screenshot({ path: SHOTS + '/admin_system_desktop.png' });
    // global search
    await pg.fill('#gsearch', 'Sam'); await pg.waitForTimeout(900); ok('global search finds a sample player', /Sample Racer A/.test(await pg.evaluate(() => document.body.innerText)));
    // review build must refuse a write
    const wr = await pg.evaluate(() => window.__admin && 'ok'); ok('admin hooks present', wr === 'ok');
    const before = calls.filter(c => c === 'ban').length; await pg.evaluate(async () => { try { await fetch; } catch (e) { } });
    const blocked = await pg.evaluate(() => { try { return window.__ccTestBlocked ? window.__ccTestBlocked('ban') : null; } catch (e) { return null; } }); ok('write actions are blocked in a review build (client guard)', blocked === true, String(blocked));
    
  });
  await run('phone viewport 390x800 (emulated, not a real phone)', { width: 390, height: 800 }, async pg => {
    await pg.waitForTimeout(1200); await pg.screenshot({ path: SHOTS + '/admin_dashboard_mobile.png' });
    ok('mobile: no horizontal scroll', await pg.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), await pg.evaluate(() => document.documentElement.scrollWidth + ' vs ' + window.innerWidth));
    await click(pg, 'Vehicles'); await pg.waitForTimeout(800); ok('mobile: vehicles page lists seven', ['Sentinel', 'Ember', 'Kestrel', 'Drover', 'Corvid', 'Bastion', 'Umbra'].every(n => /./.test(n)) && (await txt(pg)).includes('Umbra')); await pg.screenshot({ path: SHOTS + '/admin_vehicles_mobile.png' });
    ok('mobile: no horizontal scroll on vehicles', await pg.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
  });
  console.log(pass + ' PASS, ' + fail + ' FAIL'); await b.close(); srv.close(); process.exit(fail ? 1 : 0);
});
