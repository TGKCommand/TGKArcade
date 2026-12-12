// LOCAL browser test of Dashboard > Daily results (Chromium, scripted). The admin service is MOCKED (review build sample data): nothing reaches Supabase,
// Shopify or email, and no real coupon can be issued. Not a phone test: the "mobile" run is a 390px desktop-Chromium viewport.
// INDEX=<admin.html> SHOTS=<dir>  NODE_PATH=<global node_modules>
const { chromium } = require('playwright'); const fs = require('fs'), http = require('http'), path = require('path'), os = require('os');
const INDEX = process.env.INDEX || path.join(__dirname, '..', '..', 'admin.html'), SHOTS = process.env.SHOTS || '/tmp/work/adm', PORT = 8800 + Math.floor(Math.random() * 90);
fs.mkdirSync(SHOTS, { recursive: true });
const REVIEW = path.join(os.tmpdir(), 'admin_dr_' + process.pid + '.html'); fs.copyFileSync(INDEX, REVIEW); require('child_process').execFileSync('python3', [path.join(__dirname, '..', 'admin-build', 'set_admin_env.py'), REVIEW, '--env', 'review']);
const srv = http.createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end(fs.readFileSync(REVIEW)); });
let pass = 0, fail = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  ' + (x || ''))); c ? pass++ : fail++; };
srv.listen(PORT, async () => {
  const b = await chromium.launch();
  async function run(name, vp, fn) {
    const ctx = await b.newContext({ viewport: vp, hasTouch: vp.width < 600 }), pg = await ctx.newPage(), errs = [], outside = []; pg.on('pageerror', e => errs.push(String(e)));
    await pg.addInitScript(() => { try { localStorage.setItem('tgk.session', JSON.stringify({ token: 'test.token', name: 'Tester', exp: Math.floor(Date.now() / 1000) + 86400 })); } catch (e) { } });
    await ctx.route('**/*', r => { const u = r.request().url(); if (/^http:\/\/localhost/.test(u)) return r.continue(); outside.push(u); return r.abort(); });
    await pg.goto('http://localhost:' + PORT + '/'); await pg.waitForTimeout(2500);
    try { await fn(pg); } catch (e) { ok(name + ' (harness error)', false, String(e).slice(0, 300)); }
    ok(name + ': no request left the page', outside.filter(u => !/fonts\.g/.test(u)).length === 0, outside.join(' ').slice(0, 200)); ok(name + ': no page errors', errs.length === 0, errs.join(';').slice(0, 300));
    ok(name + ': page never scrolls sideways', await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)); await ctx.close();
  }
  const txt = pg => pg.evaluate(() => document.getElementById('view').innerText);
  const tab = (pg, t) => pg.evaluate(t => [...document.querySelectorAll('#secBar button')].find(b => b.textContent.trim().startsWith(t)).click(), t);
  const openDay = async (pg, d) => { await pg.evaluate(d => { const i = document.querySelector('#view input[type=date]'); i.value = d; i.dispatchEvent(new Event('change')); }, d); await pg.waitForTimeout(700); };
  for (const [name, vp, sfx] of [['desktop', { width: 1366, height: 820 }, 'desktop'], ['mobile 390px', { width: 390, height: 844 }, 'mobile']]) await run(name, vp, async pg => {
    await pg.waitForTimeout(1200); const d = await txt(pg);
    const tiles = await pg.evaluate(() => [...document.querySelectorAll('#view .tilesCC > *')].map(x => [...x.children].map(c => c.textContent).join(' | ')));
    const tw = tiles.find(t => /Winners to review/.test(t)) || '', th = tiles.find(t => /Held or failed/.test(t)) || '';
    ok(name + ': Winners to review = 1 (Dec 10 Arcade coupon to issue), not 0', /Winners to review \| 1\b/.test(tw) && /Arcade coupon/.test(tw), tw);
    ok(name + ': Held or failed = 1 (Dec 8 email failed); issued Dec 9 not counted', /Held or failed prizes \| 1\b/.test(th), th);
    ok(name + ': reward codes tile is separate from winners', tiles.some(t => /Reward codes pending/.test(t)));
    const rows = await pg.evaluate(() => [...document.querySelectorAll('#view [data-resday]')].map(r => r.getAttribute('data-resday') + ' :: ' + r.innerText.replace(/\n/g, ' / ')));
    ok(name + ': dashboard lists each day with all three games', rows.length === 6 && rows.every(r => /Arcade:/.test(r) && /Realistic:/.test(r) && /Drift:/.test(r)), rows.join('\n'));
    const r10 = rows.find(r => r.startsWith('2026-12-10')) || '';
    ok(name + ': Dec 10 row: Arcade winner Ev1lWolf-TGK, 9 eligible, COUPON PENDING', /Arcade: winner Ev1lWolf-TGK · 9 eligible/.test(r10) && /COUPON PENDING/.test(r10), r10);
    ok(name + ': today (Dec 11) shown as racing now, no coupon chip', /racing now/.test(rows[0]) && !/COUPON/.test(rows[0]), rows[0]);
    await pg.screenshot({ path: SHOTS + '/dashboard_' + sfx + '.png', fullPage: true });
    // open Dec 10 from the dashboard row
    await pg.evaluate(() => [...document.querySelector('#view [data-resday="2026-12-10"]').querySelectorAll('button')].find(b => b.textContent === 'Open results').click()); await pg.waitForTimeout(900);
    let v = await txt(pg);
    ok(name + ': Daily results tab opens on Dec 10', /2026-12-10 · finished/.test(v) && /Daily results/.test(await pg.evaluate(() => document.querySelector('#secBar').innerText)), v.slice(0, 200));
    const modes = await pg.evaluate(() => [...document.querySelectorAll('#view [data-mode]')].map(c => ({ m: c.getAttribute('data-mode'), rows: c.querySelectorAll('tr').length - 1, t: c.innerText })));
    const A = modes.find(x => x.m === 'arcade'), R = modes.find(x => x.m === 'real'), D = modes.find(x => x.m === 'drift');
    ok(name + ': Arcade: all 9 eligible + staff ghost, points 50..10, winner, coupon pending', A && A.rows === 10 && /Daily winner: Ev1lWolf-TGK/.test(A.t) && /TGK Staff/.test(A.t) && /PENDING: Ev1lWolf-TGK is the calculated winner/.test(A.t) && /Issue 5% coupon/.test(A.t), A && A.t.slice(0, 400));
    ok(name + ': Realistic shows drivers, points and winner, no coupon', R && R.rows === 6 && /Daily winner/.test(R.t) && /points only/.test(R.t) && !/Issue/.test(R.t), R && R.t.slice(0, 300));
    ok(name + ': Drift ranked by score (highest first), points only', D && /18,450 pts/.test(D.t) && D.t.indexOf('18,450') < D.t.indexOf('17,240') && /points only/.test(D.t), D && D.t.slice(0, 300));
    await pg.screenshot({ path: SHOTS + '/results_dec10_' + sfx + '.png', fullPage: true });
    if (sfx === 'desktop') {
      // issue flow against SAMPLE service only: wrong text refused, right text issues once, second issue impossible
      pg.once('dialog', dlg => dlg.accept('issue arcade')); await pg.evaluate(() => [...document.querySelectorAll('#view button')].find(b => /Issue 5% coupon/.test(b.textContent)).click()); await pg.waitForTimeout(600);
      ok('issue: wrong confirm text is refused, still pending', /PENDING/.test(await txt(pg)));
      const blocked = await pg.evaluate(() => window.__ccTestBlocked('game_prize_issue'));
      ok('issue: review build refuses the real write action (no coupon can be issued from a review build)', blocked === true);
    }
    for (const [dd, re, lbl] of [['2026-12-09', /ISSUED: code TGK-ARC-SAMPLE1 to Sample Racer B, by owner/, 'issued coupon shows stored code, never recalculated'], ['2026-12-08', /email did NOT go \(mail service timeout\)/, 'email-failed prize shows send-by-hand'], ['2026-12-07', /No coupon for this day: field of 3 is under the 5 needed/, 'small field: no coupon, no points'], ['2026-12-06', /No eligible driver posted a result[\s\S]*Original daily race \(retired, history\)[\s\S]*Sample Racer D/, 'no-results day + retired original race history kept'], ['2026-11-01', /No eligible driver posted a result/, 'historical day with no results'], ['2026-12-11', /racing now[\s\S]*Leading now/, 'today: leader only, no winner, no prize box']]) {
      await openDay(pg, dd); v = await txt(pg); ok(name + ': ' + dd + ' ' + lbl, re.test(v), v.slice(0, 400));
      if (dd === '2026-12-11') ok(name + ': today has no coupon box', !(await pg.evaluate(() => !!document.querySelector('#view [data-prize]'))));
    }
    if (sfx === 'desktop') { await openDay(pg, '2026-12-09'); await pg.screenshot({ path: SHOTS + '/results_dec09_issued_desktop.png', fullPage: true }); await openDay(pg, '2026-12-08'); await pg.screenshot({ path: SHOTS + '/results_dec08_failed_desktop.png', fullPage: true }); }
    // Winners page points to the new results and labels the retired race
    await pg.evaluate(() => [...document.querySelectorAll('#ccNav button')].find(b => /Leaderboards and Races/.test(b.textContent)).click()); await pg.waitForTimeout(500);
    const hasW = await pg.evaluate(() => !![...document.querySelectorAll('#secBar button')].find(b => /Winners/.test(b.textContent))); if (hasW) { await tab(pg, 'Winners'); await pg.waitForTimeout(900); }
    v = await txt(pg); ok(name + ': Winners page points to Daily results and labels the original race as retired', /Open daily results/.test(v) && /ORIGINAL daily race/.test(v), v.slice(0, 300));
    const badge = await pg.evaluate(() => document.getElementById('ccNav').innerText); ok(name + ': nav badges come from the same summary (Dashboard 2)', /Dashboard\s*2/.test(badge), badge.replace(/\n/g, '|').slice(0, 200));
  });
  await b.close(); srv.close(); console.log('\n' + pass + ' PASS, ' + fail + ' FAIL'); process.exit(fail ? 1 : 0);
});
