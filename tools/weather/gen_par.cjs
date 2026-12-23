/* node gen_par.cjs : the day's own generated weather, one course per biome: the same plan and the same par in the game and on the server, and a clean lap exists */
const L=require('./lib.cjs'),g=L.game(),s=L.sreal(),MG=L.mgame(),MS=L.msrv();let bad=0;const kinds={};
const D=(process.argv[2]||'2026-12-28,2026-12-27,2026-12-31,2026-12-25,2027-01-06,2026-12-23,2026-12-26,2026-12-24,2026-12-29,2026-12-30,2027-01-05').split(',');
for(const d of D){const a=L.course(g,MG,'real',d,true),b=L.course(s,MS,'real',d,true),ea=g.wxFor(a),eb=s.wxFor?s.wxFor(b):s.internals.wxFor(b),pa=JSON.stringify(ea.plan),t=Date.now(),x=g.internals.gt3Par(a),ms=Date.now()-t,y=s.internals.gt3Par(b),ok=pa===JSON.stringify(eb.plan)&&x&&y&&x.ms===y.ms&&x.clean;if(!ok)bad++;console.log(ok?'OK  ':'LOOK',d,ea.biome.padEnd(11),ea.plan.map(p=>p.kind).join(' > ').padEnd(34),Math.round(ea.temp0)+'C','par',x?(x.ms/1000).toFixed(1):'none',x&&x.clean?'clean':'not clean',ms+' ms')}
console.log(bad?bad+' TO LOOK AT':'ALL PASS');
