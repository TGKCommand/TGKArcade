import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
import fs from 'fs';
const salt = process.argv[2] || 'abcdef', date = process.argv[3] || null, tag = process.argv[4] || salt;
let core = 'var module={exports:{}};' + fs.readFileSync(process.env.CORE || '/tmp/xcave.js','utf8').replace('var TGKCoreArcadeX =','window.TGKCoreArcadeA =');
core = core.replace('h.axCave === 1 && !tk.proving','!tk.proving'); core += ';(function(){var C=window.TGKCoreArcadeA,g=C.generateTrack;C.generateTrack=function(d,h){return g.call(this,window.__DATE||d,{salt:"a"+(window.__SALT||""),arcadeX:1,axJ2:1,axCave:1});};})();';
const br = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox'] });
const ctx = await br.newContext({ viewport: { width: 960, height: 540 } });
await ctx.addInitScript('window.__DATE=' + JSON.stringify(date) + ';'); await ctx.addInitScript('window.__SALT=' + JSON.stringify(salt) + ';'); await ctx.addInitScript(core);
await ctx.addInitScript(() => { try { localStorage.setItem('tgk.session', JSON.stringify({ token: 'x', name: 'Staff', exp: Date.now()/1000+86400, staff: true })); } catch (e) {} });
await ctx.route(url => !/^(http:\/\/localhost|data:|blob:)/.test(url.toString()) && !/three/.test(url.toString()), r => r.fulfill({ status: 200, contentType: 'application/json', headers: {'access-control-allow-origin':'*'}, body: '[]' }));
await ctx.route(/cdnjs\.cloudflare\.com\/.*three/, r => r.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync('/tmp/br/three.min.js') }));
const page = await ctx.newPage(); page.on('pageerror', e => { if (!/TGKCoreArcadeX/.test(e.message)) console.log('ERR', e.message.slice(0, 150)); });
await page.goto('http://localhost:8765/_cave.html', { waitUntil: 'load' }); await page.waitForTimeout(5000);
await page.evaluate((a) => window.__arc(a[0], a[1]), [salt, date]);
await page.waitForTimeout(16000); await page.keyboard.press('Enter'); await page.waitForTimeout(6000);
await page.addStyleTag({content:'#countdown,.goFlash,#hud,.hud{display:none!important}'});
const info = await page.evaluate(() => { const t = window.__dbg().track, c = t.cave; if (!c || c.dropped) return { biome: t.look || t.biome, cave: c || null }; const cu = t.cuts[c.cut], P = cu.pts; return { biome: t.look || t.biome, cave: { g0: c.g0, g1: c.g1 }, a: P[c.q0], b: P[c.q1], m: P[12], ha: window.__h(P[c.q0][0], P[c.q0][1]), hm: window.__h(P[12][0], P[12][1]), hb: window.__h(P[c.q1][0], P[c.q1][1]), err: window.__cerr() }; });
console.log(tag, JSON.stringify(info));
if (info.a) {
  const [ax, az] = info.a, [bx, bz] = info.b, [mx, mz] = info.m; let dx = mx - ax, dz = mz - az; const l = Math.hypot(dx, dz); dx /= l; dz /= l;
  let ex = bx - mx, ez = bz - mz; const l2 = Math.hypot(ex, ez); ex /= l2; ez /= l2;
  const px=-dz, pz=dx; // perpendicular
  const S = {
    over: [mx, info.hm + 110, mz + 0.01, mx, info.hm, mz],
    overWide: [mx + 60, info.hm + 140, mz + 60, mx, info.hm, mz],
    sideLowA: [ax + px * 34, info.ha + 1.3, az + pz * 34, ax + dx * 4, info.ha + 2, az + dz * 4],
    sideLowM: [mx + px * 40, info.hm + 3, mz + pz * 40, mx, info.hm + 1, mz],
    sideLowB: [bx - px * 34, info.hb + 1.3, bz - pz * 34, bx, info.hb + 2, bz],
    approach: [ax - dx * 40, info.ha + 4, az - dz * 40, ax, info.ha + 3, az],
    interior: [mx - ex * 14, info.hm + 2.2, mz - ez * 14, mx + ex * 10, info.hm + 2.2, mz + ez * 10],
    exit: [bx + ex * 22, info.hb + 3.2, bz + ez * 22, bx, info.hb + 2.6, bz] };
  for (const [nm, a6] of Object.entries(S)) { const url = await page.evaluate((v) => window.__shot(v), [-a6[0], a6[1], a6[2], -a6[3], a6[4], a6[5]]); fs.writeFileSync(`/tmp/fin/c3_${tag}_${nm}.png`, Buffer.from(url.split(',')[1], 'base64')); }
}
await br.close();
