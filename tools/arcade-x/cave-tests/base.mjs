import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
import fs from 'fs';
export async function open(opts={}) {
  const core = 'var module={exports:{}};' + fs.readFileSync(opts.core || '/tmp/xcave.js','utf8');
  const br = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox'] });
  const ctx = await br.newContext({ viewport: opts.vp || { width: 960, height: 540 } });
  await ctx.addInitScript(core); if (opts.init) await ctx.addInitScript(opts.init);
  await ctx.addInitScript((a) => { try { localStorage.setItem('tgk.session', JSON.stringify({ token: 'x', name: 'Staff', exp: Date.now()/1000+86400, staff: true })); if (a) for (const k in a) localStorage.setItem(k, a[k]); } catch (e) {} }, opts.ls || null);
  await ctx.route(url => !/^(http:\/\/localhost|data:|blob:)/.test(url.toString()) && !/three/.test(url.toString()), r => r.fulfill({ status: 200, contentType: 'application/json', headers: {'access-control-allow-origin':'*'}, body: '[]' }));
  await ctx.route(/cdnjs\.cloudflare\.com\/.*three/, r => r.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync('/tmp/br/three.min.js') }));
  const page = await ctx.newPage(); page.on('pageerror', e => console.log('ERR', e.message.slice(0,150)));
  await page.goto('http://localhost:8765/' + (opts.file || 'staff-arcade-cave.html'), { waitUntil: 'load' }); await page.waitForTimeout(5000);
  return { br, ctx, page };
}
