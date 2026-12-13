const files={prod:'/tmp/work/prev/arcA.js', c4:'/tmp/work/prev/arcA_c4.js'}; const THR=1;
const DATES=['2026-12-09','2026-12-10','2026-12-12','2026-12-13','2026-12-15','2026-12-17','2026-12-16','2026-12-11'];
const out={};
for(const [name,f] of Object.entries(files)){ const C=require(f);
 for(const d of DATES){ const mk=()=>{ const t=C.generateTrack(d,{salt:'astfprv'}); t.cuts=[]; t.shortcutCount=0; t.mode='arcade'; if(name==='c4') t.c4=true; return t; };
  const t=mk(); const res={drops:{},trees:{n:0,rolled:0,dmg:0,hits:0,stopped:0},det:true};
  // (1) drops: height h, forward speed u, roll r at spot mid course, flat road
  const drop=(h,u,rl)=>{ const s=new C.Sim(t); let k=0; while(s.cdTicks>0&&k++<3000) s.step(0); for(let q=0;q<5;q++) s.step(0); const i0=Math.floor(t.N*0.4); s.lastCkIdx=i0; s.recover(); for(let q=0;q<60;q++) s.step(0); s.u=u; s.grounded=false; s.y=s.gy+h; s.vy=0; if('lean' in s){ s.lean=rl; } let rolled=false,tips=0; for(let q=0;q<600;q++){ s.step(0); if(s.rolled) rolled=true; } return {rolled, restRolled:!!s.rolled, u:+s.u.toFixed(1), dmg:+((s.damage||0)).toFixed(2), hits:s.crashes||0}; };
  for(const [h,u,rl] of [[1,20,0],[6,20,0],[12,20,0],[12,20,0.5],[2,25,0.9]]){ const a=drop(h,u,rl), b=drop(h,u,rl); res.drops[`${h}m_u${u}_lean${rl}`]=a; if(JSON.stringify(a)!==JSON.stringify(b)) res.det=false; }
  // (2) tree / rock: nearest props to the road edge; drive at them from the road
  const P=t.props; if(P&&P.n){ let cnt=0; for(let q=0;q<P.n && cnt<12;q+=Math.max(1,Math.floor(P.n/60))){ const px=P.x[q], pz=P.z[q]; const o=C.groundAt(t,px,pz,undefined,{}); if(Math.abs(o.lat)>t.width/2+14||Math.abs(o.lat)<t.width/2+1) continue; const i0=Math.max(30,Math.min(t.N-40,o.idx-12));
    for(const v of [12,24]){ const s=new C.Sim(t); let k=0; while(s.cdTicks>0&&k++<3000) s.step(0); for(let z=0;z<5;z++) s.step(0); s.lastCkIdx=i0; s.recover(); s.x=t.X[i0]; s.z=t.Z[i0]; s.yaw=Math.atan2(px-s.x,pz-s.z); s.u=v; s.grounded=true; let rolled=false, hit=0; for(let z=0;z<500;z++){ const ev=s.step(THR); if(ev&&ev.hit) hit=Math.max(hit,ev.hit); if(s.rolled) rolled=true; }
      res.trees.n++; if(rolled) res.trees.rolled++; if(hit>0) res.trees.hits++; res.trees.dmg+=(s.damage||0); if(Math.abs(s.u)<1) res.trees.stopped++; } cnt++; } }
  res.trees.dmg=+res.trees.dmg.toFixed(2); (out[d]=out[d]||{})[name]=res; } }
require('fs').writeFileSync('c4fix.json',JSON.stringify(out)); for(const d of DATES){ for(const n of ['prod','c4']){ const r=out[d][n]; console.log(d.slice(5),n,'det',r.det,'drops',Object.entries(r.drops).map(([k,v])=>k+':'+(v.rolled?'R':'-')+v.dmg).join(' '),'| trees',JSON.stringify(r.trees)); } }
