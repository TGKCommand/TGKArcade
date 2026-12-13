var TGKCore = (function () {
  'use strict';


  /* ---------------- deterministic math ----------------
     JavaScript lets every engine compute DM.sin / cos / atan2 / pow / exp / hypot with its own last-digit rounding, so a phone's Safari and the
     verifying server could drift apart over a 50 s run (and a crash can then resolve differently). Everything the simulation and the track
     generator need is rebuilt here from + - * / and sqrt only, which IEEE-754 pins to the exact same bits in every engine (JS forbids fused
     multiply-add). Accuracy is about 1e-16: far better than a game needs; the point is that it is IDENTICAL everywhere. */
  var DM = (function () {
    var PI = Math.PI, HALF_PI = PI / 2, TWO_OVER_PI = 2 / PI;
    var PA = Math.round(HALF_PI * 1048576) / 1048576, PB = HALF_PI - PA, PT = 6.123233995736766e-17;      // pi/2 = PA + PB + PT (PA, PB short enough that k*PA, k*PB are exact)
    var LN2_HI = 6.93147180369123816490e-01, LN2_LO = 1.90821492927058770002e-10, LOG2E = 1.4426950408889634;
    var SIN_C = [], COS_C = [], i, f = 1;
    for (i = 1; i <= 23; i++) { f *= i; if (i % 2 === 1) SIN_C[(i - 1) / 2] = ((i - 1) / 2 % 2 === 0 ? 1 : -1) / f; else COS_C[i / 2] = (i / 2 % 2 === 0 ? 1 : -1) / f; }
    COS_C[0] = 1;
    function sinK(r) { var r2 = r * r, p = SIN_C[11]; for (var n = 10; n >= 0; n--) p = p * r2 + SIN_C[n]; return r * p; }
    function cosK(r) { var r2 = r * r, p = COS_C[11]; for (var n = 10; n >= 0; n--) p = p * r2 + COS_C[n]; return p; }
    function reduce(x) {                                         // x = k*(pi/2) + r with |r| <= ~pi/4
      if (x > 1e5 || x < -1e5) x = x - 6.283185307179586 * Math.floor(x / 6.283185307179586);
      var k = Math.round(x * TWO_OVER_PI), r = x - k * PA; r = r - k * PB; r = r - k * PT;
      return { k: k, r: r };
    }
    function sin(x) { var q = reduce(x), n = ((q.k % 4) + 4) % 4; return n === 0 ? sinK(q.r) : n === 1 ? cosK(q.r) : n === 2 ? -sinK(q.r) : -cosK(q.r); }
    function cos(x) { var q = reduce(x), n = ((q.k % 4) + 4) % 4; return n === 0 ? cosK(q.r) : n === 1 ? -sinK(q.r) : n === 2 ? -cosK(q.r) : sinK(q.r); }
    var ATAN_C = []; for (i = 0; i <= 14; i++) ATAN_C[i] = (i % 2 === 0 ? 1 : -1) / (2 * i + 1);
    function atanK(t) { var t2 = t * t, p = ATAN_C[14]; for (var n = 13; n >= 0; n--) p = p * t2 + ATAN_C[n]; return t * p; }
    function atan(x) {
      var neg = x < 0, a = neg ? -x : x, inv = a > 1; if (inv) a = 1 / a;
      a = a / (1 + Math.sqrt(1 + a * a)); a = a / (1 + Math.sqrt(1 + a * a));       // atan(x) = 4 * atan(x / (1 + sqrt(1+x^2)) applied twice)
      var r = 4 * atanK(a); if (inv) r = HALF_PI - r;
      return neg ? -r : r;
    }
    function atan2(y, x) {
      if (x === 0 && y === 0) return 0;
      var ax = x < 0 ? -x : x, ay = y < 0 ? -y : y, a;
      if (ax >= ay) { a = atan(ay / ax); if (x < 0) a = PI - a; } else { a = HALF_PI - atan(ax / ay); if (x < 0) a = PI - a; }
      return y < 0 ? -a : a;
    }
    function pow2(k) { var p = 1, b = k >= 0 ? 2 : 0.5, n = k >= 0 ? k : -k; while (n > 0) { if (n & 1) p *= b; b *= b; n = n >> 1; } return p; }
    var EXP_C = []; f = 1; EXP_C[0] = 1; for (i = 1; i <= 18; i++) { f *= i; EXP_C[i] = 1 / f; }
    function exp(x) {
      if (x < -700) return 0; if (x > 700) return Infinity;
      var k = Math.round(x * LOG2E), r = (x - k * LN2_HI) - k * LN2_LO, p = EXP_C[18];
      for (var n = 17; n >= 0; n--) p = p * r + EXP_C[n];
      return p * pow2(k);
    }
    function log(x) {
      if (!(x > 0)) return x === 0 ? -Infinity : NaN;
      var e = 0, m = x; while (m >= 2) { m *= 0.5; e++; } while (m < 1) { m *= 2; e--; }
      if (m > 1.4142135623730951) { m *= 0.5; e++; }
      var z = (m - 1) / (m + 1), z2 = z * z, p = 1 / 23; for (var n = 10; n >= 0; n--) p = p * z2 + 1 / (2 * n + 1);
      return (e * LN2_HI) + ((e * LN2_LO) + 2 * z * p);
    }
    function pow(x, y) {                                          // x >= 0 only (all the sim ever needs)
      if (y === 0) return 1; if (x === 0) return 0; if (y === 1) return x; if (y === 2) return x * x; if (y === 0.5) return Math.sqrt(x); if (y === 1.5) return x * Math.sqrt(x);
      return exp(y * log(x));
    }
    function hypot(a, b) { return Math.sqrt(a * a + b * b); }
    return { sin: sin, cos: cos, atan: atan, atan2: atan2, exp: exp, log: log, pow: pow, hypot: hypot };
  })();

  /* ---------------- seeded PRNG ---------------- */
  function hashSeed(str) {            // xmur3-style string hash -> uint32
    var h = 1779033703 ^ str.length;
    for (var i = 0; i < str.length; i++) {
      h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
      h = (h << 13) | (h >>> 19);
    }
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return (h ^ (h >>> 16)) >>> 0;
  }
  function mulberry32(a) {
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function smoothstep(a, b, x) { var t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
  function clamp(x, a, b) { return x < a ? a : (x > b ? b : x); }

  /* ---------------- ONE vehicle configuration (identical for every player) ---------------- */
  var DT = 1 / 120;
  var CAR = Object.freeze({
    wheelbase: 2.91, a1: 1.34, a2: 1.57,   // CG to front / rear axle
    frontShare: 0.54,                      // static front weight share
    cgHeight: 0.55,
    kz: 2.4,                               // yaw inertia / mass
    vMax: 67, engine: 9.6, tractionLaunch: 8.6,
    brake: 21, reverseAcc: 4.5, vReverse: 11,
    grip: 18.5,                            // peak lateral acceleration (m/s^2)
    rollRes: 0.5, engineBrake: 1.3, drag: 0.0006,
    steerMax: 0.52, steerMin: 0.03, steerSpeed: 11,
    handbrakeRear: 0.26, handbrakeDecel: 3.0,
    halfWidth: 0.95, length: 4.94
  });
  var CAR_A = Object.freeze(Object.assign({}, CAR, { vMax: 84, engine: 9.0, tractionLaunch: 8.6, brake: 24, drag: 0.00035 })), TOPV = 73.5;

  /* ---------------- track generation ---------------- */
  var THEMES = { from: '2026-12-05' };     // from this race day on some days wear a THEME on top of their biome: mountain days can be a touge pass or the snowy Alps, countryside days a race circuit, desert days a beach road. The theme changes the road (width, corner mix, hills) and the look; everything else follows the base biome.
  function themeOf(key, biome) { var u = mulberry32(hashSeed('TGK-THEME-' + key))(); return biome === 'mountain' ? (u < 0.4 ? 'touge' : u < 0.8 ? 'alps' : '') : biome === 'countryside' ? (u < 0.5 ? 'circuit' : '') : biome === 'desert' ? (u < 0.5 ? 'beach' : '') : ''; }
  /* EVEN_LOOKS: from this race day on the day's look comes from a SHUFFLED BAG of all ten looks (every look once, in a date-seeded order, before any look repeats), so Beach, Alps, Touge and Circuit come up as often as Foundry. A pure function of the date, so the game and the server agree. Earlier days are untouched. */
  var EVEN_LOOKS = { from: '2026-12-08' };
  var LOOKS10 = [['forest', ''], ['desert', ''], ['desert', 'beach'], ['mountain', ''], ['mountain', 'touge'], ['mountain', 'alps'], ['canyon', ''], ['countryside', ''], ['countryside', 'circuit'], ['industrial', '']];
  function lookBag(cyc) {
    var a = LOOKS10.slice(), r = mulberry32(hashSeed('TGK-BAG-' + cyc)), i, j, t, k, n = a.length;
    for (i = n - 1; i > 0; i--) { j = Math.floor(r() * (i + 1)); t = a[i]; a[i] = a[j]; a[j] = t; }
    for (i = 1; i < n; i++) if (a[i][0] === a[i - 1][0]) { for (k = i + 1; k < n; k++) if (a[k][0] !== a[i - 1][0] && (k === n - 1 || a[i][0] !== a[k + 1][0])) { t = a[i]; a[i] = a[k]; a[k] = t; break; } }      // never the same biome two days running (where the bag allows)
    return a;
  }
  /* a RE-ROLLED course (a hand 'new track': the admin's legacy salts are 4 characters, a mode's salt is its tag plus 6 characters, and a re-rolled one starts with 'z', which the server never uses for a normal day's salt) wears a DIFFERENT look from the day's own, picked from the other nine by its salt */
  function lookOfDay(date, salt) {
    var bb = lookOfDayBase(date); if (!salt || (salt.length === 7 && salt.charAt(1) !== 'z')) return bb;
    var pool = LOOKS10.filter(function (l) { return l[0] !== bb[0] || l[1] !== bb[1]; }); return pool[hashSeed('TGK-REROLL-' + date + '~' + salt) % pool.length];
  }
  function lookOfDayBase(date) {
    var n = civDays(date) - civDays(EVEN_LOOKS.from), cyc = Math.floor(n / LOOKS10.length), pos = n - cyc * LOOKS10.length, b = lookBag(cyc), prev, j, t;
    if (cyc > 0) { prev = lookBag(cyc - 1)[LOOKS10.length - 1]; if (b[0][0] === prev[0]) { for (j = 1; j < LOOKS10.length - 1; j++) if (b[j][0] !== prev[0] && (j === 1 || b[0][0] !== b[j - 1][0]) && b[0][0] !== b[j + 1][0] && (j === 1 || b[j][0] !== b[1][0])) { t = b[0]; b[0] = b[j]; b[j] = t; break; } } }
    return b[pos];
  }
  var BIOMES = ['forest', 'desert', 'mountain', 'canyon', 'countryside', 'industrial'];
  var BIOME_ELEV = { forest: 1.0, desert: 0.55, mountain: 1.9, canyon: 1.3, countryside: 0.8, industrial: 0.25 };
  var DS = 3; // metres between track samples

  /** the biome of a candidate is its very first random draw, so it can be known without building the road */
  function biomeOfSeed(seedStr) { return BIOMES[Math.floor(mulberry32(hashSeed(seedStr))() * BIOMES.length)]; }
  function candidate(seedStr) {
    var rng = mulberry32(hashSeed(seedStr));
    var biome = BIOMES[Math.floor(rng() * BIOMES.length)];
    var dkm0 = /^TGK-DAILY-(\d{4}-\d{2}-\d{2})(?:~([^#]*))?/.exec(String(seedStr)), evenLook = (dkm0 && dkm0[1] >= EVEN_LOOKS.from) ? lookOfDay(dkm0[1], dkm0[2] || '') : null; if (evenLook) biome = evenLook[0];
    var dkm = /^TGK-DAILY-(\d{4}-\d{2}-\d{2})(~[^#]*)?/.exec(String(seedStr)), dkDate = dkm ? dkm[1] : '', dkKey = dkm ? dkm[1] + (dkm[2] || '') : '', tier = (dkDate && dkDate >= DIFF.from) ? tierOf(dkKey) : 0;
    var TW = [1, 0.88, 0.78][tier], TL = [1, 1.25, 1.5][tier], CUM = [[0.24, 0.68, 0.86, 0.93], [0.17, 0.58, 0.81, 0.92], [0.10, 0.46, 0.74, 0.90]][tier], RB = [38, 32, 28][tier], RS = [150, 125, 105][tier], H2 = !!(dkDate && dkDate >= HARD2.from && tier > 0); if (H2) { TW = [1, 0.82, 0.75][tier]; CUM = [[0.24, 0.68, 0.86, 0.93], [0.10, 0.50, 0.76, 0.90], [0.06, 0.42, 0.70, 0.88]][tier]; RB = [38, 27, 24][tier]; RS = [150, 95, 85][tier]; }       // tier 0 is the original rules; 1 hard; 2 expert
    var DRF = String(seedStr).indexOf('TGK-DRIFT-') === 0; if (DRF) { TW = 1.3; TL = 0.8; }       /* (DRIFTLEAD) from 2026-12-08 the drift course opens with a straight, so the car can pick up speed and set up the first entry */ var drLead = 0; if (DRF) { var drm = /^TGK-DRIFT-(\d{4}-\d{2}-\d{2})/.exec(String(seedStr)); if (drm && drm[1] >= DRIFTLEAD.from) drLead = DRIFTLEAD.lead; } var drLeadDone = false;       // the drift course: wide, short, corner after corner
    var theme = evenLook ? evenLook[1] : ((dkDate && dkDate >= THEMES.from) ? themeOf(dkKey, biome) : '');
    if (theme === 'touge') { TW *= 0.88; CUM = [0.05, 0.38, 0.56, 0.84]; RB = Math.min(RB, 23); RS = Math.min(RS, 80); } else if (theme === 'circuit') { TW *= 1.22; CUM = [0.14, 0.60, 0.78, 0.86]; }       // touge: narrow and hairpin after hairpin; circuit: wide, flowing, proper straights
    var width = (13 + rng() * 5) * TW; if (theme === 'touge') width = Math.max(width, 9.6);
    var targetLen = (1200 + rng() * 600) * TL;
    var runout = 120;
    var X = [0], Z = [0], K = [0], head = 0;
    var x = 0, z = 0;
    var grid = {}, CELL = 40;
    function key(cx, cz) { return cx + ',' + cz; }
    function gridAdd(i) {
      var k = key(Math.floor(X[i] / CELL), Math.floor(Z[i] / CELL));
      (grid[k] || (grid[k] = [])).push(i);
    }
    function gridRemove(i) {
      var k = key(Math.floor(X[i] / CELL), Math.floor(Z[i] / CELL));
      var a = grid[k]; if (a) a.pop();
    }
    var minSep = width * 1.9 + 10;           // centreline separation for non-adjacent road
    var minSepIdx = Math.ceil(160 / DS);     // "adjacent" = within 160 m of arc length
    function overlaps(i) {
      var cx = Math.floor(X[i] / CELL), cz = Math.floor(Z[i] / CELL);
      for (var a = -2; a <= 2; a++) for (var b = -2; b <= 2; b++) {
        var cell = grid[key(cx + a, cz + b)]; if (!cell) continue;
        for (var q = 0; q < cell.length; q++) {
          var j = cell[q];
          if (i - j < minSepIdx) continue;
          var dx = X[i] - X[j], dz = Z[i] - Z[j];
          if (dx * dx + dz * dz < minSep * minSep) return true;
        }
      }
      return false;
    }
    gridAdd(0);
    var lastDir = rng() < 0.5 ? -1 : 1;
    var total = 0, guard = 0, fails = 0;
    var segLog = [];

    function makeSeg() {
      var r = rng(), type, len, kmax, dir;
      if (DRF) {       /* drift park: no straights at all. Big round corners that swing the other way each time, with quick flicks and longer sweepers between them, so one slide can be carried from the start line to the finish */
        dir = rng() < 0.86 ? -lastDir : lastDir; var Rd, thd;
        if (r < 0.66) { type = 'corner'; Rd = 25 + rng() * 17; thd = (145 + rng() * 80) * Math.PI / 180; }
        else if (r < 0.84) { type = 'corner'; Rd = 30 + rng() * 16; thd = (40 + rng() * 40) * Math.PI / 180; }
        else { type = 'sweeper'; Rd = 55 + rng() * 40; thd = (70 + rng() * 60) * Math.PI / 180; }
        return { type: type, len: thd * Rd / 0.75, kmax: dir / Rd, dir: dir };
      }
      dir = rng() < 0.6 ? -lastDir : lastDir;
      if (r < CUM[0]) { type = 'straight'; len = H2 ? 60 + rng() * 170 : 70 + rng() * 260; kmax = 0; }
      else if (r < CUM[1]) { type = 'corner'; var R = RB + rng() * RS, th = (25 + rng() * 85) * Math.PI / 180; len = th * R / 0.75; kmax = dir / R; }
      else if (r < CUM[2]) { type = 'chicane'; var R2 = 45 + rng() * 45, th2 = (18 + rng() * 14) * Math.PI / 180; len = th2 * R2 / 0.75; kmax = dir / R2; }
      else if (r < CUM[3]) { type = 'hairpin'; var R3 = 26 + rng() * 10, th3 = (140 + rng() * 40) * Math.PI / 180; len = th3 * R3 / 0.75; kmax = dir / R3; }
      else { type = 'sweeper'; var R4 = 140 + rng() * 160, th4 = (30 + rng() * 40) * Math.PI / 180; len = th4 * R4 / 0.75; kmax = dir / R4; }
      return { type: type, len: len, kmax: kmax, dir: dir };
    }

    var needLen = targetLen + runout;
    while (total < needLen && guard++ < 400) {
      var seg = (drLead > 0 && !drLeadDone) ? (drLeadDone = true, { type: 'straight', len: drLead, kmax: 0, dir: lastDir }) : makeSeg();
      var segs = seg.type === 'chicane' ? [seg, { type: 'chicane', len: seg.len, kmax: -seg.kmax, dir: -seg.dir }] : [seg];
      var startN = X.length, startHead = head, sx = x, sz = z, ok = true;
      for (var si = 0; si < segs.length && ok; si++) {
        var sg = segs[si], n = Math.max(2, Math.round(sg.len / DS));
        for (var s = 0; s < n; s++) {
          var t = (s + 0.5) / n, ramp = 0.25;
          var prof = t < ramp ? t / ramp : (t > 1 - ramp ? (1 - t) / ramp : 1);
          prof = prof * prof * (3 - 2 * prof);
          var k = sg.kmax * prof;
          head += k * DS;
          x += DM.sin(head) * DS; z += DM.cos(head) * DS;
          X.push(x); Z.push(z); K.push(k);
          gridAdd(X.length - 1);
          if (overlaps(X.length - 1)) { ok = false; break; }
        }
      }
      if (!ok) {                       // rewind this segment, deterministic RNG moves on
        while (X.length > startN) { gridRemove(X.length - 1); X.pop(); Z.pop(); K.pop(); }
        head = startHead; x = sx; z = sz; fails++;
        if (fails > 60) return null;
        continue;
      }
      total = (X.length - 1) * DS;
      lastDir = seg.dir > 0 ? 1 : -1;
      segLog.push(seg.type);
    }
    if (total < needLen) return null;

    var N = X.length;
    // headings from consecutive points
    var TX = new Array(N), TZ = new Array(N), S = new Array(N);
    for (var i = 0; i < N; i++) {
      var i0 = Math.max(0, i - 1), i1 = Math.min(N - 1, i + 1);
      var dx = X[i1] - X[i0], dz = Z[i1] - Z[i0], l = DM.hypot(dx, dz);
      TX[i] = dx / l; TZ[i] = dz / l; S[i] = i * DS;
    }
    // elevation
    var em = BIOME_ELEV[biome];
    var A1 = rng() * 8 * em, W1 = 600 + rng() * 600, P1 = rng() * 6.283;
    var A2 = rng() * 4 * em, W2 = 250 + rng() * 250, P2 = rng() * 6.283;
    var A3 = rng() * 0.9 * em, W3 = 120 + rng() * 90, P3 = rng() * 6.283;
    var Y = new Array(N), maxSlope = 0;
    function elev(s) {
      var ramp = smoothstep(0, 120, s);
      return ramp * (A1 * DM.sin(s / W1 * 6.283 + P1) + A2 * DM.sin(s / W2 * 6.283 + P2) + A3 * DM.sin(s / W3 * 6.283 + P3));
    }
    for (var j = 0; j < N; j++) Y[j] = elev(S[j]);
    for (var m = 1; m < N; m++) maxSlope = Math.max(maxSlope, Math.abs(Y[m] - Y[m - 1]) / DS);
    if (maxSlope > 0.13) { var f = 0.12 / maxSlope; for (var q2 = 0; q2 < N; q2++) Y[q2] *= f; maxSlope = 0.12; }
    var hillStyle = 0, hm = /^TGK-DAILY-(\d{4}-\d{2}-\d{2})(~[^#]*)?/.exec(String(seedStr)), hd = hm ? hm[1] : '', hkey = hm ? hm[1] + (hm[2] || '') : '';       // hkey: the date plus a hand re-roll salt, if any, so a re-rolled day can get a different hill style too
    if (/^\d{4}-\d{2}-\d{2}$/.test(hd) && hd >= HILLS.from) {
      var hr = mulberry32(hashSeed('TGK-HILLS-' + hkey)); hr(); hillStyle = hillStyleOf(hkey); if (theme === 'touge' || theme === 'alps') hillStyle = Math.max(hillStyle, 2); else if (theme === 'circuit' || theme === 'beach') hillStyle = Math.min(hillStyle, 1); hillStyle = Math.min(hillStyle, hillLimit);
      var hat = /#(\d+)$/.exec(String(seedStr)); if (hillStyle >= 2 && hat && +hat[1] >= (hd >= HARD2.from ? 170 : 70)) hillStyle = 1;       // a hilly day that cannot find its hidden shortcut after 70 attempts settles for rolling hills
      if (hillStyle > 0) {
        var hh, lo = 1e9, hi = -1e9, hcap, hs;
        if (hillStyle === 3) {                                                     // one big hill: a long smooth climb (or descent) of 100-150 ft, the finish well above (or below) the start
          var Hh = 30 + hr() * 15, dir = hr() < 0.5 ? -1 : 1, Ll = 1.5 * Hh / 0.08, tot = S[N - 1], s0 = tot * (0.10 + hr() * 0.30), Pr = hr() * 6.283;
          if (s0 + Ll > tot - 100) s0 = Math.max(150, tot - Ll - 100);
          for (hh = 0; hh < N; hh++) { hs = S[hh]; Y[hh] = dir * Hh * smoothstep(s0, s0 + Ll, hs) + smoothstep(0, 120, hs) * 0.9 * DM.sin(hs / 300 * 6.283 + Pr); }
          hcap = 0.10;
        } else {                                                                   // rolling (15-40 ft, gentle) or hilly (60-110 ft, up to 11%): two long waves, scaled to the day's height
          var R = hillStyle === 1 ? (hd >= HARD2.from ? 9 + hr() * 8 : 4.5 + hr() * 7.5) : 20 + hr() * 14, W1 = hillStyle === 1 ? 480 + hr() * 320 : 950 + hr() * 350, W2 = hillStyle === 1 ? 220 + hr() * 160 : 420 + hr() * 160, P1 = hr() * 6.283, P2 = hr() * 6.283;
          for (hh = 0; hh < N; hh++) { hs = S[hh]; Y[hh] = smoothstep(0, 150, hs) * (DM.sin(hs / W1 * 6.283 + P1) + 0.38 * DM.sin(hs / W2 * 6.283 + P2)); lo = Math.min(lo, Y[hh]); hi = Math.max(hi, Y[hh]); }
          var sc1 = R / Math.max(1e-6, hi - lo); for (hh = 0; hh < N; hh++) Y[hh] *= sc1;
          hcap = hillStyle === 1 ? (hd >= HARD2.from ? 0.08 : 0.06) : 0.11;
        }
        maxSlope = 0; for (hh = 1; hh < N; hh++) maxSlope = Math.max(maxSlope, Math.abs(Y[hh] - Y[hh - 1]) / DS);
        if (maxSlope > hcap) { var sc2 = hcap / maxSlope; for (hh = 0; hh < N; hh++) Y[hh] *= sc2; maxSlope = hcap; }
      }
    }

    // checkpoints + finish
    var finishIdx = N - 1 - Math.round(runout / DS);
    var nCk = Math.max(3, Math.round((finishIdx * DS) / 300));
    var checkpoints = [];
    for (var c = 1; c <= nCk; c++) checkpoints.push(Math.round(finishIdx * c / (nCk + 1)));
    checkpoints.push(finishIdx);            // last gate is the finish line
    var names = { touge: 'Cedar Touge', alps: 'Alpine Pass', circuit: 'Grand Prix Circuit', beach: 'Coast Road', forest: 'Pine Ridge', desert: 'Dry Wash', mountain: 'Summit Pass', canyon: 'Red Canyon', countryside: 'Hedgerow Road', industrial: 'Foundry District' };
    return {
      seedStr: seedStr, biome: biome, theme: theme, look: theme || biome, name: names[theme || biome], width: width, N: N, ds: DS,
      X: X, Z: Z, Y: Y, TX: TX, TZ: TZ, S: S, K: K,
      length: S[finishIdx], totalLength: S[N - 1], finishIdx: finishIdx,
      checkpoints: checkpoints, maxSlope: maxSlope, hills: hillStyle, tier: tier, segments: segLog,
      startIdx: 5, rngState: rng()
    };
  }

  function validate(t) {
    var errs = [], N = t.N, minR = 1e9;
    for (var i = 1; i < N; i++) {
      var d = DM.hypot(t.X[i] - t.X[i - 1], t.Z[i] - t.Z[i - 1]);
      if (Math.abs(d - DS) > 0.01) { errs.push('gap@' + i); break; }
    }
    for (var j = 1; j < N; j++) { var k = Math.abs(t.K[j]); if (k > 1e-6) minR = Math.min(minR, 1 / k); }
    if (minR < Math.max(24, t.width * 1.3)) errs.push('radius ' + minR.toFixed(1));
    if (t.maxSlope > 0.13) errs.push('slope');
    for (var c = 1; c < t.checkpoints.length; c++) if (t.checkpoints[c] <= t.checkpoints[c - 1]) errs.push('ckpt order');
    if (t.checkpoints[t.checkpoints.length - 1] !== t.finishIdx) errs.push('finish');
    // independent overlap re-check (brute force on a stride)
    var sep = t.width * 1.9 + 10, idxGap = Math.ceil(160 / DS);
    outer: for (var a = 0; a < N; a += 2) for (var b = a + idxGap; b < N; b += 2) {
      var dx = t.X[a] - t.X[b], dz = t.Z[a] - t.Z[b];
      if (dx * dx + dz * dz < (sep - 2) * (sep - 2)) { errs.push('overlap ' + a + '/' + b); break outer; }
    }
    return { ok: errs.length === 0, errors: errs, minRadius: minR };
  }

  /** hint.attempt: the sub-seed that won on an earlier build of this date (server-published in Phase 3, cached in the browser until then) */
  var hillLimit = 3;                       // the gentlest style a day may fall back to while the generator looks for a shortcut (see generateTrack)
  var HARD2 = { from: '2026-12-04' };      // from this race day on the courses step up again: narrower, fewer and shorter straights, more and tighter corners, chicanes and hairpins, and far more hills (flat 5%, rolling 30%, hilly 40%, big hill 25%). Earlier days are exactly as before.
  function hillStyleOf(day) { var u = mulberry32(hashSeed('TGK-HILLS-' + day))(); if (String(day).slice(0, 10) >= HARD2.from) return u < 0.05 ? 0 : u < 0.35 ? 1 : u < 0.75 ? 2 : 3; return u < 0.25 ? 0 : u < 0.65 ? 1 : u < 0.90 ? 2 : 3; }       // the day's own hill style: 0 flat, 1 rolling, 2 hilly, 3 big hill (a pure function of the date)
  var DIFF = { from: '2026-11-28' };       // from this race day on there is no easy course: every day is HARD (60%) or EXPERT (40%), chosen from the date. Harder = longer, narrower, more chicanes and hairpins. Earlier days are exactly as before.
  var GENV = 'd4';                          // generator version: part of the phone's cached course-number key, so any change to course generation can never pair a stale cached number with the new code
  function tierOf(key) { return mulberry32(hashSeed('TGK-TIER-' + key))() < 0.6 ? 1 : 2; }       // 1 hard, 2 expert
  var SHORT = { from: '2026-11-29' };      // from this race day on the day's shortcuts follow a PLAN: no biome twice in a row, never the same kind of shortcut two days running, a different place on the lap, a payoff class (small / medium / big), new kinds, and two shortcuts on Expert days
  var KINDS = ['trail', 'jump', 'gap', 'hairpin', 'ford'], KIND_W = [0.24, 0.22, 0.18, 0.18, 0.18];       // dirt trail | rock jump | trail between two rocks | trail across a hairpin | trail through a shallow ford. (A long rock jump was tried: flights past about 170 m land too hard for this physics, 3 of 4 designs failed with damage)
  function civDays(s) { var y = +s.substr(0, 4), m = +s.substr(5, 2), d = +s.substr(8, 2); y -= m <= 2 ? 1 : 0; var era = Math.floor(y / 400), yoe = y - era * 400, doy = Math.floor((153 * (m + (m > 2 ? -3 : 9)) + 2) / 5) + d - 1, doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy; return era * 146097 + doe - 719468; }
  function civStr(z) { z += 719468; var era = Math.floor(z / 146097), doe = z - era * 146097, yoe = Math.floor((doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365), y = yoe + era * 400, doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100)), mp = Math.floor((5 * doy + 2) / 153), d = doy - Math.floor((153 * mp + 2) / 5) + 1, m = mp + (mp < 10 ? 3 : -9); y += m <= 2 ? 1 : 0; return y + '-' + ('0' + m).slice(-2) + '-' + ('0' + d).slice(-2); }
  function pickExcl(n, ex, r) { var k = Math.floor(r * (ex >= 0 ? n - 1 : n)); if (ex >= 0 && k >= ex) k++; return k; }
  function pickKind(ex, r) { var tot = 0, i; for (i = 0; i < KIND_W.length; i++) if (i !== ex) tot += KIND_W[i]; var acc = 0, x = r * tot; for (i = 0; i < KIND_W.length; i++) { if (i === ex) continue; acc += KIND_W[i]; if (x < acc) return i; } return ex === KIND_W.length - 1 ? KIND_W.length - 2 : KIND_W.length - 1; }
  /** the plan for a race day: a pure function of the date, chained from SHORT.from so that "not the same as yesterday" never needs yesterday's course to be built. key = the date plus a hand re-roll salt, if any */
  function dayPlanFor(date, key) {
    if (typeof date !== 'string' || date < SHORT.from) return null;
    var a = civDays(SHORT.from), b = civDays(date), st = { biome: -1, kind: -1, pos: 0.5 }, n;
    for (n = a; n <= b; n++) {
      var r = mulberry32(hashSeed('TGK-PLAN-' + (n === b ? (key || date) : civStr(n)))), r1 = r(), r2 = r(), r3 = r(), r4 = r(), r5 = r(), r6 = r();
      var ki = pickKind(st.kind, r2);
      st = { biome: pickExcl(BIOMES.length, st.biome, r1), kind: ki, cls: r3 < 0.4 ? 0 : (r3 < 0.8 ? 1 : 2), pos: (st.pos + 0.3 + 0.4 * r4) % 1, k2: pickKind(ki, r5), c2: r6 < 0.5 ? 0 : 1 };
    }
    return st;
  }
  var HILLS = { from: '2026-11-28' };      // from this race day on every day gets a hill style, chosen from the date: flat 25%, rolling 40%, hilly 25%, big hill 10%. The road shape is untouched; only the heights change. Earlier days are exactly as before.
  var GEN_FROM = '2026-11-27';             // from this race day on: every course hides at least one shortcut, dirt trails can carry a pop-jump creek, trail candidates are searched properly. Earlier days are generated exactly as before.
  var REROLL = { '2026-11-28': 'a' };      // race day -> salt: a day whose course was re-rolled by hand. 28 Nov: the hills started that day, so it was re-rolled to a hilly course (the salt also feeds the day's hill style)
  /** a hilly day that cannot hide a shortcut (a dirt trail needs a gentle enough hillside) falls back to the next gentler style, so every day still hides one. Deterministic: the game and the server always agree. */
  function generateTrack(raceDate, hint) {
    if (hint && hint.drift) return generateDrift(raceDate, hint.dsalt);
    var prev = hillLimit, t, guard = 0; hillLimit = 3;
    try {
      t = generateTrackAt(raceDate, hint);
      while (t && t.hills > 0 && !(t.shortcutCount > 0) && guard++ < 3) { hillLimit = t.hills - 1; t = generateTrackAt(raceDate, hint && hint.salt ? { salt: hint.salt } : null); }
    } finally { hillLimit = prev; }
    return t;
  }
  function generateTrackAt(raceDate, hint) {
    var salt = (hint && typeof hint.salt === 'string' && /^[a-z0-9]{1,8}$/.test(hint.salt)) ? hint.salt : (REROLL[raceDate] || '');       // (an admin 'new track for today' sets a salt for that one day)
    var base = 'TGK-DAILY-' + raceDate + (salt ? '~' + salt : ''), lastValid = null, newgen = typeof raceDate === 'string' && raceDate >= GEN_FROM, maxA = newgen ? ((typeof raceDate === 'string' && raceDate >= HILLS.from) ? 260 : 130) : 80;       // hilly days screen shortcut candidates by height, so they get a bigger search budget
    var plan = dayPlanFor(raceDate, raceDate + (salt ? '~' + salt : ''));       // null before SHORT.from
    function met(tr, att) { if (!tr.items) return tr.shortcutCount > 0; var d = itemsDone(tr), need = 0; if (tr.anyOf) return d >= 1; tr.items.forEach(function (it) { if (!it.skip) need++; }); return d >= need || (att >= 45 && d >= 1); }       // every planned shortcut was built (or, after a long search, at least one)
    if (hint && hint.attempt > 0 && hint.attempt < maxA) {
      var h = candidate(base + '#' + hint.attempt);
      if (h && validate(h).ok) {
        h.attempt = hint.attempt; h.raceDate = raceDate; h.validation = validate(h); prepTrack(h); attachPlan(h, plan, hint.attempt);
        var hc = findShortcutCandidates(h); buildFeatures(h, hc); if (met(h, hint.attempt)) return h;
      }
    }
    var wantBiome = (raceDate >= EVEN_LOOKS.from) ? lookOfDay(raceDate, salt)[0] : plan ? BIOMES[plan.biome] : BIOMES[hashSeed(base + ':biome') % BIOMES.length];        // the day's biome is decided first, so every biome (mountains and their cliffs included) comes up in turn
    for (var attempt = 0; attempt < maxA; attempt++) {
      var seedStr = attempt === 0 ? base : base + '#' + attempt;
      if ((plan ? attempt < maxA - 12 : attempt < 30) && biomeOfSeed(seedStr) !== wantBiome) continue;       // skip the wrong biome before doing any work
      var t = candidate(seedStr);
      if (!t) continue;
      var v = validate(t);
      if (!v.ok) continue;
      t.attempt = attempt; t.raceDate = raceDate; t.validation = v;
      prepTrack(t); attachPlan(t, plan, attempt);
      var cands = findShortcutCandidates(t);
      t.water = []; t.ramps = []; var cuts0 = planCuts(t, mulberry32(hashSeed(t.seedStr + ':cutpre')), newgen);
      if (t.items) { var hf = t.items.map(function (it) { return it.jump ? cands.some(function (cd) { return cd.itemIdx === it.idx; }) : cuts0.some(function (cd) { return cd.itemIdx === it.idx; }); }); t.items.forEach(function (it, n) { if (!hf[n] && n > 0 && !t.anyOf) it.skip = true; }); if (!(t.anyOf ? hf.some(Boolean) : hf[0]) && attempt < 100) continue; }       // the plan needs somewhere to hide its primary shortcut (the second is a bonus)       // the day plan needs somewhere to hide every planned shortcut
      else if (!cands.length && !cuts0.length && attempt < (newgen ? 100 : 60)) continue;      // nothing to hide a shortcut in: do not build this one
      buildFeatures(t, cands);
      var cliffy = t.biome === 'mountain' || t.biome === 'canyon';
      if (newgen) { if (met(t, attempt) || attempt >= maxA - 5) return t; lastValid = t; continue; }       // new rule: keep searching until the course really hides a shortcut
      if (t.shortcutCount > 0 || attempt >= 60 || (cliffy && attempt >= 45)) return t;            // nearly every day hides a shortcut (a rock jump or a dirt trail); cliff days settle for their cliffs after a long search
      lastValid = t;
    }
    if (lastValid) return lastValid;
    throw new Error('track generation failed for ' + raceDate);
  }

  function prepTrack(t) {
    // spatial hash for fast nearest queries (used by terrain + sim fallback)
    var CELL = 60, g = {};
    for (var i = 0; i < t.N; i++) {
      var k = (Math.floor(t.X[i] / CELL) + 4096) * 8192 + (Math.floor(t.Z[i] / CELL) + 4096);      // numeric key: same cells, much faster than building a string for every lookup
      (g[k] || (g[k] = [])).push(i);
    }
    t.hash = g; t.hashCell = CELL;
    var x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (var j = 0; j < t.N; j++) { x0 = Math.min(x0, t.X[j]); x1 = Math.max(x1, t.X[j]); z0 = Math.min(z0, t.Z[j]); z1 = Math.max(z1, t.Z[j]); }
    t.bbox = { x0: x0, x1: x1, z0: z0, z1: z1 };
  }
  /** plain track (tests, synthetic roads): hash + bbox + terrain, no rocks / ponds / ramps */
  function finalizeTrack(t) { prepTrack(t); if (!t.water) t.water = []; if (!t.ramps) t.ramps = []; buildTerrain(t); }

  /* ---------------- terrain (deterministic, shared by physics and renderer) ---------------- */
  var BIOME_RELIEF = { forest: 9, desert: 6, mountain: 34, canyon: 22, countryside: 6, industrial: 1.5 };
  var TCELL = 12, TMARGIN = 170;
  var _pt = {};
  function buildTerrain(t) {
    var rng = mulberry32(hashSeed(t.seedStr + ':terrain'));
    var p1 = rng() * 6.2832, p2 = rng() * 6.2832, p3 = rng() * 6.2832;
    var rel = BIOME_RELIEF[t.biome] || 1.5, half = t.width / 2, bb = t.bbox;
    var x0 = bb.x0 - TMARGIN, z0 = bb.z0 - TMARGIN;
    var nx = Math.ceil((bb.x1 - bb.x0 + 2 * TMARGIN) / TCELL) + 1, nz = Math.ceil((bb.z1 - bb.z0 + 2 * TMARGIN) / TCELL) + 1;
    var H = new Float32Array(nx * nz), tmp = {}, cliffs = t.cliffs || [];
    // hill days: the land beside the road rises and falls WITH the road (a smoothed regional road height), so a road climbing 40 m does not run along a 40 m embankment
    var SY = null, SGC = 40, sgx = 0, sgz = 0;
    if (t.hills > 0) {
      sgx = Math.ceil((bb.x1 - bb.x0 + 2 * TMARGIN) / SGC) + 3; sgz = Math.ceil((bb.z1 - bb.z0 + 2 * TMARGIN) / SGC) + 3; var snum = new Float32Array(sgx * sgz), sden = new Float32Array(sgx * sgz), SR = 300, sc, sa, sb, sdx, sdz, sw, sr2;
      for (var si = 0; si < t.N; si += 3) {
        var scx = (t.X[si] - x0) / SGC, scz = (t.Z[si] - z0) / SGC, srad = Math.ceil(SR / SGC);
        for (sa = Math.max(0, Math.floor(scx) - srad); sa <= Math.min(sgx - 1, Math.floor(scx) + srad); sa++) for (sb = Math.max(0, Math.floor(scz) - srad); sb <= Math.min(sgz - 1, Math.floor(scz) + srad); sb++) {
          sdx = sa * SGC - (t.X[si] - x0); sdz = sb * SGC - (t.Z[si] - z0); sr2 = (sdx * sdx + sdz * sdz) / (SR * SR); if (sr2 >= 1) continue; sw = (1 - sr2) * (1 - sr2); snum[sb * sgx + sa] += sw * t.Y[si]; sden[sb * sgx + sa] += sw;
        }
      }
      for (sc = 0; sc < snum.length; sc++) snum[sc] = sden[sc] > 1e-6 ? snum[sc] / sden[sc] : 0;
      SY = function (x, z) { var fx = (x - x0) / SGC, fz = (z - z0) / SGC, ix = Math.max(0, Math.min(sgx - 2, Math.floor(fx))), iz = Math.max(0, Math.min(sgz - 2, Math.floor(fz))), tx = clamp(fx - ix, 0, 1), tz = clamp(fz - iz, 0, 1); return (snum[iz * sgx + ix] * (1 - tx) + snum[iz * sgx + ix + 1] * tx) * (1 - tz) + (snum[(iz + 1) * sgx + ix] * (1 - tx) + snum[(iz + 1) * sgx + ix + 1] * tx) * tz; };
    }
    for (var j = 0; j < nz; j++) for (var i = 0; i < nx; i++) {
      var x = x0 + i * TCELL, z = z0 + j * TCELL;
      var sf = surface(t, x, z, undefined, tmp), d = DM.hypot(x - t.X[sf.idx], z - t.Z[sf.idx]);
      var n = DM.sin(x * 0.0042 + p1) * DM.cos(z * 0.0036 + p2) + 0.5 * DM.sin(x * 0.011 + z * 0.009 + p3) + 0.25 * DM.sin(x * 0.027 - z * 0.023 + p1);
      var far = SY ? n * rel * 0.55 + (rel > 15 ? rel * 0.25 : 0) + 0.9 * SY(x, z) : n * rel * 0.55 + (rel > 15 ? rel * 0.25 + sf.y * 0.4 : 0);
      var w = SY ? smoothstep(half + 4, half + 4 + Math.min(240, Math.max(66, 4 * Math.abs(sf.y - far))), d) : smoothstep(half + 4, half + 70, d);       // hill days: the bigger the height gap between road and land, the wider the slope between them (never steeper than about 1 in 4)
      var road = sf.y - 0.12 * (1 - smoothstep(half, half + 3, d));
      var hh = road * (1 - w) + far * w;
      for (var ck = 0; ck < cliffs.length; ck++) {
        var cl = cliffs[ck]; if (sf.idx < cl.i0 - 6 || sf.idx > cl.i1 + 6 || sf.lat * cl.side <= 0) continue;
        var cu = Math.abs(sf.lat) - half, ce = smoothstep(cl.i0, cl.i0 + 14, sf.idx) * (1 - smoothstep(cl.i1 - 14, cl.i1, sf.idx)); if (ce <= 0) continue;
        hh = Math.min(hh, sf.y - 0.12 - cl.depth * smoothstep(cl.shoulder, cl.shoulder + cl.face, cu) * ce);
      }
      H[j * nx + i] = hh;
    }
    t.terrain = { x0: x0, z0: z0, cell: TCELL, nx: nx, nz: nz, H: H };
    var ramps = t.ramps || [], ponds = t.water || [], cuts = t.cuts || [], k;
    // ramp platforms: level the ground around each launch rock so the approach is smooth
    for (k = 0; k < ramps.length; k++) ramps[k].baseY = terrainH(t, ramps[k].x, ramps[k].z);
    // water level of each pond = the lowest point of its shore, so the bank always stays dry
    for (k = 0; k < ponds.length; k++) {
      var p = ponds[k], m = 1e9;
      for (var a = 0; a < 12; a++) {
        var ang = a * 0.5236, lx = DM.cos(ang) * p.rx * 1.12, lz = DM.sin(ang) * p.rz * 1.12;
        m = Math.min(m, terrainH(t, p.x + lx * p.c - lz * p.s, p.z + lx * p.s + lz * p.c));
      }
      p.yw = m - 0.05;
    }
    for (j = 0; j < nz; j++) for (i = 0; i < nx; i++) {
      var xx = x0 + i * TCELL, zz = z0 + j * TCELL, h = H[j * nx + i], q;
      for (k = 0; k < ramps.length; k++) {
        var r = ramps[k], dx = xx - r.x, dz = zz - r.z; if (dx * dx + dz * dz > 900) continue;
        var fx = DM.sin(r.yaw), fz = DM.cos(r.yaw), u = dx * fx + dz * fz, ww = Math.abs(dx * fz - dz * fx);
        var wu = smoothstep(-16, -6, u) * (1 - smoothstep(r.len + 3, r.len + 12, u)), wl = 1 - smoothstep(r.wid / 2 + 2, r.wid / 2 + 8, ww);
        if (t.plan) { var rs0 = surface(t, xx, zz, undefined, tmp), rd0 = DM.hypot(xx - t.X[rs0.idx], zz - t.Z[rs0.idx]); wu *= smoothstep(half, half + 2.5, rd0); }       // planned days: the platform never reaches the ground under the road (on a hill the rock's base can be a metre above the road 15 m away, and even the faint tail of the platform lifted the terrain through the tarmac)
        h = h * (1 - wu * wl) + r.baseY * wu * wl;
      }
      for (k = 0; k < cuts.length; k++) {
        var cu = cuts[k], pq = polyNear(cu, xx, zz, _pt); if (pq.d > cu.w / 2 + 22) continue;
        // a band at least one terrain cell wide is level, so the visible surface and the physical ground agree on the trail
        var wc = 1 - smoothstep(cu.w / 2 + 8, cu.w / 2 + 21, pq.d), ht = cu.ya + (cu.yb - cu.ya) * (pq.s / cu.len) - 0.15;
        var rs = surface(t, xx, zz, undefined, tmp), rd = DM.hypot(xx - t.X[rs.idx], zz - t.Z[rs.idx]);      // (this is the second pass over the grid: the road distance has to be worked out here)
        wc *= smoothstep(half + 14, half + 30, rd);                     // only reshape ground well clear of ANY road: near a road the natural, road-following terrain stays, so it always sits just under the tarmac
        h = h * (1 - wc) + ht * wc;
      }
      for (k = 0; k < ponds.length; k++) {
        var pp = ponds[k], ex = xx - pp.x, ez = zz - pp.z; if (ex * ex + ez * ez > pp.R2) continue;
        var pu = ex * pp.c + ez * pp.s, pw = -ex * pp.s + ez * pp.c, rho = Math.sqrt((pu / pp.rx) * (pu / pp.rx) + (pw / pp.rz) * (pw / pp.rz));
        if (rho > 1.4) continue;
        if (rho <= 1) h = Math.min(h, pp.yw - pp.depth * (1 - rho * rho));
        else { var sh = Math.min(h, pp.yw); h = sh + (h - sh) * smoothstep(1, 1.4, rho); }
      }
      H[j * nx + i] = h;
    }
  }
  function terrainH0(t, x, z) {
    var T = t.terrain, fx = (x - T.x0) / T.cell, fz = (z - T.z0) / T.cell;
    var i = Math.max(0, Math.min(T.nx - 2, Math.floor(fx))), j = Math.max(0, Math.min(T.nz - 2, Math.floor(fz)));
    var tx = clamp(fx - i, 0, 1), tz = clamp(fz - j, 0, 1), H = T.H, nx = T.nx;
    var a = H[j * nx + i], b = H[j * nx + i + 1], c = H[(j + 1) * nx + i], d = H[(j + 1) * nx + i + 1];
    return (a * (1 - tx) + b * tx) * (1 - tz) + (c * (1 - tx) + d * tx) * tz;
  }

  /* ===== TERRAIN2 STAFF PILOT (staff preview only, behind ?terrain2; never in the live game or the server) =====
     An analytic road-corridor profile laid on top of the existing 12 m terrain, one course only (Cedar Touge, 12 Dec 2026).
     Uphill side: shoulder, V-shaped drainage ditch, cut-in bank (max ~32 deg), bench that rounds into the existing hillside.
     Downhill side: gravel shoulder, fill embankment down to a natural toe line that runs back into the existing slope.
     Everything is computed from the generated course (deterministic for its seed) AFTER the course is built, so the road,
     its width and height, checkpoints, shortcuts and boundaries are exactly those of the normal course. */
  var T2 = { S: 0.62, UE: 26, FL: 6, GS: 0.055 };
  /* BIOME PROFILES (staff all-in build): data that drives the Terrain2 corridor and the RD2 crown/bank per course. Selection = terrain biome base, then the environmental look on top
     (track.biome and track.look/theme are separate). The Touge look is the exact reference values (the original pilot), so the Touge course is unchanged. */
  var BP_REF = { S: 0.62, UE: 26, FL: 6, GS: 0.055, D0: 0.45, hbK: 0.72, hbMax: 3.4, WI: 2.1, Df: 0.32, crown: -0.02, bmin: 0.03, bmax: 0.08, r0: 260, r1: 180 };
  var BP_BIOME = { mountain: { S: 0.66, UE: 28, D0: 0.48, hbK: 0.78, hbMax: 3.6, bmin: 0.035, bmax: 0.085 }, canyon: { S: 0.80, UE: 28, D0: 0.34, hbK: 0.9, hbMax: 4.0, WI: 1.8, bmax: 0.07 },
    forest: { S: 0.55, UE: 22, D0: 0.55, hbK: 0.7, WI: 2.3, Df: 0.38, bmax: 0.06 }, countryside: { S: 0.40, UE: 22, D0: 0.60, hbK: 0.5, hbMax: 2.2, WI: 2.8, Df: 0.45, GS: 0.04, crown: -0.025, bmin: 0.02, bmax: 0.05 },
    desert: { S: 0.34, UE: 24, D0: 0.30, hbK: 0.45, hbMax: 1.8, WI: 3.2, Df: 0.22, GS: 0.03, crown: -0.015, bmin: 0.02, bmax: 0.04 }, industrial: { S: 0.50, UE: 18, D0: 0.42, hbK: 0.5, hbMax: 2.0, WI: 1.9, Df: 0.30, bmin: 0.01, bmax: 0.03 } };
  var BP_LOOK = { touge: { S: 0.62, UE: 26, D0: 0.45, hbK: 0.72, hbMax: 3.4, WI: 2.1, Df: 0.32, crown: -0.02, bmin: 0.03, bmax: 0.08 }, alps: { S: 0.72, UE: 30, D0: 0.5, hbK: 0.8, hbMax: 3.8 },
    beach: { S: 0.28, D0: 0.20, WI: 3.4, Df: 0.18, crown: -0.015, bmin: 0.015, bmax: 0.03 }, circuit: { S: 0.45, UE: 20, D0: 0.28, WI: 2.6, Df: 0.20, bmin: 0.04, bmax: 0.09, r0: 320, r1: 200 } };
  function t2Profile(t) { var o = {}, k, b = BP_BIOME[t.biome] || {}, l = BP_LOOK[t.theme] || {}; for (k in BP_REF) o[k] = BP_REF[k]; for (k in b) o[k] = b[k]; for (k in l) o[k] = l[k]; o.name = (t.biome || '?') + (t.theme ? '+' + t.theme : ''); if (typeof window !== 'undefined' && window.__bpForce && BP_LOOK[window.__bpForce]) { for (k in BP_REF) o[k] = BP_REF[k]; for (k in BP_LOOK[window.__bpForce]) o[k] = BP_LOOK[window.__bpForce][k]; o.name = 'forced:' + window.__bpForce; } if (t.__bpForce) { o = {}; for (k in BP_REF) o[k] = BP_REF[k]; for (k in BP_LOOK.touge) o[k] = BP_LOOK.touge[k]; o.name = 'touge-ref (forced)'; } if (typeof process !== 'undefined' && process.env.PROF_OVR) { var ov = JSON.parse(process.env.PROF_OVR)[t.biome]; if (ov) for (k in ov) o[k] = ov[k]; } return o; }
  function t2smax(a, b, k) { var h = clamp(0.5 + 0.5 * (a - b) / k, 0, 1); return b + (a - b) * h + k * h * (1 - h); }
  function t2smin(a, b, k) { return -t2smax(-a, -b, k); }
  function terrainH(t, x, z) { var h = terrainH0(t, x, z); return t.t2 ? h + t2D(t, surface(t, x, z, undefined, _t2s), h) : h; }
  var _t2s = {};
  /** the change in ground height at a point (sf: surface() of the point, e: the existing terrain height there) */
  function t2D(t, sf, e) {
    var P = t.t2, half = t.width / 2, u = Math.abs(sf.lat) - half; if (u <= 0.25 || u >= P.uMax) return 0;
    var A = P.side[sf.lat > 0 ? 0 : 1], i = sf.idx, j = sf.along >= 0 ? Math.min(t.N - 1, i + 1) : Math.max(0, i - 1), f = Math.min(1, Math.abs(sf.along) / DS);
    var en = A.en[i] + (A.en[j] - A.en[i]) * f; if (en <= 0.002) return 0;
    var ue = A.ue[i] + (A.ue[j] - A.ue[i]) * f; if (u >= ue) return 0;
    var g = function (a) { return a[i] + (a[j] - a[i]) * f; }, c = g(A.c), hb = g(A.hb), r = g(A.r), D = g(A.D), us = g(A.us), Y = sf.y + (t.rd2 ? rdDH(t, sf, sf.lat) : 0), S = P.pr.S;       // (RD2: the corridor starts from the road's own edge height)
    var rS = -0.08 - 0.035 * u, rSu = -0.08 - 0.035 * us;                                   // shoulder: a slight fall away from the tarmac
    // the ditch: an inner face falling gently over 2.1 m (about 12 degrees, so a car that stops in it can drive back out), an outer face climbing at the bank slope, a rounded bottom
    var WI = P.pr.WI, ub = us + WI, Li = rSu - (D + rSu) * (u - us) / WI, Lo = -D + S * (u - ub);
    var Ld = u < us ? rS : t2smax(Li, Lo, 0.28);
    // uphill (cut): the outer face carries on up to a rounded crest, then the ground keeps climbing gently back into the existing hillside (never below it)
    var uc = ub + (hb + D) / S + 0.6, Lb = hb + 0.18 * Math.sin(sf.s * 0.047 + P.ph) + (r - hb) * clamp((u - uc) / Math.max(2, ue - 2 - uc), 0, 1), cap = Math.max(Lb, e - Y), Tup = Y + (u < us ? rS : t2smin(Ld, cap, 0.9));
    // downhill (fill): a wider shoulder, then a recoverable 1:4 slope for its first ~1.1 m of fall, steepening to about 29 degrees, down to a toe line that runs back up into the existing slope; never above the existing ground
    var usd = Math.max(us + 0.6, 2.6), xe = u - usd, Le = u < usd ? rS : (-0.08 - 0.035 * usd) - 0.25 * xe - 0.3 * 0.8 * Math.log(1 + Math.exp((xe - 4.4) / 0.8)), Lt = r + P.pr.GS * (ue - u), Tdn = t2smin(e, Y + t2smax(Le, Lt, 0.5), 0.3);
    // in between: a shallow swale that runs back up to the existing ground
    var Df = P.pr.Df, Lfi = rSu - (Df + rSu) * (u - us) / WI, Lfo = -Df + 0.4 * (u - ub), Tf = t2smin(Y + (u < us ? rS : t2smax(Lfi, Lfo, 0.3)), e, 0.25);
    var wu = smoothstep(0.25, 0.75, c), wd = smoothstep(0.25, 0.75, -c), wf = Math.max(0, 1 - wu - wd);
    var T = wu * Tup + wd * Tdn + wf * Tf;
    var fade = (1 - smoothstep(ue - P.pr.FL, ue, u)) * smoothstep(0.25, 0.7, u);
    return (T - e) * fade * en;
  }
  function t2Ground(t, x, z, out) { var h = terrainH0(t, x, z); return t.t2 ? h + t2D(t, out, h) : h; }
  /** switch the profile on for a generated course (after it is built, so nothing about the course itself changes) */
  function t2Air(t) { if (!t) return false; t.air2 = true; air2Install(); return true; }
  function t2Enable(t) {
    if (!t || t.t2 || !t.terrain) return false; var PR = t2Profile(t);
    var N = t.N, half = t.width / 2, S = t.surf, tmp = {}, ph = (hashSeed(t.seedStr + ':t2') % 6283) / 1000, sides = [], sd, i, k;
    var blur = function (a, r) { var o = new Float64Array(N); for (var q = 0; q < N; q++) { var s = 0, w = 0; for (var m = Math.max(0, q - r); m <= Math.min(N - 1, q + r); m++) { var ww = r + 1 - Math.abs(m - q); s += a[m] * ww; w += ww; } o[q] = s / w; } return o; };
    var minf = function (a, r) { var o = new Float64Array(N); for (var q = 0; q < N; q++) { var m0 = 1e9; for (var m = Math.max(0, q - r); m <= Math.min(N - 1, q + r); m++) m0 = Math.min(m0, a[m]); o[q] = m0; } return o; };
    var stats = { maskCliff: 0, maskCut: 0, maskWater: 0, maskGravel: 0, maskClear: 0, maskRamp: 0 };
    for (sd = 0; sd < 2; sd++) {
      var sg = sd === 0 ? 1 : -1, en0 = new Float64Array(N), ue0 = new Float64Array(N), r0 = new Float64Array(N), us0 = new Float64Array(N);
      for (i = 0; i < N; i++) {
        var nx = t.TZ[i], nz = -t.TX[i], ok = 1, clear = PR.UE + 12;
        for (var u = 1; u <= PR.UE + 12; u += 1) { var x = t.X[i] + nx * sg * (half + u), z = t.Z[i] + nz * sg * (half + u), kn = nearest(t, x, z, i), kf = nearest(t, x, z);
          if (Math.abs(kn - i) > 6 || Math.abs(kf - i) > 6) { clear = u - 1; break; } }
        if (clear < PR.UE + 12) stats.maskClear += clear < 14 ? 1 : 0;
        var ue = Math.min(PR.UE, clear - 1);
        for (k = 0; k < (t.cliffs || []).length; k++) { var cl = t.cliffs[k]; if (cl.side * sg > 0 && i >= cl.i0 - 10 && i <= cl.i1 + 10) { ok = 0; stats.maskCliff++; } }
        if (S && ((sg > 0 ? S.roL : S.roR)[i])) { ok = 0; stats.maskGravel++; }
        for (u = 0; ok && u <= ue + 6; u += 2) { var x2 = t.X[i] + nx * sg * (half + u), z2 = t.Z[i] + nz * sg * (half + u);
          if (cutDist(t, x2, z2) < 11) { ok = 0; stats.maskCut++; }
          for (k = 0; ok && k < t.water.length; k++) { var w = t.water[k], wu2 = (x2 - w.x) * w.c + (z2 - w.z) * w.s, ww2 = -(x2 - w.x) * w.s + (z2 - w.z) * w.c; if ((wu2 / w.rx) * (wu2 / w.rx) + (ww2 / w.rz) * (ww2 / w.rz) < 2.6) { ok = 0; stats.maskWater++; } }
          for (k = 0; ok && k < t.ramps.length; k++) { var rp = t.ramps[k]; if (DM.hypot(x2 - rp.x, z2 - rp.z) < 40) { ok = 0; stats.maskRamp++; } } }
        if (ue < 14) ok = 0;
        en0[i] = ok; ue0[i] = Math.max(14, ue);
        var sr = 0; for (u = ue - 4; u <= ue; u += 2) { var x3 = t.X[i] + nx * sg * (half + u), z3 = t.Z[i] + nz * sg * (half + u); sr += terrainH0(t, x3, z3) - t.Y[i]; } r0[i] = sr / 3;
        var kw = S ? KERB[(sg > 0 ? S.kL : S.kR)[i]] : null; us0[i] = Math.max(1.0, kw ? kw.w + 0.35 : 0);
      }
      var en = blur(minf(en0, 7), 6), ueA = blur(minf(ue0, 8), 5), rA = blur(r0, 6), usA = blur(minf(us0.map(function (v) { return -v; }), 4).map(function (v) { return -v; }), 3);
      var cA = new Float64Array(N), hbA = new Float64Array(N), DA = new Float64Array(N);
      for (i = 0; i < N; i++) { cA[i] = clamp(rA[i] / 1.6, -1, 1); hbA[i] = clamp(PR.hbK * rA[i], 0.5, PR.hbMax); DA[i] = PR.D0 + 0.06 * DM.sin(t.S[i] * 0.021 + ph * 2 + sd) + 0.03 * DM.sin(t.S[i] * 0.083 + ph); }
      sides.push({ en: en, ue: ueA, r: rA, c: blur(cA, 3), hb: blur(hbA, 3), D: DA, us: usA });
    }
    t.t2 = { side: sides, uMax: PR.UE + 0.5, ph: ph, stats: stats, pr: PR };
    // trees and rocks stand on the new ground (same positions, same sizes)
    var P = t.props, moved = 0, dmax = 0; if (P) for (k = 0; k < P.x.length; k++) { var y0 = P.y[k], y1 = terrainH(t, P.x[k], P.z[k]); if (Math.abs(y1 - y0) > 1e-4) { P.y[k] = y1; moved++; dmax = Math.max(dmax, Math.abs(y1 - y0)); } }
    stats.propsMoved = moved; stats.propsMaxDy = +dmax.toFixed(2);
    var on = [0, 0]; for (sd = 0; sd < 2; sd++) for (i = 0; i < N; i++) if (sides[sd].en[i] > 0.5) on[sd]++; stats.coverage = [+(on[0] / N).toFixed(3), +(on[1] / N).toFixed(3)];
    return true;
  }

  /** (staff preview only) the race AI with a recovery step. On the tarmac, or whenever it is moving, it is exactly strongPilot.
      Off the road and stalled (or pointing well away from the road) it backs up, steering so the nose swings toward the road,
      for up to 2 s, then drives on with strongPilot. Not used by the game, the server or course generation. */
  function t2Pilot(s, t, st) {
    var b = strongPilot(s, t), half = t.width / 2, off = Math.abs(s.lat) - half;
    var j = Math.min(t.N - 1, s.idx + 4), dx = t.X[j] - s.x, dz = t.Z[j] - s.z, fx = DM.sin(s.yaw), fz = DM.cos(s.yaw), ang = DM.atan2(dx * fz - dz * fx, dx * fx + dz * fz);
    if (st.cool > 0) st.cool--;
    if (st.rev > 0) { st.rev--; if ((Math.abs(ang) < 1.0 && st.rev > 10) || (s.u < -3.5 && st.rev > 10)) st.rev = 10; if (st.rev === 0) st.cool = 360; return B_BRK | (ang > 0 ? B_LEFT : B_RIGHT); }       // reversing: opposite lock swings the nose toward the road
    if (off > 0.5 && Math.abs(s.u) < 0.6 && (b & B_THR)) st.slow = (st.slow || 0) + 1; else st.slow = 0;                    // stalled off the road with the throttle down
    if (off > 0.5 && Math.abs(s.u) < 1.5 && Math.abs(ang) > 2.2) st.away = (st.away || 0) + 1; else st.away = 0;            // crawling off the road with the nose pointing away from it
    if (!(st.cool > 0) && (st.slow > 180 || st.away > 180)) { st.slow = 0; st.away = 0; st.rev = 240; st.tries = (st.tries || 0) + 1; return B_BRK | (ang > 0 ? B_LEFT : B_RIGHT); }
    return b;
  }

  /* ===== AIR2 STAFF EXPERIMENT (staff preview only; track.air2): airborne attitude, landings with consequences, and cliff falls without the mid-air reset.
     Physics changes, so ranked-incompatible by design: never on a ranked course, never on the server. */
  var AIR2 = { installed: false }, _a2a = {};
  function air2Install() {
    if (AIR2.installed) return; AIR2.installed = true; var step0 = Sim.prototype.step;
    Sim.prototype.step = function (bits) {
      var t = this.track; if (!t || !t.air2) return step0.call(this, bits);
      var wasG = this.grounded, air0 = this.airTicks || 0, rolled0 = this.rolled;
      var ev = step0.call(this, bits);
      if (this.phase !== 'racing' || ev.fell || ev.oob || ev.recovered) { this.aOn = false; return ev; }
      var fx = DM.sin(this.yaw), fz = DM.cos(this.yaw), A0 = groundAt(t, this.x, this.z, this.idx, _a2a).gy, Af = groundAt(t, this.x + fx * 1.2, this.z + fz * 1.2, this.idx, _a2a).gy, Ar = groundAt(t, this.x + fz * 0.9, this.z - fx * 0.9, this.idx, _a2a).gy;
      var gP = DM.atan((Af - A0) / 1.2), gR = DM.atan((Ar - A0) / 0.9), steep = (A0 - Af) / 1.2;       // falling away ahead of the car
      // a face steeper than the tyres can hold (about 42 degrees): the car does not drive down it, it leaves it and falls
      if (this.grounded && steep > 0.9 && Math.abs(this.lat) > t.width / 2 + 1) { this.grounded = false; this.y += 0.05; this.aSteep = (this.aSteep || 0) + 1; }
      if (!wasG && this.grounded && air0 > 12 && !rolled0) {                // a landing: judged on the speed into the ground and how far the body is from the ground's own angle
        var iv = Math.max(0, ev.land || 0), dP = (this.aP || gP) - gP, dR = (this.aR || gR) - gR; this.aLast = { iv: +iv.toFixed(2), dP: +dP.toFixed(2), dR: +dR.toFixed(2) };
        if (Math.abs(dR) > 0.75 || iv > 24) { this.lean = clamp(dR, -1.2, 1.2); this.leanV = dR * 2; this.tip(dR >= 0 ? 1 : -1, ev); this.aLast.out = 'tumble'; }
        else if (dP < -0.85 && iv > 8) { this.tipPitch(ev, iv, Math.abs(this.u)); this.aLast.out = 'nose-in flip'; }
        else { var soft3 = 0; if (t.air3) { var s3 = this._a3 || (this._a3 = { spd: undefined }); s3.spd = undefined; surfAt(t, this.idx, this.lat, this.s, s3); soft3 = clamp((s3.drag || 0) / 5, 0, 1); this.aLast.soft = +soft3.toFixed(2); } var ivE = iv * (1 - 0.30 * soft3), hard = clamp((ivE - 7) / 14, 0, t.air3 ? 1.6 : 1), side = clamp(Math.abs(dR) / 0.75, 0, 1), nose = clamp(Math.abs(dP) / 0.85, 0, 1); if (soft3 > 0) { this.u *= 1 - 0.12 * soft3 * clamp(iv / 12, 0, 1); }
          /* FOUR-CORNER LANDING (four-corner cars): the body arrives at its own attitude, so the corners meet the ground in turn. The body is handed to the
             car's own four springs and dampers already pitched and rolled the way it landed and moving down at the landing speed: the low corner compresses
             first and hardest, the others follow, and the dampers settle it (the model's own travel limits stop any corner going through its bump stop). */
          if (this.sZv !== undefined && this.sD) { var Dd = DCAR_RACE, hT = Dd.track / 2, Xc = [Dd.a1, Dd.a1, -Dd.a2, -Dd.a2], Yc = [hT, -hT, hT, -hT], hcs = [];
            for (var cq = 0; cq < 4; cq++) hcs.push(Math.sin(dP) * Xc[cq] + Math.sin(dR) * Yc[cq]);
            var ord = [0, 1, 2, 3].sort(function (a, b) { return hcs[a] - hcs[b]; });
            this.sZv = t.air3 ? clamp(this.sZv - Math.min(4.5, ivE * 0.32), -4.5, 4.5) : clamp(this.sZv - Math.min(3, iv * 0.32), -3, 3); this.sTh = clamp(-dP, -0.07, 0.07); this.sThv = clamp(this.sThv - (this.aPr || 0) * 0.8 - dP * 4, -4, 4); this.sPh = clamp(dR, -0.09, 0.09); this.sPhv = clamp(this.sPhv + (this.aRr || 0) * 0.8 + dR * 4, -4, 4);
            this.aLast.first = ['FL', 'FR', 'RL', 'RR'][ord[0]]; this.aLast.order = ord.map(function (q) { return ['FL', 'FR', 'RL', 'RR'][q]; }).join('>'); this.aLand = { t: 0, peak: [0, 0, 0, 0] }; }
          if (dP < -0.15) { this.u *= 1 - 0.12 * hard; } else if (dP > 0.15) { this.u *= 1 + 0.0 * hard; }       // nose-first digs in and costs more; tail-first rolls on
          this.u *= 1 - 0.35 * hard - 0.15 * nose * hard; this.v *= 1 - 0.3 * hard;
          if (side > 0.2) this.r = clamp(this.r + (dR > 0 ? 1 : -1) * side * (0.4 + 0.04 * Math.abs(this.u)), -3, 3);       // landing on one side: the car is knocked off its line
          if (hard > 0) { this.damage = (this.damage || 0) + hard * 0.25; ev.crash = Math.max(ev.crash || 0, hard * 10); }
          this.aLast.out = hard > 1.15 ? 'severe' : hard > 0.5 ? 'hard' : hard > 0 ? 'firm' : 'clean'; }
        this.aPr = 0; this.aRr = 0; this.aOn = false;
      }
      if (this.grounded && !this.rolled) {                                   // on the ground the body follows the ground; remember how fast that attitude is changing
        if (this.aGP === undefined) { this.aGP = gP; this.aGR = gR; }
        var kq = Math.min(1, DT / 0.08); this.aPr = (this.aPr || 0) + ((gP - this.aGP) / DT - (this.aPr || 0)) * kq; this.aRr = (this.aRr || 0) + ((gR - this.aGR) / DT - (this.aRr || 0)) * kq;
        this.aGP = gP; this.aGR = gR; this.aP = gP; this.aR = gR; this.aOn = false;
      } else if (!this.grounded && !this.rolled) {                          // in the air: the attitude carries on at the rate it had when the wheels left the ground (a little air damping), it is not frozen
        if (!this.aOn) { this.aOn = true; this.aP = this.aGP === undefined ? gP : this.aGP; this.aR = this.aGR === undefined ? gR : this.aGR; this.aPr = clamp(this.aPr || 0, -1.0, 1.0); this.aRr = clamp(this.aRr || 0, -1.0, 1.0); this.aStats = (this.aStats || 0) + 1;
          /* going off an edge, the wheels still on it act as a pivot while the rest of the car is already over the drop: the slower the car crosses the edge, the longer gravity turns it
             (about g x CG distance / (k^2 + a^2) for the time the wheelbase takes to clear the edge, ~11/speed rad/s). A car going fast barely rotates; one rolling off slowly tips well over. */
          var spd = Math.max(4, Math.abs(this.u)), edgeK = Math.min(1.6, 11 / spd), dropF = (A0 - Af) / 1.2, dropR = (A0 - Ar) / 0.9, dropL = (A0 - groundAt(t, this.x - fz * 0.9, this.z + fx * 0.9, this.idx, _a2a).gy) / 0.9;
          if (dropF > 0.5 || dropR > 0.5 || dropL > 0.5) { this.aPr = 0; this.aRr = 0; } else { this.aPr = clamp(this.aPr, -0.6, 0.6); this.aRr = clamp(this.aRr, -0.6, 0.6); }       // an edge: its own rotation replaces the ground-following rate (which only saw the edge as a spike)
          if (dropF > 0.5) this.aPr -= edgeK * clamp((dropF - 0.5) / 0.8, 0, 1);
          if (dropR > 0.5) this.aRr -= edgeK * 0.6 * clamp((dropR - 0.5) / 0.8, 0, 1); else if (dropL > 0.5) this.aRr += edgeK * 0.6 * clamp((dropL - 0.5) / 0.8, 0, 1);
          this.aLaunch = { u: +spd.toFixed(1), pitchRate: +this.aPr.toFixed(2), rollRate: +this.aRr.toFixed(2) }; }
        this.aPr -= 0.35 * this.aPr * DT; this.aRr -= 0.35 * this.aRr * DT; this.aP += this.aPr * DT; this.aR += this.aRr * DT;
      }
      if (this.aLand && this.sD) { this.aLand.t += DT; for (var cz = 0; cz < 4; cz++) this.aLand.peak[cz] = Math.max(this.aLand.peak[cz], this.sD[cz]); if (this.aLand.t > 0.6) { if (this.aLast) this.aLast.peak = this.aLand.peak.map(function (v) { return +v.toFixed(3); }); this.aLand = null; } }
      // below the road after a fall: once the car has come to rest (or after 6 s in the air) it is put back on the road, instead of being reset in mid-air
      var half = t.width / 2, sfY = this.surf && this.surf.y !== undefined ? this.surf.y : this.gy;
      if (Math.abs(this.lat) > half && this.y < sfY - 14) {
        if (!this.grounded && (this.airTicks || 0) > 720) { this.recover(); ev.fell = true; this.aFall = 0; return ev; }
        if (this.grounded && Math.hypot(this.u, this.v) < 1.0) { this.aFall = (this.aFall || 0) + 1; if (this.aFall > 300) { this.recover(); ev.fell = true; this.aFall = 0; } } else this.aFall = 0;
      } else this.aFall = 0;
      return ev;
    };
  }
  /* ===== end AIR2 ===== */

  /* ===== RD2 STAFF EXPERIMENT (staff preview only; track.rd2; ?rd2 in the address): a crowned road with banked corners, ONE surface for drawing and driving.
     Straights: 2% crossfall each way from a centre crown. Corners: the road turns into a single banked plane, 3-8% depending on the radius (tighter = more,
     only where the bend is a real one), raised on the outside, pivoting about the centre line so the road's centre height (its profile along the course) is
     unchanged. The change from crown to bank runs smoothly over about 30 m either side. groundAt() returns this surface on the tarmac; every drawn piece that
     sits on the road (road mesh, kerbs, run-offs, the terrain under the road, the wheel seating) reads the same function. */
  function rdEnable(t) {
    if (!t || t.rd2) return false; var N = t.N, sL = new Float64Array(N), sR = new Float64Array(N), i, k, PR = t2Profile(t), CROWN = PR.crown;
    var e = new Float64Array(N), ins = new Float64Array(N);
    for (i = 0; i < N; i++) { var j = Math.min(N - 1, i + 2), q = Math.max(0, i - 2), turn = (t.TX[j] - t.TX[q]) * t.TZ[i] - (t.TZ[j] - t.TZ[q]) * t.TX[i];
      var K = Math.abs(t.K[i]), R = K > 1e-6 ? 1 / K : 1e9; ins[i] = turn > 0 ? 1 : -1;       // +1: the inside of the bend is the +lat side
      e[i] = R < PR.r0 ? clamp(PR.bmin + (PR.bmax - PR.bmin) * clamp((PR.r1 - R) / 140, 0, 1), PR.bmin, PR.bmax) * smoothstep(PR.r0, PR.r0 - 60, R) : 0; }
    var blurA = function (a, r) { var o = new Float64Array(N); for (var q2 = 0; q2 < N; q2++) { var sm = 0, w = 0; for (var m = Math.max(0, q2 - r); m <= Math.min(N - 1, q2 + r); m++) { var ww = r + 1 - Math.abs(m - q2); sm += a[m] * ww; w += ww; } o[q2] = sm / w; } return o; };
    var bankR = new Float64Array(N), bankL = new Float64Array(N);
    for (i = 0; i < N; i++) { var b = e[i] / 0.08 > 0 ? 1 : 0, eo = e[i]; bankR[i] = b ? (ins[i] > 0 ? -eo : eo) : CROWN; bankL[i] = b ? (ins[i] > 0 ? eo : -eo) : CROWN; }
    sR = blurA(bankR, 10); sL = blurA(bankL, 10);       // ~30 m each way: crown to bank to crown with no sudden change
    t.rd2 = { sL: sL, sR: sR, crown: CROWN, pr: PR }; return true;
  }
  function rdDHAt(t, i, f, lat) { var P = t.rd2; if (!P) return 0; var half = t.width / 2, j = Math.min(t.N - 1, i + 1), a = Math.min(Math.abs(lat), half), sl = lat >= 0 ? P.sR[i] + (P.sR[j] - P.sR[i]) * f : P.sL[i] + (P.sL[j] - P.sL[i]) * f; return sl * a; }
  function rdDH(t, sf, lat) { var i = sf.idx, j = sf.along >= 0 ? Math.min(t.N - 1, i + 1) : Math.max(0, i - 1), f = Math.min(1, Math.abs(sf.along) / DS), P = t.rd2, half = t.width / 2, a = Math.min(Math.abs(lat), half);
    var sl = lat >= 0 ? P.sR[i] + (P.sR[j] - P.sR[i]) * f : P.sL[i] + (P.sL[j] - P.sL[i]) * f; return sl * a; }
  /* ===== end RD2 ===== */
  /* ===== end TERRAIN2 STAFF PILOT ===== */

  /** nearest track sample to (x,z). If hint is given, searches a local window (fast + continuous). */
  function nearest(t, x, z, hint) {
    var best = -1, bd = 1e18, i;
    if (hint !== undefined && hint >= 0) {
      var lo = Math.max(0, hint - 40), hi = Math.min(t.N - 1, hint + 40);
      for (i = lo; i <= hi; i++) {
        var dx = x - t.X[i], dz = z - t.Z[i], d = dx * dx + dz * dz;
        if (d < bd) { bd = d; best = i; }
      }
      if (bd < 60 * 60) return best;     // still plausibly on the same stretch
    }
    var CELL = t.hashCell, cx = Math.floor(x / CELL), cz = Math.floor(z / CELL), R = 1;
    for (; R <= 12 && best < 0; R++) {
      for (var a = -R; a <= R; a++) for (var b = -R; b <= R; b++) {
        var cell = t.hash[(cx + a + 4096) * 8192 + (cz + b + 4096)]; if (!cell) continue;
        for (var q = 0; q < cell.length; q++) {
          i = cell[q];
          var ex = x - t.X[i], ez = z - t.Z[i], dd = ex * ex + ez * ez;
          if (dd < bd) { bd = dd; best = i; }
        }
      }
    }
    if (best < 0) { best = 0; }
    return best;
  }

  /** Surface info at (x,z): nearest index, signed lateral offset (+ = right), arc-length s, ground height. */
  function surface(t, x, z, hint, out) {
    var i = nearest(t, x, z, hint);
    var tx = t.TX[i], tz = t.TZ[i];
    var dx = x - t.X[i], dz = z - t.Z[i];
    var along = dx * tx + dz * tz;
    var lat = dx * tz - dz * tx;
    var i0 = Math.max(0, i - 1), i1 = Math.min(t.N - 1, i + 1);
    var slope = (t.Y[i1] - t.Y[i0]) / ((i1 - i0) * DS);
    var j = along >= 0 ? i1 : i0, fr = Math.min(1, Math.abs(along) / DS);
    if (t.gfix && j !== i) { var aj = Math.abs((x - t.X[j]) * t.TX[j] + (z - t.Z[j]) * t.TZ[j]), ai = Math.abs(along); fr = ai + aj > 1e-6 ? ai / (ai + aj) : 0; }       /* (v38) on a bend the samples are closer together on the inside and further apart on the outside: measure the way between the two samples by the distance to each. Measuring in fixed 3 m steps made the road height jump by (grade x 3 m x offset / radius) each time a wheel passed from one sample to the next: on a climbing hairpin 30 mm or more, six times a second, which is what made the car bounce on hills */
    out = out || {};
    out.idx = i; out.lat = lat; out.along = along; out.s = t.S[i] + along;
    out.y = j === i ? t.Y[i] : t.Y[i] + (t.Y[j] - t.Y[i]) * fr;
    out.slope = slope; out.tx = tx; out.tz = tz;
    return out;
  }

  /** Physical ground height: exact road surface on the tarmac, terrain beyond it (blended over 2 m). */
  function groundAt(t, x, z, hint, out) {
    out = surface(t, x, z, hint, out);
    var half = t.width / 2, wt = smoothstep(half + 0.5, half + 2.5, Math.abs(out.lat));
    var ry = t.rd2 ? out.y + rdDH(t, out, out.lat) : out.y; out.ry = ry; out.gy = wt <= 0 ? ry : ry * (1 - wt) + t2Ground(t, x, z, out) * wt;
    out.onRamp = false;
    if (t.ramps && t.ramps.length) { var ry = rampY(t, x, z); if (ry > out.gy) { out.gy = ry; out.onRamp = true; } }
    return out;
  }
  /** launch-rock surface: a wedge that rises from the levelled ground to a lip; -1e9 if (x,z) is not on a ramp */
  function rampY(t, x, z) {
    var R = t.ramps, best = -1e9;
    for (var k = 0; k < R.length; k++) {
      var r = R[k], dx = x - r.x, dz = z - r.z; if (dx * dx + dz * dz > 400) continue;
      var fx = DM.sin(r.yaw), fz = DM.cos(r.yaw), u = dx * fx + dz * fz; if (u < 0 || u > r.len) continue;
      var aw = Math.abs(dx * fz - dz * fx); if (aw > r.wid / 2) continue;
      var e = smoothstep(r.wid / 2, r.wid / 2 - 0.9, aw), y = r.baseY + r.H * (u / r.len) * e;
      if (y > best) best = y;
    }
    return best;
  }
  var _wy = 0;
  /** depth of water over the pond bed at (x,z); 0 on dry land (also leaves the water level in _wy) */
  function waterDepthAt(t, x, z) {
    var W = t.water; if (!W || !W.length) return 0;
    for (var k = 0; k < W.length; k++) {
      var p = W[k], dx = x - p.x, dz = z - p.z; if (dx * dx + dz * dz > p.R2) continue;
      var u = dx * p.c + dz * p.s, w = -dx * p.s + dz * p.c;
      if ((u / p.rx) * (u / p.rx) + (w / p.rz) * (w / p.rz) > 1.7) continue;
      var d = p.yw - terrainH(t, x, z); if (d > 0) { _wy = p.yw; return d; }
    }
    return 0;
  }


  /* ---------------- world features: hidden rock-jump shortcuts, ponds, trees and rocks ---------------- */
  var PCELL = 24;
  function roadDist(t, x, z, tmp) { var sf = surface(t, x, z, undefined, tmp || {}); return DM.hypot(x - t.X[sf.idx], z - t.Z[sf.idx]); }
  function segDist(px, pz, ax, az, bx, bz) {
    var dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz, u = l2 > 0 ? clamp(((px - ax) * dx + (pz - az) * dz) / l2, 0, 1) : 0;
    return DM.hypot(px - (ax + dx * u), pz - (az + dz * u));
  }

  /** Where does leaving the road at the end of a straight (a little off the tangent) put you in line with a much later piece of road? */
  /** give a candidate course its day plan: the list of shortcuts to hide (one on Hard days, two on Expert days), each with its kind, payoff window (scaled to the lap length) and target place on the lap */
  function attachPlan(t, plan, attempt) {
    t.plan = plan; t.items = null; if (!plan) return; attempt = attempt || 0;
    var prof = speedProfile(t), L = 0, i; for (i = 0; i < t.N; i++) L += DS / ((prof[i] > 0.5 && prof[i] < 200) ? prof[i] : 30);
    t.idealLap = L; var s = Math.max(0.9, Math.min(1.5, L / 60));
    var items = [{ kind: KINDS[plan.kind], cls: plan.cls, pos: 0.12 + 0.76 * plan.pos }];
    if (t.tier === 2 && attempt < 120) items.push({ kind: KINDS[plan.k2], cls: plan.c2, pos: 0.12 + 0.76 * ((plan.pos + 0.5) % 1) });
    t.anyOf = attempt >= 120;
    if (t.anyOf) items = [{ kind: 'trail', cls: plan.cls, pos: 0.12 + 0.76 * plan.pos }, { kind: 'jump', cls: 1, pos: 0.12 + 0.76 * ((plan.pos + 0.5) % 1) }];       // a very long search: a dirt trail OR a rock jump, whichever this course can host
    items.forEach(function (it, n) {
      it.idx = n; it.jump = it.kind === 'jump' || it.kind === 'longjump'; it.done = false;
      if (it.kind === 'jump' && it.cls === 2) it.cls = 1;                                                           // a plain rock jump pays 2-6 s: never "big"
      if (it.kind === 'longjump' && it.cls === 0) it.cls = 1;                                                       // a long jump pays more than a small shortcut
      var w = it.cls === 0 ? [2.0, 4.5 * s] : (it.cls === 1 ? [(it.jump ? 3.2 : 4.0) * s, 8.0 * s] : [8.0 * Math.min(s, 1.25), 15]);
      if (attempt >= 90) w = [2.0, 15]; else if (attempt >= 40) w = [Math.max(2.0, w[0] * 0.75), Math.min(15, w[1] * 1.3)];       // the longer the search, the wider the window: a day must never end up with no shortcut
      it.lo = w[0]; it.hi = Math.min(15, w[1]); it.mid = (it.lo + it.hi) / 2;
      it.maxDs = it.cls === 0 ? CUTP.maxDs : (it.cls === 1 ? 700 : 950); it.maxLen = it.cls === 0 ? CUTP.maxLen : (it.cls === 1 ? 230 : 250);       // (chord, metres: a longer trail runs so far from the road that the test driver cannot hold the line)
    });
    t.items = items;
  }
  function itemsDone(t) { if (!t.items) return t.shortcutCount > 0; var n = 0; t.items.forEach(function (it) { if (it.done) n++; }); return n; }
  function findShortcutCandidates(t) {
    var half = t.width / 2, fi = t.finishIdx, all = [], tmp = {}, cosLand = DM.cos(27 * Math.PI / 180), deltas = [-18, -9, 0, 9, 18], maxFlight = (t.items && t.items.some(function (it) { return it.kind === 'longjump'; })) ? 245 : 150;
    for (var i = t.startIdx + 40; i < fi - 110; i += 2) {
      var k0 = 0, q; for (q = i - 8; q <= i; q++) k0 = Math.max(k0, Math.abs(t.K[q]));
      if (k0 > 0.004) continue;                                   // the car is on a straight ...
      var k1 = 0; for (q = i + 4; q <= i + 16; q++) k1 = Math.max(k1, Math.abs(t.K[q]));
      if (k1 < 0.006) continue;                                   // ... that runs into a bend
      var th = DM.atan2(t.TX[i], t.TZ[i]);
      for (var di = 0; di < deltas.length; di++) {
        var psi = th + deltas[di] * Math.PI / 180, fx = DM.sin(psi), fz = DM.cos(psi), D0 = -1;
        for (var d = 6; d <= 70; d += 2) {                        // where the line has really left the road: that is where the rock goes
          var bx = t.X[i] + fx * d, bz = t.Z[i] + fz * d, sb = surface(t, bx, bz, undefined, tmp);
          if (DM.hypot(bx - t.X[sb.idx], bz - t.Z[sb.idx]) >= half + 7) { D0 = d; break; }
        }
        if (D0 < 0) continue;
        for (var D = D0 + 10 + 40; D <= D0 + 10 + maxFlight; D += 4) {
          var qx = t.X[i] + fx * D, qz = t.Z[i] + fz * D, j = nearest(t, qx, qz);
          var dist = DM.hypot(qx - t.X[j], qz - t.Z[j]), dS = t.S[j] - t.S[i], dot = t.TX[j] * fx + t.TZ[j] * fz;
          if (dist > 11 || dS < 150 || j > fi - 30 || dot < cosLand || Math.abs(t.Y[j] - t.Y[i]) > 7) continue;
          all.push({ i: i, j: j, D: D, D0: D0, fl: D - D0, ox: t.X[i] + fx * D0, oz: t.Z[i] + fz * D0, dS: dS, dist: dist, score: dS / D + 40 * (dot - cosLand) - Math.abs(deltas[di]) * 0.4 });
        }
      }
    }
    all.sort(function (a, b) { return b.score - a.score; });
    if (t.items) {                                                // the day plan: per jump item, the candidate whose predicted payoff and place on the lap fit best (a long jump needs a long flight)
      var res = [];
      t.items.forEach(function (it) {
        if (!it.jump) return; var best = null, bc = 1e9;
        all.forEach(function (cd) {
          if (it.kind === 'longjump' ? cd.fl <= 170 : cd.fl > 160) return;
          for (var m = 0; m < res.length; m++) if (cd.i < res[m].j + 60 && cd.j > res[m].i - 60) return;
          var pred = cd.dS / 36 - (cd.D + 20) / 42, pos = ((cd.i + cd.j) / 2 - t.startIdx) / (fi - t.startIdx), cost = Math.abs(pred - it.mid) / Math.max(it.mid, 2) + 1.2 * Math.abs(pos - it.pos) - 0.6 * Math.max(0, Math.min(1, cd.score / 4));
          if (cost < bc) { bc = cost; best = cd; }
        });
        if (best) { best.itemIdx = it.idx; res.push(best); }
      });
      return res;
    }
    var rng = mulberry32(hashSeed(t.seedStr + ':sc')), want = rng() < 0.4 ? 2 : 1, out = [];
    for (var n = 0; n < all.length && out.length < want; n++) {
      var c = all[n], ok = true;
      for (var m = 0; m < out.length; m++) { var o = out[m]; if (Math.abs(c.i - o.i) < 60 || (c.i < o.j + 30 && c.j > o.i - 30)) ok = false; }
      if (ok) out.push(c);
    }
    return out;
  }

  /** nearest point of a trail's centre line to (x,z): distance, arc position and the index of the segment */
  function polyNear(cu, x, z, out) {
    var P = cu.pts, best = 1e18, bs = 0, bk = 0;
    for (var k = 0; k < P.length - 1; k++) {
      var ax = P[k][0], az = P[k][1], dx = P[k + 1][0] - ax, dz = P[k + 1][1] - az, l2 = dx * dx + dz * dz, u = l2 > 0 ? clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1) : 0;
      var ex = x - (ax + dx * u), ez = z - (az + dz * u), d2 = ex * ex + ez * ez;
      if (d2 < best) { best = d2; bk = k; bs = cu.cum[k] + u * (cu.cum[k + 1] - cu.cum[k]); }
    }
    out = out || {}; out.d = Math.sqrt(best); out.s = bs; out.k = bk; return out;
  }
  var _pn = {};
  /** distance from (x,z) to the nearest cut-through trail (1e9 if the course has none) */
  function cutDist(t, x, z) {
    var C2 = t.cuts, best = 1e9; if (!C2) return best;
    for (var k = 0; k < C2.length; k++) { var d = polyNear(C2[k], x, z, _pn).d; if (d < best) best = d; }
    return best;
  }
  /** a hidden dirt trail across the middle of a long loop in the road: shorter than the road, but only for a driver who finds it */
  var CUTP = { minRatio: 1.25, minLen: 38, maxLen: 200, minDs: 130, maxDs: 520, clear: 6, tension: 1.15 };

  /* ---- the pop-jump creek (new-rule days): a creek across the middle of a dirt trail, with a launch rock on its near bank.
     Drive in and the car drowns; graze the rock fast at a shallow angle and it pops clean over the water. Only a driver who finds the trick takes the trail. ---- */
  var POP_CREEK = false;                   // the pop-jump creek is built and tested but never produced a drivable course in 60 tries (see notes): off until the generator can place it reliably
  function planCreeks(t) {
    var half = t.width / 2, tmp = {}, rng = mulberry32(hashSeed(t.seedStr + ':creek'));
    (t.cuts || []).forEach(function (cu) {
      var pts = cu.pts, bestQ = -1, bestTurn = 9, q;
      for (q = 9; q <= 15; q++) {                                     // the straightest bit between 37% and 62% of the trail (the car must come at the rock in a straight line)
        var a = pts[q - 3], b = pts[q], d = pts[q + 3], t1x = b[0] - a[0], t1z = b[1] - a[1], t2x = d[0] - b[0], t2z = d[1] - b[1], turn = Math.abs(DM.atan2(t1x * t2z - t1z * t2x, t1x * t2x + t1z * t2z));
        if (turn < bestTurn) { bestTurn = turn; bestQ = q; }
      }
      if (bestQ < 0 || bestTurn > 0.38) return;
      q = bestQ; var tx = pts[q + 1][0] - pts[q - 1][0], tz = pts[q + 1][1] - pts[q - 1][1], tl = DM.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
      var rz = 5.2, rx = 24, cx = pts[q][0], cz = pts[q][1], ac = -tz, as = tx, good = true, k, f;
      for (f = -1.1; f <= 1.1001 && good; f += 0.275) { var px = cx + ac * rx * f, pz = cz + as * rx * f; if (roadDist(t, px, pz, tmp) < half + rz * 1.6 + 9) good = false; }       // the creek never reaches the road
      for (k = 0; k < t.water.length && good; k++) if (DM.hypot(cx - t.water[k].x, cz - t.water[k].z) < rx * 1.45 + Math.sqrt(t.water[k].R2) + 8) good = false;
      for (k = 0; k < (t.ramps || []).length && good; k++) { var r = t.ramps[k], lx = r.x + DM.sin(r.yaw) * (r.len + r.Rt), lz = r.z + DM.cos(r.yaw) * (r.len + r.Rt); if (segDist(cx, cz, r.x, r.z, lx, lz) < rx * 1.45 + 14) good = false; }
      if (!good) return;
      var w = { x: cx, z: cz, rx: rx, rz: rz, c: ac, s: as, depth: 2.4 + rng() * 0.6, yw: 0, R2: rx * 1.45 * rx * 1.45, popCreek: true };
      t.water.push(w); cu.pop = { w: w, cx: cx, cz: cz, tx: tx, tz: tz, side: rng() < 0.5 ? -1 : 1 };
    });
  }
  /** a fresh car on the trail's approach (the same start the trail test uses) */
  function trailSim(t, c) {
    var s = new Sim(t); s.phase = 'racing'; s.tick = COUNTDOWN_TICKS + 1; s.raceTick = 1;
    var i0 = Math.max(t.startIdx + 2, c.i - 50), x = t.X[i0], z = t.Z[i0]; s.x = x; s.z = z; s.yaw = DM.atan2(t.TX[i0], t.TZ[i0]); s.u = 34;
    var sf = groundAt(t, x, z, i0, s.surf); s.y = sf.gy; s.gy = sf.gy; s.idx = i0; s.s = sf.s; s._prevS = s.s; s.lat = sf.lat; s.nextCk = t.checkpoints.length - 1; s.lastCkIdx = i0;
    return s;
  }
  /** the launch rock goes beside the line the car ACTUALLY drives (not the geometric centre line, which the driver cuts), 3.5 m before the water, so it brushes it at a shallow angle (about 25 cm of overlap: the middle of the launching window) */
  function addPopRocks(t) {
    var P = t.props; if (!P) return;
    (t.cuts || []).forEach(function (cu) {
      if (!cu.pop) return; var p = cu.pop, w = p.w, R = 1.7, off = 0.98 + R - 0.25, back = 3.5, s = trailSim(t, cu), hist = [], entered = false;
      for (var k = 0; k < 120 * 45; k++) {
        s.step(cutPilot(s, t, cu)); hist.push([s.x, s.z]);
        if (s.rolled || s.recoveries || s.damage > 0.25) break;
        var ex = s.x - w.x, ez = s.z - w.z, u = ex * w.c + ez * w.s, ww = -ex * w.s + ez * w.c;
        if ((u / w.rx) * (u / w.rx) + (ww / w.rz) * (ww / w.rz) < 1.0) { entered = true; break; }
      }
      if (!entered) { p.noRock = true; return; }
      var m = hist.length - 1, dist = 0; while (m > 4 && dist < back) { dist += DM.hypot(hist[m][0] - hist[m - 1][0], hist[m][1] - hist[m - 1][1]); m--; }
      var hx = hist[m + 4][0] - hist[m][0], hz = hist[m + 4][1] - hist[m][1], hl = DM.hypot(hx, hz) || 1; hx /= hl; hz /= hl;
      var x = hist[m][0] + (-hz) * p.side * off, z = hist[m][1] + hx * p.side * off, n = P.n++;
      P.x.push(x); P.z.push(z); P.r.push(R); P.kind.push(1); P.sc.push(1); P.rot.push(0.7); P.y.push(terrainH(t, x, z)); P.h.push(R);
      var key = Math.floor(x / PCELL) + ',' + Math.floor(z / PCELL); (P.grid[key] || (P.grid[key] = [])).push(n); p.rock = { n: n, x: x, z: z, r: R };
    });
  }
  function dropCreek(t, cu) {                                          // the jump could not be driven: take the creek (and its rock) away and fall back to the plain trail
    var p = cu.pop; if (!p) return; var i = t.water.indexOf(p.w); if (i >= 0) t.water.splice(i, 1);
    if (p.rock && t.props) { var n = p.rock.n; t.props.r[n] = 0.001; t.props.h[n] = -100; }          // collides with nothing, draws as nothing
    delete cu.pop;
  }

  /** a FORD: a shallow creek (0.4-0.55 m) across the middle of a trail. It slows and splashes the car but never sinks it (a car only sinks past about 1 m of water) */
  function planFords(t) {
    var half = t.width / 2, tmp = {}, rng = mulberry32(hashSeed(t.seedStr + ':ford'));
    (t.cuts || []).forEach(function (cu) {
      if (!(cu.itemIdx >= 0 && t.items[cu.itemIdx].kind === 'ford')) return;
      var pts = cu.pts, bestQ = -1, bestTurn = 9, q;
      for (q = 9; q <= 15; q++) {
        var a = pts[q - 3], b = pts[q], d = pts[q + 3], t1x = b[0] - a[0], t1z = b[1] - a[1], t2x = d[0] - b[0], t2z = d[1] - b[1], turn = Math.abs(DM.atan2(t1x * t2z - t1z * t2x, t1x * t2x + t1z * t2z));
        if (turn < bestTurn) { bestTurn = turn; bestQ = q; }
      }
      if (bestQ < 0 || bestTurn > 0.38) return;
      q = bestQ; var tx = pts[q + 1][0] - pts[q - 1][0], tz = pts[q + 1][1] - pts[q - 1][1], tl = DM.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
      var rz = 5.0, rx = 16, cx = pts[q][0], cz = pts[q][1], ac = -tz, as = tx, good = true, k, f;
      for (f = -1.1; f <= 1.1001 && good; f += 0.275) { var px = cx + ac * rx * f, pz = cz + as * rx * f; if (roadDist(t, px, pz, tmp) < half + rz * 1.6 + 5) good = false; }
      for (k = 0; k < t.water.length && good; k++) if (DM.hypot(cx - t.water[k].x, cz - t.water[k].z) < rx * 1.45 + Math.sqrt(t.water[k].R2) + 8) good = false;
      for (k = 0; k < (t.ramps || []).length && good; k++) { var r = t.ramps[k], lx = r.x + DM.sin(r.yaw) * (r.len + r.Rt), lz = r.z + DM.cos(r.yaw) * (r.len + r.Rt); if (segDist(cx, cz, r.x, r.z, lx, lz) < rx * 1.45 + 14) good = false; }
      if (!good) return;
      var w = { x: cx, z: cz, rx: rx, rz: rz, c: ac, s: as, depth: 0.42 + rng() * 0.13, yw: 0, R2: rx * 1.45 * rx * 1.45, ford: true };
      t.water.push(w); cu.ford = { w: w };
    });
  }
  function fordDepthOk(t, cu) { var mx = 0, q; for (q = 0; q < cu.pts.length; q++) mx = Math.max(mx, waterDepthAt(t, cu.pts[q][0], cu.pts[q][1])); cu.fordDepth = mx; return mx > 0.15 && mx <= 0.9; }       // really wet, and nowhere near deep enough to sink the car
  /** a NARROW GAP: two rocks beside the line a driver actually takes, halfway along the trail, with about 4.4 m between them (the car is 1.9 m wide) */
  function addGapRocks(t) {
    var P = t.props; if (!P) return;
    (t.cuts || []).forEach(function (cu) {
      if (!(cu.itemIdx >= 0 && t.items[cu.itemIdx].kind === 'gap')) return;
      var s = trailSim(t, cu), hist = [], reached = false, target = cu.len * 0.5;
      for (var k = 0; k < 120 * 45; k++) {
        s.step(cutPilot(s, t, cu)); hist.push([s.x, s.z]);
        if (s.rolled || s.recoveries || s.damage > 0.25) break;
        var pn = polyNear(cu, s.x, s.z, {}); if (pn.s >= target) { reached = true; break; }
      }
      if (!reached) return;
      var m = hist.length - 1, m0 = Math.max(0, m - 5), hx = hist[m][0] - hist[m0][0], hz = hist[m][1] - hist[m0][1], hl = DM.hypot(hx, hz) || 1; hx /= hl; hz /= hl;
      var R = 1.55, off = 0.95 + 1.25 + R, nn = [];       // 4.4 m between the rocks for a 1.9 m car
      [-1, 1].forEach(function (sd) {
        var x = hist[m][0] + (-hz) * sd * off, z = hist[m][1] + hx * sd * off, n = P.n++;
        P.x.push(x); P.z.push(z); P.r.push(R); P.kind.push(1); P.sc.push(1); P.rot.push(0.7 + sd * 0.4); P.y.push(terrainH(t, x, z)); P.h.push(R);
        var key = Math.floor(x / PCELL) + ',' + Math.floor(z / PCELL); (P.grid[key] || (P.grid[key] = [])).push(n); nn.push(n);
      });
      cu.gap = { n: nn };
    });
  }
  /** a trail that did not make the grade takes its creek, ford and gap rocks away with it */
  function dropFlavor(t, cu) {
    dropCreek(t, cu);
    if (cu.ford) { var i = t.water.indexOf(cu.ford.w); if (i >= 0) t.water.splice(i, 1); delete cu.ford; }
    if (cu.gap && t.props) { cu.gap.n.forEach(function (n) { t.props.r[n] = 0.001; t.props.h[n] = -100; }); delete cu.gap; }
  }
  function planCuts(t, rng, more) {
    var half = t.width / 2, fi = t.finishIdx, all = [], tmp = {}, lim = { maxDs: CUTP.maxDs, maxLen: CUTP.maxLen };
    if (t.items) t.items.forEach(function (it) { if (!it.jump) { lim.maxDs = Math.max(lim.maxDs, it.maxDs); lim.maxLen = Math.max(lim.maxLen, it.maxLen); } });
    var maxLen = Math.round(lim.maxDs / DS), minLen = Math.round(CUTP.minDs / DS);
    for (var i = t.startIdx + 45; i < fi - 90; i += 3) {
      for (var j = i + minLen; j <= Math.min(fi - 40, i + maxLen); j += 3) {
        var ax = t.X[i], az = t.Z[i], bx = t.X[j], bz = t.Z[j], dx = bx - ax, dz = bz - az, chord = DM.hypot(dx, dz), dS = t.S[j] - t.S[i];
        if (chord < CUTP.minLen || chord > lim.maxLen || dS / chord < CUTP.minRatio || Math.abs(t.Y[j] - t.Y[i]) > Math.max(6, (t.hills > 0 ? 0.115 : 0.09) * chord)) continue;       // on a hill day a trail may climb about as steeply as the road does
        var m = chord * CUTP.tension, t0x = t.TX[i] * m, t0z = t.TZ[i] * m, t1x = t.TX[j] * m, t1z = t.TZ[j] * m, pts = [], cum = [0], q, ok = true, len = 0;
        for (q = 0; q <= 24; q++) {                                           // cubic Hermite: starts along the road at A, arrives along the road at B
          var u = q / 24, u2 = u * u, u3 = u2 * u, h00 = 2 * u3 - 3 * u2 + 1, h10 = u3 - 2 * u2 + u, h01 = -2 * u3 + 3 * u2, h11 = u3 - u2;
          pts.push([h00 * ax + h10 * t0x + h01 * bx + h11 * t1x, h00 * az + h10 * t0z + h01 * bz + h11 * t1z]);
          if (q > 0) { len += DM.hypot(pts[q][0] - pts[q - 1][0], pts[q][1] - pts[q - 1][1]); cum.push(len); }
        }
        if (len > dS * 0.8) continue;                                           // not clearly shorter than the road: no shortcut
        for (q = 8; q <= 16 && ok; q++) if (roadDist(t, pts[q][0], pts[q][1], tmp) < half + CUTP.clear) ok = false;       // the middle stays clear of the road (the ends hug it, so a car can turn on and off)
        for (q = 0; q < t.water.length && ok; q++) { var wp = t.water[q]; for (var f = 0; f <= 24 && ok; f += 2) { var wu = (pts[f][0] - wp.x) * wp.c + (pts[f][1] - wp.z) * wp.s, ww = -(pts[f][0] - wp.x) * wp.s + (pts[f][1] - wp.z) * wp.c; if ((wu / (wp.rx + 10)) * (wu / (wp.rx + 10)) + (ww / (wp.rz + 10)) * (ww / (wp.rz + 10)) < 1) ok = false; } }
        for (q = 0; q < (t.ramps || []).length && ok; q++) if (i < t.ramps[q].j + 40 && j > t.ramps[q].i - 40) ok = false;
        if (ok && more) { var far = 0; for (q = 0; q <= 24; q += 2) far = Math.max(far, roadDist(t, pts[q][0], pts[q][1], tmp)); if (far > 105) ok = false; }       // a trail that strays towards the 140 m out-of-bounds limit can never be driven: do not offer it
        if (!ok) continue;
        all.push({ i: i, j: j, pts: pts, cum: cum, len: len, chord: chord, w: 6.5, ya: t.Y[i], yb: t.Y[j], dS: dS, score: dS / len + dS * 0.004 });
      }
    }
    all.sort(function (a, b) { return b.score - a.score; });
    if (t.items) {                                                // the day plan: per trail-type item (trail, gap, hairpin, ford) the best fits for its payoff and place on the lap
      var res = []; res.want = 0;
      t.items.forEach(function (it) {
        if (it.jump) return; res.want++;
        var list = all.filter(function (cd) {
          if (cd.dS > it.maxDs || cd.chord > it.maxLen) return false;
          if (cd.rmin === undefined) { var kx = 0, qk; for (qk = 1; qk < cd.pts.length - 1; qk++) { var pa = cd.pts[qk - 1], pb = cd.pts[qk], pc = cd.pts[qk + 1], ax1 = pb[0] - pa[0], az1 = pb[1] - pa[1], ax2 = pc[0] - pb[0], az2 = pc[1] - pb[1], sl = (DM.hypot(ax1, az1) + DM.hypot(ax2, az2)) / 2 || 1, kk = Math.abs(DM.atan2(ax1 * az2 - az1 * ax2, ax1 * ax2 + az1 * az2)) / sl; if (kk > kx) kx = kk; } cd.rmin = kx > 1e-6 ? 1 / kx : 1e6; }
          if (cd.rmin < 75) return false;                    // the test driver takes a trail at 31-36 m/s: a bend tighter than about 75 m is beyond the tyres
          if (cd.gl === undefined) {                         // the game's own out-of-bounds measure, replayed along the trail: the physics looks for the nearest road point only within 40 samples of the last one, and keeps the closest of THOSE however far away it is (so a car that wanders far from its stretch of road is 'out of bounds' at 140 m even when another part of the course is close)
            var gi = cd.i, gm = 0, gq, gk; for (gq = 0; gq <= 24; gq++) { var gx = cd.pts[gq][0], gz = cd.pts[gq][1], gb = 1e18, gbi = gi; for (gk = Math.max(0, gi - 40); gk <= Math.min(t.N - 1, gi + 40); gk++) { var gdx = gx - t.X[gk], gdz = gz - t.Z[gk], gd = gdx * gdx + gdz * gdz; if (gd < gb) { gb = gd; gbi = gk; } } gi = gbi; if (gb > gm) gm = gb; }
            cd.gl = Math.sqrt(gm);
          }
          if (cd.gl > 105) return false;
          if (it.kind === 'ford') { var bt = 9, qq; for (qq = 9; qq <= 15; qq++) { var a1 = cd.pts[qq - 3], b1 = cd.pts[qq], d1 = cd.pts[qq + 3], u1x = b1[0] - a1[0], u1z = b1[1] - a1[1], u2x = d1[0] - b1[0], u2z = d1[1] - b1[1], tn = Math.abs(DM.atan2(u1x * u2z - u1z * u2x, u1x * u2x + u1z * u2z)); if (tn < bt) bt = tn; } if (bt > 0.38) return false; }       // a ford needs a straight stretch in the middle of the trail
          if (it.kind === 'hairpin') { var tt = 0; for (var q = cd.i; q <= cd.j; q++) tt += Math.abs(t.K[q]) * DS; if (tt < 1.9) return false; }       // a hairpin cut spans a real hairpin or a long tight bend (at least about 110 degrees of turning)
          return true;
        });
        var qmax = 1e-6; list.forEach(function (cd) { if (cd.score > qmax) qmax = cd.score; });
        list.forEach(function (cd) { var pred = cd.dS / 36 - cd.len / 31, pos = ((cd.i + cd.j) / 2 - t.startIdx) / (fi - t.startIdx); cd.cost = Math.abs(pred - it.mid) / Math.max(it.mid, 2) + 1.2 * Math.abs(pos - it.pos) - 0.9 * (cd.score / qmax); });       // payoff fit + place on the lap + geometric quality (the original ranking, which finds drivable trails)
        list.sort(function (a, b) { return a.cost - b.cost; });
        var n = 0;
        for (var m = 0; m < list.length && n < 4; m++) { var cd2 = list[m], fine = true; for (var mm = 0; mm < res.length; mm++) if (cd2.i < res[mm].j + 60 && cd2.j > res[mm].i - 60) fine = false; if (fine) { var cp = {}; for (var kk in cd2) cp[kk] = cd2[kk]; cp.itemIdx = it.idx; res.push(cp); n++; } }
      });
      return res;
    }
    var out = [], want = rng() < 0.35 ? 2 : 1; out.want = want;
    for (var n = 0; n < all.length && out.length < (more ? 4 : want); n++) { var cd = all[n], fine = true; for (var mm = 0; mm < out.length; mm++) if (cd.i < out[mm].j + 60 && cd.j > out[mm].i - 60) fine = false; if (fine) out.push(cd); }
    return out;
  }
  function cutPilot(s, t, c) {
    var pn = polyNear(c, s.x, s.z, {}), d0 = DM.hypot(s.x - c.pts[0][0], s.z - c.pts[0][1]);
    var vhi = 36, vlo = 31; if (t.plan && c.rmin) { vhi = Math.min(36, Math.sqrt(CAR.grip * 0.62 * c.rmin)); vlo = vhi - 4; }       // planned days: the trail is taken at the speed its own tightest bend allows
    var lead = t.plan ? Math.min(22, Math.max(6, Math.ceil(Math.max(0, s.u * s.u - vhi * vhi) / (2 * CAR.brake * 0.7 * DS)) + 4)) : 22;       // planned days: switch to the trail early enough to brake to its speed, and no earlier (a bend just before it is still driven like the road)
    if (s.idx >= c.i - lead && pn.d < 18 && pn.s < c.len - 4 && s.s < t.S[c.j] + 25 && (pn.s > 0.5 || d0 < 26)) {
      var want = Math.min(c.len, pn.s + 8 + 0.4 * Math.abs(s.u)), k = pn.k;
      while (k < c.pts.length - 2 && c.cum[k + 1] < want) k++;
      var tx = c.pts[k + 1][0], tz = c.pts[k + 1][1], dx = tx - s.x, dz = tz - s.z, fx = DM.sin(s.yaw), fz = DM.cos(s.yaw), ang = DM.atan2(dx * fz - dz * fx, dx * fx + dz * fz);
      return (s.u < vlo ? B_THR : (s.u > vhi ? B_BRK : 0)) | (ang > 0.03 ? B_RIGHT : (ang < -0.03 ? B_LEFT : 0));
    }
    return strongPilot(s, t);
  }
  /** seconds the trail saves a strong driver (same start, same speed, same finish line); -1 if the trail cannot be driven cleanly */
  function cutGain(t, c) {
    function run(useCut) {
      var s = new Sim(t); s.phase = 'racing'; s.tick = COUNTDOWN_TICKS + 1; s.raceTick = 1;
      var i0 = Math.max(t.startIdx + 2, c.i - 50), x = t.X[i0], z = t.Z[i0]; s.x = x; s.z = z; s.yaw = DM.atan2(t.TX[i0], t.TZ[i0]); s.u = 34;
      var sf = groundAt(t, x, z, i0, s.surf); s.y = sf.gy; s.gy = sf.gy; s.idx = i0; s.s = sf.s; s._prevS = s.s; s.lat = sf.lat; s.nextCk = t.checkpoints.length - 1; s.lastCkIdx = i0;
      var target = t.S[c.j] + 70, t0 = s.raceTick, popped = false, wetMax = 0, needPop = useCut && !!c.pop;
      for (var k = 0; k < 120 * 45; k++) {
        var ev = s.step(useCut ? cutPilot(s, t, c) : strongPilot(s, t)); if (ev.pop > 0) popped = true; if (s.wet > wetMax) wetMax = s.wet;
        if (s.rolled || s.recoveries || s.damage > 0.25) return -1;
        if (s.s >= target && s.grounded && s.idx > c.j) return (needPop && (!popped || wetMax > 0.3)) ? -1 : (s.raceTick - t0) * DT;
      }
      return -1;
    }
    var a = run(false), b = run(true);
    return (a < 0 || b < 0) ? -1 : a - b;
  }
  function planPonds(t, rng) {
    var half = t.width / 2, bb = t.bbox, base = { forest: 3, countryside: 3, mountain: 3, industrial: 1, desert: 2, canyon: 1 }[t.biome] || 0;
    var count = base ? (rng() < 0.7 ? base : base - 1) : 0, ponds = [], tries = 0, tmp = {};
    while (ponds.length < count && tries++ < 80) {
      var lake = rng() < 0.3, rx = lake ? 26 + rng() * 18 : 11 + rng() * 13, rz = rx * (lake ? 0.55 + rng() * 0.35 : 0.65 + rng() * 0.35), rot = rng() * Math.PI;
      var cx = bb.x0 - 60 + rng() * (bb.x1 - bb.x0 + 120), cz = bb.z0 - 60 + rng() * (bb.z1 - bb.z0 + 120), R = Math.max(rx, rz) * 1.45;
      var d = roadDist(t, cx, cz, tmp); if (d < half + R + 6 || d > half + R + (lake ? 80 : 55)) continue;      // close enough to matter, never on the road
      var ok = true, k;
      for (k = 0; k < ponds.length; k++) if (DM.hypot(cx - ponds[k].x, cz - ponds[k].z) < R + Math.sqrt(ponds[k].R2) + 10) ok = false;
      for (k = 0; k < (t.ramps || []).length; k++) {
        var r = t.ramps[k], lx = r.x + DM.sin(r.yaw) * (r.len + r.Rt), lz = r.z + DM.cos(r.yaw) * (r.len + r.Rt);
        if (segDist(cx, cz, r.x, r.z, lx, lz) < R + 14) ok = false;
      }
      if (ok) ponds.push({ x: cx, z: cz, rx: rx, rz: rz, c: DM.cos(rot), s: DM.sin(rot), depth: 2.6 + rng() * 1.0, yw: 0, R2: R * R });
    }
    // a river: a long, narrow channel that runs alongside the road (never across it), a few metres off the shoulder
    var rivBiome = { forest: 0.7, countryside: 0.7, mountain: 0.6, desert: 0.35, canyon: 0.3, industrial: 0 }[t.biome] || 0;
    if (rng() < rivBiome && t.hills !== 3) {                        // (a river is one flat water level: on a big-hill day it would be cut into a gorge at its uphill end, so there are none)
      for (var rt = 0; rt < 50; rt++) {
        var ri = t.startIdx + 60 + Math.floor(rng() * (t.finishIdx - t.startIdx - 160)), rside = rng() < 0.5 ? -1 : 1, rrx = 65 + rng() * 60, rrz = 6 + rng() * 5, off = half + rrz * 1.4 + 9 + rng() * 14;
        var rcx = t.X[ri] + t.TZ[ri] * rside * off, rcz = t.Z[ri] - t.TX[ri] * rside * off, th = DM.atan2(t.TX[ri], t.TZ[ri]);
        var cs = DM.sin(th), cc = DM.cos(th), good = true, q;       // local x runs along the road's heading
        for (q = -1; q <= 1.0001 && good; q += 0.04) { var px = rcx + cs * rrx * 1.05 * q, pz = rcz + cc * rrx * 1.05 * q, rd = roadDist(t, px, pz, tmp); if (rd < half + rrz * 1.6 + 6) good = false; }       // fine steps: a river must never reach the road
        for (q = 0; q < ponds.length && good; q++) if (DM.hypot(rcx - ponds[q].x, rcz - ponds[q].z) < rrx + Math.sqrt(ponds[q].R2) * 0.6) good = false;
        for (q = 0; q < (t.ramps || []).length && good; q++) { var rr = t.ramps[q], rlx = rr.x + DM.sin(rr.yaw) * (rr.len + rr.Rt), rlz = rr.z + DM.cos(rr.yaw) * (rr.len + rr.Rt); for (var w2 = -1; w2 <= 1; w2 += 0.25) if (segDist(rcx + cs * rrx * w2, rcz + cc * rrx * w2, rr.x, rr.z, rlx, rlz) < rrz + 16) good = false; }
        if (!good) continue;
        ponds.push({ x: rcx, z: rcz, rx: rrx, rz: rrz, c: cs, s: cc, depth: 2.2 + rng() * 0.8, yw: 0, R2: rrx * rrx * 2.4, river: true });
        break;
      }
    }
    t.water = ponds;
  }

  /** cliffs: on the OUTSIDE of a bend the ground beyond the shoulder drops away. Leave the road there and you fall. */
  function planCliffs(t, rng) {
    var half = t.width / 2, want = { mountain: 2 + (rng() < 0.6 ? 1 : 0), canyon: 1 + (rng() < 0.4 ? 1 : 0), forest: rng() < 0.12 ? 1 : 0 }[t.biome] || 0, out = [], tries = 0;
    for (var tr = 0; tr < 140 && out.length < want; tr++) {
      var n = Math.round((150 + rng() * 170) / DS), lo = t.startIdx + 50, hi = t.finishIdx - 50 - n; if (hi <= lo) break;
      var i0 = lo + Math.floor(rng() * (hi - lo)), i1 = i0 + n, ok = true, k;
      for (k = 0; k < out.length; k++) if (i0 < out[k].i1 + 40 && i1 > out[k].i0 - 40) ok = false;
      for (k = 0; k < (t.ramps || []).length; k++) if (i0 < t.ramps[k].j + 50 && i1 > t.ramps[k].i - 50) ok = false;
      for (k = 0; k < (t.cuts || []).length; k++) if (i0 < t.cuts[k].j + 50 && i1 > t.cuts[k].i - 50) ok = false;
      for (k = 0; k < t.water.length && ok; k++) { var wp = t.water[k]; for (var q = i0; q <= i1; q += 8) { var wu = (t.X[q] - wp.x) * wp.c + (t.Z[q] - wp.z) * wp.s, ww = -(t.X[q] - wp.x) * wp.s + (t.Z[q] - wp.z) * wp.c; if ((wu / (wp.rx + 50)) * (wu / (wp.rx + 50)) + (ww / (wp.rz + 50)) * (ww / (wp.rz + 50)) < 1) { ok = false; break; } } }
      if (!ok) continue;
      var d0 = DM.atan2(t.TX[i0], t.TZ[i0]), d1 = DM.atan2(t.TX[i1], t.TZ[i1]), dth = DM.atan2(DM.sin(d1 - d0), DM.cos(d1 - d0));
      var side = Math.abs(dth) > 0.12 ? (dth > 0 ? -1 : 1) : (rng() < 0.5 ? -1 : 1);       // the outside of the turn: where a car that runs wide goes over
      out.push({ i0: i0, i1: i1, side: side, depth: 34 + rng() * 26, shoulder: 3.2, face: 9 });
    }
    t.cliffs = out;
  }

  function buildProps(t, rng) {
    var half = t.width / 2, N = t.N, cfg = { touge: [1.7, 0.12], alps: [0.5, 0.45], circuit: [0.2, 0.05], beach: [0.4, 0.2] }[t.theme] || { forest: [1.0, 0.18], mountain: [0.45, 0.55], desert: [0.25, 0.5], canyon: [0.12, 0.7], countryside: [0.55, 0.12], industrial: [0.30, 0.25] }[t.biome] || [0.5, 0.3];
    var total = Math.min(520, Math.round(t.totalLength / 6.5 * (cfg[0] + cfg[1]))), pRock = cfg[1] / (cfg[0] + cfg[1]);
    var P = { n: 0, x: [], z: [], y: [], r: [], h: [], kind: [], sc: [], rot: [], grid: {} }, tries = 0, tmp = {};
    function near(x, z, rr) {
      var cx = Math.floor(x / PCELL), cz = Math.floor(z / PCELL);
      for (var a = -1; a <= 1; a++) for (var b = -1; b <= 1; b++) { var l = P.grid[(cx + a) + ',' + (cz + b)]; if (!l) continue; for (var q = 0; q < l.length; q++) { var p = l[q]; if (DM.hypot(x - P.x[p], z - P.z[p]) < rr + P.r[p] + 1.4) return true; } }
      return false;
    }
    while (P.n < total && tries++ < total * 10) {
      var i = t.startIdx + 25 + Math.floor(rng() * (N - t.startIdx - 60)), kk = t.K[i];
      if (rng() > 0.32 + Math.min(1, Math.abs(kk) * 70)) continue;                         // more of them where people run wide
      var side = Math.abs(kk) > 0.004 && rng() < 0.68 ? (kk > 0 ? -1 : 1) : (rng() < 0.5 ? -1 : 1);
      var d = half + 3.4 + DM.pow(rng(), 1.7) * 38, x = t.X[i] + t.TZ[i] * side * d, z = t.Z[i] - t.TX[i] * side * d, onCliff = false;
      for (var cq = 0; cq < (t.cliffs || []).length; cq++) { var cc2 = t.cliffs[cq]; if (side * cc2.side > 0 && i >= cc2.i0 - 8 && i <= cc2.i1 + 8 && d > half + cc2.shoulder - 0.5) onCliff = true; }
      if (onCliff) continue;
      var rock = rng() < pRock, r = rock ? 1.1 + DM.pow(rng(), 1.8) * 2.6 : 0.38 + rng() * 0.22;
      if (roadDist(t, x, z, tmp) < half + 2.6 + r * 0.8) continue;
      var ok = true, k;
      for (k = 0; k < t.water.length; k++) { var w = t.water[k], u = (x - w.x) * w.c + (z - w.z) * w.s, ww = -(x - w.x) * w.s + (z - w.z) * w.c; if ((u / w.rx) * (u / w.rx) + (ww / w.rz) * (ww / w.rz) < 1.8) ok = false; }
      for (k = 0; k < t.ramps.length; k++) {
        var rp = t.ramps[k], lx = rp.x + DM.sin(rp.yaw) * (rp.len + rp.Rt + 30), lz = rp.z + DM.cos(rp.yaw) * (rp.len + rp.Rt + 30);
        if (segDist(x, z, rp.x - DM.sin(rp.yaw) * (rp.D0 + 34), rp.z - DM.cos(rp.yaw) * (rp.D0 + 34), lx, lz) < 8 + r) ok = false;    // keep approach and flight path clear
      }
      for (k = 0; k < (t.cuts || []).length; k++) { var cu2 = t.cuts[k]; if (polyNear(cu2, x, z, _pt).d < cu2.w / 2 + 4 + r) ok = false; }
      if (!ok || near(x, z, r)) continue;
      var n = P.n++; P.x.push(x); P.z.push(z); P.r.push(r); P.kind.push(rock ? 1 : 0); P.sc.push(0.8 + rng() * 0.6); P.rot.push(rng() * 6.283);
      P.y.push(terrainH(t, x, z)); P.h.push(rock ? r * 1.0 : 6.5);
      var key = Math.floor(x / PCELL) + ',' + Math.floor(z / PCELL); (P.grid[key] || (P.grid[key] = [])).push(n);
    }
    t.props = P;
  }

  /** pure-pursuit steering bits toward the road ahead (a competent driver); used to judge jumps and by bots */
  function autoSteer(s, t, look) {
    var j = Math.min(t.N - 1, s.idx + Math.round((look || 12) / DS)), dx = t.X[j] - s.x, dz = t.Z[j] - s.z, fx = DM.sin(s.yaw), fz = DM.cos(s.yaw);
    var ang = DM.atan2(dx * fz - dz * fx, dx * fx + dz * fz);
    return ang > 0.03 ? B_RIGHT : (ang < -0.03 ? B_LEFT : 0);
  }
  /** braking-profile target speed along the road (what a sensible driver aims for) */
  function speedProfile(t) {
    if (t._prof) return t._prof;
    var v = new Array(t.N), i;
    for (i = 0; i < t.N; i++) v[i] = Math.min(CAR.vMax - 3, Math.sqrt(CAR.grip * 0.55 / Math.max(Math.abs(t.K[i]), 1e-4)));
    v[t.N - 1] = 0;
    for (i = t.N - 2; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] * v[i + 1] + 2 * CAR.brake * 0.6 * DS));
    return (t._prof = v);
  }
  /** after touchdown: follow the road, lift and brake gently for the next corner */
  function landingPilot(s, t) {
    var vt = speedProfile(t)[Math.min(t.N - 1, s.idx + 4)], b = autoSteer(s, t, 14);
    return b | (s.u < vt ? B_THR : (s.u > vt + 5 ? B_BRK : 0));
  }
  /** what a competent driver does around a jump: flat out on the approach, nose along the flight path in the air, follow the road after touchdown */
  function jumpPilot(s, t, landed) {
    if (!s.grounded && !landed) {
      var wvx = s.u * DM.sin(s.yaw) + s.v * DM.cos(s.yaw), wvz = s.u * DM.cos(s.yaw) - s.v * DM.sin(s.yaw), d = DM.atan2(wvx, wvz) - s.yaw;
      d = DM.atan2(DM.sin(d), DM.cos(d)); return B_THR | (d > 0.05 ? B_RIGHT : (d < -0.05 ? B_LEFT : 0));
    }
    return B_THR | (landed ? autoSteer(s, t, 14) : 0);
  }
  /** a car launched at the ramp at speed U (m/s), lined up with the rock; once airborne a competent driver squares up and follows the road */
  function launchTest(t, r, U) {
    var s = new Sim(t), fx = DM.sin(r.yaw), fz = DM.cos(r.yaw), back = r.D0 + 22;
    s.phase = 'racing'; s.tick = COUNTDOWN_TICKS + 1; s.raceTick = 1;
    s.x = r.x - fx * back; s.z = r.z - fz * back; s.yaw = r.yaw; s.u = U;                    // on the road, lined up with the rock
    var i0 = nearest(t, s.x, s.z), sf = groundAt(t, s.x, s.z, i0, s.surf); s.y = sf.gy; s.gy = sf.gy; s.idx = i0; s.s = sf.s; s._prevS = s.s; s.lat = sf.lat;
    s.nextCk = t.checkpoints.length - 1; s.lastCkIdx = i0;
    var lipX = r.x + fx * r.len, lipZ = r.z + fz * r.len, res = { ok: false, crashed: false }, after = 0;
    for (var k = 0; k < 120 * 12; k++) {
      s.step(jumpPilot(s, t, !!s.lastLanding));
      if (s.events.crash > 0 && !s.lastLanding) res.crashed = true;
      if (s.lastLanding && !res.landed) { res.landed = true; res.landU = (s.lastLanding.x - lipX) * fx + (s.lastLanding.z - lipZ) * fz; res.s = s.lastLanding.s; res.lat = s.lastLanding.lat; res.u = s.lastLanding.u; }
      if (res.landed && ++after > 150) break;
    }
    if (res.landed) { res.rolled = s.rolled; res.damage = s.damage; res.ok = !res.crashed; }
    return res;
  }
  /** pick the ramp height that lands a car at the design speed on the target road, then record how forgiving it is */
  function designRamp(t, r) {
    var half = t.width / 2, U = r.U = 44, why = function (m) { r.fail = m; return false; };
    r.H = clamp(r.Rt * 9.81 * r.len / (2 * U * U), 0.9, 6.4);
    var res = null;
    for (var it = 0; it < 8; it++) {
      res = launchTest(t, r, U);
      if (!res.landed) return why('no landing');
      if (res.crashed) return why('hit something in flight');
      var err = res.landU - r.Rt; if (Math.abs(err) < 3.5) break;
      r.H = clamp(r.H * DM.pow(r.Rt / Math.max(15, res.landU), 0.8), 0.9, 6.4);
    }
    var sj = t.S[r.j];
    if (res.rolled) return why('rolled on landing'); if (res.damage > 0.3) return why('damage ' + res.damage.toFixed(2));
    if (res.s < sj - 25 || res.s > sj + 70) return why('landed at s offset ' + Math.round(res.s - sj));
    if (Math.abs(res.lat) > half + 3) return why('landed off the tarmac lat ' + res.lat.toFixed(1)); if (res.u < 22) return why('lost speed ' + res.u.toFixed(0));
    r.curve = []; var maxS = res.s, minReach = null;
    for (var v = 32; v <= 52; v += 6) {
      var q = launchTest(t, r, v); r.curve.push({ U: v, s: q.landed ? q.s : -1, ok: !!q.ok });
      if (q.landed && v >= U && q.s > maxS) maxS = q.s;
      if (q.landed && q.s >= sj - 25 && minReach === null) minReach = v;
    }
    r.Umin = minReach === null ? U : minReach; r.sLandMax = maxS;
    return true;
  }
  function adjustGates(t) {
    var fin = t.finishIdx, cps = t.checkpoints.slice(0, -1), forb = t.ramps.map(function (r) { return [r.i - 4, Math.min(fin - 25, Math.round(r.sLandMax / DS) + 10)]; }).concat((t.cuts || []).map(function (c) { return [c.i - 4, Math.min(fin - 25, c.j + 10)]; }));
    cps = cps.map(function (g) {
      for (var k = 0; k < forb.length; k++) if (g > forb[k][0] && g < forb[k][1]) return (g - forb[k][0] < forb[k][1] - g) ? forb[k][0] - 1 : forb[k][1] + 1;
      return g;
    }).sort(function (a, b) { return a - b; });
    var out = [];
    cps.forEach(function (g) { if (g < fin - 20 && (!out.length || g - out[out.length - 1] >= 25)) out.push(g); });
    t.checkpoints = out.concat([fin]);
  }
  /** the whole story with the FINAL gates: jump, land, drive on, and the next gate must count (no 'missed gate', no wreck) */
  function endToEnd(t, r) {
    var s = new Sim(t), fx = DM.sin(r.yaw), fz = DM.cos(r.yaw), back = r.D0 + 22, gi = 0;
    while (gi < t.checkpoints.length - 1 && t.checkpoints[gi] <= r.i) gi++;
    s.phase = 'racing'; s.tick = COUNTDOWN_TICKS + 1; s.raceTick = 1; s.x = r.x - fx * back; s.z = r.z - fz * back; s.yaw = r.yaw; s.u = r.U;
    var i0 = nearest(t, s.x, s.z), sf = groundAt(t, s.x, s.z, i0, s.surf); s.y = sf.gy; s.gy = sf.gy; s.idx = i0; s.s = sf.s; s._prevS = s.s; s.lat = sf.lat;
    s.nextCk = gi; s.lastCkIdx = t.checkpoints[Math.max(0, gi - 1)];
    var landedAt = -1;
    for (var k = 0; k < 120 * 16; k++) {
      s.step(landedAt >= 0 && s.tick - landedAt > 150 ? landingPilot(s, t) : jumpPilot(s, t, !!s.lastLanding));
      if (s.lastLanding && landedAt < 0) landedAt = s.tick;
      if (landedAt >= 0 && (s.rolled || s.damage > 0.4 || s.missed || s.recoveries)) return false;
      if (landedAt >= 0 && s.events.ckpt && s.nextCk > gi) return true;
    }
    return false;
  }
  /** a good driver on the road: corners at 75% of the grip and brakes late (the jump has to beat THIS, not a cautious bot) */
  function strongProfile(t) {
    if (t._profS) return t._profS;
    var v = new Array(t.N), i;
    var gf = t.plan ? 0.62 : 0.75, bf = t.plan ? 0.7 : 0.8;       // planned days (Hard and Expert roads: tight and narrow): a more conservative reference driver
    for (i = 0; i < t.N; i++) v[i] = Math.min(CAR.vMax - 1, Math.sqrt(CAR.grip * gf / Math.max(Math.abs(t.K[i]), 1e-4)));
    v[t.N - 1] = 0;
    for (i = t.N - 2; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] * v[i + 1] + 2 * CAR.brake * bf * DS));
    return (t._profS = v);
  }
  function strongPilot(s, t) { var vt = strongProfile(t)[Math.min(t.N - 1, s.idx + 4)], b = autoSteer(s, t, t.plan ? 8 + 0.5 * Math.abs(s.u) : 13); return b | (s.u < vt ? B_THR : (s.u > vt + 2.5 ? B_BRK : 0)); }
  /** seconds the jump saves over staying on the road, between the same two points, for a competent driver at the design speed */
  function jumpGain(t, r) {
    function run(useJump) {
      var s = new Sim(t); s.phase = 'racing'; s.tick = COUNTDOWN_TICKS + 1; s.raceTick = 1;
      var x, z, yaw;
      if (useJump) { x = r.x - DM.sin(r.yaw) * (r.D0 + 22); z = r.z - DM.cos(r.yaw) * (r.D0 + 22); yaw = r.yaw; }
      else { var i1 = Math.max(t.startIdx + 2, r.i - Math.round((r.D0 + 22) / DS)); x = t.X[i1]; z = t.Z[i1]; yaw = DM.atan2(t.TX[i1], t.TZ[i1]); }
      s.x = x; s.z = z; s.yaw = yaw; s.u = r.U;
      var i0 = nearest(t, x, z), sf = groundAt(t, x, z, i0, s.surf); s.y = sf.gy; s.gy = sf.gy; s.idx = i0; s.s = sf.s; s._prevS = s.s; s.lat = sf.lat; s.nextCk = t.checkpoints.length - 1; s.lastCkIdx = i0;
      var target = t.S[r.j] + 80, t0 = s.raceTick;
      for (var k = 0; k < 120 * 40; k++) {
        s.step(useJump ? (s.lastLanding && s.tick - s.lastLanding.tick > 150 ? strongPilot(s, t) : jumpPilot(s, t, !!s.lastLanding)) : strongPilot(s, t));
        if (s.rolled || s.recoveries) return -1;
        if (s.s >= target && s.grounded) return (s.raceTick - t0) * DT;
      }
      return -1;
    }
    var a = run(false), b = run(true);
    return (a < 0 || b < 0) ? -1 : a - b;
  }
  function buildFeatures(t, cands) {
    var rng = mulberry32(hashSeed(t.seedStr + ':feat')), half = t.width / 2;
    t.ramps = cands.map(function (c) {
      var ox = c.ox, oz = c.oz, qx = t.X[c.j], qz = t.Z[c.j];
      var yaw = DM.atan2(qx - ox, qz - oz), len = 10, lipD = DM.hypot(qx - ox, qz - oz) - len;
      return { i: c.i, j: c.j, x: ox, z: oz, yaw: yaw, len: len, wid: 8.4, H: 2, baseY: 0, dS: c.dS, Rt: lipD, D0: c.D0, itemIdx: c.itemIdx };
    });
    var ng = typeof t.raceDate === 'string' && t.raceDate >= GEN_FROM; t.water = []; planPonds(t, rng); t.cuts = planCuts(t, rng, ng); if (ng && POP_CREEK) planCreeks(t); if (t.items) planFords(t); planCliffs(t, rng);
    buildTerrain(t);
    buildProps(t, rng); if (ng && POP_CREEK) addPopRocks(t); if (t.items) addGapRocks(t);
    t.designLog = []; t.ramps = t.ramps.filter(function (r) { var ok = designRamp(t, r); t.designLog.push(ok ? 'ok' : r.fail); return ok; });
    t.baseCheckpoints = t.checkpoints.slice();
    for (var pass = 0; pass < 3 && t.ramps.length; pass++) {
      adjustGates(t);
      var keep = t.ramps.filter(function (r) { return endToEnd(t, r); });
      if (keep.length === t.ramps.length) break;
      t.ramps = keep; t.checkpoints = t.baseCheckpoints.slice();
      if (!keep.length) break;
    }
    t.ramps = t.ramps.filter(function (r) { var it = t.items && t.items[r.itemIdx]; r.gain = jumpGain(t, r); var okg = it ? (r.gain >= it.lo && r.gain <= it.hi) : (r.gain >= MIN_GAIN && r.gain <= MAX_GAIN); if (okg && it) { it.done = true; r.kind = it.kind; } return okg; });          // a shortcut that is not clearly faster (against a STRONG driver) is not worth hiding
    // the trails: keep only the ones a strong driver can take cleanly and that are clearly (but not absurdly) faster
    var cutsBefore = t.cuts.length;
    t.cutLog = [];
    t.cutsRejected = [];
    if (t.items) {                                                // the day plan: each trail-type item takes the first candidate that fits its payoff window
      var keptC = [], droppedI = false;
      t.cuts.forEach(function (cc) {
        var it = t.items[cc.itemIdx], clash = false; keptC.forEach(function (k2) { if (cc.i < k2.j + 60 && cc.j > k2.i - 60) clash = true; });
        if (!it || it.done || clash || (it.kind === 'ford' && !(cc.ford && fordDepthOk(t, cc))) || (it.kind === 'gap' && !cc.gap)) { dropFlavor(t, cc); droppedI = true; t.cutsRejected.push(cc); return; }
        cc.gain = cutGain(t, cc); t.cutLog.push(+cc.gain.toFixed(2));
        if (cc.gain >= it.lo && cc.gain <= it.hi) { keptC.push(cc); it.done = true; cc.kind = it.kind; } else { dropFlavor(t, cc); droppedI = true; t.cutsRejected.push(cc); }
      });
      t.cuts = keptC; if (droppedI) cutsBefore = -1;
    } else if (ng) { var wantN = t.cuts.want || 1, kept = [], dropped = false;
      t.cuts.forEach(function (cc) {
        if (kept.length >= wantN) { dropCreek(t, cc); dropped = true; t.cutsRejected.push(cc); return; }
        cc.gain = cutGain(t, cc); t.cutLog.push(+cc.gain.toFixed(2));
        if (!(cc.gain >= MIN_GAIN && cc.gain <= MAX_GAIN) && cc.pop) { dropCreek(t, cc); dropped = true; buildTerrain(t); cc.gain = cutGain(t, cc); t.cutLog.push(+cc.gain.toFixed(2)); }     // no clean pop: fall back to the plain trail
        if (cc.gain >= MIN_GAIN && cc.gain <= MAX_GAIN) kept.push(cc); else { dropCreek(t, cc); dropped = true; t.cutsRejected.push(cc); }
      });
      t.cuts = kept; if (dropped) cutsBefore = -1;
    } else t.cuts = t.cuts.filter(function (cc) { cc.gain = cutGain(t, cc); t.cutLog.push(+cc.gain.toFixed(2)); var keep = cc.gain >= MIN_GAIN && cc.gain <= MAX_GAIN; if (!keep) t.cutsRejected.push(cc); return keep; });
    if (t.cuts.length !== cutsBefore) buildTerrain(t);
    t.checkpoints = t.baseCheckpoints.slice(); if (t.ramps.length || t.cuts.length) adjustGates(t);      // gates stay out of every shortcut, on trail-only days too
    t.shortcutCount = t.ramps.length + t.cuts.length; t.shortcutKinds = t.ramps.map(function (r) { return r.kind || 'jump'; }).concat(t.cuts.map(function (cc) { return cc.kind || 'trail'; }));
  }

  /* ---------------- vehicle + race simulation ---------------- */
  var COUNTDOWN_TICKS = 360;       // 3 seconds
  var B_THR = 1, B_BRK = 2, B_LEFT = 4, B_RIGHT = 8, B_HB = 16, B_RECOVER = 32;
  var MAX_GAIN = 9.0;                            // ... and not so much that the leaderboard is decided by the shortcut alone
  var MIN_GAIN = 2.0;                            // seconds a hidden shortcut must save a strong driver
  var LAUNCH_MIN = 24, LAUNCH_ASSIST = 44;      // m/s (the speed every rock is designed for, so an assisted jump flies exactly the designed arc)
  var OOB = 140;                   // metres from the road before the car is put back automatically
  var GATE_SLACK = 10;             // a gate only counts if crossed within road half-width + this

  function Sim(track) { this.track = track; this.surf = {}; this.g1 = {}; this.g2 = {}; this.cdTicks = COUNTDOWN_TICKS; this.reset(); }

  Sim.prototype.reset = function () {
    var t = this.track, i = t.startIdx;
    this.x = t.X[i]; this.z = t.Z[i]; this.yaw = DM.atan2(t.TX[i], t.TZ[i]);
    this.u = 0; this.v = 0; this.r = 0; this.steer = 0;
    var sf = groundAt(t, this.x, this.z, i, this.surf);
    this.y = sf.gy; this.gy = sf.gy; this.vy = 0; this.grounded = true; this.airTicks = 0;
    this.idx = i; this.s = sf.s; this.lat = 0; this.gx = 0; this.gz = 0;
    this.tick = 0; this.phase = 'countdown'; this.raceTick = 0;
    this.nextCk = 0; this.lastCkIdx = i; this.finishMs = -1;
    this.ax = 0; this.ay = 0; this.prevBits = 0; this._prevS = undefined;
    this.rolled = false; this.stuck = false; this.arT = 0; this.tumAxis = 0; this.tumBounce = 0; this.ghostTicks = 0; this.rollPeak = 0; this.rollAng = 0; this.rollRate = 0; this.restAng = null; this.rollDir = 1; this.felled = {}; this.felledList = [];
    this.missed = false; this.offroad = 0; this.slideAmt = 0; this.recoveries = 0;
    this.lean = 0; this.leanV = 0; this.leanPeak = 0; this.saves = 0;
    this.damage = 0; this.dents = []; this.crashes = 0; this.dmgSide = 1; this.jumps = 0; this.skipped = 0;
    this.wet = 0; this.wd = 0; this.wetTicks = 0; this.waterTicks = 0; this.launchActive = false; this.launchS = 0; this.lastLanding = null; this.lastImpact = null; this.rockCd = 0;
    this.events = { scrape: 0, bounce: 0, pitch: false, pop: 0, hit: 0, land: 0, ckpt: false, recovered: false, finished: false, go: false, rolled: false, oob: false, fell: false, crash: 0, splash: 0, drown: false, launch: false, jump: 0, save: 0 };
  };

  Sim.prototype.recover = function () {
    var t = this.track, i = this.lastCkIdx;
    this.x = t.X[i]; this.z = t.Z[i]; this.yaw = DM.atan2(t.TX[i], t.TZ[i]);
    this.u = 0; this.v = 0; this.r = 0; this.steer = 0;
    var sf = groundAt(t, this.x, this.z, i, this.surf);
    this.y = sf.gy + 0.1; this.gy = sf.gy; this.vy = 0; this.grounded = false; this.airTicks = 0;
    this.idx = i; this.s = sf.s; this.lat = 0; this.recoveries++; this._prevS = this.s;
    this.rolled = false; this.stuck = false; this.arT = 0; this.tumAxis = 0; this.tumBounce = 0; this.ghostTicks = 0; this.rollPeak = 0; this.rollAng = 0; this.rollRate = 0; this.restAng = null;
    this.wetTicks = 0; this.wet = 0; this.launchActive = false; this.lean = 0; this.leanV = 0; this.leanPeak = 0;
    this.events.recovered = true;
  };

  Sim.prototype.step = function (bits) {
    var SX = this.track.stx === true, CX = SX ? CAR_A : CAR;
    var ev = this.events; ev.hit = 0; ev.land = 0; ev.ckpt = false; ev.recovered = false; ev.finished = false; ev.go = false; ev.rolled = false; ev.oob = false; ev.fell = false;
    var t = this.track, dt = DT, half = t.width / 2;
    var wasGrounded = this.grounded, sPrev = this.s, onRampPrev = this.surf.onRamp, airPrev = this.airTicks, yaw0 = this.yaw;
    ev.scrape = 0; ev.bounce = 0; ev.pitch = false; ev.crash = 0; ev.splash = 0; ev.drown = false; ev.launch = false; ev.jump = 0; ev.save = 0; ev.pop = 0;
    this.tick++;

    if (this.phase === 'countdown') {
      if (this.tick >= this.cdTicks) { this.phase = 'racing'; this.raceTick = 0; ev.go = true; }
      bits = 0;
    } else if (this.phase === 'finished') {
      bits = B_BRK;                  // auto-brake to a stop after the line
    } else if ((bits & B_RECOVER) && !(this.prevBits & B_RECOVER)) {
      this.recover();
    }
    this.prevBits = bits;
    if (this.phase === 'countdown') return ev;                    // parked on the grid: nothing moves (not even a creep on the start slope) until the lights go out
    var racing = this.phase === 'racing';
    if (racing) this.raceTick++;

    var rolled = this.rolled;
    var thr = (bits & B_THR) !== 0, brk = (bits & B_BRK) !== 0, hb = (bits & B_HB) !== 0;
    var tgt = ((bits & B_RIGHT) ? 1 : 0) - ((bits & B_LEFT) ? 1 : 0);
    var thrF = 1, brkF = 1;
    if (bits & 64) {                                               // analog controls (a wheel and pedals, or a gamepad): the input also carries HOW FAR the wheel is turned and each pedal is pressed
      var aq = (bits >> 7) & 31; if (aq > 30) aq = 30; tgt = (aq - 15) / 15;                                   // steering: 31 steps, full left to full right
      var tq = (bits >> 12) & 15, bq = (bits >> 16) & 15; thr = tq > 0; brk = bq > 0; thrF = tq / 15; brkF = bq / 15;       // each pedal: 16 steps, never more than a key held down
    }
    var roll2 = typeof t.raceDate === 'string' && t.raceDate >= ROLL2.from; this.roll2 = roll2;
    var roll3 = typeof t.raceDate === 'string' && t.raceDate >= ROLL3.from; this.roll3 = roll3;
    var hb2 = typeof t.raceDate === 'string' && t.raceDate >= HB2.from; this.hb2 = hb2;
    var d3 = hb2 && (t.d3 === true || (typeof t.raceDate === 'string' && t.raceDate >= DRIFT3.from)); this.d3on = d3; this.c3on = t.c3 === true || (typeof t.raceDate === 'string' && t.raceDate >= CRASH3.from); this.c4on = t.c4 === true || (typeof t.raceDate === 'string' && t.raceDate >= CRASH4.from); if (!this.felled) { this.felled = {}; this.felledList = []; } this.c2on = t.c2 === true || (typeof t.raceDate === 'string' && t.raceDate >= CRASH2.from);       /* (t.c2: the practice-only test switch, used before the start date; the server never sets it) */       // (v31) the drift can be held and steered
    var rev2 = typeof t.raceDate === 'string' && t.raceDate >= REV2.from;
    var tc = 1;                                                    // tyre contact while rolling: 1 on the wheels, 0 on its side or roof, nothing in the air
    if (rolled) { if (roll2 && !this.stuck) { tc = this.grounded ? clamp((DM.cos(this.rollAng) - 0.1) / 0.5, 0, 1) : 0; } else { thr = false; brk = false; hb = false; tgt = 0; } }
    var u = this.u, v = this.v, r = this.r;
    var au = Math.abs(u);
    var lock = 0, drift = 0;
    if (hb2) {                                                      // the rear wheels lock over ~0.1 s and spin back up over ~0.5 s; the tyres stay hot (sliding) for a while after
      var hl = this.hbLock || 0; hl += clamp((hb ? 1 : 0) - hl, -dt / 0.3, hb ? dt / 0.14 : dt / 0.3); this.hbLock = hl;
      var asl = Math.abs(this.slipR || 0), holding = (thr || (d3 && (this.wspin || 0) > 2)) && !brk && asl > (d3 ? 0.149 : 0.19) && asl < (d3 ? 1.022 : 0.62) && (this.drift || 0) > 0.5;       // still sliding with the throttle on: the drift goes on
      this.drift = hl > 0.25 ? 1 : (holding ? 1 : Math.max(0, (this.drift || 0) - dt / (d3 ? 0.5 : 0.7))); lock = hl; drift = this.drift;
    }

    // surface under the car (from last tick): tarmac -> dirt shoulder -> grass
    var off = smoothstep(0, 6, Math.max(0, Math.abs(this.lat) - half)); if (off > 0 && t.cuts && t.cuts.length) off *= smoothstep(t.cuts[0].w / 2 - 0.5, t.cuts[0].w / 2 + 3.5, cutDist(t, this.x, this.z)); this.offroad = off;
    var gs = 1 - (SX ? 0.12 : 0.38) * off;
    var wet = this.wet || 0; gs *= 1 - 0.62 * wet; var dmg = this.damage || 0;

    // --- steering (speed-sensitive, rate limited) ---
    var rate = (tgt !== 0 && Math.sign(tgt) === Math.sign(this.steer || tgt)) ? ((t.drift === true || t.gt3 === true) ? 7.0 : 4.6) : ((t.drift === true || t.gt3 === true) ? 10.0 : 8.0);       // (drift car: a quicker steering rack; the race is unchanged)
    var d = tgt - this.steer, step = rate * dt;
    this.steer += clamp(d, -step, step);
    var lim = (CAR.steerMax / (1 + DM.pow(au / CAR.steerSpeed, 1.5)) + CAR.steerMin) * ((SX && !(t.drift === true || t.gt3 === true)) ? 1.45 / (1 + DM.pow(Math.max(0, au - 60) / 30, 2)) : 1);
    if (drift > 0) lim += drift * 0.45 * clamp(Math.abs(v) / Math.max(au, 6) - 0.08, 0, 0.7);
    if (d3 && drift > 0 && this.steer * v > 0) lim = Math.max(lim, drift * Math.min(0.8, Math.atan(Math.abs(v) / Math.max(au, 6)) * 0.957)); /* (v31) opposite lock reaches the direction the car is actually travelling, so countersteering brings it back */       // a sliding car needs the wheels turned well past the usual speed limit to catch it
    var delta = this.steer * lim * tc;

    // --- longitudinal force request ---
    var acc = 0, drive = 0;
    if (thr && !brk) {
      if (u >= -0.5) {
        drive = CX.engine * (1 - DM.pow(Math.max(u, 0) / CX.vMax, 2.2));
        drive = Math.min(drive, CX.tractionLaunch) * (0.6 + 0.4 * gs) * (1 - (this.c2on ? 0 : 0.22) * dmg) * (1 - 0.35 * wet) * (1 - 0.8 * lock);
        acc += drive * tc * thrF;
      } else acc += CX.brake * gs * tc * thrF;
    } else if (brk) {
      if (u > 0.4) acc -= CX.brake * (0.5 + 0.5 * gs) * tc * brkF;
      else acc -= (CAR.reverseAcc + (rev2 ? 3.4 * off : 0)) * Math.max(0, 1 - DM.pow(Math.max(-u, 0) / CAR.vReverse, 1.5)) * tc * brkF;       // (v30) reverse gear pulls harder on grass and dirt, so a car that has left the road can back out
    }
    if (!thr && !brk && au > 0.05) acc -= Math.sign(u) * CAR.engineBrake;
    if (au > 0.05) acc -= Math.sign(u) * (CAR.rollRes + CX.drag * au * au + 4.2 * off + wet * (7 + au * 0.32));
    if (hb && !hb2) acc -= Math.sign(u) * CAR.handbrakeDecel;
    if (!thr && !brk || hb) {
      var maxDec = au / dt;
      if (Math.sign(acc) !== Math.sign(u) && Math.abs(acc) > maxDec && u !== 0) acc = -Math.sign(u) * maxDec;
    }
    if (brk && !thr && u > 0.05) { var md = u / dt; if (-acc > md) acc = -md; }

    // --- tyre model (bicycle with saturating tyres + load transfer) ---
    var gripOn = this.grounded ? (rolled ? ((roll2 && !this.stuck) ? tc : 0) : 1) : 0;       // while it rolls, grip follows how much of the tyres is still on the ground (the original: none at all)
    var nF = clamp(CAR.frontShare - this.ax * CAR.cgHeight / (9.81 * CAR.wheelbase), 0.22, 0.8);
    if (d3 && brk && !thr) nF = Math.min(nF, CAR.frontShare + 0.06);       /* (v31) race-car braking: anti-lock brakes and brake balance keep the rear planted, so braking into a corner turns the car in a little instead of swinging the tail round */
    var nR = 1 - nF;
    var usage = clamp(Math.abs(acc) / (CAR.grip * 1.15), 0, 0.85);
    var circle = Math.sqrt(1 - usage * usage);
    var DF = CAR.grip * nF * circle * gripOn * gs * (SX ? 1 + 0.5 * smoothstep(25, 75, au) : 1);
    var DR = CAR.grip * nR * circle * gripOn * gs * (SX ? 1 + 0.5 * smoothstep(25, 75, au) : 1);
    if (hb && !hb2) DR *= CAR.handbrakeRear;
    else if (thr) DR *= 1 - 0.22 * clamp(1 - au / 38, 0, 1) * Math.min(1, Math.abs(delta) / 0.25 + 0.2);
    DR *= 1 - (d3 ? 0.5 : 0.80) * lock * (1 - 0.45 * smoothstep(15, 40, au));       // the rear wheels lose their side grip smoothly as they lock (it was 74% off at once); a fast car resists rotating more
    var dfs = drift * (1 - 0.4 * smoothstep(18, 42, au));       // the hot-tyre effects fade as the car gets fast (a fast car is harder to rotate)
    var ws = 0; if (d3) { ws = this.wspin || 0; var wt = (thr && !brk) ? clamp((thrF - 0.1) / 0.9, 0, 1) * clamp(0.548 * (CX.vMax * 1.05 - au), 3, 17.111) : 0; ws += clamp(wt - ws, -dt * 43.741, dt * 73.81); this.wspin = ws; }       /* (v31) rear wheelspin, in metres a second faster than the road: the throttle spins the wheels up (as far as the engine can at this speed) and they slow again when you lift */
      if (drift > 0) { DR *= 1 - (d3 ? 0.05 : 0.16) * dfs; if (d3) { var sxn = ws / Math.max(au, 6) / 0.15, syn = Math.abs(this.slipR || 0) / 0.256, sg = Math.sqrt(sxn * sxn + syn * syn); DR *= 1 - dfs * (sg > 1e-6 ? 1 - Math.max(syn, 0.15 * sg) / sg : 0); }       /* (v31) a tyre has one budget of grip: the more of it the spinning wheel spends pushing the car forward, the less is left to hold it sideways. So the throttle sets the angle of a slide, most of all when the angle is small */ else if (thr) DR *= 1 - 0.38 * dfs * clamp(drive / 6, 0.4, 1); }       // hot, sliding rear tyres give less, and the throttle keeps them sliding
    var mov = clamp(au / 2.5, 0, 1);
    var cd = DM.cos(delta), sd = DM.sin(delta);
    var vf = v + CAR.a1 * r, vrw = v - CAR.a2 * r;
    var latF = -u * sd + vf * cd, lonF = u * cd + vf * sd;
    var alF = DM.atan2(latF, Math.max(Math.abs(lonF), 3));
    var alR = DM.atan2(vrw, Math.max(au, 3));
    var ayF = -DF * DM.sin(1.35 * DM.atan(9 * alF)) * cd * mov;
    var ayR = -DR * DM.sin((1.35 + 0.2 * dfs) * DM.atan(9 * alR)) * mov, accHB = 0;       // (while drifting the rear tyre force falls away faster once it is past its peak)
    if (lock > 0) {                                                // locked rear wheels: the braking force is friction against the way the rear contact patch is moving (and the side grip was already cut above, smoothly, as the lock built)
      var DRk = CAR.grip * nR * 0.62 * gripOn * gs, spR = Math.max(DM.hypot(u, vrw), 1);
      accHB = -DRk * (u / spR) * lock * mov; var capHB = au / dt * 0.9; if (Math.abs(accHB) > capHB) accHB = Math.sign(accHB) * capHB;
    }

    // gravity along the slope (road or terrain)
    var fx0 = DM.sin(this.yaw), fz0 = DM.cos(this.yaw), sl = this.grounded ? 9.81 : 0;
    var du = acc + accHB + v * r - sl * (this.gx * fx0 + this.gz * fz0);
    var dv = ayF + ayR - u * r - sl * (this.gx * fz0 - this.gz * fx0);
    var dr = (CAR.a1 * ayF - CAR.a2 * ayR) / CAR.kz - r * (0.35 + 0.03 * au + (SX ? 0.03 * Math.max(0, au - 30) : 0)) * (1 - (d3 ? 0.102 : 0.35) * dfs) - (d3 ? r * Math.abs(r) * 1.2 * drift : 0);       // (less yaw damping while drifting, so a slide is not pulled straight at once)
    var low = clamp(1 - au / 4, 0, 1);
    if (!rolled) { dv -= v * low * 9; dr -= r * low * 5; }
    if (dmg > 0 && this.grounded) dr += this.dmgSide * (this.c2on ? 0 : 0.2) * dmg * clamp(au / 22, 0, 1);       // a crumpled corner drags the car to one side
    if (!wasGrounded) { du = 0; dv = 0; dr = (this.steer * 0.9 * smoothstep(40, 100, airPrev) - r) * 3.0; }     // in the air: no tyres, no engine; after a third of a second the wheel swings the nose so you can square up (small crest hops are unaffected)

    var dfx = (t.drift === true || t.gt3 === true) && wasGrounded && !rolled;       // the drift course drives on the real four-tyre model (driftDyn); everything else on this line is the race model, unchanged
    if (dfx) {                                                      // the ground under each of the four wheels, measured against the plane the car sits on: bumps, dips and the kerbs at the edge of the circuit
      if (!this.sG) { this.sG = [0, 0, 0, 0]; this.sGo = [{}, {}, {}, {}]; }
      var WXs = [DCAR.a1, DCAR.a1, -DCAR.a2, -DCAR.a2], WYs = [DCAR.track / 2, -DCAR.track / 2, DCAR.track / 2, -DCAR.track / 2], wi2, kI = clamp(this.idx, 0, t.N - 1);
      var gz4 = [0, 0, 0, 0], kb4 = [0, 0, 0, 0];
      var wOn = false; if (t.wat2 === true && t.water && t.water.length) { if (!this.dWat) this.dWat = [0, 0, 0, 0]; var wsg = this.u >= 0 ? 3.4 : -3.4; wOn = (this.wd || 0) > 0 || this.dWat[0] > 0 || this.dWat[1] > 0 || this.dWat[2] > 0 || this.dWat[3] > 0 || waterDepthAt(t, this.x + fx0 * wsg, this.z + fz0 * wsg) > 0; if (!this.grounded && this.y > _wy + 0.45) wOn = false; }       /* only look under each wheel when the car is in, or about to reach, water */
      var sf2 = t.surf ? (this.sSf || (this.sSf = { h: 0, mu: 1, drag: 0, kind: 0 })) : null, dragS = 0; if (!this.dMuW) { this.dMuW = [1, 1, 1, 1]; this.sKind = [0, 0, 0, 0]; } if (sf2 && !this.dDrW) { this.dDrW = [0, 0, 0, 0]; this.dFxB = [0, 0, 0, 0]; this.dFyB = [0, 0, 0, 0]; }
      for (wi2 = 0; wi2 < 4; wi2++) { var wdx = fx0 * WXs[wi2] + fz0 * WYs[wi2], wdz = fz0 * WXs[wi2] - fx0 * WYs[wi2]; gz4[wi2] = groundAt(t, this.x + wdx, this.z + wdz, this.idx, this.sGo[wi2]).gy - this.gy;
        if (sf2) { sf2.spd = Math.abs(this.u); surfAt(t, kI, this.lat + wdx * t.TZ[kI] - wdz * t.TX[kI], t.S[kI] + wdx * t.TX[kI] + wdz * t.TZ[kI], sf2); kb4[wi2] = sf2.h; this.dMuW[wi2] = sf2.mu; var rawO = smoothstep(0, 6, Math.max(0, Math.abs(this.lat) - half)); if (rawO > 0 && this.offroad < rawO) { var cf2 = this.offroad / rawO; this.dMuW[wi2] = 0.82 + (sf2.mu - 0.82) * cf2; sf2.drag *= cf2; sf2.kind = cf2 < 0.5 ? 14 : sf2.kind; }       /* on a marked short cut the ground is packed dirt, whatever lies either side of it */ this.sKind[wi2] = sf2.kind; this.dDrW[wi2] = sf2.drag;
          if (wOn) { var dW4 = waterDepthAt(t, this.x + wdx, this.z + wdz); this.dWat[wi2] = dW4; if (dW4 > 0) { this.dMuW[wi2] *= (1 - 0.3 * smoothstep(0.01, 0.05, dW4)) * (1 - 0.65 * smoothstep(0.03, 0.15, dW4) * smoothstep(10, 28, Math.abs(this.u))); this.sKind[wi2] = 15; } } else if (this.dWat) this.dWat[wi2] = 0;       /* (v43) WATER under THIS wheel: a wet tire grips less, and above about 35 km/h in standing water it starts to ride up on the water and lets go (aquaplaning), the more so the deeper and faster */
          continue; }
        var latW = Math.abs(this.lat + wdx * t.TZ[kI] - wdz * t.TX[kI]) - half; if ((t.drift === true || t.look === 'circuit') && latW > -0.15 && latW < DCAR.kerbW) kb4[wi2] = DCAR.kerbH * smoothstep(-0.15, 0.1, latW) * (1 - smoothstep(DCAR.kerbW - 0.3, DCAR.kerbW, latW)); }
      // the road's own slope, crest or camber is not a bump: the body rides on the plane the four contact patches make, followed with a short lag (0.1 s). Only what is quicker than that (a bump, a dip, a rut) and the kerbs work the suspension. (Measuring against the slope at the car's centre alone read the road's 3 m facets as up to 17 mm of unevenness on smooth tarmac.)
      var plH = (gz4[0] + gz4[1] + gz4[2] + gz4[3]) / 4, plA = ((gz4[0] + gz4[1]) - (gz4[2] + gz4[3])) / 2 / (DCAR.a1 + DCAR.a2), plB = ((gz4[0] + gz4[2]) - (gz4[1] + gz4[3])) / 2 / DCAR.track, xm = (DCAR.a1 - DCAR.a2) / 2;
      if (!this.sPl) this.sPl = [plH, plA, plB]; else { var kp = Math.min(1, dt / 0.1); this.sPl[0] += (plH - this.sPl[0]) * kp; this.sPl[1] += (plA - this.sPl[1]) * kp; this.sPl[2] += (plB - this.sPl[2]) * kp; }
      for (wi2 = 0; wi2 < 4; wi2++) this.sG[wi2] = clamp(gz4[wi2] - (this.sPl[0] + this.sPl[1] * (WXs[wi2] - xm) + this.sPl[2] * WYs[wi2]) + kb4[wi2], -0.25, 0.25);
      this.dCfg = t.drift === true ? (t.drift2 === true ? (t.drift4 === true ? DCAR_DRIFT4 : DCAR_DRIFT2) : DCAR) : (t.race3 === true ? DCAR_RACE3 : (t.race2 === true ? DCAR_RACE2 : DCAR_RACE));
      this.dBoth = t.wat2 === true && !!thr && !!brk;
      driftDyn(this, this.u, this.v, this.r, this.steer, thr && !brk ? thrF * (t.wat2 === true ? 1 - 0.6 * smoothstep(0.45, 0.9, this.wd || 0) : 1) : 0, brk ? brkF : 0, lock, (t.surf ? (t.wat2 === true ? 1 - 0.5 * smoothstep(0.6, 1.0, this.wd || 0) : 1 - 0.62 * wet) : Math.max(gs, 0.74)) * gripOn, t.surf ? 0 : 1.3 * off, sl * (this.gx * fx0 + this.gz * fz0), sl * (this.gx * fz0 - this.gz * fx0), dt, tgt === 0); u = this.dU; v = this.dV; r = this.dR; }
    else { u += du * dt; v += dv * dt; r += dr * dt; }
    if (u > (SX ? TOPV : CAR.vMax)) u = SX ? TOPV : CAR.vMax;
    this.ax = acc + accHB; this.ay = ayF + ayR; this.slipR = alR;
    if (dfx) { this.ax = this.dAxNow; this.ay = this.dAyNow; this.slipR = this.dSlipR; this.wspin = Math.max(0, (this.dw[2] + this.dw[3]) / 2 * DCAR.wheelR - u); this.drift = Math.abs(this.dBeta) > 0.12 || this.wspin > 3 ? 1 : 0; } else if ((t.drift === true || t.gt3 === true) && this.dw) { var wfree = u / DCAR.wheelR; this.dw[0] = this.dw[1] = this.dw[2] = this.dw[3] = wfree; }
    this.slideAmt = Math.abs(v) / Math.max(5, au);

    // --- tumbling ---
    if (rolled) {
      var sp = DM.hypot(u, v);
      if (sp > 1e-6) { var ns = Math.max(0, sp - (this.grounded ? 14 * (roll2 ? 1 - 0.85 * tc : 1) : 2) * dt); u *= ns / sp; v *= ns / sp; }       // tyres on the ground slide far less than a body does
      if (roll3 && this.grounded && tc < 0.5 && sp > 4) ev.scrape = sp;       // body or roof on the ground: sparks and dust
      r *= roll3 ? (this.grounded ? 1 - 0.9 * dt * (1 - tc) : 0.999) : (roll2 ? 1 - 0.02 * (1 - tc) : 0.98);       // (v29) the spin it was given goes on in the air and is scrubbed off by the ground
      if (roll2) {
        var wa2 = this.rollAng - 2 * Math.PI * Math.round(this.rollAng / (2 * Math.PI)), aw2 = Math.abs(wa2);      // how far the body is from wheels-down
        if (aw2 > this.rollPeak) this.rollPeak = aw2;
        if (this.grounded && this.rollPeak > 1.05 && aw2 < 0.96) {      // it has really gone over and the tyres are back on the ground: the roll ENDS right there, no settling, no second flip
          this.rolled = false; this.rollAng = 0; this.rollRate = 0; this.restAng = null; this.lean = 0; this.leanV = 0; this.rollPeak = 0;
        } else if (this.restAng === null && (Math.abs(this.rollRate) > 0.5 || !this.grounded)) {
          this.rollAng += this.rollRate * dt; this.rollRate *= DM.exp(-1.0 * dt);
        } else {
          if (this.restAng === null) {                                 // wheels and roof are the only stable resting places: it falls whichever way it is past
            var wh = DM.cos(this.rollAng) >= 0;
            this.restAng = wh ? Math.round(this.rollAng / (2 * Math.PI)) * 2 * Math.PI : Math.round((this.rollAng - Math.PI) / (2 * Math.PI)) * 2 * Math.PI + Math.PI; this.rollRate = 0;
            if (wh && this.grounded) this.rollAng = this.restAng;        // came to rest over its wheels with the tyres down: straight back to driving
          }
          this.rollAng += (this.restAng - this.rollAng) * Math.min(1, dt * 9);
          if (this.grounded && Math.abs(this.restAng - this.rollAng) < 0.05) {
            var mq = ((this.restAng % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
            if (mq < 1e-6 || Math.abs(mq - 2 * Math.PI) < 1e-6) { this.rolled = false; this.rollAng = 0; this.rollRate = 0; this.restAng = null; this.lean = 0; this.leanV = 0; }     // back on its wheels: just a car
            else { this.stuck = true; if (SX && !(t.drift === true || t.gt3 === true) && (this.arT = (this.arT || 0) + 1) > 100) { this.arT = 0; this.rolled = false; this.stuck = false; this.rollAng = 0; this.rollRate = 0; this.restAng = null; this.lean = 0; this.leanV = 0; this.rollPeak = 0; u *= 0.5; v = 0; r = 0; } }                                    // on its roof: no power, press R
          }
        }
      } else if (this.restAng === null && Math.abs(this.rollRate) > 0.5) {
        this.rollAng += this.rollRate * dt; this.rollRate *= DM.exp(-1.0 * dt);
      } else {
        var rollFix = typeof t.raceDate === 'string' && t.raceDate >= ROLLFIX.from;
        if (this.restAng === null) {
          var q = Math.round(this.rollAng / (Math.PI / 2)) * (Math.PI / 2);
          var m = ((q % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
          if ((m < 1e-6 || Math.abs(m - 2 * Math.PI) < 1e-6) && !rollFix) q += this.rollDir * Math.PI / 2;       // (original) never let it settle on its wheels
          this.restAng = q; this.rollRate = 0;
        }
        this.rollAng += (this.restAng - this.rollAng) * Math.min(1, dt * 9);
        if (rollFix && this.grounded && Math.abs(this.restAng - this.rollAng) < 0.05) {                         // settled: if that is wheels-down, it is just a car again
          var mm = ((this.restAng % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
          if (mm < 1e-6 || Math.abs(mm - 2 * Math.PI) < 1e-6) { this.rolled = false; this.stuck = false; this.rollPeak = 0; this.rollAng = 0; this.rollRate = 0; this.restAng = null; this.lean = 0; this.leanV = 0; }
        }
      }
    }

    // --- integrate position ---
    this.yaw += r * dt;
    var fx = DM.sin(this.yaw), fz = DM.cos(this.yaw), rx = fz, rz = -fx;
    if (!wasGrounded) {                                          // airborne: the car turns, the path through the air does not
      var wvx0 = u * DM.sin(yaw0) + v * DM.cos(yaw0), wvz0 = u * DM.cos(yaw0) - v * DM.sin(yaw0);
      u = wvx0 * fx + wvz0 * fz; v = wvx0 * fz - wvz0 * fx;
    }
    this.x += (u * fx + v * rx) * dt;
    this.z += (u * fz + v * rz) * dt;
    this.u = u; this.v = v; this.r = r;
    if (t.props && t.props.n) { this.collide(t, ev); u = this.u; v = this.v; r = this.r; }

    // --- ground / vertical ---
    var prevGy = this.gy;
    var sf = groundAt(t, this.x, this.z, this.idx, this.surf);
    if (typeof t.raceDate === 'string' && t.raceDate >= GROUND2.from) {                       // the search is anchored to where the car last was: if that stretch is far, is there a clearly nearer road elsewhere (the course passes near itself)?
      var dW = DM.hypot(sf.lat, sf.along);
      if (dW > half + 1.5) { var ni = nearest(t, this.x, this.z); if (ni !== sf.idx && DM.hypot(this.x - t.X[ni], this.z - t.Z[ni]) <= half + 1 && DM.hypot(this.x - t.X[ni], this.z - t.Z[ni]) + 3 < dW) sf = groundAt(t, this.x, this.z, ni, this.surf); }       // only when the car is ON another road (inside its edge) that the anchored search missed: driving off-road between stretches is left exactly as it was
    }
    var wd = (t.water && t.water.length) ? waterDepthAt(t, this.x, this.z) : 0;
    if (wd > 0 && !this.grounded && this.y > _wy + 0.45 && typeof t.raceDate === 'string' && t.raceDate >= JUMP.from) wd = 0;          // (v28) a car flying over the water is not in it: no splash, no drag, no drowning while it is clear above the surface
    if (wd > 0.95) sf.gy = Math.max(sf.gy, _wy - 0.5);          // deep water: the car floats
    var gv = (sf.gy - prevGy) / dt; if (!isFinite(gv) || Math.abs(gv) > 40) gv = 0;
    var gvT = gv; if (typeof t.raceDate === 'string' && t.raceDate >= NOHOP.from) { this.gvF = (this.gvF || 0) + (gv - (this.gvF || 0)) * Math.min(1, dt / 0.22); if (!sf.onRamp && gv > 0) gvT = Math.min(gv, Math.max(0, this.gvF) + 0.5); }       /* (v34) the suspension soaks up a lip, a bank edge or a rut: only a climb that lasts (a real ramp, a long crest) throws the car upward. A sharp edge at the side of the road used to kick it a metre into the air */
    this.gy = sf.gy;
    this.vy -= 9.81 * dt; this.y += this.vy * dt;
    if (this.y <= sf.gy + 0.04) {
      if (!this.grounded && this.airTicks > 12) ev.land = Math.max(0, gv - this.vy);
      var tvi = gv - this.vy;
      if (roll3 && rolled && !this.stuck && !this.grounded && this.airTicks > 4 && tvi > 2.5 && this.tumBounce < 2) {       // (v29) a tumbling car bounces: up again with part of the impact, losing a little speed and spin each time
        this.tumBounce++; ev.bounce = tvi; this.y = sf.gy + 0.08; this.vy = gv + Math.min(4.6, 0.42 * tvi); this.airTicks = 0; this.rollRate *= 0.93; u *= 0.97; v *= 0.97;
      } else { this.y = sf.gy; this.vy = gvT; this.grounded = true; this.airTicks = 0; }
    } else { this.grounded = false; this.airTicks++; }
    var lat = sf.lat;
    this.u = u; this.v = v; this.r = r; this.lat = lat;
    this.idx = sf.idx; this.s = sf.s;
    var wetNow = smoothstep(0.08, 0.7, wd);
    if (wetNow > 0.18 && (this.wet || 0) <= 0.18 && au > 6) ev.splash = au;
    this.wet = wetNow; this.wd = wd;
    if (wd > 1.05) this.wetTicks++; else this.wetTicks = Math.max(0, this.wetTicks - 2);
    if (wasGrounded && !this.grounded && onRampPrev) {
      this.launchActive = true; this.launchS = sPrev; ev.launch = true;
      if (!this.c2on && this.u > LAUNCH_MIN && this.u < LAUNCH_ASSIST) { var ka = LAUNCH_ASSIST / this.u; this.u = LAUNCH_ASSIST; this.vy *= ka; }      // the rock launches anyone who reaches it at a fair speed as if at its design speed: it is a shortcut, not a test of nerve
    }
    if (!wasGrounded && this.grounded) {
      if (ev.land > 11) { this.damage = Math.min(1, this.damage + clamp((ev.land - 11) / 26, 0, 0.35)); this.crashes++; ev.crash = Math.max(ev.crash, ev.land * 0.6); }
      if (this.launchActive) {
        this.launchActive = false; var skipped = this.s - this.launchS;
        this.lastLanding = { x: this.x, z: this.z, s: this.s, lat: lat, u: u, tick: this.tick };
        if (airPrev >= 24 && skipped > 40) { this.jumps++; this.skipped += skipped; ev.jump = skipped; }
      }
    }

    // slope of the ground under the car (used next tick, and by the renderer)
    var g1 = groundAt(t, this.x + 0.8, this.z, sf.idx, this.g1), g2 = groundAt(t, this.x, this.z + 0.8, sf.idx, this.g2);
    this.gx = (g1.gy - sf.gy) / 0.8; this.gz = (g2.gy - sf.gy) / 0.8;
    var gm = DM.hypot(this.gx, this.gz); if (gm > 1.2) { this.gx *= 1.2 / gm; this.gz *= 1.2 / gm; }          // a ramp lip or pond bank is a cliff, not a slope

    // --- body roll. The car LEANS with lateral g, when it digs in sideways off the tarmac, and on cross-slopes. It only goes over once it is past the
    //     tipping point and still falling; until then easing off / steering into the slide brings it back (that is a "save"). ---
    if (this.rolled) { this.lean = this.rollAng; this.leanV = 0; }
    else if (!this.grounded || sf.onRamp) { this.leanV *= DM.exp(-3 * dt); this.lean += this.leanV * dt; }      // in the air the body keeps its attitude
    else {
      var vlat = Math.abs(v), crossS = this.gx * fz - this.gz * fx, offNow = smoothstep(0, 6, Math.max(0, Math.abs(lat) - half)); if (offNow > 0 && t.cuts && t.cuts.length) offNow *= smoothstep(t.cuts[0].w / 2 - 0.5, t.cuts[0].w / 2 + 3.5, cutDist(t, this.x, this.z));
      var trip = -(v > 0 ? 1 : -1) * clamp(vlat - 4, 0, 24) * offNow * 0.034 * clamp(au / 8, 0, 1);               // dug-in wheels: the body wants to go over in the direction of the slide
      if (ev.land > 3 && vlat > 3) this.leanV += -(v > 0 ? 1 : -1) * clamp(ev.land, 0, 25) * (this.c3on ? 0.028 : 0.045);               // landing sideways
      var d3r = this.hb2 && (t.d3 === true || (typeof t.raceDate === 'string' && t.raceDate >= DRIFT3.from));       /* (v31) a low, wide race car: it rolls less in a corner, and sliding sideways over grass or dirt no longer trips it onto its roof. Steep banks and hard hits still can */
      var tgtL = ((t.drift === true || t.gt3 === true) ? this.ay * 0.0050 : (this.ay * (d3r ? 0.0042 : 0.0070) + this.steer * (d3r ? 0.12 : 0.24) * clamp(au / 15, 0, 1) * clamp((vlat - 1.5) / 5, 0, 1)) * (SX ? 3.6 : 1)) + DM.atan(crossS) * 0.9 * (0.4 + 0.6 * offNow) + trip * (d3r ? 0.4 : 1);   // steering moves weight: into the slide lifts the body back, the wrong way tips it further
      this.leanV += (16 * (tgtL - this.lean) - 5.5 * this.leanV) * dt; this.lean += this.leanV * dt;
      var aL = Math.abs(this.lean);
      var TS = (SX && !(t.drift === true || t.gt3 === true)) ? 1.2 : 1; if (racing && ((aL > TS * (this.c3on ? 0.72 : 0.58) && this.lean * this.leanV > (this.c3on ? 0.45 : 0.3)) || aL > TS * (this.c3on ? 1.04 : 0.92))) this.tip(this.lean >= 0 ? 1 : -1, ev);
      else {
        if (aL > this.leanPeak) this.leanPeak = aL;
        if (this.leanPeak > 0.36 && aL < 0.14) { this.saves++; ev.save = this.leanPeak; this.leanPeak = 0; }
        else if (aL < 0.1 && this.leanPeak <= 0.36) this.leanPeak = 0;
      }
    }

    // --- out of bounds: put the car back automatically ---
    if (racing && this.y < sf.y - 14 && Math.abs(lat) > half && !t.air2) { this.recover(); ev.fell = true; return ev; }      // went over a cliff: put back on the road
    if (racing && Math.abs(lat) > OOB) { this.recover(); ev.oob = true; return ev; }
    if (racing && this.wetTicks > 140) { this.recover(); ev.drown = true; return ev; }      // sunk in deep water: put back on the road

    // --- gates (strict order; must be crossed on the course, without skipping along the grass) ---
    if (racing) {
      var ci = t.checkpoints[this.nextCk], cs = t.S[ci];
      var prevS = this._prevS === undefined ? this.s : this._prevS;
      var gx0 = this.x - t.X[ci], gz0 = this.z - t.Z[ci], gdA = gx0 * t.TX[ci] + gz0 * t.TZ[ci], gdL = gx0 * t.TZ[ci] - gz0 * t.TX[ci];       /* (v32) a gate also counts when the car physically drives through it: coming off a shortcut, the car's place along the road can jump forward past the gate in one step, and the gate it had just driven through was then called missed */
      var gGeo = this.c2on && this._gci === ci && this._gd < 0 && gdA >= 0 && gdA - this._gd < 12 && Math.abs(gdL) <= half + GATE_SLACK; this._gd = gdA; this._gci = ci;
      if (gGeo || (prevS < cs && this.s >= cs && Math.abs(this.s - prevS) < 12 && Math.abs(lat) <= half + GATE_SLACK)) {
        this.lastCkIdx = ci; ev.ckpt = true;
        if (this.nextCk === t.checkpoints.length - 1) {
          var span = this.s - prevS, frac = span > 1e-6 ? clamp((cs - prevS) / span, 0, 1) : 1;
          this.finishMs = Math.round((this.raceTick - 1 + frac) * dt * 1000);
          this.phase = 'finished'; ev.finished = true;
        }
        this.nextCk++;
      }
      this.missed = this.phase === 'racing' && this.grounded && this.s > t.S[t.checkpoints[this.nextCk]] + 10;
    }
    this._prevS = this.s;
    return ev;
  };

  /** past the point of no return: start the tumble from the current lean, in the direction it was falling */
  Sim.prototype.tip = function (dirL, ev) {
    var au = Math.abs(this.u);
    this.rolled = true; this.rollDir = dirL; this.restAng = null; this.rollAng = this.lean;
    this.rollPeak = 0;
    this.rollRate = this.roll2 ? dirL * clamp(0.4 + Math.abs(this.leanV) * 0.9 + au * 0.06, 0.6, 8) : dirL * clamp(3.2 + Math.abs(this.leanV) * 1.0 + au * 0.04, 3.5, 8);
    if (this.roll3) {                                             // (v29) it goes over the way it was already skidding, so it also slides sideways and starts to spin, and it is thrown up higher the faster it was going
      var sg = Math.abs(this.v) > 0.5 ? (this.v > 0 ? 1 : -1) : dirL;
      this.vy += 2.4 + 0.035 * au; this.y = Math.max(this.y, this.gy + 0.14); this.v += sg * clamp(0.10 * au, 0.5, 4.5); this.r = clamp(this.r + sg * clamp(0.022 * au, 0.1, 0.8), -3, 3); this.tumBounce = 0; this.tumAxis = 0;
    } else this.vy += 2.4;
    this.grounded = false; this.airTicks = 0; ev.rolled = true;
  };
  /** (v29) end over end: a hard, head-on hit on a rock rides the nose up and flips the car over backwards. It keeps part of its speed and clears the rock. */
  Sim.prototype.tipPitch = function (ev, hit, u0) {
    this.rolled = true; this.tumAxis = 1; this.rollDir = 1; this.restAng = null; this.rollAng = 0.25; this.rollPeak = 0; this.tumBounce = 0; this.stuck = false;
    this.rollRate = clamp(1.8 + hit * 0.11, 2.6, 6.5);
    this.u = Math.max(this.u, 0.55 * u0); this.vy += 3.2 + 0.07 * u0; this.grounded = false; this.airTicks = 0; this.ghostTicks = 70; ev.rolled = true; ev.pitch = true;
  };
  /* rock launch (v27, made to really launch in v28): a rock met at a glancing angle lifts the car off the ground, like riding up its face, and does not hurt it; a steeper or harder hit is exactly as before */
  var GROUND2 = { from: '2026-12-01' };      // (v29c) the road under the car: when it is more than 6 m from the stretch it was last on, look for the TRUE nearest road. Before this, a car on the tarmac of a later stretch that passes within 60 m of an earlier one was treated as 40-58 m OFF the road (off-road drag and grip, tipping, the earlier stretch's ground height) until it drove clear of that stretch.
  var REV2 = { from: '2026-12-02' };      // (v30) reversing works off the road: before this, grass and dirt held the car harder than reverse gear could pull
  var CRASH3 = { from: '2026-12-04' };      // (v33) trees snap when hit at speed (the thicker the tree, the harder the hit it takes) (the car is slowed and dented but carries on, and the tree stays down for the rest of the run), and the car is harder to roll in a corner or on a sideways landing
  var CRASH4 = { from: '2099-01-01' };     // (v35, TEST MODEL: not live. Set this to a race day to ship it.) Collisions that follow the hit: the contact is taken at the car's body where it touches, so a corner hit turns the car; speed is lost to the bounce, to the crumple and to rubbing along the object; each material has its own bounce and friction; a glancing hit scrapes and marks the paint; only thin trees snap, thick trunks stop the car; containers are boxes with flat sides and corners. Staff can switch it on for practice (runs do not count).
  var GT3 = { from: '2026-12-04' };        // (v36) from this race day the RACE car drives on the same four-tyre GT3 model as the drift course (driftDyn): tyre forces, traction control, ABS, downforce, suspension, e-brake that locks the rears. The flag is put on the finished track only, so building and checking a course still uses the pilots it was designed with.
  var NOHOP = { from: '2026-12-04' };       // (v34) clipping a small rock no longer makes the car hop at all: it brushes past, scrubbing a little speed. Only the real launch rocks (ramps) put a car in the air
  var C4_THIN = 0.46;                      // (v35) trunks thinner than this (m) snap; thicker ones stand
  var CRASH2 = { from: '2026-12-04' };      // (v32) harder, more believable crashes: a hit scrubs off more speed the harder it is, the car bounces back less (a tree hardly at all), an off-centre hit spins it more. A launch rock is a real ramp: how far the car flies depends only on how fast it reaches it (it used to be boosted to full speed). Rocks no longer flip the car end over end or launch it: a head-on hit stops it, a glancing one makes it hop, and only a very hard square side hit rolls it. From this version damage is looks and sound ONLY: a damaged car drives exactly like an undamaged one (it used to lose power and pull to one side)
  var DRIFT3 = { from: '2026-12-03' };      // (v31) a drift that holds: a gentler handbrake kick, a wider window in which the throttle keeps the rear sliding, yaw damped harder the faster the car rotates, enough opposite lock to point the front wheels where the car is going, rear wheelspin that follows the throttle, and braking that keeps the rear planted. A drift starts only when the driver asks for one with the handbrake. A slide settles near 30 to 40 degrees, is held on the throttle with opposite lock, and comes back when you countersteer.
  var HB2 = { from: '2026-12-02' };      // (v29b) the handbrake and drift model: rear wheels lock and unlock over time, a locked wheel slides against the way it is moving (so the car swings out and settles into a real drift), tyres lose grip once they are sliding, and the steering gets the extra reach a counter-steer needs. Days before this date keep the original model exactly.
  var ROLL2 = { from: '2026-11-27' };      // (v28) the full roll model: tyres keep working while the car rolls, a partly-over car falls back onto its wheels and drives on, and ONLY a car left upside down loses power and asks for a reset
  var ROLL3 = { from: '2026-11-29' };      // (v29) a rollover is a real tumble: the car slides and spins as it goes over, bounces, scrapes (sparks), and a hard head-on hit on a rock can send it end over end. Earlier days keep the previous roll physics exactly.
  var ROLLFIX = { from: '2026-11-27' };    // a car that rolls over and comes to rest back on its WHEELS drives on (before this date it was always pushed over onto its side and locked until the driver pressed R)
  var JUMP = { from: '2026-11-27' };       // JUMPING: rock launches and the fly-over-water rule apply to race days on or after this date; every earlier day keeps the original physics exactly. Set it to '2099-01-01' to switch jumping off again.
  var ROCK_POP_MAX_HIT = 16, ROCK_POP_ANGLE = 0.58, ROCK_POP_MIN_V = 12, ROCK_POP_K = 0.22, ROCK_POP_MIN_LIFT = 3.5, ROCK_POP_MAX_LIFT = 8.5, ROCK_POP_COOLDOWN = 120;      // glancing = meeting the rock at under ~30 degrees to its face (impact/along-speed <= 0.58), fast, and not a hard hit
  var RB_C = 0.5, RB_F = 1.8 + 0.98 - 0.5, RB_R = 2.15 + 0.98 - 0.5, RB_W = 0.98 - 0.5;      // (v35c, CRASH4 only) the car's outline for collisions: the same length and width the four circles cover, corners rounded to 0.5 m
  var CIRC = [1.8, 0.45, -0.95, -2.15];         // four contact circles down the length of the car (offsets from the centre of gravity)
  /** trees and rocks: solid. Push the car out, bounce it, spin it, dent it. Deterministic like everything else. */
  Sim.prototype.collide = function (t, ev) {
    var P = t.props, yaw = this.yaw, fx = DM.sin(yaw), fz = DM.cos(yaw), rx = fz, rz = -fx, hit = 0, pop = null, u0 = this.u, seenRB = this.c4on ? {} : null;
    if (this.ghostTicks > 0) { this.ghostTicks--; return; }       // (v29) just flipped over a rock: it passes clear of it
    if (this.rockCd > 0) this.rockCd--; if (this.scrCd > 0) this.scrCd--;
    var jumpOn = typeof t.raceDate === 'string' && t.raceDate >= JUMP.from;
    for (var ci = 0; ci < 4; ci++) {
      var cx = this.x + fx * CIRC[ci], cz = this.z + fz * CIRC[ci], gx = Math.floor(cx / PCELL), gz = Math.floor(cz / PCELL);
      for (var a = -1; a <= 1; a++) for (var b = -1; b <= 1; b++) {
        var list = P.grid[(gx + a) + ',' + (gz + b)]; if (!list) continue;
        for (var q = 0; q < list.length; q++) {
          var p = list[q], dx = cx - P.x[p], dz = cz - P.z[p], rr = 0.98 + P.r[p], d2 = dx * dx + dz * dz;
          if (d2 >= rr * rr || this.y > P.y[p] + P.h[p]) continue;
          if (this.c3on && P.kind[p] !== 1) { if (this.felled[p]) continue;       /* (v33) a tree already knocked down is out of the way */
            if (t.biome !== 'industrial') { var d0 = Math.sqrt(d2) || 1e-3, n0x = dx / d0, n0z = dz / d0, vn0 = (this.u * fx + this.v * rx) * n0x + (this.u * fz + this.v * rz) * n0z;
              if (-vn0 >= (9 + Math.max(0, P.r[p] - 0.38) * 40) * ((t.stx === true && !(t.drift === true || t.gt3 === true)) ? 0.4 : 1) && (!this.c4on || (t.stx === true && !(t.drift === true || t.gt3 === true)) || P.r[p] < C4_THIN)) { this.felled[p] = 1;       /* every tree (and cactus) breaks if it is hit hard enough: about 20 mph for the thinnest, 40 mph for the thickest */ this.felledList.push(p); this.u *= (t.stx === true && !(t.drift === true || t.gt3 === true)) ? 0.96 : 0.80; this.v *= (t.stx === true && !(t.drift === true || t.gt3 === true)) ? 0.96 : 0.80; var tq0 = (cz - this.z) * n0x - (cx - this.x) * n0z; this.r = clamp(this.r + tq0 * (-vn0) * 0.03, -4, 4);       /* a thin tree hit at over 20 mph snaps: a fifth of the speed is gone and the car is knocked a little off line, but it is not stopped dead */
                if (-vn0 * 0.6 > hit) { hit = -vn0 * 0.6; this.lastImpact = { x: (cx - this.x) * rx + (cz - this.z) * rz, z: (cx - this.x) * fx + (cz - this.z) * fz, nx: n0x * rx + n0z * rz, nz: n0x * fx + n0z * fz, m: hit, rock: false }; } continue; } } }
          var d = Math.sqrt(d2) || 1e-3, nx = dx / d, nz = dz / d, pen = rr - d, c4 = this.c4on, boxy = c4 && t.biome === 'industrial' && P.kind[p] === 1, rbOn = false, rbx = 0, rbz = 0;
          if (c4 && !boxy) {                                             // (v35c) the car's own outline, a box with rounded corners, met once per object per tick. The four circles only find what is near; where it touches is worked out on the outline. (Taken on the nearest circle, a hit on the middle of a door acted 0.45-0.95 m from the centre and the scalloped sides pointed the push along the car, so a side or glancing hit spun the car far too hard.)
            if (seenRB[p]) continue; seenRB[p] = 1;
            var olx = (P.x[p] - this.x) * rx + (P.z[p] - this.z) * rz, olz = (P.x[p] - this.x) * fx + (P.z[p] - this.z) * fz, oqx = clamp(olx, -RB_W, RB_W), oqz = clamp(olz, -RB_R, RB_F), oex = olx - oqx, oez = olz - oqz, oed = Math.sqrt(oex * oex + oez * oez), olim = RB_C + P.r[p];
            if (oed >= olim) continue;
            if (oed < 1e-6) { if (RB_W - Math.abs(olx) < Math.min(RB_F - olz, olz + RB_R)) { oex = olx >= 0 ? 1 : -1; oez = 0; pen = olim + RB_W - Math.abs(olx); } else { oex = 0; oez = olz >= 0 ? 1 : -1; pen = olim + (olz >= 0 ? RB_F - olz : olz + RB_R); } } else { oex /= oed; oez /= oed; pen = olim - oed; }
            nx = -(oex * rx + oez * fx); nz = -(oex * rz + oez * fz); var ocx = oqx + oex * RB_C, ocz = oqz + oez * RB_C; rbx = ocx * rx + ocz * fx; rbz = ocx * rz + ocz * fz; rbOn = true;
          }
          if (boxy) {                                                    // (v35) a stack of containers is a box: flat sides, real corners
            var ro = P.rot[p], bcr = DM.cos(ro), bsr = DM.sin(ro), blx = dx * bcr - dz * bsr, blz = dx * bsr + dz * bcr, bhx = P.r[p] * 0.78, bhz = P.r[p] * 0.68, bqx = clamp(blx, -bhx, bhx), bqz = clamp(blz, -bhz, bhz), bex = blx - bqx, bez = blz - bqz, bed = Math.sqrt(bex * bex + bez * bez);
            if (bed >= 0.98) continue;
            if (bed < 1e-6) { if (bhx - Math.abs(blx) < bhz - Math.abs(blz)) { bex = blx >= 0 ? 1 : -1; bez = 0; pen = bhx - Math.abs(blx) + 0.98; } else { bex = 0; bez = blz >= 0 ? 1 : -1; pen = bhz - Math.abs(blz) + 0.98; } } else { bex /= bed; bez /= bed; pen = 0.98 - bed; }
            nx = bex * bcr + bez * bsr; nz = -bex * bsr + bez * bcr;
          }
          this.x += nx * pen; this.z += nz * pen; cx += nx * pen; cz += nz * pen;
          var wvx = this.u * fx + this.v * rx, wvz = this.u * fz + this.v * rz, vn = wvx * nx + wvz * nz;
          if (vn < 0) {
            var rock = P.kind[p] === 1, e = c4 ? (boxy ? 0.16 : rock ? 0.10 : 0.04) : this.c2on ? (rock ? 0.12 : 0.03) : (rock ? 0.18 : 0.08), j = -(1 + e) * vn, gl = false, arm4 = 0;
            if (c4) {                                                    // (v35) rigid-body impact: the speed that counts is the speed of the point of the body that touched (the car's own rotation included), and a hit away from the centre of mass spends part of itself turning the car instead of stopping it
              var prx = rbOn ? rbx : cx - nx * 0.98 - this.x, prz = rbOn ? rbz : cz - nz * 0.98 - this.z; arm4 = prz * nx - prx * nz; var vnp = vn + this.r * arm4; if (vnp >= 0) continue; j = -(1 + e) * vnp / (1 + arm4 * arm4 / CAR.kz); }
            if (rock) { var s2 = wvx * wvx + wvz * wvz, vtn = Math.sqrt(Math.max(0, s2 - vn * vn));       // speed ALONG the rock's face, before the bounce
              if (jumpOn && vtn >= ROCK_POP_MIN_V && -vn <= ROCK_POP_MAX_HIT && -vn <= ROCK_POP_ANGLE * vtn) { gl = true; if (!pop || vtn > pop.vt) pop = { vt: vtn, imp: -vn }; } }
            wvx += j * nx; wvz += j * nz; var sc0 = (this.c2on && !gl) ? 1 - clamp(0.03 + (-vn) * 0.011, 0.03, 0.30) : 0.97, vtan = 0;
            if (c4) { sc0 = 1 - clamp((-vn) * 0.007, 0, 0.28);                 // the crumple soaks up energy, more the harder the hit
              var ttx = -nz, ttz = nx, armT = prz * ttx - prx * ttz; vtan = wvx * ttx + wvz * ttz + this.r * armT; var fr = Math.min(Math.abs(vtan) / (1 + armT * armT / CAR.kz), (boxy ? 0.30 : rock ? 0.45 : 0.38) * j) * (vtan > 0 ? 1 : -1); wvx -= fr * ttx; wvz -= fr * ttz; this.r -= armT * fr / CAR.kz; }       // rubbing along it drags the car: steel is slick, rock and bark bite
            wvx *= sc0; wvz *= sc0;
            this.u = wvx * fx + wvz * fz; this.v = wvx * rx + wvz * rz;
            if (c4 && this.dw && this.dw.length === 4) { var wr4 = (this.dCfg || DCAR).wheelR, ws4 = this.u / wr4; for (var wk = 0; wk < 4; wk++) if (Math.abs(this.dw[wk] - ws4) * wr4 > 2) this.dw[wk] = ws4; }       // (v35b) the wheels are on the ground: when a hit stops or reverses the car, its tyres stop or turn with it (before this a car that backed into a tree kept its wheels spinning in reverse and sat pinned against it for about 1.5 s with the throttle held)
            var relx = rbOn ? rbx : cx - this.x - (c4 ? nx * 0.98 : 0), relz = rbOn ? rbz : cz - this.z - (c4 ? nz * 0.98 : 0), tq = relz * nx - relx * nz;       // (v35: measured at the point on the body that touched, so a corner hit turns the car)
            this.r = c4 ? clamp(this.r + arm4 * j / CAR.kz, -9, 9) : this.c2on ? clamp(this.r + tq * j * 0.10, -4, 4) : clamp(this.r + tq * j * 0.06, -3, 3);
            if (c4) this.r *= sc0;       // (v35c) the crumple takes its share of the turning too: it soaks up energy from the whole motion of the body at the point that hit, not only from its straight-line speed (before this a hard hit lost up to 28% of its speed but none of its spin)
            var impact = -vn;
            if (c4 && impact <= 3.5 && Math.abs(vtan) > 5 && !(this.scrCd > 0)) { this.scrCd = 36; this.dents.push({ x: relx * rx + relz * rz, y: 0.55, z: relx * fx + relz * fz, nx: nx * rx + nz * rz, nz: nx * fx + nz * fz, m: 0.14 }); if (this.dents.length > 10) this.dents.shift(); ev.scrape = Math.abs(vtan); }       // sliding along something leaves a scrape where it touched
            if (impact > hit && (!gl || c4)) {                                  // a glancing rock contact is not a crash: no damage, no dent
              hit = impact;
              var lx = (c4 ? relx : cx - this.x) * rx + (c4 ? relz : cz - this.z) * rz, lz = (c4 ? relx : cx - this.x) * fx + (c4 ? relz : cz - this.z) * fz;
              this.lastImpact = { x: lx, z: lz, nx: nx * rx + nz * rz, nz: nx * fx + nz * fz, m: impact, rock: rock };
            }
          }
        }
      }
    }
    if (hit > 2) {
      ev.crash = Math.max(ev.crash, hit);
      if (hit > 3.5) {
        this.damage = Math.min(1, this.damage + clamp((hit - 3) / 22, 0, 0.45));
        this.crashes++; var li = this.lastImpact; this.dents.push({ x: li.x, y: 0.68, z: li.z, nx: li.nx, nz: li.nz, m: Math.min(1, hit / 22) });
        if (this.dents.length > 10) this.dents.shift();
        if (Math.abs(li.x) > 0.3) this.dmgSide = li.x > 0 ? -1 : 1;
      }
      if (hit > 6 && this.grounded && !this.rolled) {              // a hit from the side rocks the car over; a head-on hit does not
        var nxl = this.lastImpact.nx; this.leanV += nxl * clamp(hit * 0.16, 0, 5) * (this.c2on ? 0.3 : this.d3on ? 0.6 : 1);       /* (v32) a low, wide race car hitting a rock is stopped and spun, it is not thrown onto its roof: the hit rocks it far less, and only a very hard, square hit into its side (about 110 mph) puts it over */
        if (hit > (this.c2on ? 50 : this.d3on ? 38 : 26) && Math.abs(nxl) > (this.c2on ? 0.75 : 0.5)) this.tip(nxl > 0 ? 1 : -1, ev);       /* (v31) a race car takes a much harder hit to go over: about 85 mph into the side of a rock, 72 mph head-on */
      }
      if (!this.c2on && hit >= (this.d3on ? 32 : 21) && this.grounded && !this.rolled && this.lastImpact && this.lastImpact.rock && Math.abs(this.lastImpact.nx) <= 0.5 && typeof t.raceDate === 'string' && t.raceDate >= ROLL3.from) this.tipPitch(ev, hit, u0);       // (v29)
    }
    if (pop && !(typeof t.raceDate === 'string' && t.raceDate >= NOHOP.from) && hit <= ROCK_POP_MAX_HIT && this.grounded && !this.rolled && this.rockCd === 0 && pop.vt >= ROCK_POP_MIN_V) {
      var lift = clamp(ROCK_POP_K * pop.vt, ROCK_POP_MIN_LIFT, ROCK_POP_MAX_LIFT) * (1 - 0.35 * pop.imp / ROCK_POP_MAX_HIT); if (this.c2on) lift = clamp(0.035 * pop.vt, 0.5, 1.6);       /* (v32) clipping a rock makes the car hop a hand's height, it no longer launches it into the air */
      this.vy += lift; this.y = Math.max(this.y, this.gy + 0.25); this.grounded = false; this.airTicks = 0; this.rockCd = ROCK_POP_COOLDOWN; ev.pop = lift;       // (v28) lift the car clear of the ground check, or the next tick lands it again and the launch is wiped out
    }
  };

  Sim.prototype.timeMs = function () { return Math.floor(this.raceTick * DT * 1000); };
  Sim.prototype.speedKmh = function () { return DM.hypot(this.u, this.v) * 3.6; };
  Sim.prototype.speedMph = function () { return DM.hypot(this.u, this.v) * 2.23694; };


  /* ---------------- cross-engine canary ----------------
     A fingerprint of (1) the deterministic math library and (2) a scripted physics run (grass slide, rollover, recovery, collisions off) on a synthetic road.
     The browser and the verifying server each compute it; if the strings differ, this engine does not reproduce the simulation and its runs must go to manual review
     instead of being rejected as cheats. Cheap (~15 ms). */
  function hashBits(h, x) {
    var dv = hashBits.dv || (hashBits.dv = new DataView(new ArrayBuffer(8)));
    dv.setFloat64(0, x, false);
    for (var q = 0; q < 2; q++) { h ^= dv.getUint32(q * 4, false); h = Math.imul(h, 16777619) >>> 0; h ^= h >>> 15; }
    return h >>> 0;
  }
  function canary() {
    var h = 2166136261, i, x;
    for (i = 0; i < 240; i++) {
      x = i * 0.731 - 80;
      h = hashBits(h, DM.sin(x)); h = hashBits(h, DM.cos(x * 1.3)); h = hashBits(h, DM.atan(x * 0.17)); h = hashBits(h, DM.atan2(x, 41.5 - i));
      h = hashBits(h, DM.exp(x / 11)); h = hashBits(h, DM.log(i + 1.5)); h = hashBits(h, DM.pow(i / 50 + 0.01, 2.2)); h = hashBits(h, DM.hypot(x, i + 0.5));
    }
    var N = 1700, X = [], Z = [], Y = [], TX = [], TZ = [], S = [], K = [];
    for (i = 0; i < N; i++) { X.push(0); Z.push(i * 3); Y.push(0); TX.push(0); TZ.push(1); S.push(i * 3); K.push(0); }
    var t = { N: N, ds: 3, X: X, Z: Z, Y: Y, TX: TX, TZ: TZ, S: S, K: K, width: 16, startIdx: 5, finishIdx: N - 60, checkpoints: [800, N - 60], length: (N - 60) * 3 };
    finalizeTrack(t);
    var sim = new Sim(t), seed = 12345, bits;
    for (i = 0; i < 1500; i++) {
      seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff;
      bits = i < 360 ? 0 : (((seed >> 8) & 7) < 6 ? B_THR : 0) | (((seed >> 11) & 3) === 0 ? B_LEFT : (((seed >> 11) & 3) === 1 ? B_RIGHT : 0)) | (((seed >> 14) & 31) === 0 ? B_HB : 0) | (((seed >> 19) & 63) === 0 ? B_BRK : 0);
      if (i === 700) { sim.x = 14; sim.u = 30; sim.v = 18; }               // a sideways slide on the grass: lean, tip, tumble
      if (i === 1100) bits |= B_RECOVER;
      sim.step(bits);
    }
    [sim.x, sim.z, sim.yaw, sim.u, sim.v, sim.r, sim.y, sim.lean, sim.leanV, sim.rollAng, sim.damage].forEach(function (v) { h = hashBits(h, v); });
    return (h >>> 0).toString(16);
  }

  /** Replays an input log [[tick,bits],...] and returns final state hash + finish time. */
  function replay(track, log, maxTicks, cdTicks) {
    var sim = new Sim(track), li = 0, bits = 0; if (cdTicks) { sim.cdTicks = cdTicks; sim.reset(); }
    for (var k = 1; k <= maxTicks; k++) {
      while (li < log.length && log[li][0] <= k) { bits = log[li][1]; li++; }
      sim.step(bits);
      if (sim.phase === 'finished' && sim.raceTick > 0 && k > sim.cdTicks + 700 && Math.abs(sim.u) < 0.1) break;
    }
    return { finishMs: sim.finishMs, x: sim.x, z: sim.z, yaw: sim.yaw, u: sim.u, ticks: sim.tick, ckpt: sim.nextCk, damage: sim.damage, jumps: sim.jumps, skipped: sim.skipped, crashes: sim.crashes };
  }

  /* ---------------- Chicago race-date helpers (DST aware, no hard-coded offsets) ---------------- */
  var _fmt = null;
  function chicagoParts(ms) {
    if (!_fmt) _fmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
    var o = {}, p = _fmt.formatToParts(new Date(ms));
    for (var i = 0; i < p.length; i++) if (p[i].type !== 'literal') o[p[i].type] = parseInt(p[i].value, 10);
    return o;
  }
  function chicagoDate(ms) { var p = chicagoParts(ms); return p.year + '-' + String(p.month).padStart(2, '0') + '-' + String(p.day).padStart(2, '0'); }
  function msUntilChicagoMidnight(ms) {
    var p = chicagoParts(ms), today = chicagoDate(ms);
    var guess = ms + (86400 - (p.hour * 3600 + p.minute * 60 + p.second)) * 1000;
    // correct for 23h / 25h days around DST changes
    for (var i = 0; i < 4; i++) {
      if (chicagoDate(guess) === today) guess += 60 * 60 * 1000;
      else if (chicagoDate(guess - 1000) !== today) guess -= 60 * 60 * 1000;
      else break;
    }
    return guess - ms;
  }

  function fmtTime(ms) {
    if (ms < 0 || !isFinite(ms)) return '--:--.---';
    var m = Math.floor(ms / 60000), s = Math.floor((ms % 60000) / 1000), r = Math.floor(ms % 1000);
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0') + '.' + String(r).padStart(3, '0');
  }

  /* ---------------- DRIFT CAR: real vehicle dynamics, used on the drift course only (the race keeps its own model, untouched) ----------------
     One fixed mechanical setup for EVERY player: nothing here can be tuned, bought or changed by a part. Cosmetics never touch it.
     Model: longitudinal, lateral and yaw motion of the body + the spin of each of the four wheels (7 states), four separate tyres.
       - each tyre: slip ratio, slip angle, its own load, ONE friction budget shared between driving/braking and cornering (combined slip, Magic-Formula shape that falls away past the peak)
       - load transfer front/rear and side to side through the suspension (with a short lag), tyres lose a little grip per kg as load rises
       - engine torque curve -> gearbox -> final drive -> limited-slip differential -> rear wheels; wheelspin is simply torque beating the tyre
       - hydraulic handbrake and foot brake are brake TORQUES on the wheels; a locked or slowed rear wheel gives up its side grip by itself
     Nothing pushes the car sideways and nothing turns it: every movement comes out of the four tyre forces. */
  var DCAR = Object.freeze({
    mass: 1300,                 // kg, with driver
    a1: CAR.a1, a2: CAR.a2,     // m, centre of gravity to front / rear axle (54% of the weight on the front)
    track: 1.62,                // m, between the wheels of one axle
    cgH: 0.50,                  // m, centre of gravity height
    izK: 3.6,                  // yaw inertia / mass (m^2)
    wheelR: 0.33,               // m, tyre rolling radius (265/35R18)
    wheelI: 1.7,                // kg m^2, one wheel and tyre
    engineI: 0.20,              // kg m^2, engine and flywheel (felt at the rear wheels through the gearing)
    torque: [[1000, 420], [2500, 600], [4000, 730], [5500, 760], [7000, 700], [8000, 610]],       // rpm -> Nm at full throttle (about 760 hp)
    rpmIdle: 1200, rpmLimit: 7900,
    gears: [2.90, 1.95, 1.42, 1.10, 0.88], final: 3.90, reverse: 3.2, eff: 0.90,
    shiftUp: 7000, shiftDown: 3700, shiftTime: 0.10,
    diffLock: 1400, diffMax: 3200,    // limited-slip differential: Nm per rad/s of speed difference between the rear wheels, and its ceiling
    engineBrake: 95,            // Nm at the limiter with the throttle shut
    muF: 1.56, muR: 1.62,       // tyre friction, front / rear
    loadSens: 0.18,             // grip lost per doubling of a tyre's load
    srPeak: 0.11,               // slip ratio where a tyre grips hardest
    saPeakF: 0.15, saPeakR: 0.17,   // slip angle (rad) where a tyre grips hardest
    shapeC: 1.30,               // Magic-Formula shape: grip falls to ~89% far past the peak
    brakeT: 9400, brakeBias: 0.62,   // Nm of foot-brake torque in total, share on the front
    hbT: 1600,                  // Nm of handbrake torque on EACH rear wheel
    steerLock: 1.05,            // rad (60 degrees) of front-wheel lock
    steerLow: 0.62, steerHigh: 0.075, steerSpeed: 11,   // ordinary steering: wide when slow, narrow when fast
    rollFront: 0.62,            // share of the side-to-side load transfer carried by the front suspension
    suspTau: 0.11,              // s, how fast the suspension passes load across
    selfAlign: 0.7, alignRate: 4.5,    // a released steering wheel castors toward the direction of travel: how far (share of the slide angle) and how fast (rad/s)
    steerRate: 3.8,             // rad/s the front wheels can swing (about 170 degrees a second)
    relax: 0.8,                // m, tyre relaxation length
    tcSlip: 0.13, tcBeta0: 0.10, tcBeta1: 0.38,   // traction control holds the rear tyres near this slip ratio; it fades out between these slide angles (rad) and is off beyond
    absSlip: 0.14,              // anti-lock brakes hold each braked tyre near this slip ratio
    downCl: 2.6, downFront: 0.42,  // downforce: lift coefficient x area (m^2), and the share of it on the front axle
    // --- suspension: four independent corners, each a spring and a damper between its wheel and the body, plus an anti-roll bar across each axle ---
    kF: 150000, kR: 106000,     // N/m spring rate at each front / rear wheel (ride frequency about 3.3 Hz front, 3.0 Hz rear: firm, GT3)
    cF: 9400, cR: 7300,         // N s/m damping at each front / rear wheel (about 65% of critical)
    arbF: 9000, arbR: 2000,       // N/m anti-roll bar, front / rear (puts 62% of the roll stiffness on the front axle)
    bump: 0.055, bumpK: 6,      // m of compression before the bump stop, and how many times stiffer the stop is
    droop: 0.07,                // m the wheel can drop below its ride position
    unsprung: 42,               // kg of wheel, tyre, hub and brake at each corner (not carried by the spring)
    iPitch: 2100, iRoll: 480,   // kg m^2 of the body in pitch and roll
    kerbH: 0.045, kerbW: 1.1    // m: height and width of the kerb at the edge of the circuit
  });
  /* The RACE car and the DRIFT car are two handling configurations of the one vehicle model. The race car starts from the drift car's numbers and changes only what is listed here; tuning one must never move the other (pin a value here before changing it in DCAR for drift). */
  var DCAR_RACE = Object.freeze(Object.assign({}, DCAR, { absSlip: 0.105 }));
  /* (v39) RACE car only, from RACE2.from. Two causes of the rear stepping out, each corrected at its source; peak grip, the front tyres, the springs and the engine are untouched, and so is the drift car.
     saPeakR 0.17 -> 0.14: the rear tyres reached their peak side force at a LARGER slip angle than the fronts (0.15), so in a quick change of direction the front answered first, the car over-rotated, and the rear was carried past its peak, where grip falls away. A rear tyre that builds its force sooner damps that swing. Its peak grip (muR) is the same.
     absSlipR 0.07: under braking the anti-lock let the lightly loaded rear wheels run at 15 to 17 percent slip. A tyre that deep into braking slip has little side grip left, so braking while turning let the rear go. The rears are now held nearer 12 percent; stopping distance is unchanged because the fronts do most of the stopping. */
  var RACE2 = { from: '2026-12-04' }, DCAR_RACE2 = Object.freeze(Object.assign({}, DCAR_RACE, { saPeakR: 0.14, absSlipR: 0.07 }));
  /* (v49) REAL (race) car only, from RACE3.from: two requested refinements, nothing else changes. (1) brakeT 10340 Nm: 10% more brake pressure; the line that applies the brake still multiplies by 1.1 (the earlier approved firmer brakes), so the total is 11374 Nm against 10340 before. (2) hsTurn 1.05: the front-wheel angle the steering allows grows smoothly from +0% at hsLo m/s (67 mph) to +5% at hsHi m/s (123 mph) and above, so the car turns in a little sharper at speed; the steering lock, the tyres and the grip are untouched. The drift car and every earlier day use their own settings and drive exactly as before (the new fields are only read when present). The earlier configuration is kept above (DCAR_RACE2) so this can be reversed by removing RACE3. */
  var RACE3 = { from: '2026-12-08' }, DCAR_RACE3 = Object.freeze(Object.assign({}, DCAR_RACE2, { brakeT: 10340, hsTurn: 1.05, hsLo: 30, hsHi: 55 }));
  /* (v48) DRIFT car only, from DRIFT2.from: it breaks the rear wheels loose more easily. The traction control lets the rear tyres spin up to a slip ratio of 0.18 (it was 0.13) and the engine makes 10% more torque (pwr). Nothing else about the drift car changes, and neither does the race car; days before DRIFT2.from drive exactly as they did. */
  var DRIFTLEAD = { from: '2026-12-08', lead: 115 }, DRIFT2 = { from: '2026-12-08' }, DCAR_DRIFT2 = Object.freeze(Object.assign({}, DCAR, { tcSlip: 0.18, pwr: 1.10 })), DRIFTGEAR = { from: '2026-12-08' }, DCAR_DRIFT4 = Object.freeze(Object.assign({}, DCAR_DRIFT2, { gearHold: 1 }));
  var DSHAPE_B = 2.6418;        // tan(pi / (2 * shapeC)): puts the peak of the grip curve at combined slip = 1
  function dTorque(rpm) { var T = DCAR.torque, i; if (rpm <= T[0][0]) return T[0][1]; for (i = 1; i < T.length; i++) if (rpm <= T[i][0]) return T[i - 1][1] + (T[i][1] - T[i - 1][1]) * (rpm - T[i - 1][0]) / (T[i][0] - T[i - 1][0]); return T[T.length - 1][1]; }
  function driftInit(s, u) { var w = (u || 0) / DCAR.wheelR; s.dw = [w, w, w, w]; s.dGear = 1; s.dShift = 0; s.dAxF = 0; s.dAyF = 0; s.dAxN = 0; s.dAyN = 0; s.sInit = 0; s.dRev = false; s.dRpm = DCAR.rpmIdle; s.dSr = [0, 0, 0, 0]; s.dSa = [0, 0, 0, 0]; s.dSaF = [0, 0, 0, 0]; s.dDel = 0; s.dAlign = 0; s.sZ = 0; s.sZv = 0; s.sTh = 0; s.sThv = 0; s.sPh = 0; s.sPhv = 0; s.sD = [0, 0, 0, 0]; s.sDp = [0, 0, 0, 0]; s.sC = [1, 1, 1, 1]; if (!s.sG) s.sG = [0, 0, 0, 0]; s.dUse = [0, 0, 0, 0]; s.dFz = [0, 0, 0, 0]; s.dDelta = 0; s.dBeta = 0; }
  /** one physics tick of the drift car. u forward, v sideways, r yaw rate; steer -1..1, thr / brk / hb 0..1; gsurf = grip of the surface (1 tarmac); slU / slV = gravity along the slope; extraDrag m/s^2. Writes s.dU, s.dV, s.dR. */
  function driftDyn(s, u, v, r, steer, thr, brk, hb, gsurf, extraDrag, slU, slV, dt, free) {
    if (!s.dw || !(s.sZ + s.sTh + s.sPh + s.dw[0] + s.dw[1] + s.dw[2] + s.dw[3] + s.dAxN + s.dAyN === s.sZ + s.sTh + s.sPh + s.dw[0] + s.dw[1] + s.dw[2] + s.dw[3] + s.dAxN + s.dAyN) || Math.abs(s.dw[2]) > 1e4) driftInit(s, u);
    var D = s.dCfg || DCAR, L = D.a1 + D.a2, hT = D.track / 2, n = 4, h = dt / n, w = s.dw, k, i;
    var au0 = Math.abs(u), beta0 = DM.atan2(v, Math.max(au0, 3)), sp0 = Math.sqrt(u * u + v * v);
    var lim = D.steerLow / (1 + DM.pow(au0 / D.steerSpeed, 1.5)) + D.steerHigh;
    if (D.hsTurn) lim *= 1 + (D.hsTurn - 1) * smoothstep(D.hsLo, D.hsHi, au0);       // (v49) REAL car from RACE3.from: slightly sharper turn-in at speed
    if (steer * v > 0) lim = Math.max(lim, Math.min(D.steerLock, Math.abs(beta0) * 1.05 + 0.12));       // opposite lock: the wheels can reach the way the car is really going, and a little past it. The driver still has to steer there
    // hands off the wheel (no steering key held): the front wheels castor round to point the way the car is travelling, as a released steering wheel really does. It catches part of a slide; holding it and steering out of it is still the driver's job
    var alignT = free && sp0 > 4 ? clamp(beta0 * D.selfAlign, -D.steerLock, D.steerLock) : 0; s.dAlign = (s.dAlign || 0) + clamp(alignT - (s.dAlign || 0), -D.alignRate * dt, D.alignRate * dt);
    var deltaT = clamp(steer * lim + s.dAlign, -D.steerLock, D.steerLock); s.dDel = (s.dDel || 0) + clamp(deltaT - (s.dDel || 0), -D.steerRate * dt, D.steerRate * dt);       // the front wheels take time to swing from lock to lock
    var delta = s.dDel, cd = DM.cos(delta), sd = DM.sin(delta);
    // traction control for a car going straight: it trims the engine so the rear tyres hook up. The moment the driver turns the wheel, pulls the handbrake or the car is sliding, it lets go completely and all 760 hp reaches the tyres
    if (hb > 0.05 || Math.abs(beta0) > D.tcBeta1) { s.dArm = 1; s.dArmT = 0; } else if (s.dArm && Math.abs(beta0) < D.tcBeta0) { s.dArmT = (s.dArmT || 0) + dt; if (s.dArmT > 0.4) s.dArm = 0; } else s.dArmT = 0;       // a drift is ON from an e-brake pull (or a slide already past the limit) until the car has been straight again for a moment
    var tcs = s.dArm ? 0 : 1;       // (fixed GT3 calibration: it works in corners too, so the car stays planted under power. It only lets go while the car is actually sliding, which is what the e-brake is for)
    var dnf = 0.5 * 1.2 * D.downCl * sp0 * sp0, clutch = hb > 0.1;       // aerodynamic downforce from the splitter, wing and floor; pulling the hydraulic handbrake drops the clutch, as a drift car's does
    // reverse gear: brake held at a standstill
    if (thr > 0.02 || brk < 0.02 || s.dBoth === true) s.dRev = false; else if (u < 0.6 && Math.abs(v) < 2) s.dRev = true;       /* (v43) both pedals down: the brakes hold the car where it is. It never selects reverse (that is what lets a driver sit on the 2-step) */
    var G = s.dRev ? -D.reverse * D.final : D.gears[s.dGear - 1] * D.final, roadRpm = (D.gearHold ? Math.hypot(u, v) : Math.abs(u)) / D.wheelR * Math.abs(G) * 9.549297;       /* (DRIFTGEAR) from 2026-12-08 the drift gearbox goes by the car's total speed, not just its forward part, so a sideways slide keeps its gear (it used to drop to first with the car still doing 60 mph) */
    if (!s.dRev) {                                                  // the gearbox picks the gear from road speed; a short torque cut on each shift
      if (s.dShift > 0) s.dShift -= dt;
      else if (roadRpm > D.shiftUp && s.dGear < D.gears.length) { s.dGear++; s.dShift = D.shiftTime; }
      else if (roadRpm < D.shiftDown * (D.gears[s.dGear - 1] / D.gears[Math.max(0, s.dGear - 2)]) * 1.0 && s.dGear > 1 && roadRpm * D.gears[s.dGear - 2] / D.gears[s.dGear - 1] < D.shiftUp * 0.93) { s.dGear--; s.dShift = D.shiftTime; }
      G = D.gears[s.dGear - 1] * D.final;
    }
    var Ir = clutch ? D.wheelI : D.wheelI + D.engineI * G * G / 2, W = D.mass * 9.81, Fzf0 = W * D.a2 / L / 2, Fzr0 = W * D.a1 / L / 2, mov, sp, dnF = dnf * D.downFront / 2, dnR = dnf * (1 - D.downFront) / 2;
    var X = [D.a1, D.a1, -D.a2, -D.a2], Y = [hT, -hT, hT, -hT], axN = 0, ayN = 0;
    for (k = 0; k < n; k++) {
      // --- suspension: each corner's spring and damper is worked by the gap between its own wheel (on its own bit of ground) and the body above it. The four forces are the tyre loads, and they move the body in heave, pitch and roll ---
      var Fz = [0, 0, 0, 0], FX = 0, FY = 0, MZ = 0, Fxw = [0, 0, 0, 0], dF = [0, 0, 0, 0], sG = s.sG, c;
      for (c = 0; c < 4; c++) { var hc = s.sZ - s.sTh * X[c] + s.sPh * Y[c], dc = clamp(sG[c] - hc, -D.droop - 0.04, D.bump + 0.035), dv2 = (dc - s.sDp[c]) / h, fr2 = c < 2; if (k === 0 && !s.sInit) dv2 = 0; s.sDp[c] = dc;
        var fS = (fr2 ? D.kF : D.kR) * dc + (fr2 ? D.cF : D.cR) * clamp(dv2, -3, 3); if (dc > D.bump) fS += (fr2 ? D.kF : D.kR) * D.bumpK * (dc - D.bump);       // bump stop
        dF[c] = fS; s.sD[c] = dc; }
      var ab = D.arbF * (s.sD[0] - s.sD[1]); dF[0] += ab; dF[1] -= ab; ab = D.arbR * (s.sD[2] - s.sD[3]); dF[2] += ab; dF[3] -= ab; s.sInit = 1;
      for (c = 0; c < 4; c++) { var f0 = (c < 2 ? Fzf0 : Fzr0), fU = D.unsprung * 9.81, air = s.sD[c] < -D.droop; if (dF[c] < -(f0 - fU) || air) dF[c] = -(f0 - fU); Fz[c] = air ? 0 : Math.min(f0 + dF[c], f0 * 3.5 + (c < 2 ? dnF : dnR)); if (air) dF[c] = -f0; else if (dF[c] > f0 * 2.5) dF[c] = f0 * 2.5; s.sC[c] = air ? 0 : 1; }       // an unloaded spring still leaves the weight of the wheel, hub and brake on the tyre while it can reach the ground; past full droop the wheel is in the air and carries nothing
      var zdd = (dF[0] + dF[1] + dF[2] + dF[3] - dnf) / D.mass, thdd = (-(X[0] * (dF[0] + dF[1]) + X[2] * (dF[2] + dF[3])) - D.mass * s.dAxN * D.cgH + D.a1 * dnF * 2 - D.a2 * dnR * 2) / D.iPitch, phdd = (Y[0] * (dF[0] + dF[2]) + Y[1] * (dF[1] + dF[3]) + D.mass * s.dAyN * D.cgH) / D.iRoll;
      s.sZv = clamp(s.sZv + zdd * h, -3, 3); s.sZ = clamp(s.sZ + s.sZv * h, -0.12, 0.12); s.sThv = clamp(s.sThv + thdd * h, -4, 4); s.sTh = clamp(s.sTh + s.sThv * h, -0.07, 0.07); s.sPhv = clamp(s.sPhv + phdd * h, -4, 4); s.sPh = clamp(s.sPh + s.sPhv * h, -0.09, 0.09);       // (the body cannot sit further than its bump stops and droop allow)
      sp = Math.sqrt(u * u + v * v); mov = clamp(sp / 2.5, 0, 1);
      for (i = 0; i < 4; i++) {
        var fz = Fz[i] > 0 ? Fz[i] : 0, vx = u - r * Y[i], vy = v + r * X[i], vxw = vx, vyw = vy, front = i < 2;
        if (front) { vxw = vx * cd + vy * sd; vyw = -vx * sd + vy * cd; }
        var den = Math.max(Math.abs(vxw), 3), sr = (w[i] * D.wheelR - vxw) / den, saRaw = DM.atan2(vyw, den), saf = s.dSaF[i] + (saRaw - s.dSaF[i]) * Math.min(1, den * h / D.relax), sa = saf; s.dSaF[i] = saf;       // a tyre needs to roll about half a metre before its side force has built up or let go (relaxation length): grip does not snap back
        var sx = sr / D.srPeak, sy = sa / (front ? D.saPeakF : D.saPeakR), rho = Math.sqrt(sx * sx + sy * sy), fz0 = front ? Fzf0 : Fzr0;
        var mu = (front ? D.muF : D.muR) * (1 - D.loadSens * (fz / fz0 - 1)) * gsurf * (s.dMuW ? s.dMuW[i] : 1), F = rho > 1e-9 ? mu * fz * DM.sin(D.shapeC * DM.atan(DSHAPE_B * rho)) : 0;
        var tsa = sa, sl2 = Math.sqrt(sr * sr + tsa * tsa);       // the force points against the way the contact patch is actually sliding over the road (its slip velocity), so a spinning wheel still holds the car sideways in proportion
        var fxw = sl2 > 1e-9 ? F * sr / sl2 : 0, fyw = sl2 > 1e-9 ? -F * tsa / sl2 * mov : 0, fx = fxw, fy = fyw;
        if (front) { fx = fxw * cd - fyw * sd; fy = fxw * sd + fyw * cd; }
        if (s.dDrW && s.dDrW[i] > 0 && fz > 0) { var vq = Math.sqrt(vx * vx + vy * vy), fd = s.dDrW[i] * fz / 9.81 * clamp(vq, 0, 1); if (vq > 1e-6) { fx -= fd * vx / vq; fy -= fd * vy / vq; } }       /* loose ground drags on THIS wheel, at its own contact patch, against the way that patch is moving and in proportion to the load on it: two wheels in the gravel pull the car toward the gravel */
        if (s.dWat && s.dWat[i] > 0.01) { var wdp = s.dWat[i] < 0.9 ? s.dWat[i] : 0.9, vq2 = vx * vx + vy * vy, pl = 1 - 0.5 * smoothstep(10, 28, Math.sqrt(vq2)) * (1 - smoothstep(0.1, 0.3, wdp)), fwt = (250 * 0.22 * (wdp < 0.6 ? wdp : 0.6) * pl + (wdp > 0.3 ? 250 * 0.5 * (wdp - 0.3) : 0)) * vq2; if (fwt > 6000) fwt = 6000; if (vq2 > 1e-6) { var vqw = Math.sqrt(vq2); fx -= fwt * vx / vqw; fy -= fwt * vy / vqw; } }       /* (v43) water piles up against this wheel (and, once it is over the sills, against the body): the drag grows with the SQUARE of speed and with depth, and acts at this wheel, so two wheels in the water pull the car toward the water. A tire that is planing in shallow water pushes less of it. */
        FX += fx; FY += fy; MZ += X[i] * fy - Y[i] * fx; Fxw[i] = fxw; if (k === n - 1 && s.dDrW) { s.dFxB[i] = fx; s.dFyB[i] = fy; }
        if (k === n - 1) { s.dSr[i] = sr; s.dSa[i] = sa; s.dUse[i] = mu * fz > 1 ? Math.min(1.5, Math.sqrt(fxw * fxw + fyw * fyw) / (mu * fz)) : 0; s.dFz[i] = fz; }
      }
      var ax = FX / D.mass, ay = FY / D.mass;
      if (Math.abs(u) > 0.05) ax -= (u > 0 ? 1 : -1) * (CAR.rollRes + CAR.drag * u * u + extraDrag);
      var du = ax + v * r - slU, dv = ay - u * r - slV, dr = MZ / (D.mass * D.izK), low = clamp(1 - sp / 3, 0, 1);
      dv -= v * low * 9; dr -= r * low * 5;
      // --- the wheels ---
      var rpm = Math.max(D.rpmIdle, Math.abs((w[2] + w[3]) / 2 * G) * 9.549297), Te = 0;
      if (s.dRev) Te = dTorque(rpm) * brk * 0.55 * (u > -9 ? 1 : 0);
      else if (s.dShift > 0 || clutch) Te = 0;
      else if (thr > 0.02) { Te = dTorque(rpm) * (D.pwr || 1) * thr * clamp((D.rpmLimit + 250 - rpm) / 250, 0, 1); if (tcs > 0) { var srA = ((w[2] + w[3]) / 2 * D.wheelR - u) / Math.max(Math.abs(u), 7); var tcT = D.tcSlip * (1 - 0.8 * Math.min(1, Math.abs(s.dAyF) / 11)); Te *= 1 - tcs * (1 - clamp(1 - (srA - tcT) / 0.06, 0.12, 1)); } }       // in a corner it allows far less wheelspin, so the rear tyres keep their side grip       // the limiter cuts the engine: this is what caps the wheelspin in each gear
      else Te = -D.engineBrake * rpm / D.rpmLimit;
      var Tax = Te * G * D.eff, Tl = clamp(D.diffLock * (w[2] - w[3]), -D.diffMax, D.diffMax);
      var Tb = s.dRev ? 0 : brk * D.brakeT * (s.track && s.track.stx === true ? 1.1 : 1), TbF = Tb * D.brakeBias / 2, TbR = Tb * (1 - D.brakeBias) / 2 + hb * D.hbT;
      for (i = 0; i < 4; i++) {
        var rear = i >= 2, I = rear ? Ir : D.wheelI, Td = rear ? Tax / 2 + (i === 2 ? -Tl : Tl) : 0, wn = w[i] + h * (Td - Fxw[i] * D.wheelR) / I, tbi = rear ? TbR : TbF;
        if (Tb > 0) { var abs = clamp(1 - (-s.dSr[i] - (rear && D.absSlipR !== undefined ? D.absSlipR : D.absSlip)) / 0.06, D.absMin === undefined ? 0.1 : D.absMin, 1); tbi = rear ? Tb * (1 - D.brakeBias) / 2 * abs + hb * D.hbT : TbF * abs; }       // anti-lock brakes (fixed calibration) on the foot brake only: the handbrake is allowed to lock the rears
        var db = h * tbi / I;
        if (db > 0) { if (Math.abs(wn) <= db) wn = 0; else wn -= (wn > 0 ? 1 : -1) * db; }
        w[i] = wn;
      }
      u += du * h; v += dv * h; r += dr * h;
      s.dAxF += (ax - s.dAxF) * Math.min(1, h / D.suspTau); s.dAyF += (ay - s.dAyF) * Math.min(1, h / D.suspTau); axN = ax; ayN = ay; s.dRpm = rpm; s.dAxN = clamp(s.dAxN + (ax - s.dAxN) * Math.min(1, h / 0.02), -40, 40); s.dAyN = clamp(s.dAyN + (ay - s.dAyN) * Math.min(1, h / 0.02), -40, 40);
    }
    s.dU = u; s.dV = v; s.dR = r; s.dAxNow = axN; s.dAyNow = ayN; s.dDelta = delta; s.dBeta = DM.atan2(v, Math.max(Math.abs(u), 3)); s.dSlipR = (s.dSa[2] + s.dSa[3]) / 2;
    s.dThr = thr; s.dHb = hb; s.dBrk = brk;
  }
  /* ---------------- (v37) kerbs and surfaces, race days from SURF2.from on. Every corner gets a kerb on its inside and most get one on the outside of the exit; which kind depends on the corner. Beyond the road edge there is a run-off of grass, gravel, sand or concrete. Each wheel is on its own surface and its own bit of kerb. The plan is laid on the finished course, so building and checking a course is unchanged. ----------------
     kerb kinds: 1 flat paint (no height, a little less grip) . 2 standard raised (35 mm, bevelled) . 3 aggressive apex kerb (75 mm hump) . 4 serrated rumble strip (28 mm teeth every 0.55 m)
     run-off kinds: 0 grass . 1 gravel . 2 sand . 3 concrete */
  var GFIX = { from: '2026-12-04' };       // (v38) road height between samples measured correctly on bends (see surface())
  var SURF2 = { from: '2026-12-04' };
  var WATER2 = { from: '2026-12-05' };       // (v43) water acts on each wheel in the four-tire model: drag that grows with the square of speed, aquaplaning, the pull toward the wet side, the engine bogging in deep water. Earlier days keep their physics exactly.
  var KERB = [null, { h: 0, w: 1.0, mu: 0.90 }, { h: 0.035, w: 1.1, mu: 0.95 }, { h: 0.075, w: 0.85, mu: 0.93 }, { h: 0.028, w: 1.2, mu: 0.94 }];
  var RUNOFF = [{ mu: 0.60, drag: 1.4, rough: 0.012 }, { mu: 0.52, drag: 4.0, rough: 0.030 }, { mu: 0.48, drag: 5.0, rough: 0.018 }, { mu: 0.90, drag: 0.1, rough: 0.004 }];
  function surfPlan(t) {
    var N = t.N, kL = new Array(N), kR = new Array(N), roL = new Array(N), roR = new Array(N), i, n = 0, rng = mulberry32(hashSeed('TGK-SURF-' + t.seedStr));
    var base = t.drift === true ? 0 : t.look === 'beach' || t.biome === 'desert' ? 2 : t.biome === 'industrial' ? 3 : 0;       // what lies beyond the edge on the straights
    for (i = 0; i < N; i++) { kL[i] = 0; kR[i] = 0; roL[i] = base; roR[i] = base; }
    i = Math.max(t.startIdx + 6, 4);
    while (i < t.finishIdx - 4) {
      if (Math.abs(t.K[i]) < 1 / 110) { i++; continue; }
      var a = i; while (i < t.finishIdx - 4 && Math.abs(t.K[i]) >= 1 / 110 && t.K[i] * t.K[a] > 0) i++;
      if (i - a < 4) continue;
      var c = Math.round((a + i) / 2), j = Math.min(N - 1, c + 4), ins = ((t.TX[j] - t.TX[c]) * t.TZ[c] - (t.TZ[j] - t.TZ[c]) * t.TX[c]) > 0 ? 1 : -1, kmax = 0, q; for (q = a; q < i; q++) kmax = Math.max(kmax, Math.abs(t.K[q]));
      var u = rng(), inside = kmax > 1 / 32 ? (u < 0.55 ? 3 : 2) : kmax > 1 / 60 ? (u < 0.25 ? 3 : u < 0.8 ? 2 : 1) : (u < 0.5 ? 1 : 2), outside = rng() < 0.7 ? (kmax > 1 / 60 ? 4 : 1) : 0, gravel = kmax > 1 / 70 && base !== 2; if (t.drift === true) { if (inside === 3) inside = 2; outside = outside ? 4 : 1; }       /* drift course: no hump kerbs on the apexes the cars are aimed at; every corner exit has a kerb to run out to */       // tight corners: the kerb that punishes a cut; fast sweeps: paint or a low kerb; rumble strip on the way out
      var IA = ins > 0 ? kL : kR, OA = ins > 0 ? kR : kL, RO = ins > 0 ? roR : roL;
      for (q = a; q < i; q++) IA[q] = inside;
      if (outside) for (q = c; q < Math.min(N, i + 5); q++) OA[q] = outside;
      if (gravel) for (q = Math.max(0, a - 3); q < Math.min(N, i + 8); q++) RO[q] = t.drift === true ? 3 : 1;       /* (drift course: a paved apron on the outside, as at a drift venue; race: a gravel trap) */       // a gravel trap round the outside of a real corner
      n++;
    }
    var eL = new Array(N), eR = new Array(N), pass, E, Kk, d;       /* a kerb rises out of the road over its first 9 m and sinks back over its last 9 m: no step at either end */
    for (pass = 0; pass < 2; pass++) { E = pass ? eR : eL; Kk = pass ? kR : kL; d = 0; for (i = 0; i < N; i++) { d = Kk[i] ? d + 1 : 0; E[i] = Kk[i] ? Math.min(1, (d - 1) / 3) : 0; } d = 0; for (i = N - 1; i >= 0; i--) { d = Kk[i] ? d + 1 : 0; if (Kk[i]) E[i] = Math.min(E[i], d / 3); } }
    return { kL: kL, kR: kR, eL: eL, eR: eR, roL: roL, roR: roR, base: base, n: n };
  }
  /** what one wheel is standing on: sets o.h (kerb height, m), o.mu (grip, 1 = racing asphalt), o.drag (m/s^2), o.kind (0 road, 1..4 kerb, 10.. run-off). latS is the wheel's signed offset from the centre line, sAlong its distance along the course. */
  function surfAt(t, idx, latS, sAlong, o) {
    var P = t.surf, half = t.width / 2, out = Math.abs(latS) - half, side = latS > 0 ? P.kL[idx] : P.kR[idx], K = KERB[side];
    o.h = 0; o.mu = 1; o.drag = 0; o.kind = 0;
    if (out <= -0.05) { var sec = Math.floor(sAlong / 140) % 3; o.mu = sec === 1 ? 0.975 : sec === 2 ? 1.015 : 1; return o; }       // racing asphalt, with worn (a little less grip) and freshly laid (a little more) stretches
    if (K && out < K.w) { var x = clamp((out + 0.05) / 0.25, 0, 1), y = clamp((K.w - out) / 0.3, 0, 1), sh = x * x * (3 - 2 * x) * y * y * (3 - 2 * y), h = K.h * sh;       // bevelled both ways: no step for the tyre to hit
      if (side === 4) { var ph = sAlong / 0.55; ph -= Math.floor(ph); h *= 0.5 - 0.5 * DM.cos(ph * 2 * Math.PI); }       // rumble strip: a row of rounded teeth
      var E2 = latS > 0 ? P.eL : P.eR, fr = clamp((sAlong - t.S[idx]) / DS, 0, 1), e0 = E2[idx], e1 = idx + 1 < t.N ? E2[idx + 1] : e0;
      o.h = h * (e0 + (e1 - e0) * fr); o.mu = K.mu; o.kind = side; return o; }
    var rk = (latS > 0 ? P.roL : P.roR)[idx]; if ((rk === 1 || (rk === 3 && P.base !== 3)) && out > 9.5) rk = P.base === 3 ? 3 : P.base;       /* a gravel trap is a band 9 m deep; behind it the ordinary ground carries on */
    var R = RUNOFF[rk], w0 = K ? K.w : 0, bl = clamp((out - w0) / 0.6, 0, 1), nz = DM.sin(sAlong * 1.7 + latS * 2.3) * DM.sin(sAlong * 0.43 - latS * 1.1);       // loose ground is uneven: each wheel finds a little more or less
    o.mu = 1 + (R.mu * (1 + 6 * R.rough * nz) - 1) * bl; o.drag = R.drag * bl * (o.spd === undefined ? 1 : o.spd / (o.spd + 12));       /* loose ground drags hardest at speed; a slow car can always drive out */ o.h = R.rough * nz * bl; o.kind = 10 + rk; return o;
  }
  /* ---------------- GT3 par driver: the reference lap for race days on the GT3 car. It drives the SAME car through the SAME controls a player has (throttle, brake, steer as on/off inputs); nothing about the car is changed for it. It plans a line that uses the inside of each corner, a speed for every point of that line from the tyre grip and downforce the car really has, and its braking points by working backwards from each corner. ---------------- */
  function gt3Plan(t, scale) {
    var key = '_g3p' + scale; if (t[key]) return t[key];
    var N = t.N, i, j, half = t.width / 2, off = new Array(N), kp = new Array(N), v = new Array(N), W = 9, room = Math.max(0, half - 3.4);
    for (i = 0; i < N; i++) { var a = 0, n = 0; for (j = Math.max(0, i - W); j <= Math.min(N - 1, i + W); j++) { a += t.K[j]; n++; } var ks = a / n, i2 = Math.min(N - 1, i + 4), ins = ((t.TX[i2] - t.TX[i]) * t.TZ[i] - (t.TZ[i2] - t.TZ[i]) * t.TX[i]) > 0 ? 1 : -1; off[i] = ins * room * clamp((Math.abs(ks) - 0.004) / 0.02, 0, 1); }       // drift toward the inside edge as the corner tightens
    for (j = 0; j < 3; j++) { var o2 = off.slice(); for (i = 2; i < N - 2; i++) off[i] = (o2[i - 2] + o2[i - 1] + o2[i] + o2[i + 1] + o2[i + 2]) / 5; }
    var px = new Array(N), pz = new Array(N); for (i = 0; i < N; i++) { px[i] = t.X[i] + off[i] * t.TZ[i]; pz[i] = t.Z[i] - off[i] * t.TX[i]; }
    for (i = 0; i < N; i++) { var a0 = Math.max(0, i - 3), b0 = Math.min(N - 1, i + 3), h1 = DM.atan2(px[i] - px[a0], pz[i] - pz[a0]), h2 = DM.atan2(px[b0] - px[i], pz[b0] - pz[i]), dh = h2 - h1; while (dh > Math.PI) dh -= 2 * Math.PI; while (dh < -Math.PI) dh += 2 * Math.PI; var ds = DM.hypot(px[b0] - px[a0], pz[b0] - pz[a0]) / 2; kp[i] = (i < 3 || i > N - 4 || ds < 0.5) ? Math.abs(t.K[i]) : Math.abs(dh) / ds; }       // curvature of the line actually driven
    var D = DCAR_RACE, g0 = D.muF * 9.81 * 0.74 * scale, ca = D.muF * 0.74 * scale * 0.5 * 1.2 * D.downCl / D.mass, vTop = CAR.vMax - 1;
    for (i = 0; i < N; i++) { var kk = Math.max(kp[i], 1e-4); v[i] = kk > ca * 1.05 ? Math.min(vTop, Math.sqrt(g0 / (kk - ca))) : vTop; }
    v[N - 1] = Math.min(v[N - 1], vTop);
    for (i = N - 2; i >= 0; i--) { var vn = v[i + 1], dec = (D.muF * 9.81 + D.muF * 0.5 * 1.2 * D.downCl * vn * vn / D.mass) * 0.62 * scale; v[i] = Math.min(v[i], Math.sqrt(vn * vn + 2 * dec * DS)); }       // braking points: back from every corner at a braking effort the tyres can hold
    return (t[key] = { px: px, pz: pz, v: v, kp: kp });
  }
  function gt3Pilot(s, t, P, st) {
    var N = t.N, au = Math.abs(s.u), look = 3.5 + 0.36 * au, j = Math.min(N - 1, s.idx + Math.max(2, Math.round(look / DS))), dx = P.px[j] - s.x, dz = P.pz[j] - s.z, fx = DM.sin(s.yaw), fz = DM.cos(s.yaw), ang = DM.atan2(dx * fz - dz * fx, dx * fx + dz * fz), dist = Math.max(3, DM.hypot(dx, dz)), bits = 0;
    var D = DCAR_RACE, want = DM.atan(2 * (D.a1 + D.a2) * DM.sin(ang) / dist), lim = D.steerLow / (1 + DM.pow(au / D.steerSpeed, 1.5)) + D.steerHigh, need = clamp(1.8 * Math.abs(want) / lim, 0, 1), beta = s.dBeta || 0, sliding = Math.abs(beta) > 0.10;       // pure pursuit: the front-wheel angle that carries the car through the point it is aiming at, as a share of the lock available at this speed
    st.ph = (st.ph + 1) % 8;
    if (!sliding) { if (Math.abs(want) > 0.004 && st.ph < Math.ceil(need * 8)) bits |= want > 0 ? B_RIGHT : B_LEFT; }       // the share is delivered as short dabs on the key, the way a player feathers it
    else if (Math.abs(beta) > 0.3 && st.ph < 4) bits |= beta * s.u > 0 ? B_RIGHT : B_LEFT;       /* a real slide: hands mostly off so the wheel castors into it, a dab of opposite lock if it is a big one */
    var vt = P.v[Math.min(N - 1, s.idx + 2)];
    if (s.u > vt + 1.0) bits |= B_BRK;
    else if (s.u < vt - 0.3) { var load = Math.abs(s.dAyF || 0), duty = sliding ? 0 : (s.dArm ? 3 : load > 11 ? 3 : load > 7 ? 5 : 8); if (st.ph < duty) bits |= B_THR; }       // progressive throttle: part throttle while the tyres are loaded sideways, none while sliding
    if (au < 1) st.stuck++; else st.stuck = 0; if (st.stuck > 240) { bits = B_RECOVER; if (st.stuck > 242) st.stuck = 0; }
    return bits;
  }
  /** the par lap for a GT3 race day: { ms, log, cd, crashes, scale }. It first drives at the full plan; if that lap is not clean it backs the plan off a step and drives again, and the quickest clean lap is the par. */
  function gt3Par(t) {
    if (t._g3par !== undefined) return t._g3par;
    var scales = [1, 0.94, 0.88, 0.8, 0.7], best = null, si;
    for (si = 0; si < scales.length; si++) {
      var P = gt3Plan(t, scales[si]), s = new Sim(t), st = { ph: 0, stuck: 0 }, log = [], last = -1, k, off = 0, sl = 0;
      for (k = 1; k < COUNTDOWN_TICKS + 120 * 200 && s.phase !== 'finished'; k++) { var bits = s.phase === 'racing' ? gt3Pilot(s, t, P, st) : 0; if (bits !== last) { log.push([k, bits]); last = bits; } s.step(bits); if (s.phase === 'racing') { if (s.offroad > 0.5) off++; if (Math.abs(s.dBeta || 0) > 0.2 && s.u > 5) sl++; } }
      if (s.phase !== 'finished') continue;
      var run = { ms: s.finishMs, log: log, cd: COUNTDOWN_TICKS, t: 0, par: true, crashes: s.crashes, offTicks: off, slideTicks: sl, scale: scales[si] }, clean = s.crashes === 0 && off < 120 && sl < 180;
      if (clean && (!best || !best.clean || run.ms < best.ms)) { run.clean = true; best = run; }       // a clean lap: no crash, under a second off the road, under a second and a half sliding. The quickest clean lap is the par
      else if (!best || (!best.clean && (run.crashes < best.crashes || (run.crashes === best.crashes && run.ms < best.ms)))) best = run;
      if (clean) break;
    }
    return (t._g3par = best);
  }
  /* ---------------- drift course (its own daily course and its own score, nothing to do with the race) ---------------- */
  /** clipping points for the drift course, Formula DRIFT style: every corner gets a mark at its apex, turn about an INSIDE clip (a post on the inside edge to put the nose on) and an OUTSIDE zone (a painted box on the outside edge to run the tail through). */
  function driftZones(t) {
    var N = t.N, z = [], i = Math.max(t.startIdx + 12, 6), n = 0;
    while (i < t.finishIdx - 8) {
      if (Math.abs(t.K[i]) < 1 / 75) { i++; continue; }
      var a = i, best = i; while (i < t.finishIdx - 8 && Math.abs(t.K[i]) >= 1 / 75 && t.K[i] * t.K[a] > 0) { if (Math.abs(t.K[i]) > Math.abs(t.K[best])) best = i; i++; }
      if (i - a < 6) continue;
      var c = Math.round((a + i) / 2), j = Math.min(N - 1, c + 4), ins = ((t.TX[j] - t.TX[c]) * t.TZ[c] - (t.TZ[j] - t.TZ[c]) * t.TX[c]) > 0 ? 1 : -1, out = n % 2 === 1;
      z.push({ i: c, kind: out ? 'out' : 'in', side: out ? -ins : ins, lat: (out ? -ins : ins) * (t.width / 2 - (out ? 1.6 : 0.9)), len: out ? 5 : 0 }); n++;
    }
    return z;
  }

  function generateDrift(raceDate, dsalt) {
    var base = 'TGK-DRIFT-' + raceDate + ((typeof dsalt === 'string' && /^[a-z0-9]{4}$/.test(dsalt)) ? '~' + dsalt : '');       /* (an admin 'new drift course' gives that one day a salt; no salt = the ordinary course, exactly as before) */
    for (var a = 0; a < 300; a++) { var t = candidate(base + '#' + a); if (!t) continue; var v = validate(t); if (!v.ok) continue; t.attempt = a; t.raceDate = raceDate; t.validation = v; var dl = (raceDate >= EVEN_LOOKS.from && (typeof window === 'undefined' || window.__driftLooks !== false)) ? lookOfDay(raceDate, '') : null; if (dl) { t.biome = dl[0]; t.theme = dl[1]; t.look = dl[1] || dl[0]; } else { t.theme = 'circuit'; t.look = 'circuit'; } prepTrack(t); attachPlan(t, null, a); var c = findShortcutCandidates(t); buildFeatures(t, c); t.drift = true; t.name = 'Drift Park'; t.dzones = driftZones(t); return t; }
    throw new Error('no drift course for ' + raceDate);
  }
  /** drift scoring, one tick. Points build while the car slides on the road: angle x speed x a multiplier that goes up by one every time the car swings from one slide straight into a slide the other way (x1 to x10). They are only PENDING until the slide ends cleanly; a crash, a roll or a spin throws the pending points away. */
  var REDRIFT = { from: '2026-12-06' };      /* (v44) drift points are only scored on NEW road: while the car is at (or within two markers of) the furthest point it has reached in this run, and has reached a new furthest point within the last 2.5 seconds. Driving back over a stretch, circling or doing donuts scores nothing until the car passes its furthest point again. Clipping points (one each), combos and the gates are unchanged. */
  function driftTick(s, ev) {
    if (s.phase === 'countdown') return;
    if (s.phase === 'finished') { if (s.dPend > 0) { s.dScore += s.dPend; s.dPend = 0; } s.driftScore = Math.round(s.dScore); return; }
    var sp = Math.sqrt(s.u * s.u + s.v * s.v), ang = sp > 1 ? DM.atan2(Math.abs(s.v), Math.abs(s.u)) : 0, half = s.track.width / 2, crashed = s.crashes > s.dCr; s.dCr = s.crashes;
    var on = s.grounded && s.u > 11 && ang > 0.15 && ang < 1.25 && Math.abs(s.lat) < half + 1.5 && !s.rolled && (!s.dw || Math.abs(s.dSlipR || 0) > 0.11);       // (the rear tyres must really be sliding: a slow car turning tightly is not a drift)
    if (typeof s.track.raceDate === 'string' && s.track.raceDate >= REDRIFT.from) { if (!(s.dFar >= 0) || s.idx > s.dFar) { s.dFar = s.idx; s.dFarT = 0; } else s.dFarT = (s.dFarT || 0) + 1; if (s.idx < s.dFar - 2 || s.dFarT > 300) on = false; }
    s.jT++; if (on) { s.jOn++; s.jAng += ang; } if ((s.dThr || 0) > 0.3) s.jThr++; if (sp > 4 && ang < 0.07 && Math.abs(s.track.K[s.idx] || 0) > 1 / 75) s.jStr++;       // judging tallies: time sliding, angle held, time on the throttle, time spent straight in a corner
    var Zs = s.track.dzones; if (Zs && s.jZ < Zs.length && s.idx >= Zs[s.jZ].i) { var zz = Zs[s.jZ], f = on ? clamp(1 - (Math.abs(s.lat - zz.lat) - 0.9) / 4, 0, 1) : 0; s.jZ++; s.jLine += f; if (f > 0) { s.jHit++; s.dPend += 1500 * f * s.dMult; } ev.driftClip = { kind: zz.kind, f: f }; s.jLast = f; s.jLastN = s.jZ; }       // a clipping point: the closer the sliding car is to it, the more it pays (nothing if the car is not drifting)
    if (crashed || s.rolled || (s.u < -1 && sp > 3) || ang > 1.75) { if (s.dPend > 0) { ev.driftLost = true; s.dLostN = (s.dLostN || 0) + 1; } s.dPend = 0; s.dChain = 0; s.dGap = 0; s.dMult = 1; s.dAng = 0; s.dDir = 0; }       // a crash, a roll or a spin: everything this drift had built is gone
    else if (on) { var sd = s.v > 0 ? 1 : -1; if (s.dDir !== 0 && sd !== s.dDir) { if ((s.dSeg || 0) >= 0.6 && (s.dSegPk || 0) >= 0.26) { s.dMult = Math.min(10, s.dMult + 1); ev.driftLink = true; s.jLinks++; } s.dSeg = 0; s.dSegPk = 0; } s.dSeg = (s.dSeg || 0) + DT; if (ang > (s.dSegPk || 0)) s.dSegPk = ang; /* a link only counts when the drift it comes out of was a real one: held for 0.6 s and past 15 degrees. Wiggling the wheel earns nothing */ s.dDir = sd; s.dChain += DT; s.dGap = 0; s.dPend += (ang * 57.29578) * (sp / 20) * (sp / 20) * s.dMult * DT * 10; s.dAng = ang; }       // swinging straight from one slide into a slide the other way links them: every link adds one to the multiplier (x10 at most)
    else { s.dGap += DT; s.dAng = 0; if (s.dGap > 1.2) { if (s.dPend > 0) { s.dScore += s.dPend; s.dPend = 0; ev.driftBank = true; } s.dChain = 0; s.dMult = 1; s.dDir = 0; } }
    s.driftScore = Math.round(s.dScore);
  }
  (function () { var step0 = Sim.prototype.step, reset0 = Sim.prototype.reset;
    Sim.prototype.reset = function () { var r = reset0.apply(this, arguments); this.dFar = -1; this.dFarT = 0; this.dScore = 0; this.dPend = 0; this.dChain = 0; this.dGap = 0; this.dMult = 1; this.dAng = 0; this.dCr = 0; this.dDir = 0; this.dSeg = 0; this.dSegPk = 0; this.dLostN = 0; this.driftScore = 0; this.dw = null; this.sPl = null; this.jT = 0; this.jOn = 0; this.jAng = 0; this.jThr = 0; this.jStr = 0; this.jZ = 0; this.jLine = 0; this.jHit = 0; this.jLinks = 0; this.jLast = 0; this.jLastN = 0; return r; };
    /** the judges' sheet for a drift run, each out of 100: line (clipping points), angle, fluidity (linked transitions), commitment (time sliding and on the throttle), control (drifts lost, straightening) */
    Sim.prototype.driftJudge = function () { var Zn = (this.track.dzones || []).length, T = Math.max(1, this.jT), on = this.jOn / T, c100 = function (x) { return Math.round(clamp(x, 0, 1) * 100); };
      return { line: c100(Zn ? this.jLine / Zn : 0), angle: c100(this.jOn ? (this.jAng / this.jOn) / 0.70 : 0), fluidity: c100(Zn > 1 ? this.jLinks / (Zn - 1) : 0), commitment: c100(0.65 * on / 0.75 + 0.35 * this.jThr / T), control: c100(1 - 0.2 * (this.dLostN || 0) - 1.2 * this.jStr / T - 0.02 * (this.crashes || 0)), zones: Zn, hit: this.jHit }; };
    Sim.prototype.step = function (bits) { var r = step0.call(this, bits); if (this.track.drift) driftTick(this, this.events); return r; }; })();
  return {
    DM: DM, canary: canary, DT: DT, CAR: CAR, DS: DS, OOB: OOB, GATE_SLACK: GATE_SLACK, COUNTDOWN_TICKS: COUNTDOWN_TICKS,
    version: 'v28',
    BITS: { THR: B_THR, BRK: B_BRK, LEFT: B_LEFT, RIGHT: B_RIGHT, HB: B_HB, RECOVER: B_RECOVER },
    hashSeed: hashSeed, mulberry32: mulberry32, smoothstep: smoothstep, clamp: clamp,
    generateTrack: function (d, h) { var tk = generateTrack(d, h); if (tk) tk.stx = true; if (tk && !tk.drift && typeof d === 'string' && d.slice(0, 10) >= GT3.from) tk.gt3 = true; if (tk && tk.gt3 && d.slice(0, 10) >= GFIX.from) tk.gfix = true; if (tk && tk.gt3 && d.slice(0, 10) >= RACE2.from) tk.race2 = true; if (tk && tk.gt3 && d.slice(0, 10) >= RACE3.from) tk.race3 = true; if (tk && tk.drift === true && typeof d === 'string' && d.slice(0, 10) >= DRIFT2.from) tk.drift2 = true; if (tk && tk.drift === true && typeof d === 'string' && d.slice(0, 10) >= DRIFTGEAR.from) tk.drift4 = true; if (tk && (tk.gt3 || tk.drift === true) && d.slice(0, 10) >= SURF2.from && !tk.surf) tk.surf = surfPlan(tk);       /* (v40) the drift course has the same kerbs and surfaces */ if (tk && tk.surf && typeof d === 'string' && d.slice(0, 10) >= WATER2.from) tk.wat2 = true; return tk; }, finalizeTrack: finalizeTrack, validateTrack: validate, nearest: nearest, surface: surface, groundAt: groundAt, terrainH: terrainH, rampY: rampY, waterDepthAt: waterDepthAt, cutDist: cutDist, PCELL: PCELL, launchTest: launchTest,
    internals: { surfPlan: surfPlan, surfAt: surfAt, KERB: KERB, RUNOFF: RUNOFF, gt3Par: gt3Par, gt3Plan: gt3Plan, gt3Pilot: gt3Pilot, DRIFT: { CAR: DCAR, step: driftDyn, init: driftInit }, GROUND2: GROUND2, HB2: HB2, ROLL3: ROLL3, dayPlanFor: dayPlanFor, SHORT: SHORT, KINDS: KINDS, civDays: civDays, civStr: civStr, tierOf: tierOf, DIFF: DIFF, GENV: GENV, hillStyleOf: hillStyleOf, HILLS: HILLS, ROLL2: ROLL2, ROLLFIX: ROLLFIX, strongPilot: strongPilot, JUMP: JUMP, reroll: REROLL, CUTP: CUTP, planCuts: planCuts, cutGain: cutGain, cutPilot: cutPilot, jumpGain: jumpGain, landingPilot: landingPilot, speedProfile: speedProfile, endToEnd: endToEnd, jumpPilot: jumpPilot, autoSteer: autoSteer, candidate: candidate, validate: validate, prepTrack: prepTrack, findShortcutCandidates: findShortcutCandidates, buildFeatures: buildFeatures, designRamp: designRamp, launchTest: launchTest, buildTerrain: buildTerrain },
    Sim: Sim, replay: replay, chicagoDate: chicagoDate, msUntilChicagoMidnight: msUntilChicagoMidnight, fmtTime: fmtTime,
    BIOMES: BIOMES, t2Enable: t2Enable, t2Profile: t2Profile, t2D: t2D, terrainH0: terrainH0, t2Pilot: t2Pilot, t2Air: t2Air, rdEnable: rdEnable, rdDHAt: rdDHAt
  };
})();

module.exports = TGKCore;
