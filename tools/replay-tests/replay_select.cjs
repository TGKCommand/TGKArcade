// LOCAL logic test: runs the real runById/boardRun source from index.html against a mocked server.
const fs=require('fs'),vm=require('vm');
const src=fs.readFileSync(process.env.INDEX||'/tmp/work/rp_wt/index.html','utf8');
const a=src.indexOf(process.env.START||'var RBseq = 0'), b=src.indexOf('var allRuns = function');
if(a<0||b<0){console.log('FAIL cannot find code');process.exit(1)}
const code=src.slice(a,b);
let pass=0,fail=0;const ok=(n,c)=>{console.log((c?'PASS ':'FAIL ')+n);c?pass++:fail++};
function mk(server){
  const log={toasts:[],launched:[],calls:[]};
  const ctx={window:{},pending:null,auth:{token:'t'},toast:m=>log.toasts.push(m),
    api:(u,o)=>{log.calls.push(o.body);return server(o.body)},
    toRun:(g,rr,key)=>({id:key,name:rr.name}),launchRun:(g,D,run,kind)=>log.launched.push({id:run.id,kind})};
  vm.createContext(ctx);vm.runInContext(code+';this.runById=runById;this.boardRun=boardRun;',ctx);
  return {ctx,log};
}
const defer=()=>{let r;const p=new Promise(x=>r=x);return {p,r}};
const ROWS=[{id:11,name:'Ann',ms:60000,raw_ms:60000,score:0,at:'2026-12-09T10:00:00Z',rank:1,replayable:true},
 {id:12,name:'Bob',ms:61000,raw_ms:61000,score:0,at:'2026-12-09T10:01:00Z',rank:2,replayable:true},
 {id:13,name:'Bob',ms:65000,raw_ms:65000,score:0,at:'2026-12-09T10:02:00Z',rank:3,replayable:true},
 {id:14,name:'Cy',ms:61000,raw_ms:61000,score:0,at:'2026-12-09T10:03:00Z',rank:4,replayable:false}];
const RUN=id=>{const r=ROWS.find(x=>x.id==id);return r?{name:r.name,ms:r.ms,raw_ms:r.raw_ms,score:0,race_date:'2026-12-09'}:null};
const D='2026-12-09';
const wait=()=>new Promise(r=>setTimeout(r,5));
const srv=(over={})=>async body=>{ if(over.fn){const x=await over.fn(body); if(x) return x}
  if(body.action==='replay') return {body:{status:'ok',id:body.id,run:RUN(body.id)}};
  if(body.action==='replays') return {body:{status:'ok',rows:ROWS.filter(r=>!body.name||r.name===body.name)}};
  return {body:{status:'none'}}};
