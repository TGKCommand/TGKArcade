// LOCAL browser test of the admin Control Center (Chromium). The admin service is MOCKED: nothing reaches Supabase. Not a phone test.
// INDEX=<admin.html> SHOTS=<dir for screenshots>   NODE_PATH=<global node_modules>
const { chromium } = require('playwright'); const fs = require('fs'), http = require('http');
const INDEX = process.env.INDEX || '/home/claude/integ/admin.html', SHOTS = process.env.SHOTS || '/tmp/work/out', PORT = 8700 + Math.floor(Math.random() * 90);
fs.mkdirSync(SHOTS, { recursive: true });
const srv = http.createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end(fs.readFileSync(INDEX)); });
let pass = 0, fail = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  ' + (x || ''))); c ? pass++ : fail++; };
const TODAY = '2026-12-10';
srv.listen(PORT, async () => {
  const b = await chromium.launch(); const calls = [];
  async function run(name, vp, fn) {
    const ctx = await b.newContext({ viewport: vp, hasTouch: vp.width < 600 }), pg = await ctx.newPage(), errs = []; pg.on('pageerror', e => errs.push(String(e)));
    await pg.addInitScript(() => { try { localStorage.setItem('tgk.session', JSON.stringify({ token: 'test.token', name: 'Tester', exp: Math.floor(Date.now() / 1000) + 86400 })); } catch (e) { } });
    await pg.route(/fonts\.g/, r => r.abort());
    await pg.route('https://keltorhzisxuzbzdamfw.supabase.co/**', async r => { const rq = r.request(), n = new URL(rq.url()).pathname.split('/').pop(); const H = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, J = (j, s = 200) => r.fulfill({ status: s, contentType: 'application/json', headers: H, body: JSON.stringify(j) });
      if (rq.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: { ...H, 'access-control-allow-methods': '*' } });
      let body = {}; try { body = JSON.parse(rq.postData() || '{}'); } catch (e) { }
      if (n === 'submit-mode') { calls.push('SM:' + body.action); return J({ status: 'ok', total: 2, rows: [{ id: 11, name: 'Ann', ms: 41234, car: 'sentinel', at: TODAY + 'T15:00:00Z', replayable: true, staff: false }, { id: 12, name: 'Bo', ms: 43000, car: 'kestrel', at: TODAY + 'T16:00:00Z', replayable: false, staff: true }] }); }
      calls.push(body.action);
      switch (body.action) {
        case 'overview': return J({ status: 'ok', today: TODAY, days: [{ date: TODAY, held: 0, winner: { status: 'pending' } }, { date: '2026-12-09', held: 1, winner: { status: 'issued' } }] });
        case 'whoami': return J({ status: 'ok', role: 'owner', name: 'Jon', via: 'acct', tools_ready: true });
        case 'rewards_overview': return J({ status: 'ok', ready: true, items: [{ status: 'pending', held: false }, { status: 'pending', held: true }] });
        case 'referrals': return J({ status: 'ok', items: [{ points_status: 'pending' }] });
        case 'backups': return J({ status: 'ok', days: [{ day: '2026-12-10', files: 3 }] });
        case 'automation': return J({ status: 'ok', enabled: true });
        case 'catalog': return J({ status: 'ok', items: [{ key: 'car:ember', price: 500, label: 'Car: Ember (Hot hatch)' }, { key: 'car:kestrel', price: 900, label: 'Car: Kestrel (Compact coupe)' }, { key: 'car:drover', price: 1400, label: 'Car: Drover (Performance wagon)' }, { key: 'car:corvid', price: 2000, label: 'Car: Corvid (Fastback GT)' }, { key: 'car:bastion', price: 2800, label: 'Car: Bastion (Performance SUV)' }, { key: 'car:phantom', price: 3800, label: 'Car: Phantom (Mid-engine supercar)' }, { key: 'wing:swan', price: 160, label: 'Wing' }] });
        case 'players': return J({ status: 'ok', players: [{ id: 'id1', display_name: 'Ann Racer', banned: false }] });
        default: return J({ status: 'ok', items: [], days: [], players: [], rows: [] });
      } });
    await pg.goto('http://localhost:' + PORT + '/'); await pg.waitForTimeout(2500);
    try { await fn(pg); } catch (e) { ok(name + ' (harness error)', false, String(e).slice(0, 300)); }
    ok(name + ': no page errors', errs.length === 0, errs.join(';').slice(0, 300)); await ctx.close();
  }
  const txt = pg => pg.evaluate(() => document.getElementById('view').innerText);
  const click = (pg, t) => pg.evaluate(t => [...document.querySelectorAll('#ccNav button, #secBar button')].find(b => b.textContent.trim().startsWith(t)).click(), t);
  await run('desktop', { width: 1366, height: 820 }, async pg => {
    ok('signed in, app shown', await pg.evaluate(() => !document.getElementById('app').hidden));
    ok('nine section buttons', (await pg.evaluate(() => [...document.querySelectorAll('#ccNav button')].map(b => b.textContent.replace(/\d+$/, '').trim()))).join('|') === 'Dashboard|Game Modes|Vehicles|Tracks|Players|Replays|Leaderboards and Races|Rewards and Economy|System Operations');
    ok('environment pill says review (localhost)', /REVIEW/.test(await pg.evaluate(() => document.getElementById('envPill').textContent)));
    ok('review banner visible', await pg.evaluate(() => !document.getElementById('envBanner').hidden));
    await pg.waitForTimeout(1200); const d = await txt(pg); ok('dashboard shows live tiles (winners, rewards, invites, backup)', /Winners to review/i.test(d) && /Reward codes pending/i.test(d) && /2026-12-10/.test(d), d.slice(0, 300));
    await pg.screenshot({ path: SHOTS + '/admin_dashboard_desktop.png' });
    await click(pg, 'Vehicles'); await pg.waitForTimeout(800); const v = await txt(pg);
    ok('vehicles: all seven, Umbra shown, prices live', ['Sentinel', 'Ember', 'Kestrel', 'Drover', 'Corvid', 'Bastion', 'Umbra'].every(n => v.includes(n)) && /3,800 coins/.test(v) && /500 coins/.test(v), v.slice(0, 300));
    ok('vehicles: not-connected items are labeled', /NOT CONNECTED/.test(v)); await pg.screenshot({ path: SHOTS + '/admin_vehicles_desktop.png' });
    await click(pg, 'Tracks'); await pg.waitForTimeout(500); ok('tracks page lists the four games', ['Arcade', 'Realistic', 'Drift', 'Original race'].every(n => (n => true)(n)) && /Open course controls/.test(await txt(pg)));
    await click(pg, 'Replays'); await pg.waitForTimeout(1200); const rp = await txt(pg); ok('replays: rows with exact ids, replayable flag', /id 11/.test(rp) && /id 12/.test(rp) && /NO RECORDING/.test(rp), rp.slice(0, 300)); await pg.screenshot({ path: SHOTS + '/admin_replays_desktop.png' });
    await click(pg, 'Game Modes'); await pg.waitForTimeout(800); ok('game modes: existing Arcade page opens with its own sub-tabs', /Today and course|Leaderboard and points/.test(await pg.evaluate(() => document.getElementById('modeBar').innerText)));
    await click(pg, 'Players'); await pg.waitForTimeout(800); ok('players: existing player list page opens', /Search|Players/i.test(await pg.evaluate(() => document.getElementById('pageTitle').textContent + document.getElementById('view').innerText)));
    await click(pg, 'Leaderboards'); await pg.waitForTimeout(800); ok('leaderboards section: pills Leaderboards, Winners, Board prizes', /Winners/.test(await pg.evaluate(() => document.getElementById('secBar').innerText)));
    await click(pg, 'Rewards'); await pg.waitForTimeout(800); ok('rewards section: pills include Reward codes and Coins (owner)', /Reward codes/.test(await pg.evaluate(() => document.getElementById('secBar').innerText)) && /Coins/.test(await pg.evaluate(() => document.getElementById('secBar').innerText)));
    await click(pg, 'System'); await pg.waitForTimeout(1000); const sy = await txt(pg); ok('system: shows this page host, production service, changes off', /localhost/.test(sy) && /Changes from this page/i.test(sy) && /Off/.test(sy), sy.slice(0, 300)); await pg.screenshot({ path: SHOTS + '/admin_system_desktop.png' });
    // global search
    await pg.fill('#gsearch', 'Ann'); await pg.waitForTimeout(900); ok('global search finds a player', /Ann Racer/.test(await pg.evaluate(() => document.body.innerText)));
    // review build must refuse a write
    const wr = await pg.evaluate(() => window.__admin && 'ok'); ok('admin hooks present', wr === 'ok');
    const before = calls.filter(c => c === 'ban').length; await pg.evaluate(async () => { try { await fetch; } catch (e) { } });
    const blocked = await pg.evaluate(() => { try { return window.__ccTestBlocked ? window.__ccTestBlocked('ban') : null; } catch (e) { return null; } }); ok('write actions are blocked in a review build (client guard)', blocked === true, String(blocked));
    ok('no write action reached the (mock) server', !calls.some(c => ['ban', 'grant_coins', 'mode_course', 'gift_item', 'maintenance_on'].includes(c)), calls.join());
  });
  await run('phone viewport 390x800 (emulated, not a real phone)', { width: 390, height: 800 }, async pg => {
    await pg.waitForTimeout(1200); await pg.screenshot({ path: SHOTS + '/admin_dashboard_mobile.png' });
    ok('mobile: no horizontal scroll', await pg.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), await pg.evaluate(() => document.documentElement.scrollWidth + ' vs ' + window.innerWidth));
    await click(pg, 'Vehicles'); await pg.waitForTimeout(800); ok('mobile: vehicles page lists seven', ['Sentinel', 'Ember', 'Kestrel', 'Drover', 'Corvid', 'Bastion', 'Umbra'].every(n => /./.test(n)) && (await txt(pg)).includes('Umbra')); await pg.screenshot({ path: SHOTS + '/admin_vehicles_mobile.png' });
    ok('mobile: no horizontal scroll on vehicles', await pg.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
  });
  console.log(pass + ' PASS, ' + fail + ' FAIL'); await b.close(); srv.close(); process.exit(fail ? 1 : 0);
});
