const G=require('./g.cjs');
const C=require('./c2.js'); const t0=G(); const t=G(); C.t2Enable(t);
const half=t.width/2, tmp={}; const st=[40,190,280,360,395,410,450,610]; const out=[];
for(const i of st){ const L=[], h0=[], h1=[]; for(let lat=-34;lat<=34;lat+=0.25){ const x=t.X[i]+t.TZ[i]*lat, z=t.Z[i]-t.TX[i]*lat; L.push(lat); h0.push(C.groundAt(t0,x,z,i,tmp).gy-t.Y[i]); h1.push(C.groundAt(t,x,z,i,tmp).gy-t.Y[i]); }
 const A=t.t2.side; out.push({i, s:+t.S[i].toFixed(0), half, L, h0, h1, p:[0,1].map(k=>({en:+A[k].en[i].toFixed(2),c:+A[k].c[i].toFixed(2),hb:+A[k].hb[i].toFixed(2)}))}); }
require('fs').writeFileSync('cs.json', JSON.stringify(out));
