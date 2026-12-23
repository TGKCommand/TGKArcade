  /* WEATHER UNDER THE TIRES (stage 2, from race day WEATHER.from). Realistic (gt3-r6.1) only. Drift is always dry. Arcade has its own core: it shows the weather, its handling is untouched.
     Every wheel looks up its own patch of road in the weather engine and gets its own grip, drag and slip curve. There is no grip number for the whole car.
     A dry patch gives grip x 1, drag + 0 and an unchanged slip curve, so a dry road drives exactly as it did. */
  var WEATHER = { from: '2026-12-24', redo: '2026-12-23' }, WXC = { mulberry32: mulberry32, hashSeed: hashSeed, rdDHAt: rdDHAt };
  function wxBiome(t) { return t.gorgeIdx !== undefined || t.theme === 'gorge' ? 'gorge' : t.biome === 'mountain' && t.look !== 'alps' && t.look !== 'touge' ? 'peak' : t.look || t.biome || 'forest'; }
  function wxFor(t) { if (!t._wx) t._wx = TGKWX.create(WXC, t, Object.assign({ biome: wxBiome(t) }, t.wxO || {})); return t._wx; }       // t.wxO: the staff page's own plan; a race day never has one
  /** what a patch of road does to one tire. o: water mm, snow mm, ice 0..1, dust 0..1. kind: what the tire stands on (0 road, 1..4 kerb, 10 grass, 11 gravel, 12 sand, 13 concrete, 14 packed dirt, 15 a pond). base: the grip that surface has when dry.
      v: speed m/s. ld: this wheel's load against its share at rest. Writes q.m (grip x), q.d (drag m/s^2), q.p (where the grip peak lies x), q.h (0..1 riding up on the water). */
  function wxTire(o, kind, base, v, ld, q) {
    var w = o.water, sn = o.snow, ic = o.ice, m = 1, d = 0, p = 1, h = 0; q.m = 1; q.d = 0; q.p = 1; q.h = 0; if (!(w > 0 || sn > 0 || ic > 0 || o.dust > 0)) return q;
    var soft = kind === 10 || kind === 11 || kind === 12 || kind === 14, vf = v / (v + 12), v2 = v * v, sl = sn > 0 ? smoothstep(0.3, 1.0, w) * w / (w + 0.12 * sn + 0.2) : 0;       // sl: how much of the snow is slush
    if (!soft) {
      m = 1 - 0.10 * smoothstep(0.02, 0.15, w) - 0.12 * smoothstep(0.15, 0.60, w) - 0.07 * smoothstep(0.9, 4, w);       // damp 0.90, wet 0.78, standing water 0.71
      if (kind >= 1 && kind <= 4) m *= 1 - 0.22 * smoothstep(0.05, 0.40, w);       // painted kerbs are slicker when wet
      if (w < 0.05) m *= 1 - 0.14 * smoothstep(0.10, 0.90, o.dust);       // dust and blown sand on the asphalt
      p = 1 - 0.08 * smoothstep(0.15, 0.8, w);
    } else if (kind === 11) { m = 1 - 0.10 * smoothstep(0.3, 2, w); d = 0.8 * smoothstep(0.8, 2.6, w) * vf; }       // gravel drains
    else if (kind === 12) { m = 1 + 0.08 * smoothstep(0.05, 0.5, w) - 0.22 * smoothstep(1.0, 2.8, w); d = 1.0 * smoothstep(1.2, 3, w) * vf; }       // damp sand packs down, soaked sand does not
    else { var mud = smoothstep(0.8, 2.4, w); m = 1 - 0.28 * smoothstep(0.1, 0.8, w) - 0.20 * mud; d = 2.4 * mud * vf; p = 1 + 0.6 * mud; }       // wet grass and dirt, then mud: less grip, more to push through
    if (sn > 0) { var c = smoothstep(0.4, 5, sn), mS = 0.58 - 0.04 * smoothstep(14, 35, sn) - 0.04 * sl, r = mS / base; if (r < m) m += (r - m) * c; p += (1.7 - p) * c; d += c * 0.006 * (sn < 40 ? sn : 40) * vf; }       // snow on a winter rally tire (Jon, 2026-12-23: the first figures were too slow to enjoy): a broad, soft peak that lets the car slide and be caught. The water in slush drags and lifts below, like any other water
    if (ic > 0) { var c2 = smoothstep(0.05, 0.45, ic) * (1 - 0.55 * smoothstep(0.4, 5, sn)), r2 = (0.40 - 0.05 * smoothstep(0.02, 0.3, w)) / base; if (r2 < m) m += (r2 - m) * c2; p += (1.25 - p) * c2; }       // ice on a studded rally tire (Jon, 2026-12-23: bare ice at 0.17 could not be raced on): the slickest surface there is, less still with water on it, but a slide can be caught
    if (!soft) { var dp = w * (1 - 0.7 * sl) + 0.05 * sn * sl;       /* (in slush most of the water is held in the snow) */
      if (dp > 0.6) {       // AQUAPLANING. The speed it starts at falls as the water gets deeper and rises with the load on the tire (about 57 mph in 8 mm, 90 mph in 2 mm); below about 1 mm the tread copes
        var vp = (26 + 20 / (1 + dp / 3)) * Math.sqrt(clamp(ld, 0.5, 2)); h = smoothstep(vp - 6, vp + 10, v) * smoothstep(0.9, 3.5, dp); m *= 1 - 0.82 * h; d += Math.min(6, 0.00032 * (dp - 0.6) * v2) * (1 - 0.45 * h); } }
    q.m = m; q.d = d; q.p = p; q.h = h; return q; }
  /** called once for each wheel of a four-tire car, after its dry grip and drag have been set */
  function wxWheel(s, t, i, along, lat, kind) {
    var o = wxTire(s.wxE.wheel(along, lat, s.wxO), kind, s.dMuW[i], Math.sqrt(s.u * s.u + s.v * s.v), s.dFz && s.dFz[i] > 0 ? s.dFz[i] / (s.wxW * (i < 2 ? s.wxFr : 1 - s.wxFr) / 2) : 1, s.wxQ);
    s.dMuW[i] *= o.m; s.dDrW[i] += o.d; s.dPk[i] = o.p; s.wPl[i] = o.h; s.wWat[i] = s.wxO.water; s.wSno[i] = s.wxO.snow; s.wIce[i] = s.wxO.ice; s.wMu[i] = o.m; s.wDr[i] = o.d; }
  function wxCar(s, t) {       /* once a step: bring this car's copy of the road to the race clock */
    if (!s.wxE) { Object.defineProperty(s, 'wxE', { value: wxFor(t).fork(), enumerable: false, writable: true, configurable: true }); }       // (not listed: a snapshot of a car leaves it out, because the road at any tick can always be worked out again)
    if (!s.dPk) { s.dPk = [1, 1, 1, 1]; s.wPl = [0, 0, 0, 0]; s.wWat = [0, 0, 0, 0]; s.wSno = [0, 0, 0, 0]; s.wIce = [0, 0, 0, 0]; s.wMu = [1, 1, 1, 1]; s.wDr = [0, 0, 0, 0]; s.wxO = {}; s.wxQ = {}; }
    s.wxE.to(s.raceTick); var D = s.dCfg || DCAR; s.wxW = D.mass * 9.81; s.wxFr = D.a2 / (D.a1 + D.a2); }
  /** the par driver's view of a weather day: the grip at each point of its line at about the time it gets there, and a speed cap where water stands */
  function wxLine(t, off, v) { var E = wxFor(t).fork(), n = t.N, m = new Array(n), cap = new Array(n), tm = 0, i, o = {}, q = {}; for (i = 0; i < n; i++) { E.to(Math.max(0, tm * 120)); E.wheel(t.S[i], off[i], o); wxTire(o, 0, 1, v[i], 1, q); m[i] = q.h > 0 ? q.m / (1 - 0.82 * q.h) : q.m; var dp = o.water; cap[i] = dp > 1.2 ? (26 + 20 / (1 + dp / 3)) - 5 : 1e9; tm += DS / Math.max(6, v[i] * Math.sqrt(Math.max(0.05, m[i]))); } return { m: m, cap: cap }; }
