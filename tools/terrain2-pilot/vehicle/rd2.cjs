const C=require('/tmp/work/t2/c2.js'), I=C.internals;
const G=(rd)=>{ const t=C.generateTrack('2026-12-12',{salt:'rstfprv'}); t.cuts=[]; t.real=true; t.mode='real'; if(rd) C.rdEnable(t); C.t2Enable(t); return t; };
const t0=G(0), t1=G(1), N=t1.N, half=t1.width/2, P=t1.rd2;
let maxBank=0, maxBi=0, nBank=0, maxStep=0; const pct=[]; for(let i=0;i<N;i++){ const m=Math.max(P.sR[i],P.sL[i]); if(m>maxBank){maxBank=m;maxBi=i;} if(m>0.025) nBank++; if(i>0) maxStep=Math.max(maxStep, Math.abs(P.sR[i]-P.sR[i-1])/3, Math.abs(P.sL[i]-P.sL[i-1])/3); pct.push(m); }
console.log('banked samples (outside raised >2.5%)', nBank, 'of', N, '| max bank', (maxBank*100).toFixed(1)+'% at', maxBi, 'R', (1/Math.abs(t1.K[maxBi])).toFixed(0), '| max change of crossfall per metre along', (maxStep*100).toFixed(3)+'%/m', '| edge height change at max bank', (maxBank*half).toFixed(2),'m');
// rendered vs physics: identical function; check the road surface is continuous across the centre and at the edge -> terrain2 blend
const tmp={}; let jump=0; for(let i=5;i<N-5;i+=3){ for(const lat of [-half-0.6,-half-0.2,-half+0.1,half-0.1,half+0.2,half+0.6]){ const x=t1.X[i]+t1.TZ[i]*lat, z=t1.Z[i]-t1.TX[i]*lat, x2=t1.X[i]+t1.TZ[i]*(lat+0.05*Math.sign(lat)), z2=t1.Z[i]-t1.TX[i]*(lat+0.05*Math.sign(lat)); jump=Math.max(jump, Math.abs(C.groundAt(t1,x2,z2,i,tmp).gy-C.groundAt(t1,x,z,i,tmp).gy)); } }
console.log('largest height change over 5 cm near the road edges', jump.toFixed(3),'m');
// physics: the reference GT3 lap and its cost
for(const [n,t] of [['flat road',t0],['RD2 crown+bank',t1]]){ const par=I.gt3Par(t); const s=new C.Sim(t); s.cdTicks=par.cd; s.reset(); let li=0,bits=0,k, off=0; const T0=process.hrtime.bigint(); for(k=1;k<par.cd+120*90&&s.phase!=='finished';k++){ while(li<par.log.length&&par.log[li][0]<=k){bits=par.log[li][1];li++;} s.step(bits); if(Math.abs(s.lat)>half) off++; } const us=Number(process.hrtime.bigint()-T0)/1e3/k;
  // replay the FLAT road's reference log on this road (what an old replay would do)
  const p0=I.gt3Par(t0), s2=new C.Sim(t); s2.cdTicks=p0.cd; s2.reset(); li=0; bits=0; for(k=1;k<p0.cd+120*90&&s2.phase!=='finished';k++){ while(li<p0.log.length&&p0.log[li][0]<=k){bits=p0.log[li][1];li++;} s2.step(bits); }
  console.log(n.padEnd(16),'own reference lap',(s.finishMs/1000).toFixed(3),'s, ticks off tarmac',off,'| flat-road log replayed here:', s2.phase==='finished'?(s2.finishMs/1000).toFixed(3)+' s':'did not finish', '| step', us.toFixed(1),'us'); }
