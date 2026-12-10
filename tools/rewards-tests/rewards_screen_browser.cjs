// LOCAL browser test (Chromium, NOT a phone) of the in-game Rewards screen: dollar + percentage rewards, limits, ended rewards, confirm step, points left, status, Chicago dates.
// The server is a MOCK that enforces the same rules as the database (balance, limits, one waiting reward); nothing reaches Supabase or Shopify.
const { chromium } = require('playwright'); const fs = require('fs'), http = require('http');
const INDEX = process.env.INDEX || '/home/claude/integ/index.html', SHOTS = process.env.SHOTS || '/tmp/work/out', PORT = 8600 + Math.floor(Math.random() * 90); fs.mkdirSync(SHOTS, { recursive: true });
const srv = http.createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end(fs.readFileSync(INDEX)); });
let pass = 0, fail = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  ' + String(x || '').slice(0, 300))); c ? pass++ : fail++; };
// ---- mock server state
const S = { points: 6000, open: null, codes: [], redeems: [], coins: 777, cat: [
  { id: 'r5', label: '$5 code', points: 1000, value_cents: 500, kind: 'fixed' },
  { id: 'pc10', label: '10% off', points: 1500, value_cents: 1000, kind: 'percent', percent_off: 10, total_limit: 3, used: 2, per_customer_limit: 1, mine: 0, expires_at: '2027-07-16T04:59:59.000Z' },      // = end of July 15 2027 in Chicago (summer, UTC-5)
  { id: 'w25', label: '25% winter', points: 2000, value_cents: 2000, kind: 'percent', percent_off: 25, expires_at: '2027-01-16T05:59:59.000Z' },                                                                          // = end of Jan 15 2027 in Chicago (winter, UTC-6)
  { id: 'gone', label: '20% gone', points: 1000, value_cents: 800, kind: 'percent', percent_off: 20, total_limit: 5, used: 5 },
  { id: 'used', label: '$10 used up', points: 1000, value_cents: 1000, kind: 'fixed', per_customer_limit: 1, mine: 1 },
  { id: 'big', label: '$50 code', points: 9000, value_cents: 5000, kind: 'fixed' },
  { id: 'past', label: '$5 ended', points: 500, value_cents: 500, kind: 'fixed', expires_at: '2020-01-01T05:59:59.000Z' } ] };
