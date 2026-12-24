import {open,S,today,token} from './t.mjs';import { handle } from '/tmp/work/be_guest/supabase/functions/submit-mode/handler.ts';
import A from '/tmp/work/be_guest/supabase/functions/submit-mode/core_arcade.js'; import M from '/tmp/work/be_guest/supabase/functions/submit-mode/modes.js';
import fs from 'fs';
const tok=await token('jon');
// the page's own route handler is reused by asking through a page-less call: build the day first
const init=a=>{localStorage.setItem('tgk.quality','low');if(a.ack)localStorage.setItem('tgk.starterAck','1');if(a.tok)localStorage.setItem('tgk.session',JSON.stringify({token:a.tok,name:'Jon',exp:Date.now()/1000+9999}));if(a.run&&!localStorage.getItem('x'))localStorage.setItem('tgk.guestrun',a.run)};
const wait=async(pg,f,ms=70000,arg)=>{const t=Date.now();while(Date.now()-t<ms){if(await pg.evaluate(f,arg).catch(()=>false))return Date.now()-t;await pg.waitForTimeout(400)}return -1};
let o=await open('',{init,arg:{ack:1}});await o.pg.waitForTimeout(5000);await o.pg.screenshot({path:'home.png'});await o.pg.evaluate(()=>document.querySelector('#demoPick .arcade').click());await wait(o.pg,()=>document.getElementById('demoPanel').className==='arcade');await o.close();
const d=S.days[today+'arcade'];console.log('day',JSON.stringify(d));
const tr=M.course(A,'arcade',today,d.salt,d.attempt),B=A.BITS;let res=null;
for(const cap of [44,36,28]){const s=new A.Sim(tr),prof=A.internals.speedProfile(tr),N=tr.N,log=[];let last=0,stuck=0,k;for(k=1;k<120*150&&s.phase!=='finished';k++){let bits=0;if(s.phase==='racing'){const j=Math.min(N-1,s.idx+Math.round((8+.5*Math.abs(s.u))/A.DS)),dx=tr.X[j]-s.x,dz=tr.Z[j]-s.z,fx=Math.sin(s.yaw),fz=Math.cos(s.yaw),ang=Math.atan2(dx*fz-dz*fx,dx*fx+dz*fz),vt=Math.min(cap,prof[Math.min(N-1,s.idx+3)]);if(s.u<vt)bits|=B.THR;else if(s.u>vt+1.5)bits|=B.BRK;if(ang>.03)bits|=B.RIGHT;else if(ang<-.03)bits|=B.LEFT;if(Math.abs(s.u)<1)stuck++;else stuck=0;if(stuck>240){bits=B.RECOVER;if(stuck>242)stuck=0}}if(k%14!==0&&s.phase==="racing"&&bits!==B.RECOVER)bits=last;if(bits!==last){log.push([k,bits]);last=bits}s.step(bits)}if(s.phase==='finished'){res={cd:s.cdTicks,log,claimedMs:s.finishMs};break}}
console.log('bot',res&&res.claimedMs,res&&res.log.length,res.cd);
const run=JSON.stringify({mode:'arcade',raceDate:today,...res,courseId:d.course_id,car:'vanta',paintHex:'#ffffff',garage:null});
// 1. a guest run kept on the device is posted after logging in
S.calls.length=0;o=await open('',{init,arg:{ack:1,tok,run}});console.log('guest run posted',await wait(o.pg,()=>/guest run/.test(document.getElementById('toast').textContent)),await o.pg.evaluate(()=>document.getElementById('toast').textContent+' | left: '+localStorage.getItem('tgk.guestrun')),'runs on server',S.runs.length,S.calls.join(','),o.pg.errs);
await o.pg.evaluate(()=>document.querySelector('#demoPick .arcade').click());await wait(o.pg,()=>document.getElementById('demoPanel').className==='arcade');await o.pg.waitForTimeout(3000);await o.pg.screenshot({path:'in.png'});
console.log('fits',await o.pg.evaluate(()=>[document.documentElement.scrollHeight,innerHeight,document.querySelector('.dpnav').getBoundingClientRect().bottom]));await o.close();
// 2. somebody opens the challenge link, signed out, first visit
o=await open('?c='+S.runs[0].id+'&g=arcade&d='+today+'&ref=ABCDEF',{init,arg:{}});console.log('challenge',await wait(o.pg,()=>/^Beat Jon/.test(document.getElementById('demoGo').textContent)),await o.pg.evaluate(()=>document.getElementById('demoGo').textContent+' | '+document.getElementById('dpBest').textContent+' | ref '+localStorage.getItem('tgk.ref')+' | '+location.search+' | starter '+(document.getElementById('starterGift')||{style:{}}).style.display),o.pg.errs);await o.pg.screenshot({path:'chal.png'});
await o.pg.evaluate(()=>document.getElementById('demoGo').click());console.log('race',await wait(o.pg,()=>document.body.classList.contains('racing')),await o.pg.evaluate(()=>[...document.querySelectorAll('#hud *')].map(x=>x.id).filter(Boolean).slice(0,3).join()),o.pg.errs);await o.close();
// 3. old link
o=await open('?c=1&g=arcade&d=2026-12-01',{init,arg:{ack:1}});console.log('old link',await wait(o.pg,()=>/That challenge/.test(document.getElementById('toast').textContent),25000),o.pg.errs);await o.close();
// 4. server without the change yet: a guest is sent to the login as today
S.old=true;o=await open('',{init,arg:{ack:1}});let nav='';o.pg.on('request',r=>{if(/authorize|account\.tgk/.test(r.url()))nav=r.url().slice(0,60)});await o.pg.waitForTimeout(5000);await o.pg.evaluate(()=>document.querySelector('#demoPick .arcade').click());const t0=Date.now();while(!nav&&Date.now()-t0<20000)await o.pg.waitForTimeout(300);console.log('old server ->',nav);await o.close();process.exit(0);
