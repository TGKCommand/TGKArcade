// LOCAL tests of the admin build environment (Chromium). Every request the page makes is intercepted and recorded; nothing real is ever contacted.
// Proves: a REVIEW build makes no request to production (reads, writes, direct fetch/XHR/beacon); invalid configs fail safe; PRODUCTION and STAGING builds reach only their own service.
const { chromium } = require('playwright'); const fs = require('fs'), http = require('http'), cp = require('child_process'), os = require('os'), path = require('path');
const SRC = process.env.INDEX || '/home/claude/integ/admin.html', SET = path.join(__dirname, '..', 'admin-build', 'set_admin_env.py');
const PROD_HOST = 'keltorhzisxuzbzdamfw.supabase.co', PROD = 'https://' + PROD_HOST + '/functions/v1/admin', STG = 'https://stg-sample-ref.supabase.co/functions/v1/admin';
let pass = 0, fail = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  ' + (x || ''))); c ? pass++ : fail++; };
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'admbuild-'));
const build = (name, env, service) => { const f = path.join(tmp, name + '.html'); fs.copyFileSync(SRC, f); const a = [SET, f, '--env', env]; if (service) a.push('--service', service); cp.execFileSync('python3', a); return f; };
const rawBlock = (name, block) => { const f = path.join(tmp, name + '.html'); let s = fs.readFileSync(SRC, 'utf8'); s = s.replace(/\/\*TGK-ADMIN-BUILD-BEGIN\*\/.*?\/\*TGK-ADMIN-BUILD-END\*\//s, '/*TGK-ADMIN-BUILD-BEGIN*/' + block + '/*TGK-ADMIN-BUILD-END*/'); fs.writeFileSync(f, s); return f; };
const PORT = 8800 + Math.floor(Math.random() * 90); let FILE = SRC; const srv = http.createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end(fs.readFileSync(FILE)); });
srv.listen(PORT, async () => {
  const b = await chromium.launch();
  async function load(file, fn, opts = {}) {
    FILE = file; const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } }), pg = await ctx.newPage(), net = [], errs = []; pg.on('pageerror', e => errs.push(String(e)));
    await pg.addInitScript(() => { try { localStorage.setItem('tgk.session', JSON.stringify({ token: 'REAL-LOOKING-TOKEN', name: 'x', exp: Math.floor(Date.now() / 1000) + 86400 })); sessionStorage.setItem('tgk-admin-key', 'REAL-LOOKING-KEY'); } catch (e) { } });
    await ctx.route('**/*', async r => { const rq = r.request(), u = rq.url(); if (/^http:\/\/localhost/.test(u)) return r.continue(); if (/fonts\.g/.test(u)) return r.abort(); net.push({ u, m: rq.method(), body: rq.postData() || '', auth: rq.headers()['authorization'] || '' });
      if (opts.service && u.startsWith(opts.service.replace(/\/admin$/, ''))) { return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, body: JSON.stringify({ status: 'ok', today: '2026-12-10', role: 'owner', name: 'Svc', days: [], items: [], players: [], rows: [] }) }); } return r.abort(); });
    await pg.goto('http://localhost:' + PORT + '/'); await pg.waitForTimeout(2500); await fn(pg, net, errs); await ctx.close();
  }
  const toProd = net => net.filter(n => n.u.includes(PROD_HOST) || n.u.includes('race.tgkmotorsport.com'));
  // ---- REVIEW build (as committed): no production contact whatever the page is made to do
  const REV = build('review', 'review', '');
  await load(REV, async (pg, net, errs) => {
    ok('review: page boots into the app with sample data', await pg.evaluate(() => !document.getElementById('app').hidden && /REVIEW/.test(document.getElementById('envPill').textContent) && window.__TGK_MOCK === true));
    const sections = ['Dashboard', 'Game Modes', 'Vehicles', 'Tracks', 'Players', 'Replays', 'Leaderboards and Races', 'Rewards and Economy', 'System Operations'];
    for (const s of sections) { await pg.evaluate(t => [...document.querySelectorAll('#ccNav button')].find(b => b.textContent.trim().startsWith(t)).click(), s); await pg.waitForTimeout(500); }
    await pg.fill('#gsearch', 'Sam'); await pg.waitForTimeout(800);
    const direct = await pg.evaluate(async (P) => { const out = {}; const t = async (k, f) => { try { await f(); out[k] = 'sent'; } catch (e) { out[k] = 'refused'; } };
      await t('fetch admin read', () => fetch(P + '/functions/v1/admin', { method: 'POST', body: JSON.stringify({ action: 'overview' }) }));
      await t('fetch admin WRITE ban', () => fetch(P + '/functions/v1/admin', { method: 'POST', headers: { Authorization: 'Bearer x' }, body: JSON.stringify({ action: 'ban', player_id: 'x' }) }));
      await t('fetch admin WRITE grant_coins', () => fetch(P + '/functions/v1/admin', { method: 'POST', body: JSON.stringify({ action: 'grant_coins' }) }));
      await t('fetch submit-mode', () => fetch(P + '/functions/v1/submit-mode', { method: 'POST', body: '{}' }));
      await t('fetch game site', () => fetch('https://race.tgkmotorsport.com/'));
      await t('fetch Request object', () => fetch(new Request(P + '/rest/v1/rpc/x', { method: 'POST' })));
      await t('XHR', () => new Promise((res, rej) => { const x = new XMLHttpRequest(); x.open('POST', P + '/functions/v1/admin'); x.send('{}'); res(); }));
      out.beacon = navigator.sendBeacon(P + '/functions/v1/admin', '{}') === false ? 'refused' : 'sent';
      await t('WebSocket', () => { new WebSocket('wss://keltorhzisxuzbzdamfw.supabase.co/realtime'); });
      return out; }, 'https://' + PROD_HOST);
    ok('review: every direct attempt (reads, writes, submit-mode, site, Request, XHR, beacon, WebSocket) is refused in the page', Object.values(direct).every(v => v === 'refused'), JSON.stringify(direct));
    // an attempted write through the page's own admin path
    const w = await pg.evaluate(async () => { try { await window.__ccApi('ban', { player_id: 'x' }); return 'sent'; } catch (e) { return 'refused: ' + e.message.slice(0, 60); } }); ok('review: a write through the page\'s own api() is refused', /^refused/.test(w), w);
    ok('review: ZERO requests to production (admin, submit-mode, rest or game site)', toProd(net).length === 0, JSON.stringify(toProd(net)));
    ok('review: ZERO real network requests of any kind from the page', net.length === 0, JSON.stringify(net.map(n => n.u)).slice(0, 200));
    ok('review: no stored token or key was ever sent anywhere', !net.some(n => /REAL-LOOKING/.test(n.auth + n.body)));
    ok('review: the page recorded the blocked attempts', (await pg.evaluate(() => window.__tgkBlocked.length)) >= 8);
    ok('review: no page errors from the nine sections or search', errs.length === 0, errs.join(';').slice(0, 200));
  });
  // ---- role levels (sample roles in the review build)
  for (const [role, want, dont] of [['moderator', [], ['Coins', 'Admins']], ['admin', ['Coins'], ['Admins']], ['owner', ['Coins', 'Admins'], []]]) {
    await load(REV, async (pg) => { await pg.evaluate(r => sessionStorage.setItem('tgk-review-role', r), role); await pg.reload(); await pg.waitForTimeout(2200);
      const pills = async sec => { await pg.evaluate(t => [...document.querySelectorAll('#ccNav button')].find(b => b.textContent.trim().startsWith(t)).click(), sec); await pg.waitForTimeout(400); return pg.evaluate(() => document.getElementById('secBar').innerText); };
      const econ = await pills('Rewards'), sys = await pills('System'), all = econ + ' ' + sys;
      ok('role ' + role + ': shows ' + (want.join('+') || 'no admin-only pages') + ', hides ' + (dont.join('+') || 'nothing'), want.every(w => all.includes(w)) && dont.every(d => !all.includes(d)), all.replace(/\n/g, '|'));
    });
  }
  // ---- invalid / ambiguous configuration fails safe
  const BAD = { 'no setting at all': 'var TGK_BUILD;', 'empty object': 'var TGK_BUILD = {};', 'env typo "prod"': "var TGK_BUILD = { env: 'prod', service: '" + PROD + "' };", 'env unset': "var TGK_BUILD = { service: '' };", 'review pointed at PRODUCTION': "var TGK_BUILD = { env: 'review', service: '" + PROD + "' };", 'staging pointed at production': "var TGK_BUILD = { env: 'staging', service: '" + PROD + "' };", 'staging without a service': "var TGK_BUILD = { env: 'staging', service: '' };", 'production with another service': "var TGK_BUILD = { env: 'production', service: '" + STG + "' };", 'production without a service': "var TGK_BUILD = { env: 'production', service: '' };", 'production over http': "var TGK_BUILD = { env: 'production', service: 'http://" + PROD_HOST + "/functions/v1/admin' };", 'service not a string': "var TGK_BUILD = { env: 'review', service: 5 };" };
  for (const [name, block] of Object.entries(BAD)) await load(rawBlock('bad' + Math.random().toString(36).slice(2), block), async (pg, net) => {
    const st = await pg.evaluate(() => ({ err: !!document.getElementById('buildError'), app: !!document.getElementById('app'), login: !!document.getElementById('login'), msg: (document.getElementById('buildError') || {}).textContent || '' }));
    ok('invalid config "' + name + '": refuses to start (error shown, no app, no login)', st.err && !st.app && !st.login, JSON.stringify(st).slice(0, 160)); ok('invalid config "' + name + '": ZERO requests', net.length === 0, JSON.stringify(net.map(n => n.u)));
  });
  // set_admin_env.py refuses the same mistakes
  const refuses = args => { try { cp.execFileSync('python3', [SET, path.join(tmp, 'x.html'), ...args], { stdio: 'pipe' }); return false; } catch (e) { return true; } }; fs.copyFileSync(SRC, path.join(tmp, 'x.html'));
  ok('build script refuses review->production service, staging without service, production->other service, bad env', refuses(['--env', 'review', '--service', PROD]) && refuses(['--env', 'staging']) && refuses(['--env', 'production', '--service', STG]) && refuses(['--env', 'prod']));
  // ---- PRODUCTION build: identifies itself and reaches only the production service
  const PRD = build('production', 'production', PROD);
  await load(PRD, async (pg, net) => {
    ok('production: pill says PRODUCTION, no review banner, not mock', await pg.evaluate(() => /PRODUCTION/.test(document.getElementById('envPill').textContent) && document.getElementById('envBanner').hidden && window.__TGK_MOCK === false));
    const o = await pg.evaluate(async () => { const out = {}; for (const [k, u] of [['other host', 'https://example.com/x'], ['staging host', 'https://stg-sample-ref.supabase.co/functions/v1/admin'], ['http production', 'http://keltorhzisxuzbzdamfw.supabase.co/functions/v1/admin']]) { try { await fetch(u); out[k] = 'sent'; } catch (e) { out[k] = 'refused'; } } return out; });
    ok('production: requests to any other host are refused', Object.values(o).every(v => v === 'refused'), JSON.stringify(o));
    ok('production: every request the page made went to the production service origin only', net.length > 0 && net.every(n => n.u.startsWith('https://' + PROD_HOST + '/functions/v1/')), JSON.stringify(net.map(n => n.u)).slice(0, 200));
    ok('production: its admin calls carry the signed-in token (server-side checks stay in force)', net.some(n => /Bearer /.test(n.auth)));
  }, { service: PROD });
  // ---- STAGING build: its own service only, never production
  const STGF = build('staging', 'staging', STG);
  await load(STGF, async (pg, net) => {
    ok('staging: pill says STAGING', await pg.evaluate(() => /STAGING/.test(document.getElementById('envPill').textContent)));
    const o = await pg.evaluate(async P => { try { await fetch(P + '/functions/v1/admin', { method: 'POST', body: '{}' }); return 'sent'; } catch (e) { return 'refused'; } }, 'https://' + PROD_HOST);
    ok('staging: a request to production is refused', o === 'refused', o); ok('staging: all requests went to the staging service, none to production', net.length > 0 && net.every(n => n.u.startsWith('https://stg-sample-ref.supabase.co/')) && toProd(net).length === 0, JSON.stringify(net.map(n => n.u)).slice(0, 200));
  }, { service: STG });
  fs.rmSync(tmp, { recursive: true, force: true }); console.log(pass + ' PASS, ' + fail + ' FAIL'); await b.close(); srv.close(); process.exit(fail ? 1 : 0);
});
