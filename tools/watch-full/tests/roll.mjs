import {open} from './t.mjs';
const {pg}=await open('',{});await pg.waitForTimeout(3000);
console.log(await pg.evaluate(async()=>{const o=[];for(const car of ['kestrel','vesper','sentinel','ronin']){const c=await window.__cc(car,'#d01818',{});c.group.updateMatrixWorld(true);const r=c.wheels.map(w=>{const s=w.rotation.x;w.rotation.x=0;c.group.updateMatrixWorld(true);const A=w.matrixWorld.clone();w.rotation.x=0.5;c.group.updateMatrixWorld(true);const B=w.matrixWorld.clone();w.rotation.x=s;const R=B.multiply(A.clone().invert()).elements;return [ (R[6]-R[9]).toFixed(2), 'det'+Math.sign(A.determinant())].join('/')});o.push(car+' '+r.join('  '))}return o.join('\n')}));
console.log(pg.errs);process.exit(0)
