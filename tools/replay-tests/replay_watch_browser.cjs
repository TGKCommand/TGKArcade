// REAL BROWSER test (Chromium, the real index.html + real Watch Replays list UI: demoBoard > All runs > Watch button).
// SERVER MOCKED: every request to the Supabase host is intercepted by Playwright; nothing reaches the real server.
// A served-copy-only hook records the exact recording (input log) handed to the launcher. Playback itself needs the
// real server's mode physics/course, so playback is NOT covered here.
const { chromium } = require('playwright'); const fs=require('fs'), http=require('http');
const INDEX=process.env.INDEX||'/tmp/work/rp_wt/index.html', PORT=8400+Math.floor(Math.random()*90);
const LAUNCH="pending = { g: g, D: D, kind: kind, run: run, t: Date.now() }; boardEl.style.display = 'none';";
const srv=http.createServer((q,r)=>{let h=fs.readFileSync(INDEX,'utf8');if(!h.includes(LAUNCH)){r.end('NOHOOK');return}
  h=h.replace(LAUNCH,"(window.__launched=window.__launched||[]).push({g:g,D:D,id:run.id,name:run.name,ms:run.ms,sig:JSON.stringify(run.log)});"+LAUNCH);r.setHeader('content-type','text/html');r.end(h)});
let pass=0,fail=0;const ok=(n,c,x)=>{console.log((c?'PASS ':'FAIL ')+n+(c?'':'  '+(x||'')));c?pass++:fail++};
const sig=id=>JSON.stringify([[0,0],[100+id,1],[300+id,0]]);
const iso=(d,m)=>d+'T'+String(12+Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')+':00Z';
const TODAY=new Date(Date.now()-6*3600e3).toISOString().slice(0,10), OLD='2026-12-03';
const ROWS={[TODAY]:[ // newest first
 {id:105,name:'Eve',ms:58000},{id:104,name:'Bob',ms:61500},{id:103,name:'Bob',ms:60200},{id:102,name:'Dan',ms:70000},{id:101,name:'Ann',ms:59000}],
 [OLD]:[{id:203,name:'Ann',ms:64000},{id:202,name:'Bob',ms:66000},{id:201,name:'Cat',ms:62000}]};
const all=Object.entries(ROWS).flatMap(([d,rs])=>rs.map(r=>({...r,d})));
const RUN=id=>{const r=all.find(x=>x.id===id);return r&&{name:r.name,staff:false,race_date:r.d,ms:r.ms,raw_ms:r.ms,penalty_ms:0,score:0,cd_ticks:120,inputs:JSON.parse(sig(id)),car:'sentinel',paint_hex:'#336699',garage:null,physics:'a',course_id:'c'}};
srv.listen(PORT,async()=>{
 const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
 async function scenario(name,cfg,fn){
  const ctx=await b.newContext({viewport:{width:420,height:800},hasTouch:true,isMobile:true});const pg=await ctx.newPage();const errs=[],calls=[];pg.on('pageerror',e=>errs.push(String(e)));
  await pg.addInitScript(()=>{try{localStorage.setItem('tgk.session',JSON.stringify({token:'test.token',name:'Tester',exp:Math.floor(Date.now()/1000)+86400}))}catch(e){}});
  await pg.route('**/three.min.js',r=>r.fulfill({path:'/tmp/work/node_modules/three/build/three.min.js',contentType:'text/javascript'}));
  await pg.route(/fonts\.g/,r=>r.abort());
  await pg.route('https://keltorhzisxuzbzdamfw.supabase.co/**',async r=>{const rq=r.request(),u=new URL(rq.url()),n=u.pathname.split('/').pop();
   const H={'access-control-allow-origin':'*'},J=(j,s=200)=>r.fulfill({status:s,contentType:'application/json',headers:H,body:JSON.stringify(j)});
   if(rq.method()==='OPTIONS')return r.fulfill({status:204,headers:{...H,'access-control-allow-headers':'*','access-control-allow-methods':'*'}});
   let body={};try{body=JSON.parse(rq.postData()||'{}')}catch(e){}
   if(n==='submit-mode'){calls.push(body.action+(body.id?':'+body.id:''));
    if(body.action==='replays'){const rs=(ROWS[body.raceDate]||[]);const lim=body.limit||50,off=body.offset||0;
      return J({status:'ok',mode:body.mode,raceDate:body.raceDate,view:body.view,limit:lim,offset:off,total:rs.length,rows:rs.slice(off,off+lim).map((x,i)=>({id:x.id,name:x.name,staff:false,ms:x.ms,raw_ms:x.ms,penalty_ms:0,score:0,at:iso(body.raceDate,600-x.id),car:'sentinel',rank:i+1,replayable:true,total:rs.length}))})}
    if(body.action==='replay'){await new Promise(z=>setTimeout(z,(cfg.delay||{})[body.id]||0));
      if(cfg.over&&cfg.over[body.id]!==undefined)return J(cfg.over[body.id]);
      const rr=RUN(body.id);return rr?J({status:'ok',mode:body.mode,id:body.id,run:rr}):J({status:'none',reason:'That run is not available'})}
    return J({status:'none'})}
   return J({},404)});
  await pg.goto('http://localhost:'+PORT+'/'); await pg.waitForTimeout(5500);
  const A={pg,calls,errs,w:ms=>pg.waitForTimeout(ms),
   open:async(date)=>{await pg.evaluate(d=>window.__tgkOpenBoard('arcade',true,d),date||null);await pg.waitForTimeout(900)},
   tap:i=>pg.evaluate(i=>{const b=document.querySelectorAll('#dbList .ar-r button.w')[i];if(!b)return false;b.click();return true},i),
   rows:()=>pg.evaluate(()=>[...document.querySelectorAll('#dbList .ar-r .who b')].map(x=>x.textContent)),
   launched:()=>pg.evaluate(()=>window.__launched||[]),toast:()=>pg.evaluate(()=>(document.getElementById('toast')||{}).textContent||'')};
  try{await fn(A)}catch(e){ok(name+' (harness error)',false,String(e).slice(0,300))}
  ok(name+': no page errors',errs.length===0,errs.join(';').slice(0,200)); await ctx.close();
 }
 const only=(L,id,D)=>L.length===1&&L[0].id==='mode-arcade-'+id&&L[0].sig===sig(id)&&(!D||L[0].D===D);
 await scenario('list loads today',{},async a=>{await a.open();const r=await a.rows();ok('5 rows newest first: '+r.join(','),r.join()==='Eve,Bob,Bob,Dan,Ann')});
 await scenario('newest replay (row 0, id 105)',{},async a=>{await a.open();await a.tap(0);await a.w(800);const L=await a.launched();ok('exact recording 105 launched (input log matches)',only(L,105,TODAY),JSON.stringify(L).slice(0,200))});
 await scenario('middle replay (row 3, id 102)',{},async a=>{await a.open();await a.tap(3);await a.w(800);ok('exact recording 102',only(await a.launched(),102,TODAY))});
 await scenario('oldest replay of the day (row 4, id 101)',{},async a=>{await a.open();await a.tap(4);await a.w(800);ok('exact recording 101',only(await a.launched(),101,TODAY))});
 await scenario('older day list (oldest replay, id 201)',{},async a=>{await a.open(OLD);const r=await a.rows();ok('older day lists Ann,Bob,Cat',r.join()==='Ann,Bob,Cat',r.join());await a.tap(2);await a.w(800);ok('exact recording 201 for the older day',only(await a.launched(),201,OLD),JSON.stringify(await a.launched()).slice(0,200))});
 await scenario('same driver, two runs (Bob 104 then Bob 103)',{},async a=>{await a.open();await a.tap(1);await a.w(700);await a.open();await a.tap(2);await a.w(700);const L=await a.launched();ok('Bob 104 then Bob 103, each its own log',L.length===2&&L[0].id==='mode-arcade-104'&&L[0].sig===sig(104)&&L[1].id==='mode-arcade-103'&&L[1].sig===sig(103),JSON.stringify(L.map(x=>x.id)))});
 await scenario('RAPID: slow 105 then fast 101 -> only 101',{delay:{105:900}},async a=>{await a.open();await a.tap(0);await a.w(120);await a.tap(4);await a.w(1800);ok('only 101 opens',only(await a.launched(),101))});
 await scenario('RAPID: 5 taps, answers out of order -> only last',{delay:{105:700,104:500,103:300,102:100,101:0}},async a=>{await a.open();for(const i of [0,1,2,3,4]){await a.tap(i);await a.w(30)}await a.w(1500);ok('only 101 opens (last tap)',only(await a.launched(),101),JSON.stringify((await a.launched()).map(x=>x.id)))});
 await scenario('select another while first loading (fast then slow)',{delay:{105:0,102:800}},async a=>{await a.open();await a.tap(3);await a.w(100);await a.tap(0);await a.w(1500);ok('only 105 opens',only(await a.launched(),105))});
 await scenario('navigate away and return, then pick',{delay:{105:2200}},async a=>{await a.open();await a.tap(0);await a.w(100);await a.pg.evaluate(()=>{document.getElementById('demoBoard').style.display='none'});await a.w(50);await a.open();await a.tap(1);await a.w(3000);ok('only the newest pick (104) opens; stale 105 never opens',only(await a.launched(),104),JSON.stringify((await a.launched()).map(x=>x.id)))});
 await scenario('refresh list then pick',{},async a=>{await a.open();await a.open();await a.open();await a.tap(2);await a.w(800);ok('103 opens after list refreshes',only(await a.launched(),103));ok('replays list requested 3 times, replay once',a.calls.filter(c=>c==='replays').length===3&&a.calls.filter(c=>c.startsWith('replay:')).length===1,a.calls.join(','))});
 await scenario('missing recording -> error, nothing opens',{over:{104:{status:'none',reason:'That run is not available'}}},async a=>{await a.open();await a.tap(1);await a.w(800);ok('nothing launched',(await a.launched()).length===0);ok('clear error shown',/not available/i.test(await a.toast()),await a.toast())});
 await scenario('server returns a DIFFERENT run -> refused',{over:{104:{status:'ok',mode:'arcade',id:104,run:RUN(102)}}},async a=>{await a.open();await a.tap(1);await a.w(800);ok('nothing launched',(await a.launched()).length===0,JSON.stringify((await a.launched()).map(x=>x.id)));ok('error shown',/does not match/i.test(await a.toast()),await a.toast())});
 await scenario('server returns a different id -> refused',{over:{104:{status:'ok',mode:'arcade',id:999,run:RUN(104)}}},async a=>{await a.open();await a.tap(1);await a.w(800);ok('nothing launched',(await a.launched()).length===0)});
 await scenario('server returns the wrong day -> refused',{over:{104:{status:'ok',mode:'arcade',id:104,run:{...RUN(104),race_date:'2026-11-01'}}}},async a=>{await a.open();await a.tap(1);await a.w(800);ok('nothing launched',(await a.launched()).length===0)});
 await scenario('one request per tap',{},async a=>{await a.open();await a.tap(0);await a.w(800);ok('exactly 1 replay request',a.calls.filter(c=>c.startsWith('replay:')).length===1,a.calls.join(','))});
 console.log(`\n${pass} PASS, ${fail} FAIL`);await b.close();srv.close();process.exit(fail?1:0)});
