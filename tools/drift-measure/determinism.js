// Runs the benchmark suite twice in separate processes and compares output hashes.
const {execFileSync}=require('child_process'); const fs=require('fs'), crypto=require('crypto'), path=require('path');
const h=(f)=>crypto.createHash('md5').update(fs.readFileSync(f)).digest('hex'); let ok=true;
for(const f of ['results.json','telemetry.json']){ const a=[]; for(const d of ['/tmp/drift_det_a','/tmp/drift_det_b']){ execFileSync('node',[path.join(__dirname,'bench.js'),d],{stdio:'ignore'}); a.push(h(path.join(d,f))); } console.log(f,a[0],a[1],a[0]===a[1]?'IDENTICAL':'DIFFERENT'); ok=ok&&a[0]===a[1]; }
process.exit(ok?0:1);
