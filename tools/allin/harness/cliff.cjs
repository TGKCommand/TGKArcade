const C=require('./core_p3.js'); const mk=(m)=>{ const t=C.generateTrack('2026-12-10',{salt:'rstfprv'}); t.cuts=[]; t.shortcutCount=0; t.real=true; t.mode='real'; if(m){ C.rdEnable(t); C.t2Enable(t);} return t; };
const b=mk(0), n=mk(1); const half=b.width/2; console.log('N',b.N,'half',half,'biome',b.biome,'theme',b.theme);
for(const i of [85,255,170]) for(const sg of [1,-1]){ const row=[]; for(const l of [0,3,6,10,15,20,30,40,60,90]){ const lat=sg*(half+l); const f=(t)=>{ const o=C.groundAt(t,t.X[i]+t.TZ[i]*lat,t.Z[i]-t.TX[i]*lat,i,{}); return +(o.gy-t.Y[i]).toFixed(1); }; row.push(l+':'+f(b)+'/'+f(n)); }
  console.log(i,sg>0?'L':'R','curv',+(b.K[i]).toFixed(4),'(offset: base/t2 height rel road)',row.join(' ')); }
