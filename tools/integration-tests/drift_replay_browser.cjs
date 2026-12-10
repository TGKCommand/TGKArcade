// LOCAL browser test (Chromium + SwiftShader; NOT a phone). Server MOCKED. Drift Watch replay: today and a past day, exact id, missing recording.
// Only Drift is exercised. INDEX=<index.html>  NODE_PATH=<global node_modules>
const { chromium } = require('playwright'); const fs = require('fs'), http = require('http');
const INDEX = process.env.INDEX || '/home/claude/integ/index.html', PORT = 8600 + Math.floor(Math.random() * 90);
const srv = http.createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end(fs.readFileSync(INDEX)); });
const TODAY = new Date(Date.now() - 6 * 3600e3).toISOString().slice(0, 10), PAST = new Date(Date.parse(TODAY + 'T12:00:00Z') - 864e5).toISOString().slice(0, 10);
let pass = 0, fail = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  ' + (x || ''))); c ? pass++ : fail++; };
const LOG = id => [[0, 1], [200 + id, 0], [400 + id, 1]];       // a plain throttle log; Watch needs only a well-formed recording
const RUN = (id, D) => ({ id, name: 'Drifter' + id, staff: false, race_date: D, ms: 40000 + id, score: 9000 + id, cd_ticks: 120, inputs: LOG(id), car: 'sentinel', paint_hex: '#336699', garage: null });
srv.listen(PORT, async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  async function scenario(name, fn) {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } }), pg = await ctx.newPage(), errs = [], calls = [];
    pg.on('pageerror', e => errs.push(String(e)));
    await pg.addInitScript(() => { try { localStorage.setItem('tgk.session', JSON.stringify({ token: 'test.token', name: 'Tester', exp: Math.floor(Date.now() / 1000) + 86400 })); } catch (e) { } });
    await pg.route('**/three.min.js', r => r.fulfill({ path: '/tmp/work/node_modules/three/build/three.min.js', contentType: 'text/javascript' })); await pg.route(/fonts\.g/, r => r.abort());
    await pg.route('https://keltorhzisxuzbzdamfw.supabase.co/**', async r => { const rq = r.request(), u = new URL(rq.url()), n = u.pathname.split('/').pop(); const H = { 'access-control-allow-origin': '*' }, J = (j, s = 200) => r.fulfill({ status: s, contentType: 'application/json', headers: H, body: JSON.stringify(j) });
      if (rq.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: { ...H, 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } });
      let body = {}; try { body = JSON.parse(rq.postData() || '{}'); } catch (e) { }
      if (n === 'drift_course') return J('abcd'); if (n === 'game_counts') return J([]);
      if (n === 'submit-mode') { calls.push(body.action + (body.id ? ':' + body.id : '')); if (body.action === 'replay') { if (body.id === 999) return J({ status: 'none', reason: 'That run is not available' }); return J({ status: 'ok', mode: 'drift', id: body.id, run: RUN(body.id, body.id >= 500 ? PAST : TODAY) }); } return J({ status: 'ok', rows: [], total: 0 }); }
      return J({}, 404); });
    await pg.goto('http://localhost:' + PORT + '/'); await pg.waitForTimeout(6000);
    const A = { pg, calls, w: ms => pg.waitForTimeout(ms), watch: (D, id) => pg.evaluate(([D, id]) => window.__tgkWatchModeRun('drift', D, id), [D, id]),
      st: () => pg.evaluate(() => { const s = window.__tgk.simRef() || {}, t = s.track || {}; return { rv: document.body.classList.contains('rvmode'), drift: !!t.drift || !!s.d3on, trackDrift: t.drift === undefined ? null : !!t.drift, toast: (document.getElementById('toast') || {}).textContent || '', name: (document.getElementById('rvName') || {}).textContent || '' }; }) };
    try { await fn(A); } catch (e) { ok(name + ' (harness error)', false, String(e).slice(0, 300)); }
    ok(name + ': no page errors', errs.length === 0, errs.join(';').slice(0, 200)); await ctx.close();
  }
  await scenario('Drift watch, today, exact id 7', async a => { await a.watch(TODAY, 7); await a.w(14000); const s = await a.st(); ok('replay opened (replay screen) with that driver', s.rv && s.name === 'Drifter7', JSON.stringify(s)); ok('server asked for exactly id 7, once', a.calls.filter(c => c.startsWith('replay:')).join() === 'replay:7', a.calls.join()); });
  await scenario('Drift watch, PAST day, exact id 507', async a => { await a.watch(PAST, 507); await a.w(14000); const s = await a.st(); ok('replay opened (replay screen) with that driver', s.rv && s.name === 'Drifter507', JSON.stringify(s)); });
  await scenario('Drift watch, missing recording 999 -> error, nothing opens', async a => { await a.watch(TODAY, 999); await a.w(2500); const s = await a.st(); ok('no replay opened', !s.rv, JSON.stringify(s)); ok('clear error shown', /not available/i.test(s.toast), s.toast); });
  await scenario('Drift watch, PAST day, missing recording 999 -> error', async a => { await a.watch(PAST, 999); await a.w(2500); const s = await a.st(); ok('no replay opened', !s.rv); ok('clear error shown', /not available/i.test(s.toast), s.toast); });
  console.log(pass + ' PASS, ' + fail + ' FAIL'); await b.close(); srv.close(); process.exit(fail ? 1 : 0);
});