(async()=>{
 // 1 different ids open different recordings
 for(const id of [11,12,13]){const m=mk(srv());m.ctx.runById('arcade',D,id,'watch',{name:ROWS.find(r=>r.id==id).name});await wait();
   ok('id '+id+' opens mode-arcade-'+id,JSON.stringify(m.log.launched)===JSON.stringify([{id:'mode-arcade-'+id,kind:'watch'}]))}
 // 2 out-of-order: click 11 (slow) then 12 (fast): only 12 opens
 {const d={11:defer(),12:defer()};const m=mk(srv({fn:b=>b.action==='replay'?d[b.id].p.then(()=>({body:{status:'ok',id:b.id,run:RUN(b.id)}})):null}));
  m.ctx.runById('arcade',D,11,'watch');m.ctx.runById('arcade',D,12,'watch');d[12].r();await wait();d[11].r();await wait();
  ok('out-of-order: only newest pick opens (12)',JSON.stringify(m.log.launched.map(x=>x.id))==='["mode-arcade-12"]')}
 // 3 rapid taps: 5 picks, answers in reverse: only last opens
 {const d={};const m=mk(srv({fn:b=>b.action==='replay'?(d[b.id]=defer()).p.then(()=>({body:{status:'ok',id:b.id,run:RUN(b.id)}})):null}));
  [11,12,13,11,12].forEach(i=>m.ctx.runById('arcade',D,i,'watch'));await wait();Object.values(d).forEach(x=>x.r());await wait();
  ok('rapid taps: only the last tap opens (12)',m.log.launched.length===1&&m.log.launched[0].id==='mode-arcade-12')}
 // 4 mismatched reply id refused
 {const m=mk(srv({fn:b=>b.action==='replay'?{body:{status:'ok',id:99,run:RUN(11)}}:null}));m.ctx.runById('arcade',D,11,'watch');await wait();
  ok('server returns other id: refused, nothing opened, message shown',m.log.launched.length===0&&m.log.toasts.some(t=>/does not match/.test(t)))}
 // 5 wrong driver / time / day refused
 {const m=mk(srv());m.ctx.runById('arcade',D,12,'watch',{name:'Ann',ms:60000});await wait();ok('wrong driver refused',m.log.launched.length===0)}
 {const m=mk(srv());m.ctx.runById('arcade',D,12,'watch',{name:'Bob',ms:65000});await wait();ok('wrong time refused',m.log.launched.length===0)}
 {const m=mk(srv());m.ctx.runById('arcade','2026-12-08',12,'watch');await wait();ok('wrong day refused',m.log.launched.length===0)}
 // 6 missing / failed / network
 {const m=mk(srv());m.ctx.runById('arcade',D,555,'watch');await wait();ok('missing run: message, nothing opened',m.log.launched.length===0&&m.log.toasts.some(t=>/not available/.test(t)))}
 {const m=mk(async()=>{throw new Error('net')});m.ctx.runById('arcade',D,11,'watch');await wait();ok('network failure: message, nothing opened',m.log.launched.length===0&&m.log.toasts.some(t=>/Could not reach/.test(t)))}
 // 7 stale pending cleared on new pick
 {const m=mk(srv());m.ctx.pending={old:1};m.ctx.runById('arcade',D,11,'watch');ok('new pick clears an older pending run',m.ctx.pending===null);await wait()}
 // 8 boardRun: exact name+ms, two Bob runs
 {const m=mk(srv());m.ctx.boardRun('arcade',D,3,'watch','Bob',65000);await wait();ok('board row Bob 65000 opens run 13 (not Bob 61000)',m.log.launched.map(x=>x.id).join()==='mode-arcade-13')}
 {const m=mk(srv());m.ctx.boardRun('arcade',D,2,'watch','Bob',61000);await wait();ok('board row Bob 61000 opens run 12',m.log.launched.map(x=>x.id).join()==='mode-arcade-12')}
 // 9 no fallback when exact run missing
 {const m=mk(srv());m.ctx.boardRun('arcade',D,2,'watch','Bob',62000);await wait();ok('Bob 62000 absent: nothing opens (old code opened another Bob run)',m.log.launched.length===0&&m.log.toasts.some(t=>/exact run/.test(t)))}
 // 10 same ms different driver
 {const m=mk(srv());m.ctx.boardRun('arcade',D,2,'watch','Bob',61000);await wait();ok('same time other driver (Cy 61000) not confused',m.log.launched[0]&&m.log.launched[0].id==='mode-arcade-12')}
 // 11 not replayable
 {const m=mk(srv());m.ctx.boardRun('arcade',D,4,'watch','Cy',61000);await wait();ok('not replayable: refused with message',m.log.launched.length===0&&m.log.toasts.length>0)}
 // 12 board then rapid second pick
 {const d=defer();const m=mk(srv({fn:b=>b.action==='replays'?d.p.then(()=>({body:{status:'ok',rows:ROWS}})):null}));
  m.ctx.boardRun('arcade',D,1,'watch','Ann',60000);m.ctx.runById('arcade',D,12,'watch');await wait();d.r();await wait();
  ok('slow board lookup finishing late does not override a newer tap (only 12 opens)',m.log.launched.map(x=>x.id).join()==='mode-arcade-12')}
 console.log(`\n${pass} PASS, ${fail} FAIL`);process.exit(fail?1:0)
})();
