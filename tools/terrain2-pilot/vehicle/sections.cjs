const C=require('./c2.js'); const t=C.generateTrack('2026-12-12',{salt:'rstfprv'}); t.cuts=[]; const N=t.N, S=t.surf;
const gr=i=>(t.Y[Math.min(N-1,i+2)]-t.Y[Math.max(0,i-2)])/(t.S[Math.min(N-1,i+2)]-t.S[Math.max(0,i-2)]);
const vc=i=>gr(Math.min(N-1,i+4))-gr(Math.max(0,i-4));
const win=(i,f,r=6)=>{ let ok=true; for(let k=i-r;k<=i+r;k++) if(!f(k)) ok=false; return ok; };
const pick=(name,f,score)=>{ let best=null,bs=-1e9; for(let i=30;i<N-40;i++) if(f(i)){ const sc=score(i); if(sc>bs){bs=sc;best=i;} } return [name,best, best===null?null:{grade:+(gr(best)*100).toFixed(1)+'%', R:+(1/Math.max(1e-4,Math.abs(t.K[best]))).toFixed(0), vc:+(vc(best)*100).toFixed(1), kL:S.kL[best], kR:S.kR[best]}]; };
const out=[
 pick('flat straight', i=>win(i,k=>Math.abs(t.K[k])<1/400&&Math.abs(gr(k))<0.015), i=>-Math.abs(gr(i))),
 pick('uphill straight', i=>win(i,k=>Math.abs(t.K[k])<1/250), i=>gr(i)),
 pick('downhill straight', i=>win(i,k=>Math.abs(t.K[k])<1/250), i=>-gr(i)),
 pick('tight uphill corner', i=>Math.abs(t.K[i])>1/40, i=>gr(i)),
 pick('tight downhill corner', i=>Math.abs(t.K[i])>1/40, i=>-gr(i)),
 pick('crest (uneven transition)', i=>true, i=>-vc(i)),
 pick('dip (uneven transition)', i=>true, i=>vc(i)),
 pick('kerb entry', i=>(S.kL[i]||S.kR[i]) && !(S.kL[i-3]||S.kR[i-3]), i=>Math.abs(t.K[i])),
];
console.log(JSON.stringify(out)); console.log('max |grade| %', (Math.max(...Array.from({length:N},(_,i)=>Math.abs(gr(i))))*100).toFixed(1), 'banking: none in the generator (road is level across its width at every sample)');
let mx=-1,mi=0; for(let i=10;i<N-10;i++){ if(gr(i)>mx){mx=gr(i);mi=i;} } let kr=0,ki=0; for(let i=10;i<N-10;i++){ if(Math.abs(t.K[i])>kr){kr=Math.abs(t.K[i]);ki=i;} }
console.log('steepest uphill', mi, (mx*100).toFixed(1)+'%', 'R', (1/Math.abs(t.K[mi])).toFixed(0), '| tightest corner', ki, 'R', (1/kr).toFixed(1), 'grade', (gr(ki)*100).toFixed(1)+'%');
const tc=[]; for(let i=10;i<N-10;i++) if(Math.abs(t.K[i])>1/30) tc.push([i,+(1/Math.abs(t.K[i])).toFixed(0),+(gr(i)*100).toFixed(1)]); console.log('R<30 samples', tc.length, JSON.stringify(tc.filter((x,k)=>k%4==0)));
let bu=null,bg=-1; for(let i=10;i<N-10;i++) if(Math.abs(t.K[i])>1/80 && gr(i)>bg){bg=gr(i);bu=i;} console.log('tight uphill corner', bu, 'R', (1/Math.abs(t.K[bu])).toFixed(0), (bg*100).toFixed(1)+'%');
let bd=null,bdg=1; for(let i=10;i<N-10;i++) if(Math.abs(t.K[i])>1/60 && gr(i)<bdg){bdg=gr(i);bd=i;} console.log('tight downhill corner', bd, 'R', (1/Math.abs(t.K[bd])).toFixed(0), (bdg*100).toFixed(1)+'%');
let bdd=null,bdg2=1; for(let i=20;i<480;i++){ let ok=true; for(let k=i-6;k<=i+6;k++) if(Math.abs(t.K[k])>1/200) ok=false; if(ok && gr(i)<bdg2){bdg2=gr(i);bdd=i;} } console.log('downhill straight (early)', bdd, (bdg2*100).toFixed(1)+'%');
