/* WEATHER ENGINE (stage 1). One controller for the sky, the air and what lies on the road.
   It is a pure function of (course seed, biome, race tick): no clock, no Math.random, no camera, no graphics setting. Everyone who drives the same course meets the same
   shower at the same place at the same tick, a replay meets it again, and a server can work it out again from the seed alone, so there is nothing to send over a network.
   Only + - * /, sqrt, floor, min and max are used, so every browser and the server get the same bits.
   It lives inside the physics core, so the game and the server run the same text. Each car, ghost and the picture has its own copy of the road state (fork), all following the same plan.
   TIME IS COMPRESSED: a race lasts one to two minutes, so water, snow and ice build up and clear about ten times faster than outdoors. */
var TGKWX = (function () {
  var STEP = 60, SPS = 120, NC = 10, RL = 6, KEY = 40;       /* the road is worked out twice a second; 8 columns across the lane plus one on each shoulder; a row every 6 m; a restart point every 20 s */
  /* what each kind of weather is made of: cloud, water falling, snow falling, fog, dust in the air, wind factor, change of temperature, thunder */
  var KIND = {
    clear:     { cloud: 0.10, rain: 0,    snow: 0,    fog: 0,    dust: 0,    wind: 0.6, dT: 0,    th: 0 },
    cloudy:    { cloud: 0.90, rain: 0,    snow: 0,    fog: 0.05, dust: 0,    wind: 0.9, dT: -2,   th: 0 },
    drizzle:   { cloud: 0.92, rain: 0.12, snow: 0,    fog: 0.14, dust: 0,    wind: 0.7, dT: -2,   th: 0 },
    lightrain: { cloud: 0.95, rain: 0.30, snow: 0,    fog: 0.12, dust: 0,    wind: 0.9, dT: -3,   th: 0 },
    rain:      { cloud: 1.00, rain: 0.55, snow: 0,    fog: 0.18, dust: 0,    wind: 1.1, dT: -4,   th: 0 },
    heavyrain: { cloud: 1.00, rain: 0.85, snow: 0,    fog: 0.25, dust: 0,    wind: 1.3, dT: -5,   th: 0 },
    storm:     { cloud: 1.00, rain: 1.00, snow: 0,    fog: 0.34, dust: 0,    wind: 2.4, dT: -6,   th: 1 },
    mist:      { cloud: 0.70, rain: 0,    snow: 0,    fog: 0.45, dust: 0,    wind: 0.3, dT: -1,   th: 0 },
    fog:       { cloud: 0.80, rain: 0,    snow: 0,    fog: 1.00, dust: 0,    wind: 0.2, dT: -2,   th: 0 },
    flurries:  { cloud: 0.88, rain: 0,    snow: 0.14, fog: 0.08, dust: 0,    wind: 0.7, dT: -1,   th: 0 },
    snow:      { cloud: 0.95, rain: 0,    snow: 0.40, fog: 0.20, dust: 0,    wind: 0.8, dT: -2,   th: 0 },
    heavysnow: { cloud: 1.00, rain: 0,    snow: 0.80, fog: 0.50, dust: 0,    wind: 2.0, dT: -4,   th: 0 },
    blizzard:  { cloud: 1.00, rain: 0,    snow: 1.00, fog: 0.75, dust: 0,    wind: 3.0, dT: -7,   th: 0 },
    dusty:     { cloud: 0.15, rain: 0,    snow: 0,    fog: 0,    dust: 0.30, wind: 1.4, dT: 1,    th: 0 },
    blowdust:  { cloud: 0.30, rain: 0,    snow: 0,    fog: 0,    dust: 0.62, wind: 2.0, dT: 0,    th: 0 },
    duststorm: { cloud: 0.45, rain: 0,    snow: 0,    fog: 0,    dust: 1.00, wind: 3.0, dT: -1,   th: 0 }
  };
  /* EVERY BIOME HAS ITS OWN WEATHER, AND ONLY ITS OWN. [degrees C at the start line, wind m/s, how fast the ground dries, can it snow here] and its weather patterns:
     how likely the pattern is, then what follows what during the race. Which pattern a course gets, when it changes, how hard it rains or snows, the temperature and the wind all come from the course's own seed. */
  var BIO = {
    forest:      { T: 13, wind: 4, dry: 0.8, cold: 0, p: ['4 clear', '3 cloudy', '2 mist>clear', '2 fog>mist', '2 cloudy>drizzle>lightrain', '2 lightrain>rain', '2 rain>heavyrain>rain', '2 heavyrain>lightrain>clear', '2 clear>cloudy>rain', '1 cloudy>heavyrain>storm'] },
    touge:       { T: 11, wind: 5, dry: 0.8, cold: 0, p: ['4 clear', '2 cloudy', '3 fog>mist', '2 mist>drizzle>lightrain', '2 lightrain>rain', '2 fog>clear', '2 rain>heavyrain', '1 heavyrain>mist', '1 cloudy>storm>rain'] },
    gorge:       { T: 12, wind: 5, dry: 0.8, cold: 0, p: ['4 clear', '2 cloudy', '3 mist>clear', '2 fog>mist', '2 drizzle>rain', '2 rain>heavyrain>lightrain', '2 clear>cloudy>heavyrain', '1 heavyrain>storm>rain'] },
    mountain:    { T: 4,  wind: 7, dry: 0.8, cold: 1, p: ['4 clear', '3 cloudy', '2 fog>clear', '2 cloudy>lightrain>rain', '1 rain>heavyrain', '2 cloudy>flurries>snow', '2 flurries>clear', '2 snow>flurries>clear', '1 snow>heavysnow>snow'] },
    peak:        { T: 3,  wind: 8, dry: 0.8, cold: 1, p: ['4 clear', '2 cloudy', '2 fog>clear', '1 lightrain>mist', '2 clear>flurries>snow', '3 snow>heavysnow', '2 heavysnow>snow>clear', '1 snow>heavysnow>blizzard'] },
    alps:        { T: -4, wind: 6, dry: 0.5, cold: 1, p: ['3 clear', '2 cloudy', '2 flurries', '3 clear>flurries>snow', '3 snow>heavysnow', '2 heavysnow>snow>clear', '2 snow>heavysnow>blizzard', '1 blizzard>heavysnow>snow', '1 fog>flurries'] },
    countryside: { T: 15, wind: 4, dry: 1.0, cold: 0, p: ['5 clear', '3 cloudy', '2 mist>clear', '1 fog>mist>clear', '2 cloudy>drizzle', '2 lightrain>rain>lightrain', '2 clear>cloudy>heavyrain', '2 rain>clear', '1 cloudy>storm>rain'] },
    circuit:     { T: 18, wind: 4, dry: 1.1, cold: 0, p: ['5 clear', '3 cloudy', '2 cloudy>lightrain>rain', '2 clear>rain>heavyrain', '2 heavyrain>lightrain>clear', '2 drizzle>cloudy', '1 heavyrain>storm>rain'] },
    industrial:  { T: 14, wind: 5, dry: 0.9, cold: 0, p: ['3 clear', '4 cloudy', '2 mist>cloudy', '3 drizzle>lightrain', '2 lightrain>rain', '2 rain>heavyrain>rain', '1 cloudy>storm'] },
    beach:       { T: 26, wind: 6, dry: 1.3, cold: 0, p: ['6 clear', '1 cloudy', '1 mist>clear', '2 clear>rain>clear', '2 clear>heavyrain>clear', '2 cloudy>heavyrain>storm', '2 storm>heavyrain>clear'] },
    desert:      { T: 34, wind: 6, dry: 2.0, cold: 0, p: ['4 clear', '3 dusty', '3 clear>dusty>blowdust', '2 blowdust>dusty>clear', '3 dusty>duststorm', '2 clear>dusty>duststorm', '2 duststorm>blowdust>dusty', '1 clear>storm>clear'] },
    canyon:      { T: 30, wind: 6, dry: 1.8, cold: 0, p: ['4 clear', '3 dusty', '3 dusty>blowdust', '2 blowdust>clear', '2 dusty>blowdust>duststorm', '2 duststorm>dusty>clear', '1 cloudy>storm>clear', '1 clear>heavyrain>clear'] }
  };
  var F = ['cloud', 'rain', 'snow', 'fog', 'dust', 'wind', 'dT', 'th'];
  function cl(x, a, b) { return x < a ? a : x > b ? b : x; }
  function ss(a, b, x) { var t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function pick(L, r) { var s = 0, i, q; for (i = 0; i < L.length; i++) s += +L[i].split(' ')[0]; r *= s; for (i = 0; i < L.length; i++) { q = L[i].split(' '); r -= +q[0]; if (r < 0) return q[1].split('>'); } return L[L.length - 1].split(' ')[1].split('>'); }

  /** the day's weather for a course: a list of { t: seconds into the race, over: seconds the change takes, kind, amt: how hard }. The first entry is what it is like at the start. roll: staff only, another throw of the dice */
  function plan(C, track, biome, roll) {
    var r = C.mulberry32(C.hashSeed('TGK-WX-' + track.seedStr + (roll || ''))), B = BIO[biome] || BIO.forest, L = pick(B.p, r()), out = [], t = 6 + r() * 14, i, k, K;
    for (i = 0; i < L.length; i++) { k = L[i]; K = KIND[k]; var o = i ? { t: t, over: 10 + r() * 12, kind: k } : { t: -120, over: 1, kind: k }, a = 0.84 + 0.30 * r(); if (K.rain > 0 || K.snow > 0) o.amt = Math.min(1, (K.rain + K.snow) * a); if (i) t += 20 + r() * 22; out.push(o); }
    return out;
  }

  /** opts: { biome, plan, temp, wind (m/s), dir (0..1 turns) }. Everything but track may be left out. */
  function create(C, track, opts) {
    opts = opts || {}; var biome = opts.biome || track.biome || 'forest', B = BIO[biome] || BIO.forest, r = C.mulberry32(C.hashSeed('TGK-WXG-' + track.seedStr + (opts.roll || ''))), gen = !opts.plan, P = opts.plan || plan(C, track, biome, opts.roll), N = track.N, half = track.width / 2,
      T0 = opts.temp !== undefined ? opts.temp : B.T + (r() - 0.5) * 6, W0 = opts.wind !== undefined ? opts.wind : B.wind * (0.7 + 0.6 * r()), a = opts.dir !== undefined ? opts.dir : r(), q = Math.floor(a * 4) % 4, f = a * 4 - Math.floor(a * 4), l,
      wx = [1 - f, -f, f - 1, f][q], wz = [f, 1 - f, -f, f - 1][q]; l = Math.sqrt(wx * wx + wz * wz); wx /= l; wz /= l;
    if (gen && opts.temp === undefined) { var fz = 0, rnn = 0; P.forEach(function (x) { if (KIND[x.kind].snow > 0) fz = 1; if (KIND[x.kind].rain > 0) rnn = 1; }); if (fz) T0 = Math.min(T0, -1) - 3 * r(); else if (rnn && T0 < 6) T0 = 6 + 3 * r(); }       /* a snowy pattern comes on a freezing day, rain on a mild one */
    var S0 = track.S[0], nR = Math.ceil((track.S[N - 1] - S0) / RL) + 1, M = nR * NC, i, j, c, k, y0 = track.Y[track.startIdx || 0];
    var RX = new Float64Array(nR), RZ = new Float64Array(nR), RY = new Float64Array(nR), DIP = new Float64Array(M), RUN = new Float64Array(M), SF = new Float64Array(M), IX = new Int32Array(nR), LATE = new Float64Array(nR), AMP = new Float64Array(nR), CS = new Float64Array(M);
    for (i = 0, j = 0; i < nR; i++) { while (j < N - 1 && track.S[j] < S0 + i * RL) j++; IX[i] = j; RX[i] = track.X[j]; RZ[i] = track.Z[j]; RY[i] = track.Y[j]; }
    /* where water can stand: sags in the road, the low side of a banked or crowned road, and hollows worn into the surface. Where it runs off: slopes. */
    var nz = [], nW = 97; for (i = 0; i < nW * NC; i++) nz.push(r());
    var hol = function (row, col) { var g = row / 2.5, g0 = Math.floor(g), u = g - g0; u = u * u * (3 - 2 * u); return nz[(g0 % nW) * NC + col] * (1 - u) + nz[((g0 + 1) % nW) * NC + col] * u; };
    for (i = 0; i < nR; i++) { var im = Math.max(0, i - 3), ip = Math.min(nR - 1, i + 3), sag = cl((RY[im] + RY[ip] - 2 * RY[i]) * 1.6, 0, 1), sl = Math.abs(RY[ip] - RY[im]) / ((ip - im) * RL), lo = 1e9, hi = -1e9, H = [];
      for (c = 0; c < NC; c++) { var la = c === 0 ? -half - 1.5 : c === NC - 1 ? half + 1.5 : ((c - 0.5) / 8 * 2 - 1) * half, h = track.rd2 && C.rdDHAt ? C.rdDHAt(track, IX[i], 0, cl(la, -half, half)) : -0.02 * Math.abs(la); H.push(h); if (h < lo) lo = h; if (h > hi) hi = h; }
      for (c = 0; c < NC; c++) { k = i * NC + c; var low = hi - lo > 0.002 ? 1 - (H[c] - lo) / (hi - lo) : 0.3, hw = ss(0.60, 0.92, hol(i, c) * 0.7 + 0.3 * hol(i + 40, Math.min(NC - 1, c + 1)));
        SF[k] = c === 0 || c === NC - 1 ? 2 : [0, 1.45, 1.10, 0.62, 1.00, 1.00, 0.62, 1.10, 1.45][c] * (0.55 + 0.90 * hol(i + 17, c));
        DIP[k] = cl(0.62 * hw * (0.45 + 0.55 * low) + 0.5 * sag * (0.3 + 0.7 * low) + 0.10 * low, 0, 1) * (1 - 0.75 * ss(0.03, 0.10, sl)); RUN[k] = (0.05 + 1.6 * sl + (hi - lo) / track.width * 1.2) * (1 - 0.92 * DIP[k]); } }
    /* a front crosses the country with the wind, so each stretch of road meets the change at its own moment, and no two stretches get quite the same amount */
    var mx = 1e9; for (i = 0; i < nR; i++) { LATE[i] = (RX[i] * wx + RZ[i] * wz) / 32; if (LATE[i] < mx) mx = LATE[i]; } for (i = 0; i < nR; i++) { LATE[i] = Math.min(45, LATE[i] - mx); var g3 = i * RL / 160, g4 = Math.floor(g3); AMP[i] = 0.78 + 0.34 * (nz[(g4 * 3) % nz.length] * (1 - ss(0, 1, g3 - g4)) + nz[(g4 * 3 + 3) % nz.length] * ss(0, 1, g3 - g4)); }
    /* roofs: nothing falls on a tunnel or a cave road */
    var ROOF = new Uint8Array(nR), rf = opts.roofs || (track.tunnels || []).map(function (g) { var ti = g.idx !== undefined ? g.idx : track.tunnelIdx, h = g.hp || 11; return [ti - h, ti + h]; }); rf.forEach(function (w) { for (i = 0; i < nR; i++) if (IX[i] >= w[0] && IX[i] <= w[1]) ROOF[i] = 1; });

    var keys = []; function fork() {
    var WAT = new Float64Array(M), SNO = new Float64Array(M), ICE = new Float64Array(M), DUS = new Float64Array(M), at = -1, tmp = {}, tex = new Uint8Array(M * 4), texRev = 0;
    /** the air over row i at t seconds: every value blended between the kinds in the plan. Cold air turns rain to snow, warm air turns snow to rain. */
    function air(i, t, o) {
      var n, e, K0 = KIND[P[0].kind] || KIND.clear, v, a0 = P[0].amt; for (v = 0; v < 8; v++) o[F[v]] = a0 !== undefined && (v === 1 || v === 2) && K0[F[v]] > 0 ? a0 : K0[F[v]];
      for (n = 1; n < P.length; n++) { e = ss(P[n].t, P[n].t + (P[n].over || 12), t - LATE[i] * (P[n].lag === undefined ? 1 : P[n].lag)); if (e <= 0) break; var K = KIND[P[n].kind] || KIND.clear, am = P[n].amt; for (v = 0; v < 8; v++) { var kv = K[F[v]]; if (am !== undefined && (v === 1 || v === 2)) kv = kv > 0 ? am : 0; o[F[v]] += (kv - o[F[v]]) * e; } }
      o.temp = T0 + o.dT - (RY[i] - y0) * 0.03;       /* colder up the hill (four times the real rate: our hills stand in for bigger ones) */
      var fall = (o.rain + o.snow) * AMP[i], s = gen && !B.cold ? 0 : 1 - ss(-0.5, 2.0, o.temp); o.fall = fall; o.snow = fall * s; o.rain = fall - o.snow; o.windMs = W0 * o.wind; o.wx = wx; o.wz = wz; o.roof = ROOF[i]; return o; }
    function step(n) {       /* one half-second of water, snow, ice and dust on every square of the road */
      var t = n * STEP / SPS, dt = STEP / SPS, i, c, k;
      for (i = 0; i < nR; i++) { var A = air(i, t, tmp), T = A.temp, rn = A.roof ? 0 : A.rain, sn = A.roof ? 0 : A.snow, ev = 0.010 * B.dry * cl(0.35 + T / 25, 0.05, 2) * (0.6 + A.windMs / 10) * (1 - 0.75 * A.cloud) * (1 - cl(rn * 4, 0, 1)) + 0.004 * B.dry * (1 - cl(rn * 4, 0, 1)), fr = T < 0 ? cl(-T / 8, 0, 1) * 0.10 : 0, me = T > 0 ? cl(T / 10, 0, 1.5) : 0;
        for (c = 0; c < NC; c++) { k = i * NC + c; var w = WAT[k], s = SNO[k], ic = ICE[k], sh = c === 0 || c === NC - 1;
          w += rn * 0.16 * (0.55 + 2.0 * DIP[k]) * dt;                                          /* rain: hollows also collect what runs in from round them */
          if (sn > 0) s += (0.24 * sn * sn + 0.012 * sn) * dt * SF[k] * (n < 0 && !sh ? 0.2 : 1) * (T > 0.5 ? 0.4 : 1);       /* snow, mm of loose snow. A race starts on a road that is only dusted; it then fills in, slowly in light snow and fast in a blizzard. The wheel lanes stay clear longest, the edges drift in first, and the ground beside the road is white from the start */
          var m = Math.min(s, me * 0.35 * dt * (1 + rn * 3)); s -= m; w += m * 0.25;             /* thaw */
          m = Math.min(ic, me * 0.08 * dt); ic -= m; w += m * 2;
          var z = Math.min(w, fr * dt * (0.3 + w)); w -= z; ic = Math.min(1, ic + z * 0.9);     /* freezing: standing water becomes ice */
          var cap = 0.42 + 26 * DIP[k] * DIP[k] + (sh ? 3 : 0), over = w - cap; if (over > 0) w -= Math.min(over, over * (0.35 + 3 * RUN[k]) * dt);       /* what the surface cannot hold runs off */
          if (w > 0.42 && !sh) w -= Math.min(w - 0.42, (w - 0.42) * 0.22 * RUN[k] * dt);
          w -= Math.min(w, ev * (sh ? 0.5 : 1) * (0.35 + 0.65 * (1 - DIP[k])) * dt * (1 + 0.25 * w));                                        /* and the air takes the rest */
          var d = DUS[k]; d += A.dust * 0.02 * dt * (1 - d) * (w < 0.05 ? 1 : 0); d -= Math.min(d, rn * 0.5 * dt); 
          WAT[k] = w; SNO[k] = Math.min(60, s); ICE[k] = ic; DUS[k] = d; } }
    }
    function save() { return [WAT.slice(), SNO.slice(), ICE.slice(), DUS.slice()]; }
    function load(K) { WAT.set(K[0]); SNO.set(K[1]); ICE.set(K[2]); DUS.set(K[3]); }
    var PRE = 120;       /* a minute of the starting weather has already fallen before the lights go out */
    function to(tick) { var n = Math.floor(Math.max(0, tick) / STEP), m; if (n === at) return at; if (at < 0) { if (keys[0]) load(keys[0]); else { for (m = -PRE; m < 0; m++) step(m); keys[0] = save(); } at = 0; }
      if (n < at) { m = Math.floor(n / KEY); while (!keys[m]) m--; load(keys[m]); at = m * KEY; }
      while (at < n) { step(at); at++; if (at % KEY === 0 && !keys[at / KEY]) keys[at / KEY] = save(); } texRev++; return at; }
    /** what lies at one point of the road: s metres along, lat metres from the middle (+ and - as in the physics). water and snow in mm, ice and dust 0..1. Read once per wheel, every step. */
    function wheel(s, lat, o) {
      var fr = cl((s - S0) / RL, 0, nR - 1), i = Math.min(nR - 2, Math.floor(fr)), u = fr - i, fc = cl((lat + half) / (2 * half) * 8 + 0.5, 0, NC - 1), c, v, k, a, b, d, e; if (lat >= half + 0.75) fc = NC - 1; else if (lat <= -half - 0.75) fc = 0;
      c = Math.min(NC - 2, Math.floor(fc)); v = fc - c; k = i * NC + c; a = (1 - v) * (1 - u); b = v * (1 - u); d = (1 - v) * u; e = v * u;
      o.water = WAT[k] * a + WAT[k + 1] * b + WAT[k + NC] * d + WAT[k + NC + 1] * e; o.snow = SNO[k] * a + SNO[k + 1] * b + SNO[k + NC] * d + SNO[k + NC + 1] * e;
      o.ice = ICE[k] * a + ICE[k + 1] * b + ICE[k + NC] * d + ICE[k + NC + 1] * e; o.dust = DUS[k] * a + DUS[k + 1] * b + DUS[k + NC] * d + DUS[k + NC + 1] * e; return o; }
    function road(s, lat, o) { o = wheel(s, lat, o || {}); o.off = Math.abs(lat) > half; o.kind = kind(o); return o; }
    function kind(o) { var w = o.water, sn = o.snow, soft = o.off && biome !== 'circuit';
      if (sn > 1.5) return w > 0.35 * sn * 0.25 + 0.4 ? 'slush' : sn > 14 ? 'snow' : 'compacted snow';
      if (o.ice > 0.12) return 'ice'; if (soft) return w > 1.2 ? 'mud' : w > 0.25 ? 'wet dirt' : o.dust > 0.3 ? 'dusty dirt' : 'dry dirt';
      return w > 8 ? 'deep water' : w > 2.5 ? 'puddle' : w > 0.22 ? 'wet asphalt' : w > 0.04 ? 'damp asphalt' : 'dry asphalt'; }
    function airAt(s, tick, o) { return air(cl(Math.round((s - S0) / RL), 0, nR - 1), tick / SPS, o || {}); }
    /** lightning: the seconds of each strike are fixed by the seed. 0..1 brightness at this tick. */
    function flash(s, tick, n) { var A = airAt(s, tick, {}), t = tick / SPS, b = 0, q; if (A.th < 0.5) return 0; q = Math.floor(t / 7); var at0 = q * 7 + nz[(q * 5 + 1) % nz.length] * 5, e = t - at0; if (e >= 0 && e < 0.5) b = (e < 0.09 || (e > 0.16 && e < 0.24)) ? 1 : 0.5 - e; return cl(b, 0, 1) * A.th; }
    /** the same squares as a picture for the graphics card: R water (0..1 mm), G standing water (0..12 mm), B snow (0..16 mm), A ice */
    function paint() { for (var k = 0; k < M; k++) { var w = WAT[k], o = k * 4; tex[o] = 255 * cl(w / 0.9, 0, 1); tex[o + 1] = 255 * cl((w - 0.9) / 11, 0, 1); tex[o + 2] = 255 * cl(SNO[k] / 16, 0, 1); tex[o + 3] = 255 * cl(ICE[k], 0, 1); } return tex; }
    function sum(i0, i1) { var o = { water: 0, snow: 0, ice: 0, maxWater: 0, wet: 0, puddle: 0, n: 0, side: 0, m: 0 }, i, c, k; for (i = Math.max(0, i0 === undefined ? 0 : i0); i < Math.min(nR, i1 === undefined ? nR : i1); i++, o.side += (SNO[(i - 1) * NC] + SNO[i * NC - 1]) / 2, o.m++) for (c = 1; c < NC - 1; c++) { k = i * NC + c; o.water += WAT[k]; o.snow += SNO[k]; o.ice += ICE[k]; o.maxWater = Math.max(o.maxWater, WAT[k]); if (WAT[k] > 0.22) o.wet++; if (WAT[k] > 2.5) o.puddle++; o.n++; } ['water', 'snow', 'ice', 'wet', 'puddle'].forEach(function (f) { o[f] /= Math.max(1, o.n); }); return o; }
    /** staff controls: change the weather from this tick on. What has already happened stays, so a restart plays the same thing again. */
    function force(tick, v) { var t = Math.max(0, tick) / SPS, q; to(tick); keys.length = Math.min(keys.length, Math.floor(at / KEY) + 1); if (v.temp !== undefined) T0 = v.temp; if (v.wind !== undefined) W0 = v.wind; if (v.plan) { P.length = 0; v.plan.forEach(function (x) { P.push(x); }); } if (v.kind) { for (q = P.length - 1; q > 0; q--) if (P[q].t >= t) P.pop(); P.push({ t: t, over: v.over || 12, kind: v.kind, amt: v.amt, lag: v.lag }); } api.temp0 = T0; api.wind0 = W0; return P; }
    function sig() { var h = 2166136261, B2 = new Uint8Array(WAT.buffer), D2 = new Uint8Array(SNO.buffer), E2 = new Uint8Array(ICE.buffer), i; [B2, D2, E2].forEach(function (Q) { for (i = 0; i < Q.length; i++) { h ^= Q[i]; h = Math.imul(h, 16777619); } }); return (h >>> 0).toString(16); }
    var api = { to: to, force: force, road: road, air: airAt, flash: flash, paint: paint, sum: sum, sig: sig, plan: P, biome: biome, temp0: T0, wind0: W0, dir: [wx, wz], rows: nR, cols: NC, rowLen: RL, s0: S0, half: half, tick: function () { return at * STEP; }, rev: function () { return texRev; }, late: LATE, dip: DIP, wheel: wheel, fork: fork }; return api; }
    return fork();
  }
  return { create: create, plan: plan, KIND: KIND, BIO: BIO, version: 'wx.3' };
})();
