from h2 import *
C=json.load(open(D+'cores_now.json')); stub.ARCODE=C['arcade-a']['code']
_o=stub.route_stub
async def rt(r):
    if 'preview-core' in r.request.url: return await r.fulfill(status=200,body=json.dumps({'code':C['arcade-a']['code']}),headers={'content-type':'application/json','access-control-allow-origin':'*'})
    return await _o(r)
common.ROUTE[0]=rt
Q=sys.argv[1]; MODE=sys.argv[2]
async def main():
    async with async_playwright() as p:
        b,pg,logs=await enter(p,8785,'forest',mode='arcade',q=Q,date='2027-01-02')
        await pg.set_viewport_size({'width':420,'height':260})
        print(await pg.evaluate("""(MODE)=>{const s=__tgk.simRef(),t=s.track,st=s.step;let T=0;window.__HOLD=0;
          s.step=function(){let q=0;const B=TGKCoreArcadeA.BITS;if(s.phase==='racing'){const j=Math.min(t.N-1,s.idx+Math.round((8+.5*Math.abs(s.u))/3)),dx=t.X[j]-s.x,dz=t.Z[j]-s.z,fx=Math.sin(s.yaw),fz=Math.cos(s.yaw),a=Math.atan2(dx*fz-dz*fx,dx*fx+dz*fz);
            if(MODE==='tap'){if(Math.abs(a)>.09)T=a>0?1:-1;else if(Math.abs(a)<.03)T=0}else{if(Math.abs(a)>.16)T=a>0?1:-1;else if(a*T<-.01)T=0}
            if(s.u<(MODE==='gas'?60:30))q|=B.THR;if(T>0)q|=B.RIGHT;if(T<0)q|=B.LEFT}this.__q=q;return st.call(this,q)};
          // smooth time: every picture is 1/30 s, however long it takes to draw here
          let vt=performance.now();const raf=window.requestAnimationFrame.bind(window);performance.now=()=>vt;let pend=[];window.requestAnimationFrame=f=>{pend.push(f);return pend.length};
          window.__noRender=true;window.__R=[];const loop=()=>{raf(()=>{vt+=1000/30;const p=pend;pend=[];p.forEach(f=>{try{f(vt)}catch(e){window.__E=String(e)}});const c=__tgk.carObj();if(s.phase==='racing'){const R=window.__rideS,X=window.__axv&&__axv.state;__R.push([s.raceTick,s.lean,c.body.rotation.z,c._tip===undefined?9:c._tip,X?X.ro:0,R?R.age:0,c.body.position.y,s.__q,s.lat||0,s.u,c.group.position.y-s.y,c._stop||0,R&&R.E?R.E.r:0,R?R.pr||0:0,R?R.hi.slice().map(v=>v-s.y):0,s.grounded?1:0,c._lb?c._lb.a:0,c.group.position.y,window.__GND?1:0])}loop()})};loop();return 1}""",MODE),flush=True)
        for i in range(90):
            await asyncio.sleep(3); n=await pg.evaluate("()=>__R.length?__R[__R.length-1][0]:0")
            if n>4200: break
        R=await pg.evaluate("()=>__R"); json.dump(R,open(D+f'snap_{sys.argv[3]}.json','w')); print('frames',len(R),'to',R[-1][0],await pg.evaluate("()=>window.__E||''"))
        print('errors',[l for l in logs if 'PAGEERR' in l][:3],flush=True); await b.close()
asyncio.run(main())
