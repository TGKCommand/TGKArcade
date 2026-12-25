import {open} from './t.mjs';
const N=+process.argv[2]||24,NODRAW=process.argv[3]!=='draw',tag=process.argv[4]||'n';
const {pg}=await open('',{arg:NODRAW,vp:{width:412,height:NODRAW?800:640},init:nd=>{localStorage.setItem('tgk.starterAck','1');window.__C={d:0,t:0,on:0};for(const P of [WebGL2RenderingContext.prototype])for(const [k,ci,ii] of [['drawElements',1,-1],['drawArrays',2,-1],['drawElementsInstanced',1,4],['drawArraysInstanced',2,3]]){const o=P[k];P[k]=function(...a){if(window.__C.on){window.__C.d++;window.__C.t+=a[ci]/3*(ii<0?1:a[ii])}if(!nd)return o.apply(this,a)}}
 window.__lt=[];new PerformanceObserver(l=>l.getEntries().forEach(e=>window.__lt.push(Math.round(e.duration)))).observe({entryTypes:['longtask']});}});
const wait=async(f,ms=90000)=>{const t=Date.now();while(Date.now()-t<ms){if(await pg.evaluate(f).catch(()=>false))return Date.now()-t;await pg.waitForTimeout(100)}return -1};
await pg.waitForTimeout(4000);await pg.evaluate(()=>document.querySelector('#demoPick .arcade').click());await wait(()=>document.getElementById('demoPanel').className==='arcade');await pg.waitForTimeout(2500);
await pg.evaluate(()=>{const sg=window.__R().sb().garage;window.__waOrig=window.__waStart;window.__waStart=a=>{const all=['vesper','sentinel','corvid','bastion','vanta','ronin','vesper','ember','kestrel','outrider'],hx=['#d01818','#0b0c0e','#ffffff','#e07a1c','#e8e8ea','#2c6fd0','#ffffff','#2cbcb4','#ffd23a','#7a2cd0'];a.runs.forEach((r,i)=>{const j=i%10;r.car=all[j];r.hex=hx[j];const g=JSON.parse(JSON.stringify(sg));if(j!==1)delete g.starter;g.car=all[j];if(j!==1)g.acc.plate='none';g.acc.glow=['teal','red','none','blue'][j%4];g.acc.wheels=['dishten','mesh','split'][j%3];r.garage=g});window.__waA=a}});
const seen=()=>{const e=document.getElementById('demoLoad');return !e||getComputedStyle(e).display==='none'};

const st=()=>pg.evaluate(()=>JSON.stringify(window.__waDbg()));const left=()=>pg.evaluate(()=>{let n=0;window.__R().world.root.traverse(o=>{if(o.name==='waPack')n++});return n});
await pg.evaluate(n=>{window.__waPathDemo(n,4,4)},N);await pg.evaluate(()=>window.__waOrig(window.__waA));console.log('first load',await wait(seen,90000),await st());
const rows=()=>pg.evaluate(()=>{const e=[...document.querySelectorAll('#waSheet .rw')];return e.length});
for(const k of [1,2,0,1]){await pg.evaluate(k=>{window.__lt.length=0;document.querySelectorAll('#waSheet .rw')[k].click()},k);await pg.waitForTimeout(2500);const d=JSON.parse(await st());console.log('pick',k,'focus',d.focus,'vis',d.vis,'tags',d.tags,'real shown',await pg.evaluate(()=>window.__wb.real()),'name',await pg.evaluate(()=>document.getElementById('rvName').textContent),'err',d.err.join(),'freeze',await pg.evaluate(()=>window.__lt.join(' ')))}
await pg.evaluate(()=>{window.__lt.length=0;window.__wb.go(500)});await pg.waitForTimeout(1200);console.log('jump back',await st(),await pg.evaluate(()=>window.__lt.join(' ')));
for(const v of ['top','pack','leader','free','driver']){await pg.evaluate(v=>window.__wb.view(v),v);await pg.waitForTimeout(500);console.log(v,(await st()).slice(0,150))}
await pg.evaluate(()=>{const b=document.getElementById('rvBack');b&&b.click()});await pg.waitForTimeout(2500);console.log('left behind',await left(),'body',await pg.evaluate(()=>document.body.className));
await pg.evaluate(()=>window.__waOrig(window.__waA));console.log('second load',await wait(seen,60000),(await st()).slice(0,200));
console.log(pg.errs);process.exit(0)
