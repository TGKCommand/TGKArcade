/* the approved engines. Reads the marks found in the recordings; writes what has to be cut out of each recording and the data the game uses */
const fs=require('fs'),vm=require('vm'),D='/home/claude/out/real-engines/';
const load=v=>{let t=fs.readFileSync(D+v+'/cars.js','utf8');t=t.slice(0,t.indexOf('function decode'));t=t.replace('const SEG','var SEG').replace('const DEC={},SEG={}','const DEC={};var SEG={}');if(v!=='v7')t=t.replace(/SEG\['gal[^\n]*/,'');const c={MARKS:fs.readFileSync(D+v+'/marks.txt','utf8').trim()};vm.createContext(c);vm.runInContext(t+';var OUT={CARS,SEG,FILES,WB}',c);return c.OUT};
const a=load('v4'),b=load('v5'),c=load('v7');
const E={rs3:a.CARS.rs3,ttrs:a.CARS.ttrs,rs4:a.CARS.rs4,s6:b.CARS.s6,macan:b.CARS.mac,f458:b.CARS.f458,huracan:c.CARS.hz};
/* in the game the Ferrari: the long pull (36.1) plays everywhere, the other one only brings its real gear change (at those revs the two are 1.6 dB apart, lower down 5). The last lift-off (171.8) was 9 dB apart and sounded like another car: gone */
E.f458={...E.f458,idle:2150,on:[['f458',36.1],['f458',54.6,58.98]],off:[['f458',117.06],['f458',118.3]]};
/* main: the other pulls are only for revs the first one does not reach */
const MAIN={rs3:1,huracan:1,f458:1};
const SEG=Object.assign({},a.SEG,b.SEG,c.SEG),FILES=Object.assign({},a.FILES,b.FILES,c.FILES);
FILES.hks='e/e3/Peugeot_406_Turbo_(turbocharged%2C_HKS_blow-off_valve)_-_engine_and_exhaust_sound_(YouTube_kx0Tvu4_K04).opus';
const cuts=[];/* [file, from, to] */const need=(f,x,z)=>{let i=cuts.findIndex(q=>q[0]===f&&q[1]===x&&q[2]===z);if(i<0){cuts.push([f,x,z]);i=cuts.length-1}return i};
const r4=x=>Math.round(x*1e4)/1e4,out={};
for(const k in E){const e=E[k],run=r=>{const o=typeof r[r.length-1]==='object'?r[r.length-1]:{},P=r.slice(1).filter(v=>typeof v==='number').map(s=>{const q=SEG[r[0]+s];if(!q)throw Error(r[0]+s);return q}),z=P[P.length-1],end=o.tail||z[z.length-1]+.02,x=r4(P[0][0]-.06),y=r4(end+.08);return{c:need(r[0],x,y),end:r4(end-x),tail:o.tail?1:0,p:P.map(q=>q.map(t=>r4(t-x)))}};
 out[k]={main:MAIN[k]||0,top:e.top,drop:e.drop,idle:e.idle,on:e.on.map(run),off:e.off.map(run),loop:{c:need(e.loop[0],r4(e.loop[1]-.05),r4(e.loop[2]+.05)),end:r4(e.loop[2]-e.loop[1]+.05),a:.05}}}
const hks=[9.81,32.26,41.95,66.45,68.03].map(t=>need('hks',r4(t-.15),r4(t+.35)));
fs.writeFileSync(process.argv[2]||'data.json',JSON.stringify({cuts,out,hks,FILES:Object.fromEntries([...new Set(cuts.map(q=>q[0]))].map(f=>[f,FILES[f]]))}));
for(const k in out)console.log(k,out[k].on.map(r=>r.p.map(q=>[(120/(q[1]-q[0]))|0,(120/(q[q.length-1]-q[q.length-2]))|0,r4(q[q.length-1]-q[0])].join('/')).join(' > ')).join(' | '),' OFF ',out[k].off.map(r=>r.p.map(q=>[(120/(q[1]-q[0]))|0,(120/(q[q.length-1]-q[q.length-2]))|0].join('/')).join(' > ')+(r.tail?'+tail':'')).join(' | '));
console.log(cuts.length,'cuts',cuts.reduce((s,q)=>s+q[2]-q[1],0).toFixed(1),'s');console.log(JSON.stringify(cuts));console.log(JSON.stringify(Object.fromEntries([...new Set(cuts.map(q=>q[0]))].map(f=>[f,FILES[f]]))));
