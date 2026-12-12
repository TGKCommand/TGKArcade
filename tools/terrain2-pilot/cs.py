import json, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
D=json.load(open('/tmp/work/t2/cs.json'))
fig,axs=plt.subplots(4,2,figsize=(15,11)); 
for ax,d in zip(axs.flat,D):
    h=d['half']; L=d['L']  # lat>0 is the driver's right
    ax.fill_between([-h,h],[-0.02,-0.02],[0.06,0.06],color='#333',zorder=5)
    ax.plot(L,d['h0'],color='#888',lw=1.6,ls='--',label='existing')
    ax.plot(L,d['h1'],color='#2e7d32',lw=2.2,label='terrain2')
    def side(k): p=d['p'][k]; return ('cut' if p['c']>0.5 else 'fill' if p['c']<-0.5 else 'swale') if p['en']>0.5 else 'off (masked)'
    ax.set_title(f"Station {d['i']} (s={d['s']} m) | left: {side(1)}  right: {side(0)}",fontsize=10)
    ax.set_xlim(-34,34); ax.set_aspect(2); ax.grid(alpha=0.3); ax.axhline(0,color='#bbb',lw=0.6)
    lo=min(min(d['h0']),min(d['h1']))-0.5; hi=max(max(d['h0']),max(d['h1']))+0.5; ax.set_ylim(lo,max(hi,lo+7))
    ax.set_xlabel('metres across (driver view, left to right)',fontsize=8); ax.set_ylabel('m vs road',fontsize=8)
axs.flat[0].legend(loc='upper left',fontsize=8)
fig.suptitle('Cedar Touge 12 Dec: terrain cross-sections, existing (dashed) vs terrain2 (green). Vertical scale x2, road in black.\nCourse: Realistic staff preview course for 12 Dec (seed TGK-DAILY-2026-12-12~rstfprv).',fontsize=12)
fig.tight_layout(rect=[0,0,1,0.97]); fig.savefig('/tmp/work/t2/Terrain2_cross_sections.png',dpi=110)
