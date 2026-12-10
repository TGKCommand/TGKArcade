const { chromium } = require('playwright'); const fs=require('fs'), http=require('http');
const PORT=8450+Math.floor(Math.random()*40);
const srv=http.createServer((q,r)=>{r.end(fs.readFileSync(process.env.INDEX||'/tmp/work/hood_wt/index.html'))});
srv.listen(PORT, async()=>{
 const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
 const pg=await b.newPage(); pg.on('pageerror',e=>console.log('ERR',e.message));
 await pg.route('**/three.min.js',r=>r.fulfill({path:'/tmp/work/node_modules/three/build/three.min.js',contentType:'text/javascript'})); await pg.route(/fonts\.g|supabase/,r=>r.abort());
 await pg.addInitScript(()=>{window.__fleet2=true;window.__starterLive=true;});
 await pg.goto('http://localhost:'+PORT+'/index.html?unlockall'); await pg.waitForTimeout(4000);
 const R=await pg.evaluate(()=>{const G=window.TGKGarage; const cars=Object.keys(G.RACKFIT), accs=Object.keys(G.RACKACC);
  const perms=a=>a.length<2?[a]:a.flatMap((x,i)=>perms(a.filter((_,j)=>j!==i)).map(p=>[x,...p]));
  let combos=0,orderFail=0,canAddAsym=0,silent=0; const matrix={};
  // subsets up to size 3 + a few size 4
  const subs=[];for(let i=0;i<accs.length;i++){subs.push([accs[i]]);for(let j=i+1;j<accs.length;j++){subs.push([accs[i],accs[j]]);for(let k=j+1;k<accs.length;k++)subs.push([accs[i],accs[j],accs[k]]);}}
  cars.forEach(c=>{matrix[c]={};['low','sport','full','overland','modular'].forEach(r=>{ if(!G.rackFits(c,r).ok){matrix[c][r]='does not fit';return;}
    const ok=[],bad=[];
    accs.forEach(a=>{ (G.rackCheck(c,r,[a]).removed.length?bad:ok).push(a); }); matrix[c][r]={ok,cannot:bad};
    subs.forEach(sb=>{ combos++; const ref=G.rackCheck(c,r,sb).keep.slice().sort().join(',');
      perms(sb).forEach(p=>{const k=G.rackCheck(c,r,p).keep.slice().sort().join(','); if(k!==ref) orderFail++;});
      // every removal carries a reason
      G.rackCheck(c,r,sb).removed.forEach(x=>{if(!x.reason) silent++;});
      // canAdd symmetry: for pairs, adding a to [b] ok iff adding b to [a] ok
      if(sb.length===2 && !G.rackCheck(c,r,[sb[0]]).removed.length && !G.rackCheck(c,r,[sb[1]]).removed.length){const x=G.rackCanAdd(c,r,[sb[0]],sb[1]).ok, y=G.rackCanAdd(c,r,[sb[1]],sb[0]).ok; if(x!==y) canAddAsym++; const both=G.rackCheck(c,r,sb).removed.length===0; if(x&&y&&!both && G.rackCanAdd(c,r,[sb[0]],sb[1]).ok) canAddAsym++;}
    }); });});
  return {combos,orderFail,canAddAsym,silent,matrix};});
 fs.writeFileSync('/tmp/work/rack/matrix.json',JSON.stringify(R.matrix,null,1));
 console.log(JSON.stringify({combos:R.combos,orderFail:R.orderFail,canAddAsym:R.canAddAsym,reasonless:R.silent})); await b.close(); srv.close();});
