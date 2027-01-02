// fit.mjs: Jon's Tripo rally chassis (2.5 million triangles, one piece) cut and fitted to the Bastion. Needs p.bin n.bin u.bin i.bin (look.mjs) and car.json (the game's own Bastion).
import {MeshoptSimplifier as S} from 'meshoptimizer';import fs from 'fs';await S.ready;
const F=(n,T)=>{const b=fs.readFileSync(n);return new T(b.buffer.slice(b.byteOffset,b.byteOffset+b.length))},P=F('p.bin',Float32Array),N=F('n.bin',Float32Array),U=F('u.bin',Float32Array),I=F('i.bin',Uint32Array),nv=P.length/3;
// wheel centers in the model
const HX=[-.317,.368],HY=-.0585,ZF=1.365,ZR=-1.595,WY=.42,s=(ZF-ZR)/(HX[1]-HX[0]);console.log('scale',s);
// loose crumbs away: keep the one big part
const m=new Map(),w=new Uint32Array(nv);for(let i=0;i<nv;i++){const k=Math.round(P[3*i]*1e5)+','+Math.round(P[3*i+1]*1e5)+','+Math.round(P[3*i+2]*1e5);let v=m.get(k);if(v===undefined)m.set(k,v=i);w[i]=v}
const wheel=(x,y,z)=>Math.abs(z)>.139&&HX.some(h=>Math.hypot(x-h,y-HY)<(h<0?.108:.104)),wing=(x,y,z)=>(x<-.30&&y>.028)||(x<-.405&&y>-.045);
/* in the game: only what can be seen from below or through the wheel wells. Between the wells just the floor; nothing wider than the inner side of the tires */
const gy=y=>{const d=(y-HY)*s;return WY+d*(d>0?1.28:.8)},gz=x=>(x-HX[0])*s+ZR,skip=(x,y,z)=>{const Y=gy(y),Zz=gz(x),bay=Zz>.80||Zz<-1.05;return Math.abs(z)*s>.645||Y>(bay?.66:.30)};
const K={low:[]};for(let k=0;k<I.length;k+=3){const c=[0,1,2].map(q=>(P[I[k]*3+q]+P[I[k+1]*3+q]+P[I[k+2]*3+q])/3);if(wheel(...c)||wing(...c)||skip(...c))continue;K.low.push(I[k],I[k+1],I[k+2])}
// islands below 1500 triangles go
function prune(t){const f=new Map();const r=x=>{while(f.get(x)!==x){f.set(x,f.get(f.get(x)));x=f.get(x)}return x};for(const v of t)f.set(w[v],w[v]);for(let i=0;i<t.length;i+=3){const a=r(w[t[i]]);f.set(r(w[t[i+1]]),a);f.set(r(w[t[i+2]]),r(a))}const c=new Map();for(let i=0;i<t.length;i+=3){const a=r(w[t[i]]);c.set(a,(c.get(a)||0)+1)}const o=[];for(let i=0;i<t.length;i+=3)if(c.get(r(w[t[i]]))>1500)o.push(t[i],t[i+1],t[i+2]);return o}
const at=new Float32Array(nv*5);for(let k=0;k<nv;k++)at.set([N[k*3],N[k*3+1],N[k*3+2],U[k*2],U[k*2+1]],k*5);
const T={low:+process.argv[2]||26000};
const put=(name,p,n,u,c,i)=>{const nv=p.length/3,lo=[9,9,9],hi=[-9,-9,-9];for(let k=0;k<p.length;k++){lo[k%3]=Math.min(lo[k%3],p[k]);hi[k%3]=Math.max(hi[k%3],p[k])}const q=new Uint16Array(nv*4),nn=new Int8Array(nv*4);for(let k=0;k<nv;k++)for(let a=0;a<3;a++){q[k*4+a]=Math.round((p[k*3+a]-lo[a])/(hi[a]-lo[a])*65535);nn[k*4+a]=Math.round(n[k*3+a]*127)}
 const A={p:q,n:nn,i:new Uint32Array(i)};if(u)A.u=new Uint16Array(Array.from(u,v=>Math.round(Math.max(0,Math.min(1,v))*65535)));if(c)A.c=c;const e={lo,hi};for(const k in A){const b=Buffer.from(A[k].buffer,A[k].byteOffset,A[k].byteLength);e[k]=[off,A[k].length];bufs.push(b);off+=b.length;const d=(4-off%4)%4;if(d){bufs.push(Buffer.alloc(d));off+=d}}H[name]=e;console.log(name,'triangles',i.length/3,'points',nv,lo.map(v=>v.toFixed(2)),hi.map(v=>v.toFixed(2)))};
let H={},bufs=[],off=0;const save=f=>{let h=Buffer.from(JSON.stringify(H));h=Buffer.concat([h,Buffer.alloc((4-h.length%4)%4,32)]);const z=Buffer.alloc(4);z.writeUInt32LE(h.length);fs.writeFileSync(f,Buffer.concat([z,h,...bufs]));console.log(f,fs.statSync(f).size);H={};bufs=[];off=0};
for(const n of['low']){const t=prune(K[n]),[R]=S.simplifyWithAttributes(new Uint32Array(t),P,3,at,5,[.3,.3,.3,1.5,1.5],null,T[n]*3,.03,['Prune']),mp=new Map(),p=[],nn=[],u=[],i=[];
 R.forEach(v=>{let q=mp.get(v);if(q===undefined){q=mp.size;mp.set(v,q);const x=P[v*3],y=P[v*3+1],z=P[v*3+2],dy=(y-HY)*s;p.push(-z*s,WY+dy*(dy>0?1.28:.80),(x-HX[0])*s+ZR);const a=[-N[v*3+2],N[v*3+1]/(dy>0?1.28:.8),N[v*3]],l=Math.hypot(...a)||1;nn.push(a[0]/l,a[1]/l,a[2]/l);u.push(U[v*2],U[v*2+1])}i.push(q)});put(n,p,nn,u,null,i)}
fs.mkdirSync('game',{recursive:true});save('game/bastion.bin');
