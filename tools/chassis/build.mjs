// build.mjs NAME <folder with p n u i .bin and t0 t2 from look.mjs>: Jon's GT3 or drift chassis, cut and brought to the Bastion's measures. Writes game/NAME.* (what can be seen from below) and site/NAME.* (the 3D viewer: all of it, with its own wheel).
import {MeshoptSimplifier as S} from 'meshoptimizer';import sharp from 'sharp';import fs from 'fs';await S.ready;
const NAME=process.argv[2],D=process.argv[3]||NAME,CF={gt3:{h:[-.263,.324],hy:-.053,r:.088,zi:.141,lift:[26,1.05]},drift:{h:[-.285,.330],hy:-.048,r:.088,zi:.172,lift:[26,1.05]}}[NAME];
const F=(n,T)=>{const b=fs.readFileSync(D+'/'+n);return new T(b.buffer.slice(b.byteOffset,b.byteOffset+b.length))},P=F('p.bin',Float32Array),N=F('n.bin',Float32Array),U=F('u.bin',Float32Array),I=F('i.bin',Uint32Array),nv=P.length/3;
// wheel centers and size measured on the tires themselves
const box=(h,side)=>{let a=[9,-9,9,-9,9,-9];for(let v=0;v<nv;v++){const z=P[v*3+2]*side,x=P[v*3],y=P[v*3+1];if(z>CF.zi+.03&&Math.hypot(x-h,y-CF.hy)<.1){a[0]=Math.min(a[0],x);a[1]=Math.max(a[1],x);a[2]=Math.min(a[2],y);a[3]=Math.max(a[3],y);a[4]=Math.min(a[4],z);a[5]=Math.max(a[5],z)}}return a};
console.log(NAME,CF.h.map(h=>[1,-1].map(s=>box(h,s).map(v=>v.toFixed(3)).join(' '))));
const HX=CF.h,HY=CF.hy,ZR=-1.595,ZF=1.365,WY=.42,s=(ZF-ZR)/(HX[1]-HX[0]),kx=.69/CF.zi;let ymin=9;for(let v=0;v<nv;v++)if(Math.abs(P[v*3+2])<.1)ymin=Math.min(ymin,P[v*3+1]);console.log('scale',s,'floor',ymin);
const seg=(L,v)=>{let i=1;while(i<L.length-1&&v>L[i][0])i++;const a=L[i-1],b=L[i];return a[1]+(v-a[0])*(b[1]-a[1])/(b[0]-a[0])};
const wheel=(x,y,z)=>Math.abs(z)>CF.zi-.002&&HX.some(h=>Math.hypot(x-h,y-HY)<CF.r),wing=(x,y,z)=>x<HX[0]-.045&&y>.022;
const gy=y=>y<HY?seg([[ymin,.20],[HY,WY]],y):WY+(y-HY)*s*1.28,gz=x=>(x-HX[0])*s+ZR;
const m=new Map(),w=new Uint32Array(nv);for(let i=0;i<nv;i++){const k=Math.round(P[3*i]*1e5)+','+Math.round(P[3*i+1]*1e5)+','+Math.round(P[3*i+2]*1e5);let v=m.get(k);if(v===undefined)m.set(k,v=i);w[i]=v}
function pick(f){const o=[];for(let k=0;k<I.length;k+=3){const c=[0,1,2].map(q=>(P[I[k]*3+q]+P[I[k+1]*3+q]+P[I[k+2]*3+q])/3);if(f(...c))o.push(I[k],I[k+1],I[k+2])}return o}
function prune(t){const f=new Map();const r=x=>{while(f.get(x)!==x){f.set(x,f.get(f.get(x)));x=f.get(x)}return x};for(const v of t)f.set(w[v],w[v]);for(let i=0;i<t.length;i+=3){const a=r(w[t[i]]);f.set(r(w[t[i+1]]),a);f.set(r(w[t[i+2]]),r(a))}const c=new Map();for(let i=0;i<t.length;i+=3){const a=r(w[t[i]]);c.set(a,(c.get(a)||0)+1)}const o=[];for(let i=0;i<t.length;i+=3)if(c.get(r(w[t[i]]))>1500)o.push(t[i],t[i+1],t[i+2]);return o}
const at=new Float32Array(nv*5);for(let k=0;k<nv;k++)at.set([N[k*3],N[k*3+1],N[k*3+2],U[k*2],U[k*2+1]],k*5);
let H={},bufs=[],off=0;
const put=(name,p,n,u,i)=>{const nv=p.length/3,lo=[9,9,9],hi=[-9,-9,-9];for(let k=0;k<p.length;k++){lo[k%3]=Math.min(lo[k%3],p[k]);hi[k%3]=Math.max(hi[k%3],p[k])}const q=new Uint16Array(nv*4),nn=new Int8Array(nv*4);for(let k=0;k<nv;k++)for(let a=0;a<3;a++){q[k*4+a]=Math.round((p[k*3+a]-lo[a])/(hi[a]-lo[a])*65535);nn[k*4+a]=Math.round(n[k*3+a]*127)}
 const A={p:q,n:nn,i:new Uint32Array(i),u:new Uint16Array(Array.from(u,v=>Math.round(Math.max(0,Math.min(1,v))*65535)))},e={lo,hi};for(const k in A){const b=Buffer.from(A[k].buffer,A[k].byteOffset,A[k].byteLength);e[k]=[off,A[k].length];bufs.push(b);off+=b.length;const d=(4-off%4)%4;if(d){bufs.push(Buffer.alloc(d));off+=d}}H[name]=e;console.log(name,'triangles',i.length/3,lo.map(v=>v.toFixed(2)).join(' '),hi.map(v=>v.toFixed(2)).join(' '))};
