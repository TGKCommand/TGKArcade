import { open } from './base.mjs';
const file = process.argv[2], tag = process.argv[3];
const init = `(function(){window.__gl={calls:0,tris:0,frames:0};function w(P,n,f){var o=P[n];P[n]=function(){f.apply(this,arguments);return o.apply(this,arguments)}}
[WebGL2RenderingContext,WebGLRenderingContext].forEach(function(C){var P=C.prototype;
w(P,'drawElements',function(m,c){window.__gl.calls++;window.__gl.tris+=c/3});w(P,'drawArrays',function(m,f,c){window.__gl.calls++;window.__gl.tris+=c/3});
if(P.drawElementsInstanced)w(P,'drawElementsInstanced',function(m,c,t,o,n){window.__gl.calls++;window.__gl.tris+=c/3*n});if(P.drawArraysInstanced)w(P,'drawArraysInstanced',function(m,f,c,n){window.__gl.calls++;window.__gl.tris+=c/3*n})});
var raf=window.requestAnimationFrame;window.requestAnimationFrame=function(cb){return raf.call(window,function(t){window.__gl.frames++;cb(t)})};})();`;
const { br, page } = await open({ file, init });
await page.evaluate(() => { const s=document.getElementById('setArc'); s.value='X'; s.dispatchEvent(new Event('change')); });
await page.waitForTimeout(1500);
await page.evaluate(() => window.__axTest.play());
await page.addStyleTag({content:'#countdown,.goFlash{display:none!important}'});
await page.waitForTimeout(16000); await page.keyboard.press('Enter'); await page.waitForTimeout(3000);
const r = await page.evaluate(async () => { const t=window.__axTest.track(); const out={cave:t.cave&&!t.cave.dropped?{g1:t.cave.g1,dip:t.cave.dip}:(t.cave||null)};
  const g=window.__gl; const a={c:g.calls,t:g.tris,f:g.frames}, t0=performance.now(); await new Promise(r=>setTimeout(r,9000)); const s=(performance.now()-t0)/1000, df=g.frames-a.f;
  out.fps=+(df/s).toFixed(2); out.callsPerFrame=Math.round((g.calls-a.c)/df); out.trisPerFrame=Math.round((g.tris-a.t)/df); return out; });
console.log(tag, JSON.stringify(r));
await br.close();
