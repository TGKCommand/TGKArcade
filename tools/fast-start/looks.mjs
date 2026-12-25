import {open} from './t.mjs';
for(const d of process.argv.slice(3)){for(const f of (process.argv[2]==='both'?['fullhome','']:[process.argv[2]])){
const {pg,close}=await open(f?'?'+f:'',{vp:{width:412,height:860},init:(d)=>{const o=Date.now;const off=Date.parse(d+'T18:00:00Z')-o();const D=Date;window.Date=class extends D{constructor(...a){a.length?super(...a):super(D.now()+off)}static now(){return D.now()+off}};localStorage.setItem('tgk.x','1')},arg:d});
for(let i=0;i<60;i++){await pg.waitForTimeout(400);if(await pg.evaluate(()=>document.getElementById('loading').classList.contains('hidden')))break}
await pg.evaluate(()=>{const e=document.querySelector('#starterGiftOk');e&&e.click()});await pg.waitForTimeout(2500);
await pg.screenshot({path:`lk_${d}_${f||'new'}.png`,timeout:60000});
console.log(d,f||'new',await pg.evaluate(()=>{const g=window.__R?__R():{};const w=g.world;let n=0,t=0;w&&w.root.traverse(o=>{if(o.isMesh){n++;t+=(o.geometry.index?o.geometry.index.count:o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1)}});return [w&&w.homeOnly,n,t|0,window.__rockErr,window.__peakErr,window.__caveErr,window.__gorgeErr,window.__d2Err,window.__seatErr,window.__bakeErr].join()}),JSON.stringify(pg.errs));await close()}}
process.exit(0)