const save=f=>{let h=Buffer.from(JSON.stringify(H));h=Buffer.concat([h,Buffer.alloc((4-h.length%4)%4,32)]);const z=Buffer.alloc(4);z.writeUInt32LE(h.length);fs.writeFileSync(f,Buffer.concat([z,h,...bufs]));console.log(f,fs.statSync(f).size);H={};bufs=[];off=0};
function part(name,t,tris,pos,keep){const[R]=S.simplifyWithAttributes(new Uint32Array(keep?t:prune(t)),P,3,at,5,[.3,.3,.3,1.5,1.5],null,tris*3,.03,['Prune']),mp=new Map(),p=[],nn=[],u=[],i=[];R.forEach(v=>{let q=mp.get(v);if(q===undefined){q=mp.size;mp.set(v,q);const o=pos(P[v*3],P[v*3+1],P[v*3+2],N[v*3],N[v*3+1],N[v*3+2]),l=Math.hypot(o[3],o[4],o[5])||1;p.push(o[0],o[1],o[2]);nn.push(o[3]/l,o[4]/l,o[5]/l);u.push(U[v*2],U[v*2+1])}i.push(q)});put(name,p,nn,u,i)}
const cl=(v,a)=>Math.max(-a,Math.min(a,v));
fs.mkdirSync('game',{recursive:true});
{/* game: seen from below only. Nose and tail drawn in to the places the game closes its bays at */
 const bay=Z=>Z>.80||Z<-1.05,g=pick((x,y,z)=>{const Z=gz(x),Y=gy(y),X=Math.abs(z)*kx;return !wheel(x,y,z)&&!wing(x,y,z)&&Y<=(bay(Z)?.66:.30)&&X<=(bay(Z)?.645:1.1)});
 let a=9,b=-9;for(const v of g){a=Math.min(a,gz(P[v*3]));b=Math.max(b,gz(P[v*3]))}console.log('ends',a,b);const Z=[[Math.min(a,-2.0),-2.10],[ZR,ZR],[ZF,ZF],[Math.max(b,1.8),1.89]];
 part('low',g,20000,(x,y,z,n,o,q)=>[cl(-z*kx,.80),gy(y),seg(Z,gz(x)),-q,o,n]);save('game/'+NAME+'.bin')}
{/* viewer: everything but wheels and wing */
 const cage=(x,y,z)=>gy(y)>1.13,pos=(x,y,z,n,o,q)=>[cl(-z*kx,.99),gy(y),cl(gz(x)-0,2.3),-q,o/(y>HY?1.28:.8),n];
 part('low',pick((x,y,z)=>!wheel(x,y,z)&&!wing(x,y,z)&&!cage(x,y,z)),46000,pos);part('cage',pick((x,y,z)=>!wheel(x,y,z)&&!wing(x,y,z)&&cage(x,y,z)),10000,pos);
 const b=box(HX[1],1),cx=(b[0]+b[1])/2,cy=(b[2]+b[3])/2,q0=.419/((b[1]-b[0]+b[3]-b[2])/4),z1=b[5];part('rim',pick((x,y,z)=>{const r=Math.hypot(x-cx,y-cy);return r<CF.r&&z>CF.zi+(r<.05?.02:0)}),12000,(x,y,z,n,o,q)=>[(z-z1)*q0,(y-cy)*q0,-(x-cx)*q0,q,o,-n],1);save('site/'+NAME+'.bin')}
const[a,k]=CF.lift;for(const[d,sz]of[['game',1024],['site',2048]]){await sharp(D+'/t0').resize(sz).linear(k,a).jpeg({quality:84,mozjpeg:true}).toFile(d+'/'+NAME+'-c.jpg');await sharp(D+'/t2').resize(sz).jpeg({quality:82,chromaSubsampling:'4:4:4',mozjpeg:true}).toFile(d+'/'+NAME+'-n.jpg')}
await sharp(D+'/t1').resize(1024).jpeg({quality:82}).toFile('site/'+NAME+'-o.jpg');
