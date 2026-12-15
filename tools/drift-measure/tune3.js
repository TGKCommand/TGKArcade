// Equal-effort controller tuning for ANY core: seeded random search then local refinement. usage: CORE=.. FLAGS=.. node tune3.js <init> <out.json> [targets]
const fs=require('fs'); const {trial}=require('./tune.js');
const init=process.argv[2]||'handbrake', outp=process.argv[3]||'gains_out.json', targets=(process.argv[4]||'0.35,0.61,0.79,1.05').split(',').map(Number);
let seed=424242; const rnd=()=>{ seed=(seed*1664525+1013904223)>>>0; return seed/4294967296; };
const LIM={ff:[0.2,2.5],kp:[0,5],kd:[0,0.8],kt:[0,4],ks:[0,0.2],thBase:[0.1,1],steerIn:[0.1,0.6],initLen:[0.4,0.9],hbTime:[0.1,0.5]};
const clampG=(g)=>{ for(const k in LIM) g[k]=Math.min(LIM[k][1],Math.max(LIM[k][0],g[k])); return g; };
const out={};
for(const aT of targets){ let best=null; const ev=(g)=>{ const r=trial(aT,g,init,28,26,6); const r2=trial(aT,g,init,22,20,6); const sc=(r.score+r2.score)/2; if(!best||sc>best.sc) best={g:Object.assign({},g),sc,r}; return sc; };
  for(let i=0;i<200;i++){ const g={}; for(const k in LIM) g[k]=LIM[k][0]+rnd()*(LIM[k][1]-LIM[k][0]); ev(g); }
  for(let round=0;round<4;round++){ const base=best.g; for(let i=0;i<60;i++){ const g={}; for(const k in LIM) g[k]=base[k]+(rnd()-0.5)*(LIM[k][1]-LIM[k][0])*0.25/(round+1); ev(clampG(g)); } }
  out[aT]=Object.assign({score:best.sc},best.g); console.log(init,aT,'score',best.sc.toFixed(1),'inBand',(best.r.inBand*100).toFixed(0)+'%'); }
fs.writeFileSync(outp,JSON.stringify(out,null,1));
