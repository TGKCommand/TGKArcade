const A=require('./cb.js'), B=require('./ca.js'); const mk=(C)=>{ const t=C.generateTrack('2026-12-12',{salt:'rstfprv'}); t.cuts=[]; C.t2Enable(t); return t; };
const ta=mk(A), tb=mk(B); let n=0, maxd=0; const tmp={}, half=ta.width/2;
for(let i=0;i<ta.N;i++) for(let lat=-34;lat<=34;lat+=0.5){ const x=ta.X[i]+ta.TZ[i]*lat, z=ta.Z[i]-ta.TX[i]*lat; const d=Math.abs(A.groundAt(ta,x,z,i,tmp).gy-B.groundAt(tb,x,z,i,tmp).gy); n++; if(d>maxd) maxd=d; }
console.log('points',n,'max |difference| m',maxd, 'props same', ta.props.y.join()===tb.props.y.join(), 'params same', JSON.stringify(ta.t2.side.map(s=>Array.from(s.en)))===JSON.stringify(tb.t2.side.map(s=>Array.from(s.en))));
