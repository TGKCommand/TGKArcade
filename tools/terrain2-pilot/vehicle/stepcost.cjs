const C=require('/tmp/work/t2/c2.js'), I=C.internals;
function mk(t2,air){ const t=C.generateTrack('2026-12-12',{salt:'rstfprv'}); t.cuts=[]; if(t2) C.t2Enable(t); if(air) C.t2Air(t); return t; }
for(const [n,t2,air] of [['existing',0,0],['terrain2',1,0],['terrain2+air2',1,1]]){ const t=mk(t2,air); const par=I.gt3Par(t); let best=1e9, fin=null;
  for(let r=0;r<3;r++){ const s=new C.Sim(t); s.cdTicks=par.cd; s.reset(); let li=0,bits=0,k=0; const T0=process.hrtime.bigint(); for(k=1;k<par.cd+120*80&&s.phase!=='finished';k++){ while(li<par.log.length&&par.log[li][0]<=k){bits=par.log[li][1];li++;} s.step(bits);} const dt=Number(process.hrtime.bigint()-T0)/1e6/k; best=Math.min(best,dt); fin=s.finishMs; }
  console.log(n.padEnd(15),'per physics step',(best*1000).toFixed(1),'us | reference lap',fin,'ms'); }
