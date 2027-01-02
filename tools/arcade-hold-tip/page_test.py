from h import *
C=json.load(open(D+'cores_now.json')); stub.ARCODE=C['arcade-a']['code']
_o=stub.route_stub
async def rt(r):
    if 'preview-core' in r.request.url: return await r.fulfill(status=200,body=json.dumps({'code':C['arcade-a']['code']}),headers={'content-type':'application/json','access-control-allow-origin':'*'})
    return await _o(r)
common.ROUTE[0]=rt
async def main():
    async with async_playwright() as p:
        b,pg,logs=await enter(p,8785,'forest',mode='arcade',q='low',date='2027-01-02'); K=pg.keyboard
        print(await pg.evaluate("""()=>{const s=__tgk.simRef(),t=s.track,st=s.step;window.__T=0;window.__W=[];s.step=function(){let q=0;if(s.phase==='racing'){const j=Math.min(t.N-1,s.idx+Math.round((8+.5*Math.abs(s.u))/3)),dx=t.X[j]-s.x,dz=t.Z[j]-s.z,fx=Math.sin(s.yaw),fz=Math.cos(s.yaw),a=Math.atan2(dx*fz-dz*fx,dx*fx+dz*fz);if(Math.abs(a)>.09)__T=a>0?1:-1;else if(Math.abs(a)<.03)__T=0;const B=TGKCoreArcadeA.BITS;if(s.u<32)q|=B.THR;if(__T>0)q|=B.RIGHT;if(__T<0)q|=B.LEFT}return st.call(this,q)};
          window.__R=[];let lt=-1;const f=()=>{const c=__tgk.carObj?(typeof __tgk.carObj==='function'?__tgk.carObj():__tgk.carObj):null;if(s.phase==='racing'&&c&&s.tick!==lt){__R.push([s.raceTick,s.lean,c.body.rotation.z,c._tip,s.idx]);lt=s.tick}requestAnimationFrame(f)};f();return 1}"""),flush=True)
        for i in range(25):
            await asyncio.sleep(3); n=await pg.evaluate("()=>__R.length?__R[__R.length-1][0]:0")
            if n>1700: break
        R=await pg.evaluate("()=>__R"); print('frames',len(R),'to',R[-1][0])
        k=max(1,len(R)//70); print('model/drawn:',' '.join('%d/%d'%(r[1]*57.3,r[2]*57.3) for r in R[::k])); print('ghost err',await pg.evaluate("()=>[window.__rideErr||'']"))
        print('errors',[l for l in logs if 'PAGEERR' in l][:3],flush=True); await pg.screenshot(path=D+'out/hold.jpg',type='jpeg'); await b.close()
asyncio.run(main())