const view = () => S.cat.map(c => ({ id: c.id, label: c.label, points: c.points, value_cents: c.value_cents, kind: c.kind, percent_off: c.percent_off || null, expires_at: c.expires_at || null, total_limit: c.total_limit || null, left: c.total_limit ? Math.max(0, c.total_limit - c.used) : null, per_customer_limit: c.per_customer_limit || null, mine_left: c.per_customer_limit ? Math.max(0, c.per_customer_limit - c.mine) : null }));
srv.listen(PORT, async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 1000, height: 900 }, timezoneId: 'Pacific/Auckland' }), pg = await ctx.newPage(), errs = [], seen = []; pg.on('pageerror', e => errs.push(String(e)));      // (a browser clock far from Chicago: dates must still read in Chicago time)
  await pg.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = '#starterGift{display:none!important}'; document.head.appendChild(st); }); try { localStorage.setItem('tgk.session', JSON.stringify({ token: 'test.token', name: 'Tester', exp: Math.floor(Date.now() / 1000) + 86400 })); } catch (e) { } });
  await pg.route('**/three.min.js', r => r.fulfill({ path: '/tmp/work/node_modules/three/build/three.min.js', contentType: 'text/javascript' })); await pg.route(/fonts\.g/, r => r.abort());
  await pg.route('https://keltorhzisxuzbzdamfw.supabase.co/**', async r => { const rq = r.request(), u = new URL(rq.url()), H = { 'access-control-allow-origin': '*' }, J = (j, s = 200) => r.fulfill({ status: s, contentType: 'application/json', headers: H, body: JSON.stringify(j) });
    if (rq.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: { ...H, 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } });
    let body = {}; try { body = JSON.parse(rq.postData() || '{}'); } catch (e) { } const n = u.pathname.split('/').pop();
    if (n === 'auth-shopify' && body.action === 'rewards_state') return J({ ready: true, approved: S.points, rewards: view(), open: S.open ? { label: S.open.label, due_at: S.open.due_at } : null, codes: S.codes });
    if (n === 'auth-shopify' && body.action === 'rewards_redeem') { seen.push(body.reward); const c = S.cat.find(x => x.id === body.reward); const E = m => J({ error: m }, 409);
      if (!c) return E('that reward is not available'); if (S.open) return E('you already have a reward on its way: wait for it to be sent first'); if (c.expires_at && Date.parse(c.expires_at) <= Date.now()) return E('that reward has ended');
      if (c.total_limit && c.used >= c.total_limit) return E('that reward is fully redeemed'); if (c.per_customer_limit && c.mine >= c.per_customer_limit) return E('you have already redeemed this reward the most times allowed'); if (S.points < c.points) return E('not enough approved points');
      S.points -= c.points; if (c.total_limit) c.used++; if (c.per_customer_limit) c.mine++; S.redeems.push(c.id); S.open = { label: c.label, due_at: new Date(Date.now() + 6 * 3600e3).toISOString() };
      return J({ ok: true, label: c.label, points: c.points, balance: S.points, due_at: S.open.due_at, kind: c.kind, percent_off: c.percent_off || null }); }
    if (n === 'preview-core') return J({ status: 'ok', code: '' }); return J({}, 404); });
  await pg.goto('http://localhost:' + PORT + '/'); await pg.waitForTimeout(5000);
  const openSheet = async () => { await pg.evaluate(() => { const g = document.getElementById('starterGift'); if (g) g.remove(); });  await pg.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => x.id === 'tbPts' && x.offsetParent) || document.getElementById('tbPts'); b.click(); }); await pg.waitForTimeout(1200); await pg.evaluate(() => { const t = document.querySelector('.rwtabs button[data-rw="codes"]'); if (t) t.click(); }); await pg.waitForTimeout(500); };
  await openSheet();
  const card = id => pg.evaluate(id => { const c = document.querySelector('[data-reward-card="' + id + '"]'); return c ? { text: c.innerText.replace(/\n+/g, ' | '), status: c.querySelector('[data-rw-status]').getAttribute('data-rw-status'), btn: (c.querySelector('[data-reward]') || {}).disabled } : null; }, id);
  const C = {}; for (const id of ['r5', 'pc10', 'w25', 'gone', 'used', 'big', 'past']) C[id] = await card(id);
  ok('screen opens and lists the rewards', !!C.r5 && !!C.pc10, JSON.stringify(Object.keys(C).filter(k => !C[k])));
  ok('dollar reward: name, "$5 off", points cost, available, button enabled', /\$5 code/.test(C.r5.text) && /\$5 off/.test(C.r5.text) && /1,000 points/.test(C.r5.text) && C.r5.status === 'available' && C.r5.btn === false, C.r5.text);
  ok('percentage reward: "10% off", points, "1 left", "Limit 1 per player", end date', /10% off/.test(C.pc10.text) && /1,500 points/.test(C.pc10.text) && /1 left/.test(C.pc10.text) && /Limit 1 per player/.test(C.pc10.text) && /Available through July 15, 2027/.test(C.pc10.text), C.pc10.text);
  ok('expiry shows the CHICAGO day in summer (CDT) even with the browser clock in New Zealand', /July 15, 2027/.test(C.pc10.text));
  ok('expiry shows the CHICAGO day in winter (CST) even with the browser clock in New Zealand', /January 15, 2027/.test(C.w25.text), C.w25.text);
  ok('fully redeemed reward: marked unavailable, "None left", button disabled', C.gone.status === 'unavailable' && /Fully redeemed/.test(C.gone.text) && /None left/.test(C.gone.text) && C.gone.btn === true, C.gone.text);
  ok('per-player limit used up: unavailable with the reason, button disabled', C.used.status === 'unavailable' && /used all your redemptions/.test(C.used.text) && C.used.btn === true, C.used.text);
  ok('not enough points: unavailable, says how many more are needed (9,000 - 6,000 = 3,000)', C.big.status === 'unavailable' && /Need 3,000 more points/.test(C.big.text) && C.big.btn === true, C.big.text);
  ok('ended reward (end date passed): unavailable, "Ended", button disabled', C.past.status === 'unavailable' && /Ended/.test(C.past.text) && C.past.btn === true, C.past.text);
  await pg.screenshot({ path: SHOTS + '/game_rewards_list.png' });
  // ---- redeem the percentage reward: cost shown, confirm, then result
  await pg.click('[data-reward="pc10"]'); await pg.waitForTimeout(300);
  const cf = await pg.evaluate(() => { const c = document.querySelector('[data-rw-confirm="pc10"]'); return c ? c.innerText.replace(/\n+/g, ' | ') : null; });
  ok('tapping Redeem asks first: states the cost, the discount and the points left (6,000 - 1,500 = 4,500)', cf && /Spend 1,500 points for 10% off/.test(cf) && /4,500 points left/.test(cf), cf);
  ok('nothing was spent by the first tap (no request sent, balance unchanged)', seen.length === 0 && S.points === 6000);
  await pg.screenshot({ path: SHOTS + '/game_rewards_confirm.png' });
  await pg.click('[data-reward-cancel="pc10"]'); await pg.waitForTimeout(250); ok('Cancel closes the confirmation and spends nothing', seen.length === 0 && S.points === 6000 && !(await pg.$('[data-rw-confirm]')));
  await pg.click('[data-reward="pc10"]'); await pg.waitForTimeout(250); await pg.click('[data-reward-confirm="pc10"]'); await pg.waitForSelector('[data-rw-result]', { timeout: 15000 }).catch(() => { }); await pg.waitForTimeout(800);
  ok('confirming sent exactly one request for that reward', seen.length === 1 && seen[0] === 'pc10', JSON.stringify(seen));
  const res = await pg.evaluate(() => { const r = document.querySelector('[data-rw-result]'); return r ? r.innerText.replace(/\n+/g, ' | ') : null; });
  ok('result panel: reward name, points spent, points left (4,500), status being reviewed with the due time in Chicago', res && /Reward requested: 10% off/.test(res) && /Spent: 1,500 points/.test(res) && /Points left: 4,500 points/.test(res) && /Being reviewed/.test(res) && /Chicago time/.test(res), res + ' // ' + await pg.evaluate(() => document.getElementById('acctRewards').innerText.slice(0, 300)));
  ok('points shown in the header match the server (4,500)', await pg.evaluate(() => document.getElementById('rwPts').textContent === '4,500'), await pg.evaluate(() => document.getElementById('rwPts').textContent));
  const after = {}; for (const id of ['r5', 'pc10', 'big']) after[id] = await card(id);
  ok('after redeeming: the 1-per-player reward is now unavailable and the total-limit count dropped (0 left)', after.pc10.status === 'unavailable' && /None left|used all/.test(after.pc10.text), after.pc10.text);
  ok('after redeeming: other rewards are blocked while one is on its way, with the reason', after.r5.status === 'unavailable' && /Wait for your other reward/.test(after.r5.text) && after.r5.btn === true, after.r5.text);
  await pg.screenshot({ path: SHOTS + '/game_rewards_result.png' });
  // ---- the code arrives (the schedule issues it): code shown, status issued, points still right
  S.codes.push({ label: '10% off', code: 'TEN-K7M2Q9XA', expires_at: '2027-01-09T18:00:00.000Z' }); S.open = null; await pg.evaluate(() => { document.querySelector('.rwtabs button[data-rw="tier"]').click(); document.querySelector('.rwtabs button[data-rw="codes"]').click(); }); await pg.evaluate(() => document.getElementById('tbPts').click()); await pg.waitForTimeout(300);
  await pg.evaluate(() => { const o = document.querySelector('[data-reward="r5"]'); }); await pg.reload(); await pg.waitForTimeout(5000); await openSheet();
  const issued = await pg.evaluate(() => document.getElementById('acctRewards').innerText.replace(/\n+/g, ' | '));
  ok('issued code is shown with its Copy button and the points left stay 4,500', /TEN-K7M2Q9XA/.test(issued) && !!(await pg.$('#acctRewards .code')) && (await pg.evaluate(() => document.getElementById('rwPts').textContent)) === '4,500', issued.slice(0, 200));
  // ---- dollar redemption end to end + server refusals surface cleanly
  S.cat.find(c => c.id === 'pc10').mine = 0; await pg.reload(); await pg.waitForTimeout(5000); await openSheet();
  await pg.click('[data-reward="r5"]'); await pg.waitForTimeout(250); const cf2 = await pg.evaluate(() => document.querySelector('[data-rw-confirm="r5"]').innerText); await pg.click('[data-reward-confirm="r5"]'); await pg.waitForSelector('[data-rw-result]', { timeout: 15000 }).catch(() => { }); await pg.waitForTimeout(800);
  const res2 = await pg.evaluate(() => document.querySelector('[data-rw-result]').innerText.replace(/\n+/g, ' | '));
  ok('dollar reward end to end: confirm text "$5 off", spent 1,000, points left 3,500, server balance matches', /Spend 1,000 points for \$5 off/.test(cf2) && /Points left: 3,500 points/.test(res2) && S.points === 3500, cf2 + ' // ' + res2);
  // server refuses (limit reached on the server although the page thought it was open): the message is shown and no points move
  S.open = null; S.cat.find(c => c.id === 'w25').used = 0; S.cat.find(c => c.id === 'w25').total_limit = 1; S.cat.find(c => c.id === 'w25').used = 1; const before = S.points;      // page still shows it available until refreshed
  await pg.evaluate(() => { }); await pg.reload(); await pg.waitForTimeout(5000); await openSheet(); S.cat.find(c => c.id === 'w25').expires_at = '2099-01-01T05:59:59.000Z'; S.cat.find(c => c.id === 'w25').total_limit = 5; S.cat.find(c => c.id === 'w25').used = 0; await pg.reload(); await pg.waitForTimeout(5000); await openSheet();
  S.cat.find(c => c.id === 'w25').used = 5; await pg.click('[data-reward="w25"]'); await pg.waitForTimeout(250); await pg.click('[data-reward-confirm="w25"]'); await pg.waitForTimeout(1500);
  ok('a server refusal (reward filled up meanwhile) is shown to the player and no points are spent', S.points === before && /fully redeemed/i.test(await pg.evaluate(() => document.body.innerText)), String(S.points));
  ok('server saw one redemption request per confirmed tap, never one per first tap', S.redeems.length === 2 && S.redeems.join() === 'pc10,r5', S.redeems.join());
  ok('phone width: reward screen has no sideways scroll', await (async () => { await pg.setViewportSize({ width: 390, height: 800 }); await pg.waitForTimeout(500); return pg.evaluate(() => { const c = document.getElementById('acctRewards'); return c.scrollWidth <= c.clientWidth + 1; }); })());
  await pg.screenshot({ path: SHOTS + '/game_rewards_phone.png' });
  ok('no page errors', errs.length === 0, errs.join(';')); console.log(pass + ' PASS, ' + fail + ' FAIL'); await b.close(); srv.close(); process.exit(fail ? 1 : 0);
});
