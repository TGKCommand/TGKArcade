import {open} from './t.mjs';import fs from 'fs';
const {pg}=await open('?x',{vp:{width:412,height:860}});
const c=await pg.context().newCDPSession(pg);await c.send('Profiler.enable');await c.send('Profiler.setSamplingInterval',{interval:1000});await pg.reload({waitUntil:'commit'}).catch(()=>{});await c.send('Profiler.start');
for(let i=0;i<120;i++){await pg.waitForTimeout(250);if(await pg.evaluate(()=>{const l=document.getElementById('loading');return l&&l.classList.contains('hidden')}).catch(()=>0))break}
const {profile:p}=await c.send('Profiler.stop');const N=new Map(p.nodes.map(n=>[n.id,n])),par=new Map();p.nodes.forEach(n=>(n.children||[]).forEach(k=>par.set(k,n.id)));
const agg=new Map();const dt={};p.samples.forEach((id,i)=>{dt[id]=(dt[id]||0)+p.timeDeltas[i]/1000});const T=n=>{let t=dt[n.id]||0;(n.children||[]).forEach(k=>t+=T(N.get(k)));return n.t=t};T(p.nodes[0]);
for(const F of ['buildWorld','loadWorld','rest','bootGo','loadDaily','frame']){const o={};p.nodes.filter(n=>n.callFrame.functionName===F).forEach(n=>(n.children||[]).forEach(k=>{const c=N.get(k),a=c.callFrame.functionName+':'+(c.callFrame.lineNumber+1);o[a]=(o[a]||0)+c.t}));console.log('--'+F+'\n'+Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,22).map(([a,b])=>(b|0)+'ms '+a).join(' | '))}process.exit(0)
