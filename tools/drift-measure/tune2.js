const {trial}=require('./tune.js');
let seed=777; const rnd=()=>{ seed=(seed*1664525+1013904223)>>>0; return seed/4294967296; };
const init=process.argv[2]||'handbrake', targets=(process.argv[3]||'0.35,0.61,0.79,1.05').split(',').map(Number), N=+process.argv[4]||120;
for(const aT of targets){ let best=null; for(let i=0;i<N;i++){ const g={ff:0.6+rnd()*1.2,kp:rnd()*4,kd:rnd()*0.5,kt:rnd()*3,ks:rnd()*0.15,thBase:0.3+rnd()*0.7,steerIn:0.15+rnd()*0.4,initLen:0.5+rnd()*0.3,hbTime:0.15+rnd()*0.3}; const r=trial(aT,g,init,28,26,6); if(!best||r.score>best.r.score) best={g,r}; }
 console.log(init,'aT',aT,JSON.stringify(best.r),JSON.stringify(best.g)); }
