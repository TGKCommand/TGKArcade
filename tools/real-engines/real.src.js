/* REAL ENGINES. Each engine is long uncut stretches of one real car, chosen by ear: its pulls, its own gear changes, its lift-offs and its idle. Nothing here makes a sound of its own.
   Recordings: Wikimedia Commons, CC BY 3.0 (credits.html). Made by tools/real-engines/build.py; change it there, not here.
   TO GO BACK to the sound before: set ON to false (or add ?oldsound to the address to hear it on one device). */
window.TGKReal = (function () {
  'use strict';
  var ON = true; try { if (/[?&]oldsound\b/.test(location.search)) ON = false; } catch (e) { }
  /* which engine each car has. A bought engine sound pack plays that pack's car */
  var CAR = { kestrel: 'rs3', starter: 'rs3', outrider: 'ttrs', corvid: 'rs4', ember: 'macan', sentinel: 's6', drover: 's6', bastion: 's6', ronin: 'f458', phantom: 'huracan', vanta: 'huracan' };
  var VOL = { rs3: 1.14, ttrs: 0.95, rs4: 0.68, s6: 0.97, macan: 1, f458: 0.95, huracan: 1.05 };       /* every car equally loud flat out */
  var PROC = `class RealCar extends AudioWorkletProcessor{constructor(){super();this.V=[];this.rpm=1000;this.to=1000;this.sl=0;this.load=0;this.idle=1;this.D=null;this.lag=.02;this.n=0;this.live=0;this.raw=1000;this.lo=0;this.hi=1e9;this.hr=1000;this.port.onmessage=e=>{const m=e.data;if(m.D){this.D=m.D;for(const k of ['on','off'])for(const R of m.D[k])R.ps.forEach((S,i)=>{S.R0=R;S.next=R.ps[i+1]||null;S.up=S.r[S.r.length-1]>S.r[0]})}if(m.D){this.V=[];this.map=null;this.lims()}if(m.live!==undefined){this.live=m.live;if(!m.live)this.quiet=1}if(m.s)this.hear(m.s)}}
 lims(){let a=1e9,z=0;for(const R of this.D.on)for(const S of R.ps)a=Math.min(a,S.r[0]);for(const R of this.D.off)for(const S of R.ps)z=Math.max(z,S.r[0],S.r[S.r.length-1]);this.lo=a*.85;this.hi=z*1.2;this.z=z}
 /* what the car is doing, once a frame: [revs 0 (idle) .. 1 (the red line), gas, gear, standing]. In each gear the recorded engine covers the revs between where its own gear change lands and its red line */
 hear(s){const D=this.D;if(!D)return;const x=D.idle0+Math.max(0,Math.min(1.02,s[0]))*(D.top-D.idle0),on=s[1]>.5?1:0,up=this.g&&s[2]>this.g,dn=this.g&&s[2]<this.g;this.live=1;this.g=s[2];this.raw=x;
  if(up){this.map=null;if(on&&this.load>.5&&this.rpm>D.top*.84){this.load=on;this.goShift();this.sl=0;return}}else if(dn)this.map=null;
  const M=this.map;if(M&&M.m===0){if(--M.w<=0){if(x>D.top*.95||x<D.idle0*1.05)this.map=null;else M.m=x}}
  let y=x;if(this.map){if(!this.map.m)y=this.map.L;else y=x>=this.map.m?this.map.L+(x-this.map.m)*(D.top-this.map.L)/(D.top-this.map.m):D.idle0+(x-D.idle0)*(this.map.L-D.idle0)/(this.map.m-D.idle0)}
  this.load=on;this.idle=!on&&(s[3]||y<=D.idle0*1.12)?1:0;const h=this.z*1.04,c=this.z*.6;if(!on&&D.top>h&&y>c)y=c+(y-c)*(h-c)/(D.top-c);y=on?Math.max(this.lo,y):Math.min(this.hi,y);
  const now=currentTime,dt=now-(this.ht||0);if(up||dn||dt>.3||dt<=0||Math.abs(Math.log(y/this.to))>.2){this.sl=0;this.hr=y;this.ht=now}else if(dt>.06){this.sl+=((y-this.hr)/dt-this.sl)*.6;this.hr=y;this.ht=now}
  if(up||dn){this.rpm=y;this.jmp=1}this.to=y}
 at(S,q){const i=Math.max(0,Math.min(S.p.length-2,q|0));return S.p[i]+(S.p[i+1]-S.p[i])*(q-i)}
 rat(S,q){return S.r[Math.max(0,Math.min(S.r.length-1,q|0))]}
 find(S,t){let a=0,b=S.r.length-1;while(b-a>1){const m=(a+b)>>1;if((S.r[m]<t)===S.up)a=m;else b=m}return a}
 shape(S,q){const o=new Float32Array(48),L=S.R0.L;for(let j=0;j<48;j++){const a=this.at(S,q+j/48),b=this.at(S,q+(j+1)/48),n=Math.max(1,Math.min(12,(b-a)|0));let s=0;for(let i=0;i<n;i++)s+=L[(a+i*(b-a)/n)|0]||0;o[j]=s/n}return o}
 /* line a new stretch up with the one playing, so the two beat together while they cross */
 line(S,k){const o=this.cur();if(!o||o.mode!=='m')return k;const A=this.shape(o.S,o.q),B=this.shape(S,k),C=this.shape(S,k+1);let bb=-2,bl=0;for(let l=0;l<48;l++){let s=0,u=1e-9;for(let j=0;j<48;j++){const v=l+j<48?B[l+j]:C[l+j-48];s+=A[j]*v;u+=v*v}s/=Math.sqrt(u);if(s>bb){bb=s;bl=l}}return k+bl/48}
 cur(){for(let i=this.V.length-1;i>=0;i--)if(!this.V[i].out)return this.V[i];return null}
 /* how loud a voice is right now */
 loud(v){if(v.mode==='m')return v.S.e[Math.max(0,Math.min(v.S.e.length-1,v.q|0))]*(v.k||1);if(v.mode==='r')return v.S.e[v.S.e.length-1]*(v.k||1);return .065*(v.k||1)}
 add(v,x){const o=this.cur();v.k=1;if(o&&!!o.on===!!v.on){const a=this.loud(o),b=this.loud(v);if(a>0&&b>0)v.k=Math.max(.4,Math.min(2.5,a/b))}for(const o of this.V)o.out=Math.min(o.out||9,x);v.g=this.V.length?0:1;v.x=x;v.out=0;v.t=0;this.V.push(v);this.n++;return v}
 /* how fast this stretch gains or loses revs around here */
 rise(S,t){const n=S.r.length,k=Math.max(0,Math.min(n-1,this.find(S,t))),a=Math.max(0,k-5),b=Math.min(n-1,k+5);let T=0;for(let i=a;i<b;i++)T+=120/S.r[i];return(S.r[b]-S.r[a])/Math.max(.01,T)}
 /* where to come in. When the car gains (or loses) revs more slowly than the recording, a little early, so the recording catches up and runs past: the longest stretch without a join. And never so near the end of a pull that it is over at once */
 pick(on){const R=this.rpm,low=S=>{const v=this.rise(S,R),u=Math.max(0,Math.min(1,1-this.sl/(v||1)));return on?R*(.99-(.1+.03*Math.random())*u):R*(1.01+.12*u)},early=(S,a)=>{if(!on)return a;const z=S.r.length-1-Math.ceil(.5*R/120);if(a<=z)return a;const m=this.find(S,R*.83);return Math.max(0,Math.min(a,Math.max(z,m)))};let best=null,bs=-1e9;for(const Q of on?this.D.on:this.D.off)for(const S of Q.ps){const n=S.r.length,tg=low(S),a0=Math.max(0,Math.min(n-3,this.find(S,tg))),off=Math.max(0,Math.abs(Math.log(S.r[a0]/R))-.12),a=early(S,a0);let t=0,i=a,c=R;while(t<2){if(i>=n-2){if(!on&&(S.next||Q.tail))t+=.8;break}const d=120/c;t+=d;c=Math.max(600,c+this.sl*d);i++;if(Math.abs(Math.log(S.r[i]/c))>.21)break}const s=Math.min(t,1.6)-off*9+(on&&off<.06?((Q.ps[0]!==S)===(this.g>1)?.5:0)+(S.next?.3:0):0)+Math.random()*.15-(on&&this.D.main&&Q!==this.D.on[0]?2:0);if(s>bs){bs=s;best=[S,a]}}let [S,k]=best;if(k>S.r.length-7)k=Math.max(0,S.r.length-7-((Math.random()*Math.min(8,S.r.length/5))|0));return[S,k]}
 spawn(on,x){const [S,k]=this.pick(on);this.add({mode:'m',S,R:S.R0,q:this.line(S,k),on},x)}
 goIdle(x){const I=this.D.idle,n=I.L.length,v=this.add({mode:'i',R:I,pos:Math.random()*Math.max(0,n*.25),g0:I.g,on:0},x);v.end=n-2}
 /* the gear change: stay on, or cross to, a climb whose recording carries on through a real change, then ride it untouched into the next gear */
 goShift(){const v=this.cur();let ok=v&&v.mode==='m'&&v.on&&v.S.next&&v.q>v.S.r.length-1-this.rpm/120*.16;if(!ok){let b=null,e=1e9;for(const Q of this.D.on)for(const S of Q.ps)if(S.next){const d=Math.abs(Math.log(S.r[S.r.length-1]/this.rpm))+Math.random()*.01;if(d<e){e=d;b=S}}const k=Math.max(0,b.r.length-1-Math.max(4,Math.round(this.rpm/120*.07)));this.add({mode:'m',S:b,R:b.R0,q:this.line(b,k),on:1},.035)}this.ride(this.cur());const N=this.cur().S.next;if(N)this.map={L:N.r[0],m:0,w:4}}
 ride(v){v.pos=this.at(v.S,v.q);v.rate=(this.rpm/120/sampleRate)*(v.S.p[Math.min(v.S.p.length-1,(v.q|0)+1)]-v.S.p[Math.min(v.S.p.length-2,v.q|0)]);if(!(v.rate>.7&&v.rate<1.4))v.rate=1;v.mode='r';v.g0=v.S.g;v.from=v.pos}
 process(_,O){const L=O[0][0],R=O[0][1]||L,n=L.length;if(!this.D)return true;if(!this.live){if(!this.V.length)return true;if(this.quiet){this.quiet=0;for(const o of this.V){o.out=Math.min(o.out||9,.12)}}}const dt=n/sampleRate;this.lag+=(.02-this.lag)*Math.min(1,dt/.25);this.rpm+=(this.to-this.rpm)*Math.min(1,dt/this.lag);const on=this.load>.5?1:0,v=this.cur();
  if(!this.live){}else if(!v){on||!this.idle?this.spawn(on,.05):this.goIdle(.05)}
  else if(v.mode==='r'){if(!on&&v.on)this.spawn(0,.045);else if(on&&!v.on)this.spawn(1,.07)}
  else if(v.mode==='i'){if(on||!this.idle)this.spawn(on,.09);else if(v.end-v.pos<.4*sampleRate)this.goIdle(.38)}
  else{const e=Math.abs(Math.log(this.rat(v.S,v.q)/this.rpm)),left=(v.S.r.length-1.5-v.q)*120/this.rpm;
   if(v.on!==on)this.spawn(on,on?.035:.05);
   else if(!on&&left<.08&&(v.S.next||v.R.tail)&&(v.S.next||this.idle||e<.4))this.ride(v);
   else if(!on&&this.idle&&!(v.R.tail&&!v.S.next&&left<.7))this.goIdle(.3);
   else if(this.jmp)this.spawn(on,.035);
   else if((e>.21&&v.t>.15)||left<.065)this.spawn(on,.06)}
  this.jmp=0;const rd=this.cur();if(rd&&rd.mode==='r'&&rd.on&&rd.S.next){const a=rd.S.p[rd.S.p.length-1],b=rd.S.next.p[0],u=Math.max(0,Math.min(1,(rd.pos-a)/(b-a)));this.rpm=rd.S.r[rd.S.r.length-1]+(rd.S.next.r[0]-rd.S.r[rd.S.r.length-1])*u}
  for(const v of this.V){v.k+=(1-v.k)*Math.min(1,dt/.9);const B=v.R,gi=1/(v.x*sampleRate),go=v.out?1/(v.out*sampleRate):0;v.t+=dt;
   if(v.mode==='r')v.rate+=(1-v.rate)*Math.min(1,dt/.08);
   for(let i=0;i<n;i++){let pos,gg;
    if(v.mode==='m'){pos=this.at(v.S,v.q);gg=v.S.g;v.q+=this.rpm/120/sampleRate}
    else if(v.mode==='r'){pos=v.pos;v.pos+=v.rate;const N=v.S.next,a=v.S.p[v.S.p.length-1],b=N?N.p[0]:a+.25*sampleRate,g1=N?N.g:this.D.idle.g*1.0,u=Math.max(0,Math.min(1,(pos-a)/(b-a)));gg=v.S.g+(g1-v.S.g)*u;
     if(N&&v.pos>=N.p[0]){v.S=N;v.q=(v.pos-N.p[0])/(N.p[1]-N.p[0]);v.mode='m';if(v.on){this.rpm=N.r[0];this.lag=.25}}
     else if(!N&&pos>=b){v.mode='i';v.g0=g1;v.end=B.tail}}
    else{pos=v.pos;v.pos++;gg=v.g0;if(v.pos>=v.end){v.dead=1;break}}
    if(v.out){v.g-=go;if(v.g<=0){v.dead=1;break}}else if(v.g<1)v.g=Math.min(1,v.g+gi);
    const k=pos|0,f=pos-k,w=(v.mode==='i'||v.x>.2?Math.sin(v.g*Math.PI/2):v.g*v.g*(3-2*v.g))*gg*v.k;L[i]+=w*this.h(B.L,k,f);if(R!==L)R[i]+=w*this.h(B.R,k,f)}}
  this.V=this.V.filter(v=>!v.dead);return true}
 h(a,i,f){const y0=a[i-1]||0,y1=a[i]||0,y2=a[i+1]||0,y3=a[i+2]||0,c1=.5*(y2-y0),c2=y0-2.5*y1+2*y2-.5*y3,c3=.5*(y3-y0)+1.5*(y1-y2);return((c3*f+c2)*f+c1)*f+y1}}
try{registerProcessor('tgk-real-car',RealCar)}catch(e){}`;
  var DATA = @@DATA@@;
  var base = (document.currentScript && document.currentScript.src || 'assets/engines/real.js').replace(/real\.js.*$/, ''), V = '@@V@@', got = {};
  function file(ctx, n) { return got[n] || (got[n] = fetch(base + 'real-' + n + '.mp3?v=' + V).then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(function (b) { return new Promise(function (ok, no) { var q = ctx.decodeAudioData(b, ok, no); if (q && q.catch) q.catch(no); }); }).then(function (a) {
    var L = a.getChannelData(0), sr = a.sampleRate, i, m = 0, at = 0; for (i = 0; i < 0.16 * sr; i++) if (Math.abs(L[i]) > m) { m = Math.abs(L[i]); at = i; } return { L: L, R: a.numberOfChannels > 1 ? a.getChannelData(1) : L, sr: sr, t0: at / sr - 0.05 }; })       /* the click at the start shows how much silence this browser's decoder added */
    .catch(function (e) { delete got[n]; throw e; })); }
  function nums(s, k) { var p = 0; return s.split('.').map(function (x) { return (p += parseInt(x, 36)) / k; }); }
  function build(k, f) { var d = DATA[k], sr = f.sr, cut = function (a, n) { var i = Math.max(0, Math.round((a + f.t0) * sr)); return { L: f.L.slice(i, i + Math.ceil(n * sr)), R: f.R.slice(i, i + Math.ceil(n * sr)) }; };
    var run = function (r) { var x = cut(r.a, r.n); x.ps = r.p.map(function (q) { var t = nums(q.p, 1e4), n = t.length, p = new Float32Array(n), v = new Float32Array(n), i; for (i = 0; i < n; i++) p[i] = t[i] * sr; for (i = 0; i < n - 1; i++) v[i] = 120 / (t[i + 1] - t[i]); v[n - 1] = v[n - 2]; return { p: p, r: v, g: q.g, e: new Float32Array(q.e.split('.').map(function (z) { return parseInt(z, 36) / 1000; })) }; }); x.tail = r.tail ? x.L.length - 2 : 0; return x; };
    var I = cut(d.loop.a, d.loop.n); I.g = d.loop.g; return { main: d.main, top: d.top, idle0: d.idle, on: d.on.map(run), off: d.off.map(run), idle: I }; }
  return {
    on: function () { return ON; },
    /** the recorded engine for this voice, or null. pack: a bought sound pack (the deep V8 pack keeps the sound it was sold with) */
    engine: function (voice, pack) { return ON && !(pack && voice === 'bastion') && CAR[voice] || null; },
    create: function (ctx, out, state) {
      var nd = null, vol, key = null, ready = null, live = false, lvl = 0.95, busy = 0, me, g = ctx.createGain(), dead = false; vol = 0.95; g.connect(out);
      function post(m, t) { try { nd.port.postMessage(m, t || []); } catch (e) { } }
      var url = URL.createObjectURL(new Blob([PROC], { type: 'application/javascript' }));
      var up = ctx.audioWorklet.addModule(url).catch(function () { return ctx.audioWorklet.addModule('data:application/javascript;charset=utf-8,' + encodeURIComponent(PROC)); }).then(function () { nd = new AudioWorkletNode(ctx, 'tgk-real-car', { numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [2] }); nd.connect(g); });
      me = {
        ready: function () { return ready; }, key: function () { return key; },
        /** until the recording is here, or if it cannot be had, the game's own engine plays: state(0 or 1) says which */
        car: function (k) { if (dead) k = null; if (k === key) return; key = k; ready = null; me.sleep(); state(0, k ? 0 : 1); if (!k) return; Promise.all([up, file(ctx, k)]).then(function (a) { if (key !== k || dead) return; var D = build(k, a[1]), t = []; D.on.concat(D.off, [D.idle]).forEach(function (r) { t.push(r.L.buffer, r.R.buffer); }); vol = VOL[k]; g.gain.value = vol; post({ D: D }, t); ready = k; state(1); }).catch(function () { if (key === k) { key = null; state(0, 1); } }); },
        drive: function (x, gas, gear, still, lv) { if (!ready || !(x === x)) return; live = true; lvl = vol * lv; post({ s: [x, gas, gear, still ? 1 : 0] }); if (ctx.currentTime > busy) g.gain.setTargetAtTime(lvl, ctx.currentTime, 0.05); },
        /** the spark is cut for a moment (the 2-step) */
        cut: function (s) { if (!ready) return; var t = ctx.currentTime; busy = t + s + 0.03; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(lvl * 0.12, t, 0.004); g.gain.setTargetAtTime(lvl, t + s, 0.006); },
        sleep: function () { if (live) { live = false; post({ live: 0 }); } },
        stop: function () { dead = true; me.car(null); try { nd.disconnect(); } catch (e) { } },
        /** the blow-off valve: a real HKS valve, four takes [hard, hard, soft, soft] */
        valve: function () { return file(ctx, 'hks').then(function (f) { return DATA.hks.map(function (q) { var i = Math.round((q.a + f.t0) * f.sr), n = Math.round(q.n * f.sr), o = new Float32Array(n), j; for (j = 0; j < n; j++) o[j] = (f.L[i + j] || 0) * q.g; return o; }); }); }
      }; return me; }
  };
})();
