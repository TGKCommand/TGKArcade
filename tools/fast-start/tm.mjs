import {open} from './t.mjs';
const {pg}=await open('',{vp:{width:412,height:860},init:()=>{window.__lt=0;new PerformanceObserver(l=>l.getEntries().forEach(e=>{if(!window.__menu)window.__lt=Math.max(window.__lt,e.duration|0)})).observe({entryTypes:['longtask']});const i=setInterval(()=>{const l=document.getElementById('loading');if(l&&l.classList.contains('hidden')){window.__menu=performance.now()|0;clearInterval(i)}},20)}});
for(let i=0;i<100;i++){await pg.waitForTimeout(250);if(await pg.evaluate(()=>window.__menu))break}
console.log('T',process.env.ROOT?'live':'new',await pg.evaluate(()=>[__menu,__lt].join(' longest ')));process.exit(0)
