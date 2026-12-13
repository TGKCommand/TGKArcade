# applies the TERRAIN2 pilot to the FIRST TGKCore in an index.html text (the current core; the date-versioned cores and the server are untouched)
T2=open('/tmp/work/t2/t2core.js').read()
def patch_core(s):
    a=s.index('var TGKCore = (function () {'); b=s.index('if (typeof module !== \'undefined\') module.exports = TGKCore;',a)
    c=s[a:b]
    def rep(x,y):
        nonlocal c
        assert c.count(x)==1,(x[:70],c.count(x)); c=c.replace(x,y)
    rep('  function terrainH(t, x, z) {\n','  function terrainH0(t, x, z) {\n')
    rep('out.gy = wt <= 0 ? out.y : out.y * (1 - wt) + terrainH(t, x, z) * wt;','var ry = t.rd2 ? out.y + rdDH(t, out, out.lat) : out.y; out.ry = ry; out.gy = wt <= 0 ? ry : ry * (1 - wt) + t2Ground(t, x, z, out) * wt;')
    rep('  /** nearest track sample to (x,z).',T2+'\n  /** nearest track sample to (x,z).')
    rep('    BIOMES: BIOMES\n  };','    BIOMES: BIOMES, t2Enable: t2Enable, t2D: t2D, terrainH0: terrainH0, t2Pilot: t2Pilot, t2Air: t2Air, rdEnable: rdEnable, rdDHAt: rdDHAt\n  };')
    rep('    if (racing && this.y < sf.y - 14 && Math.abs(lat) > half) { this.recover(); ev.fell = true; return ev; }','    if (racing && this.y < sf.y - 14 && Math.abs(lat) > half && !t.air2) { this.recover(); ev.fell = true; return ev; }')
    return s[:a]+c+s[b:]
