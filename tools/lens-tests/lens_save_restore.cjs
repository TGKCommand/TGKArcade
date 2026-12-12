// LOCAL desktop Chromium + SwiftShader (not a phone). Practice mode; every Supabase request is aborted.
// Lens colour, window tint and A-pillar build: saved garage choices load, apply and survive a reload; old ids still load; the windshield is marked as one pane.
// INDEX=<index.html> THREE=<three.min.js> NODE_PATH=<global node_modules> node lens_save_restore.cjs
const { chromium } = require('playwright'); const fs = require('fs'), http = require('http');
const INDEX = process.env.INDEX, TJS = process.env.THREE || '/tmp/work/node_modules/three/build/three.min.js', PORT = 8900 + Math.floor(Math.random() * 90);
const srv = http.createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end(fs.readFileSync(INDEX)); });
let pass = 0, fail = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  ' + (x || ''))); c ? pass++ : fail++; };
const near = (a, b, e) => Math.abs(a - b) < (e || 0.01);
const CASES = [
  ['sentinel', { headlights: 'limo', taillights: 'x20d0ff', tint: 'dark', wtint: 'limo' }],
  ['starter', { headlights: 'smoked', taillights: 'limo', tint: 'limo', wtint: 'clear' }],
  ['phantom', { headlights: 'clear', taillights: 'clear', tint: 'clear', wtint: 'dark' }],
  ['kestrel', { headlights: 'ice', taillights: 'smoked', tint: 'blue', wtint: 'blue' }],       // ids that existed before this change
  ['bastion', { headlights: 'xff3df0', taillights: 'stock', tint: 'stock', wtint: 'stock' }],
];
srv.listen(PORT, async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  for (const [car, acc] of CASES) {
    const ctx = await b.newContext({ viewport: { width: 800, height: 520 } }), pg = await ctx.newPage(), errs = []; pg.on('pageerror', e => errs.push(String(e)));
    await pg.route('**/three.min.js', r => r.fulfill({ path: TJS, contentType: 'text/javascript' })); await pg.route(/fonts\.g|supabase/, r => r.abort());
    await pg.addInitScript(([c, a]) => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); window.__mood = 'day'; localStorage.setItem('tgk.slots', JSON.stringify({ active: 0, other: {} })); localStorage.setItem('tgk.starterAck', '1'); localStorage.setItem('tgk.garage', JSON.stringify({ v: 1, car: c, decals: [], customs: [], acc: a })); } }, [car, acc]);
    const read = async () => { await pg.waitForTimeout(4500); await pg.evaluate(() => document.getElementById('startBtn').click()); await pg.waitForTimeout(4000);
      return pg.evaluate(() => { const c = window.__tgk.carObj(), g = JSON.parse(localStorage.getItem('tgk.garage') || '{}'), col = m => m ? [m.color.r, m.color.g, m.color.b].map(v => +v.toFixed(3)) : null, W = (() => { let gm = null; c.body.traverse(o => { if (o.isMesh && o.material === c.glass) gm = o; }); const a = gm && gm.geometry.attributes.tgkW; if (!a) return null; let ws = 0, other = 0; for (let i = 0; i < a.count; i++) a.getX(i) > 1.5 ? ws++ : other++; return { ws, other }; })();
        return { acc: g.acc || {}, hin: col(c.hin), tin: col(c.tin), head: col(c.head), tail: col(c.tail), hlz: !!c.hlz, tlz: !!c.tlz, tA: c.glass.userData.tintA.value, tW: c.glass.userData.tintW.value, W, opts: Object.keys(TGKGarage.ACC.headlights.opts).join(','), topts: Object.keys(TGKGarage.ACC.taillights.opts).join(',') }; }); };
    await pg.goto('http://localhost:' + PORT + '/index.html?unlockall'); const r1 = await read();
    await pg.reload(); const r2 = await read();
    const tag = car + ' ' + JSON.stringify(acc);
    ok(tag + ': saved choices are kept in the garage file', ['headlights', 'taillights', 'tint', 'wtint'].every(k => r1.acc[k] === acc[k] && r2.acc[k] === acc[k]), JSON.stringify(r2.acc));
    ok(tag + ': lamp interiors and lens surfaces built', !!(r1.hin && r1.tin && r1.hlz && r1.tlz));
    ok(tag + ': identical after reload', JSON.stringify([r1.hin, r1.tin, r1.head, r1.tail, r1.tA, r1.tW]) === JSON.stringify([r2.hin, r2.tin, r2.head, r2.tail, r2.tA, r2.tW]));
    ok(tag + ': windshield marked as one pane (separate from side and rear glass)', r1.W && r1.W.ws > 0 && r1.W.other > 0, JSON.stringify(r1.W));
    if (acc.headlights === 'limo') ok(tag + ': Limo black lens filter ~0.055 on the headlamp interior', near(r1.hin[0], 0.055, 0.005));
    if (acc.taillights === 'limo') ok(tag + ': Limo black lens filter on the tail interior', near(r1.tin[0], 0.055, 0.005));
    if (acc.headlights === 'clear' || acc.headlights === 'none') ok(tag + ': clear lens: nothing filtered', r1.hin.every(v => near(v, 1)));
    if (/^x/.test(acc.taillights)) ok(tag + ': custom lens keeps its hue (blue-green) and stays see-through (no channel under 0)', r1.tin[2] > 0.99 && r1.tin[0] < 0.2 && r1.tin.every(v => v >= 0));
    ok(tag + ': option lists keep every old id and add Clear and Limo black', /none/.test(r1.opts) && /ice/.test(r1.opts) && /pink/.test(r1.opts) && /clear/.test(r1.opts) && /limo/.test(r1.opts) && /stock/.test(r1.topts) && /green/.test(r1.topts) && /limo/.test(r1.topts));
    ok(tag + ': no page errors', errs.length === 0, errs.join(' | ').slice(0, 300));
    await ctx.close();
  }
  await b.close(); srv.close(); console.log('\n' + pass + ' PASS, ' + fail + ' FAIL'); process.exit(fail ? 1 : 0);
});
