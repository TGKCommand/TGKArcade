// LOCAL: Reward codes form (dollar + percentage). Review build with sample data; no network. Screenshots in SHOTS.
const { chromium } = require('playwright'); const fs = require('fs'), http = require('http'), cp = require('child_process'), os = require('os'), path = require('path');
const SRC = process.env.INDEX || path.join(__dirname, '..', '..', 'admin.html'), SHOTS = process.env.SHOTS || '/tmp/work/out'; fs.mkdirSync(SHOTS, { recursive: true });
const F = path.join(os.tmpdir(), 'rwf_' + process.pid + '.html'); fs.copyFileSync(SRC, F); cp.execFileSync('python3', [path.join(__dirname, '..', 'admin-build', 'set_admin_env.py'), F, '--env', 'review']);
let pass = 0, fail = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  ' + (x || ''))); c ? pass++ : fail++; };
const PORT = 8900 + Math.floor(Math.random() * 90), srv = http.createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end(fs.readFileSync(F)); });
srv.listen(PORT, async () => {
  const b = await chromium.launch(), outside = [];
  for (const [name, vp] of [['desktop', { width: 1280, height: 900 }], ['phone 390 (emulated)', { width: 390, height: 800 }]]) {
    const ctx = await b.newContext({ viewport: vp }), pg = await ctx.newPage(), errs = []; pg.on('pageerror', e => errs.push(String(e)));
    await ctx.route('**/*', r => { const u = r.request().url(); if (/^http:\/\/localhost/.test(u)) return r.continue(); outside.push(u); return r.abort(); });
    await pg.addInitScript(() => { try { localStorage.setItem('tgk.session', JSON.stringify({ token: 't', name: 'T', exp: Math.floor(Date.now() / 1000) + 86400 })); } catch (e) { } });
    await pg.goto('http://localhost:' + PORT + '/'); await pg.waitForTimeout(2200);
    const nav = t => pg.evaluate(t => [...document.querySelectorAll('#ccNav button')].find(b => b.textContent.trim().startsWith(t)).click(), t);
    await nav('Rewards'); await pg.waitForTimeout(500); await pg.evaluate(() => [...document.querySelectorAll('#secBar button')].find(b => /Reward codes/.test(b.textContent)).click()); await pg.waitForTimeout(900);
    const txt = () => pg.evaluate(() => document.getElementById('view').innerText); const v = await txt();
    ok(name + ': price list shows dollar and percentage rewards with limits, redeemed counts and end date', /1,000 points = \$5 off code/.test(v) && /1,500 points = 10% off code/.test(v) && /7 of 100 redeemed/.test(v) && /1 per customer/.test(v) && /ends Mar 1, 2027/.test(v) && /budget counts \$10/.test(v), v.slice(0, 700));
    ok(name + ': page says points, not coins', /TGK Points \(not coins\)/.test(v));
    const add = () => pg.click('#rwAdd'); const fill = async o => { for (const [k, val] of Object.entries(o)) { if (k === 'rwType') await pg.selectOption('#' + k, val); else if (k === 'rwActive') await pg.setChecked('#rwActive', val); else await pg.fill('#' + k, val); } };
    const trySave = async o => { await pg.evaluate(() => { window.__tgkLastRewardSave = null; }); await fill(o); await pg.click('#rwSave'); await pg.waitForTimeout(250); return { p: await pg.evaluate(() => window.__tgkLastRewardSave), e: await pg.evaluate(() => document.getElementById('rwErr').textContent) }; };
    await add(); await pg.waitForTimeout(300);
    ok(name + ': form has name, id, prefix, points, type, amount, expiration, total limit, per-customer limit, active', await pg.evaluate(() => ['rwName', 'rwId', 'rwPrefix', 'rwPts', 'rwType', 'rwAmt', 'rwExp', 'rwTotal', 'rwPer', 'rwDays', 'rwActive'].every(i => !!document.getElementById(i))));
    if (name === 'desktop') await pg.screenshot({ path: SHOTS + '/admin_reward_form_dollar.png', fullPage: true });
    ok(name + ': validity days are prefilled with 14 on a new reward', await pg.evaluate(() => document.getElementById('rwDays').value === '14'));
    let r = await trySave({ rwId: 'd25', rwName: '$25 off', rwPts: '5000', rwType: 'fixed', rwAmt: '25' });
    ok(name + ': dollar reward builds the right request ($25 = 2500 cents, no percent, no limits)', r.p && r.p.code_valid_days === 14 && r.p.kind === 'fixed' && r.p.value_cents === 2500 && r.p.percent_off === null && r.p.total_limit === null && r.p.per_customer_limit === null && r.p.active === true && r.p.points === 5000, JSON.stringify(r));
    await pg.selectOption('#rwType', 'percent'); ok(name + ': choosing percentage relabels the amount and shows the budget field', await pg.evaluate(() => /Percent off/.test(document.getElementById('rwAmtL').textContent) && document.getElementById('rwBud').parentNode.style.display !== 'none'));
    if (name === 'desktop') { await fill({ rwAmt: '15', rwBud: '12.50', rwPrefix: 'save', rwExp: '2027-06-30', rwTotal: '200', rwPer: '2', rwDays: '30', rwId: 'pc15', rwName: '15% off', rwPts: '2500' }); await pg.screenshot({ path: SHOTS + '/admin_reward_form_percent.png', fullPage: true }); }
    r = await trySave({ rwType: 'percent', rwAmt: '15', rwBud: '12.50', rwPrefix: 'save', rwExp: '2027-06-30', rwTotal: '200', rwPer: '2', rwDays: '30', rwId: 'pc15', rwName: '15% off', rwPts: '2500' });
    ok(name + ': percentage reward builds the right request (15%, budget 1250 cents, prefix SAVE, date, limits 200 and 2)', r.p && r.p.kind === 'percent' && r.p.percent_off === 15 && r.p.value_cents === 1250 && r.p.code_prefix === 'SAVE' && r.p.expires_at === '2027-06-30' && r.p.total_limit === 200 && r.p.per_customer_limit === 2 && r.p.code_valid_days === 30, JSON.stringify(r));
    for (const [n, o, msg] of [['101%', { rwAmt: '101' }, /1 to 100/], ['0%', { rwAmt: '0' }, /1 to 100/], ['12.5%', { rwAmt: '12.5' }, /1 to 100/], ['negative points', { rwAmt: '15', rwPts: '-5' }, /Points required/], ['zero total limit', { rwPts: '2500', rwTotal: '0' }, /Total redemption limit/], ['zero per customer', { rwTotal: '', rwPer: '0' }, /Uses per customer/], ['zero days', { rwDays: '0' }, /Days a code stays valid/], ['366 days', { rwDays: '366' }, /Days a code stays valid/], ['12.5 days', { rwDays: '12.5' }, /Days a code stays valid/], ['bad prefix', { rwDays: '14', rwPer: '', rwPrefix: 'no good' }, /prefix/], ['no budget for a percentage', { rwPrefix: '', rwBud: '' }, /Budget counted/]]) { r = await trySave(o); ok(name + ': ' + n + ' is refused in the form (nothing sent)', r.p === null && msg.test(r.e), JSON.stringify(r)); }
    await pg.click('#rwCancel'); await pg.waitForTimeout(200);
    await pg.evaluate(() => [...document.querySelectorAll('#rwPrices button')].find(b => b.textContent === 'Edit' && /10% off/.test(b.closest('.line').innerText)).click()); await pg.waitForTimeout(300);
    ok(name + ': editing an existing percentage reward pre-fills every field and locks the id', await pg.evaluate(() => document.getElementById('rwType').value === 'percent' && document.getElementById('rwAmt').value === '10' && document.getElementById('rwPrefix').value === 'TEN' && document.getElementById('rwTotal').value === '100' && document.getElementById('rwPer').value === '1' && document.getElementById('rwExp').value === '2027-03-01' && document.getElementById('rwId').disabled && document.getElementById('rwBud').value === '10' && document.getElementById('rwDays').value === '30'));
    if (name === 'desktop') await pg.screenshot({ path: SHOTS + '/admin_reward_edit_percent.png', fullPage: true });
    await pg.evaluate(() => { window.__tgkLastRewardSave = null; }); await pg.click('#rwSave'); await pg.waitForTimeout(300);
    ok(name + ': saving the unchanged edit keeps every setting', await pg.evaluate(() => { const p = window.__tgkLastRewardSave; return p && p.id === 'pc10' && p.kind === 'percent' && p.percent_off === 10 && p.code_prefix === 'TEN' && p.total_limit === 100 && p.per_customer_limit === 1 && p.value_cents === 1000 && p.code_valid_days === 30; }));
    ok(name + ': phone width has no sideways scroll', await pg.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
    ok(name + ': no page errors', errs.length === 0, errs.join(';').slice(0, 200)); await ctx.close();
  }
  ok('no request left the page', outside.filter(u => !/fonts\.g/.test(u)).length === 0, outside.join(' ')); fs.unlinkSync(F); console.log(pass + ' PASS, ' + fail + ' FAIL'); await b.close(); srv.close(); process.exit(fail ? 1 : 0);
});
