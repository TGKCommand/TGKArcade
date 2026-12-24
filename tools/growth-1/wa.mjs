import {open,S} from './t.mjs';
const N=+process.argv[2]||24;const {pg}=await open('',{init:()=>{localStorage.setItem('tgk.starterAck','1');for(const P of [WebGL2RenderingContext.prototype,WebGLRenderingContext.prototype])for(const k of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'])if(P[k])P[k]=function(){};
 window.__lt=[];new PerformanceObserver(l=>l.getEntries().forEach(e=>window.__lt.push([Math.round(e.startTime),Math.round(e.duration)]))).observe({entryTypes:['longtask']});}});
const wait=async(f,ms=90000)=>{const t=Date.now();while(Date.now()-t<ms){if(await pg.evaluate(f).catch(()=>false))return Date.now()-t;await pg.waitForTimeout(100)}return -1};
await pg.waitForTimeout(4000);await pg.evaluate(()=>document.querySelector('#demoPick .arcade').click());await wait(()=>document.getElementById('demoPanel').className==='arcade');await pg.waitForTimeout(3000);
await pg.evaluate(()=>{window.__waOrig=window.__waStart;window.__waStart=a=>{const all=Object.keys(TGKDSP.CARS).filter(k=>!/four|v12|rotary/.test(k));a.runs.forEach((r,i)=>r.car=all[i%all.length]);window.__waA=a}});
const seen=()=>{const e=document.getElementById('demoLoad');return !e||getComputedStyle(e).display==='none'};
for(const pass of [1,2]){
 if(pass===1)await pg.evaluate(n=>{window.__waPathDemo(n,4,3)},N);
 await pg.evaluate(()=>{window.__lt.length=0;window.__t0=performance.now();window.__waOrig(window.__waA);window.__sync=Math.round(performance.now()-window.__t0)});
 const w=await wait(seen);await pg.waitForTimeout(2500);console.log('pass',pass,'first freeze',await pg.evaluate(()=>window.__sync),'ready after',w,'long tasks',await pg.evaluate(()=>window.__lt.map(x=>x[1]).join(' ')));
 await pg.evaluate(()=>{window.__lt.length=0});await pg.waitForTimeout(4000);console.log('  playing',await pg.evaluate(()=>window.__lt.map(x=>x[1]).join(' ')||'no long tasks'),await pg.evaluate(()=>window.__waInfo?JSON.stringify(window.__waInfo()):''));
 if(process.argv[3]){await pg.evaluate(()=>{const b=[...document.querySelectorAll('button')].filter(b=>b.offsetParent).find(b=>b.textContent.trim()==='Drivers');b&&b.click()});await pg.waitForTimeout(500);console.log(await pg.evaluate(()=>[...document.querySelectorAll('button,li,div')].filter(b=>b.offsetParent&&/Racer [234]/.test(b.textContent)&&b.children.length<6).map(b=>b.tagName+'.'+b.className+':'+b.textContent.slice(0,30)).slice(0,6).join(' | ')))}
 await pg.evaluate(()=>{const b=document.getElementById('rvBack');b&&b.click()});await pg.waitForTimeout(3000)}
console.log(pg.errs);process.exit(0);
