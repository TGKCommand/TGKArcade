/* TGK DAILY RACE - simulation core
 * Pure JS, no DOM, no Three.js. This exact file is meant to run in the browser AND
 * (Phase 5) in a Supabase Edge Function to re-simulate recorded inputs.
 * Everything here is deterministic for a given (seed, input log).
 */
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
  /* (GORGE) from this race day the look bag holds an 11th look, the River Gorge (a forest road with a ravine, bridges and tunnels). Every earlier day uses the 10-look bag exactly as before. Look and course only: no car physics here. */
  var GORGE_LOOK = { from: '2026-12-20' };
  var LOOKS11 = LOOKS10.concat([['forest', 'gorge']]);
  function gorgeNone(t) { return !!t && t.theme === 'gorge' && t.gorgeIdx === undefined && t.tunnelIdx === undefined; }       /* a Gorge day must really have a bridge or a tunnel */
  function lookBag(cyc, L) {
    var a = (L || LOOKS10).slice(), r = mulberry32(hashSeed((L ? 'TGK-BAG11-' : 'TGK-BAG-') + cyc)), i, j, t, k, n = a.length;
    for (i = n - 1; i > 0; i--) { j = Math.floor(r() * (i + 1)); t = a[i]; a[i] = a[j]; a[j] = t; }
    for (i = 1; i < n; i++) if (a[i][0] === a[i - 1][0]) { for (k = i + 1; k < n; k++) if (a[k][0] !== a[i - 1][0] && (k === n - 1 || a[i][0] !== a[k + 1][0])) { t = a[i]; a[i] = a[k]; a[k] = t; break; } }      // never the same biome two days running (where the bag allows)
    return a;
  }
  /* a RE-ROLLED course (a hand 'new track': the admin's legacy salts are 4 characters, a mode's salt is its tag plus 6 characters, and a re-rolled one starts with 'z', which the server never uses for a normal day's salt) wears a DIFFERENT look from the day's own, picked from the other nine by its salt */
  var PLANC = { from: '2026-12-14' };     // (Plan C) from this race day: CRASH4 in every mode, Terrain2 road corridor, RD2 crown and bank, AIR2 airborne with WALL1 steep-face limit, and each mode its own look (Arcade +3, Drift +6). Every earlier day keeps its physics exactly.
  var MODE_LOOK_OFF = 0;       // (Plan C) this core's place in the day's look bag: Realistic 0, Arcade 3 (Drift asks for 6 itself)
  /* (LOOKS 7) the Industrial look is retired: from 2026-12-24, and on 2026-12-23 for a course made again after this went live. A day that would have worn it wears another look that no other mode has that day */
  var LOOKS7 = { from: '2026-12-24', redo: '2026-12-23' };
  function new7On(date, salt) { return typeof date === 'string' && (date.slice(0, 10) >= LOOKS7.from || (date.slice(0, 10) === LOOKS7.redo && typeof salt === 'string' && (salt.length === 7 ? salt.slice(1, 4) === 'zzz' : /^[a-z0-9]{4}$/.test(salt)))); }
  function lookOfDay(date, salt, off) {
    var r = lookOfDay6(date, salt, off); if (r[0] !== 'industrial' || !new7On(date, salt)) return r; var used = {}, q, L; [0, 3, 6].forEach(function (o) { used[lookOfDayBase(date, o)[0]] = 1; });
    L = LOOKS11.filter(function (l) { return l[0] !== 'industrial' && !used[l[0]]; }); q = salt && !(salt.length === 7 && salt.charAt(1) !== 'z') ? salt : ''; return L[hashSeed('TGK-LOOKS7-' + date + '~' + q) % L.length];
  }
  function lookOfDay6(date, salt, off) {
    var bb = lookOfDayBase(date, off); if (!salt || (salt.length === 7 && salt.charAt(1) !== 'z')) return bb;
    var pool = (date >= GORGE_LOOK.from ? LOOKS11 : LOOKS10).filter(function (l) { return l[0] !== bb[0] || l[1] !== bb[1]; }); return pool[hashSeed('TGK-REROLL-' + date + '~' + salt) % pool.length];
  }
  function lookOfDayBase(date, off) { if (off === undefined) off = MODE_LOOK_OFF; if (!off || date < PLANC.from) return lookAt(date, 0); var L0 = lookAt(date, 0), k, c, La = null;       /* Arcade and Drift take the next looks in the bag whose BIOME differs from the other modes' */
    for (k = 3; k < 13; k++) { c = lookAt(date, k % (date >= GORGE_LOOK.from ? 11 : 10)); if (c[0] !== L0[0]) { La = c; break; } } if (off === 3) return La || L0;
    for (k = 6; k < 16; k++) { c = lookAt(date, k % (date >= GORGE_LOOK.from ? 11 : 10)); if (c[0] !== L0[0] && (!La || c[0] !== La[0])) return c; } return L0; }
  function lookAt(date, off) {
    if (date >= GORGE_LOOK.from) return lookAtG(date, off);
    /* (Plan C) each game mode its own look on the same day: Realistic +0, Arcade +3, Drift +6 places in the day's 10-look bag */
    var n = civDays(date) - civDays(EVEN_LOOKS.from), cyc = Math.floor(n / LOOKS10.length), pos = (n - cyc * LOOKS10.length + (off || 0)) % LOOKS10.length, b = lookBag(cyc), prev, j, t;
    if (cyc > 0) { prev = lookBag(cyc - 1)[LOOKS10.length - 1]; if (b[0][0] === prev[0]) { for (j = 1; j < LOOKS10.length - 1; j++) if (b[j][0] !== prev[0] && (j === 1 || b[0][0] !== b[j - 1][0]) && b[0][0] !== b[j + 1][0] && (j === 1 || b[j][0] !== b[1][0])) { t = b[0]; b[0] = b[j]; b[j] = t; break; } } }
    return b[pos];
  }
  /* (GORGE) the 11-look bag: the same shuffled-bag rule (every look once before any repeats, never the same biome two days running), so Gorge comes up as often as any other look */
  function lookAtG(date, off) {
    var n = civDays(date) - civDays(GORGE_LOOK.from), cyc = Math.floor(n / 11), pos = (n - cyc * 11 + (off || 0)) % 11, b = lookBag(cyc, LOOKS11), prev, j, t;
    prev = cyc > 0 ? lookBag(cyc - 1, LOOKS11)[10] : lookAt(new Date(Date.parse(GORGE_LOOK.from + 'T12:00:00Z') - 86400000).toISOString().slice(0, 10), 0);
    if (b[0][0] === prev[0]) { for (j = 1; j < 10; j++) if (b[j][0] !== prev[0] && (j === 1 || b[0][0] !== b[j - 1][0]) && b[0][0] !== b[j + 1][0] && (j === 1 || b[j][0] !== b[1][0])) { t = b[0]; b[0] = b[j]; b[j] = t; break; } }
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
    var DRF = String(seedStr).indexOf('TGK-DRIFT-') === 0; if (DRF) { TW = 1.3; TL = 0.8; }       /* (DRIFTLEAD) from 2026-12-08 the drift course opens with a straight, so the car can pick up speed and set up the first entry */ var drLead = 0; if (DRF) { var drm = /^TGK-DRIFT-(\d{4}-\d{2}-\d{2})/.exec(String(seedStr)); if (drm && drm[1] >= DRIFTLEAD.from) drLead = DRIFTLEAD.lead; } else if (S5) drLead = START5.lead; var drLeadDone = false;       // the drift course: wide, short, corner after corner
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
    var names = { gorge: 'River Gorge', touge: 'Cedar Touge', alps: 'Alpine Pass', circuit: 'Grand Prix Circuit', beach: 'Coast Road', forest: 'Pine Ridge', desert: 'Dry Wash', mountain: 'Summit Pass', canyon: 'Red Canyon', countryside: 'Hedgerow Road', industrial: 'Foundry District' };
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
  /* (START 5) from this race day every course opens with a straight, and nothing leads a car into the mountain beside a tunnel. On 2026-12-23 only for a course made again that day (salt starting with z) */
  /* (DGEAR 8) from this race day a sliding drift car changes up after 0.35 s on the limiter, instead of only when its road speed outruns the gear (it used to sit in 2nd on the limiter and could not gain speed) */
  var DGEAR8 = { from: '2026-12-24' }, DGEAR10 = { from: '2026-12-24' }, RIG13 = { from: '2026-12-24' };       /* (RIG13) sim rig direct input */       /* (DGEAR 10) realism stage 2: change up on spinning-wheel rpm, no hunting back down */
  var START5 = { from: '2026-12-24', redo: '2026-12-23', lead: 90 }, S5 = false;
  function start5On(d, h) { return typeof d === 'string' && (d.slice(0, 10) >= START5.from || (d.slice(0, 10) === START5.redo && !!h && (h.drift ? typeof h.dsalt === 'string' && /^[a-z0-9]{4}$/.test(h.dsalt) : typeof h.salt === 'string' && h.salt.length === 7 && h.salt.charAt(1) === 'z'))); }
  function nearTunnel(t, i, j, pad) { var L = t.tunnels || [], k; for (k = 0; k < L.length; k++) if (i < L[k].idx + L[k].hp + pad && j > L[k].idx - L[k].hp - pad) return true; return false; }
  function generateTrack(raceDate, hint) {
    if (S5 || !start5On(raceDate, hint)) return generateTrack5(raceDate, hint);
    S5 = true; try { var t5 = generateTrack5(raceDate, hint); if (t5) { t5.start5 = true; if (t5.drift === true && raceDate.slice(0, 10) >= DGEAR8.from) t5.dgear8 = true; if (t5.drift === true && raceDate.slice(0, 10) >= DGEAR10.from) t5.dgear10 = true; if (t5.drift === true && raceDate.slice(0, 10) >= RIG13.from) t5.rig13 = true; } return t5; } finally { S5 = false; }
  }
  function generateTrack5(raceDate, hint) {
    if (hint && hint.drift) return generateDrift(raceDate, hint.dsalt);
    var prev = hillLimit, t, guard = 0; hillLimit = 3;
    try {
      t = generateTrackAt(raceDate, hint);
      while (t && t.hills > 0 && !(t.shortcutCount > 0) && guard++ < 3) { hillLimit = t.hills - 1; t = generateTrackAt(raceDate, hint && hint.salt ? { salt: hint.salt } : null); }
    } finally { hillLimit = prev; }
    return t;
  }
  /* (RALLY ROADS) the road itself, one law for each country, so a stage is a rally road before anything is drawn on it. (Jon, 28 Dec 2026: a true rally or hill climb road whatever the biome, a new one every day, never the same twice.)
     Every number is a road shape, in meters and degrees. Same road samples, land, scenery and car as before. Roads are only modeled on the character of real events; none is a copy of a real stage. */
  var RL_LOOK = { forest: ['forest', ''], rain: ['forest', ''], alps: ['mountain', 'alps'], desert: ['desert', ''], coast: ['desert', 'beach'], farm: ['countryside', ''], peak: ['mountain', ''] };
  var RL_LAW = {
    /* fast forest gravel: long sweepers, brows and jumps, few slow corners */
    forest: { W: 8.2, nw: 0.9, len: [2650, 3050], cap: 0.105, up: function (r) { return [0, 5.5 + r() * 2.5, 230 + r() * 90, 2.2, 120 + r() * 40]; }, seg: function (o) { var r = o.r, q = r(); if (q < 0.26) o.go(70 + r() * 120); else if (q < 0.62) o.bend(18 + r() * 42, 110 + r() * 150, o.alt(0.75)); else if (q < 0.90) o.bend(28 + r() * 42, 58 + r() * 45, o.alt(0.8)); else o.bend(55 + r() * 35, 34 + r() * 12, o.alt(0.7)); } },
    /* narrow wet forest road: corner after corner, some of them closing up, a junction or a hairpin */
    rain: { W: 7.2, nw: 1.0, len: [1950, 2250], cap: 0.095, hair: [1, 2], up: function (r) { return [0, 5 + r() * 2.5, 260 + r() * 120, 1.2, 110 + r() * 40]; }, seg: function (o) { var r = o.r, q = r(), d; if (q < 0.16) o.go(24 + r() * 50); else if (q < 0.58) o.bend(35 + r() * 50, 30 + r() * 26, o.alt(0.85)); else if (q < 0.74) { d = o.alt(0.8); o.bend(25 + r() * 15, 62 + r() * 20, d); o.bend(45 + r() * 30, 27 + r() * 7, d); } else if (q < 0.88) { d = o.alt(0.8); o.bend(24 + r() * 14, 38 + r() * 14, d); o.bend(24 + r() * 14, 38 + r() * 14, -d); } else o.bend(30 + r() * 30, 70 + r() * 50, o.alt(0.8)); } },
    /* over a mountain pass: hairpins on the way up, a flowing road on the way down (or the other way round) */
    alps: { W: 7.4, nw: 0.8, len: [2100, 2400], cap: 0.10, pass: [3, 5], land: 1, seg: function (o) { var r = o.r, q = r(); if (q < 0.20) o.go(45 + r() * 75); else if (q < 0.62) o.bend(28 + r() * 45, 42 + r() * 38, o.alt(0.8)); else if (q < 0.84) o.bend(20 + r() * 30, 90 + r() * 80, o.alt(0.8)); else o.bend(70 + r() * 35, 28 + r() * 10, o.alt(0.7)); } },
    /* open country flat out, then down through a rough, twisting gully, then out into the open again */
    desert: { W: 9.0, nw: 1.2, len: [2650, 3050], cap: 0.10, gully: 1, up: function (r) { return [0, 3.5 + r() * 2.5, 300 + r() * 120, 1.6, 130 + r() * 50]; }, seg: function (o) { var r = o.r, q = r(); if (o.f > 0.38 && o.f < 0.68) { if (q < 0.15) o.go(25 + r() * 40); else o.bend(38 + r() * 55, 28 + r() * 24, o.alt(0.88)); } else if (q < 0.34) o.go(100 + r() * 150); else if (q < 0.80) o.bend(16 + r() * 34, 130 + r() * 170, o.alt(0.7)); else o.bend(40 + r() * 45, 46 + r() * 28, o.alt(0.75)); } },
    /* a coast road cut along the hillside: asphalt, one corner straight into the next, hardly a straight */
    coast: { W: 7.2, nw: 0.4, len: [2350, 2700], cap: 0.075, hair: [0, 1], up: function (r) { return [0, 6 + r() * 3, 420 + r() * 160, 1.6, 210 + r() * 60]; }, seg: function (o) { var r = o.r, q = r(), d; if (q < 0.10) o.go(30 + r() * 45); else if (q < 0.50) o.bend(40 + r() * 55, 36 + r() * 26, o.alt(0.82)); else if (q < 0.78) o.bend(28 + r() * 40, 64 + r() * 40, o.alt(0.8)); else { d = o.alt(0.8); o.bend(30 + r() * 20, 74 + r() * 30, d); o.bend(40 + r() * 30, 33 + r() * 9, d); } } },
    /* farm lanes: straights between the fields, square junctions, mud where the cars cut in */
    farm: { W: 6.6, nw: 0.5, len: [2350, 2700], cap: 0.06, up: function (r) { return [0, 2.4 + r() * 1.8, 330 + r() * 140, 0.8, 150 + r() * 50]; }, seg: function (o) { var r = o.r, q = r(); o.go(55 + r() * (q < 0.3 ? 170 : 90)); q = r(); if (q < 0.55) { o.mark.push(o.X.length); o.bend(82 + r() * 14, 15.5 + r() * 4, o.alt(0.62)); } else if (q < 0.80) { var d = o.alt(0.7); o.bend(14 + r() * 16, 60 + r() * 50, d); o.go(30 + r() * 40); o.bend(14 + r() * 16, 60 + r() * 50, -d); } else o.bend(30 + r() * 30, 60 + r() * 60, o.alt(0.7)); } },
    /* the hill climb: always up, about 7%. A day is one of three parts of the mountain: the fast forest, the switchbacks, or the bare summit */
    peak: { W: 8.6, nw: 0, len: [2350, 2750], cap: 0.115, climb: 1, land: 1, seg: function (o) { var r = o.r, q = r(); if (o.part === 'low') { if (q < 0.20) o.go(60 + r() * 90); else if (q < 0.70) o.bend(26 + r() * 45, 70 + r() * 80, o.alt(0.8)); else if (q < 0.92) o.bend(45 + r() * 45, 40 + r() * 20, o.alt(0.8)); else o.bend(80 + r() * 50, 24 + r() * 8, o.alt(0.8)); } else { if (q < 0.18) o.go(45 + r() * 80); else if (q < 0.62) o.bend(30 + r() * 50, 44 + r() * 40, o.alt(0.8)); else o.bend(20 + r() * 30, 90 + r() * 70, o.alt(0.8)); } } }
  };
  function rlCandidate(seedStr, law) {
    var r = mulberry32(hashSeed(seedStr)), L = RL_LAW[law], DEG = Math.PI / 180, W = L.W, i, j, s, dx, dz, l, lastD = r() < 0.5 ? -1 : 1, bad = false, x = 0, z = 0, head = r() * 6.283, sep = W * 1.9 + 11, gap = Math.ceil(105 / DS), want = L.len[0] + r() * (L.len[1] - L.len[0]);
    var o = { r: r, X: [0], Z: [0], K: [0], HP: [0], mark: [], f: 0, part: '' }, X = o.X, Z = o.Z, K = o.K, HP = o.HP;
    function put(len, k, hp) { var n = Math.max(2, Math.round(len / DS)), q = X.length; for (s = 0; s < n; s++) { var t = (s + 0.5) / n, p = t < 0.25 ? t / 0.25 : t > 0.75 ? (1 - t) / 0.25 : 1; p = p * p * (3 - 2 * p); head += k * p * DS; x += DM.sin(head) * DS; z += DM.cos(head) * DS; X.push(x); Z.push(z); K.push(k * p); HP.push(hp || 0); }
      for (i = q; i < X.length; i += 2) for (j = 0; j < i - gap; j += 2) { dx = X[i] - X[j]; dz = Z[i] - Z[j]; if (dx * dx + dz * dz < sep * sep) { bad = true; return; } } }
    o.go = function (len) { put(len, 0); }; o.bend = function (deg, R, d, hp) { if (R * 1.0 < W) R = W; put(deg * DEG * R / 0.75, d / R, hp); };
    o.alt = function (p) { lastD = r() < p ? -lastD : lastD; return lastD; };
    /* a piece that would run into the road already laid is taken up again and another is tried */
    function piece(f) { var n = X.length, h0 = head, x0 = x, z0 = z, d0 = lastD, m0 = o.mark.length, q; for (q = 0; q < 9; q++) { bad = false; f(); if (!bad) return true; X.length = Z.length = K.length = HP.length = n; o.mark.length = m0; head = h0; x = x0; z = z0; lastD = q & 1 ? d0 : -d0; } return false; }
    function hairpin(d) { o.bend(162 + r() * 16, 15 + r() * 4, d, 1); }
    function legs(n) { var d = lastD, k; for (k = 0; k < n; k++) { if (!piece(function () { var a = 14 + r() * 16, e = r() < 0.5 ? 1 : -1, g = 70 + r() * 90; o.go(g * 0.3); o.bend(a, 60 + r() * 60, e); o.go(g * 0.25); o.bend(a, 60 + r() * 60, -e); o.go(g * 0.2); hairpin(d); })) return false; d = -d; } lastD = d; return true; }
    put(84, 0); var done, hp = L.hair ? L.hair[0] + Math.floor(r() * (L.hair[1] - L.hair[0] + 1)) : 0, at = [], zz = null, down = r() < 0.4, guard = 0; for (i = 0; i < hp; i++) at.push((0.25 + 0.5 * (i + 0.2 + 0.6 * r()) / hp));
    if (L.pass) zz = { f: down ? 0.42 + r() * 0.08 : 0.10 + r() * 0.08, n: L.pass[0] + Math.floor(r() * (L.pass[1] - L.pass[0] + 1)) };
    if (L.climb) { o.part = ['low', 'mid', 'top'][Math.floor(r() * 3)]; if (o.part === 'mid') zz = { f: 0.08 + r() * 0.08, n: 5 + Math.floor(r() * 3) }; else if (o.part === 'top') zz = { f: 0.3 + r() * 0.25, n: 2 + Math.floor(r() * 2) }; }
    while ((X.length - 1) * DS < want && guard++ < 90) { o.f = (X.length - 1) * DS / want; if (zz && o.f >= zz.f) { done = legs(zz.n); zz = null; if (!done) return null; continue; } if (at.length && o.f >= at[0]) { at.shift(); if (!piece(function () { o.go(30 + r() * 40); hairpin(o.alt(0.7)); o.go(20 + r() * 25); })) return null; continue; } if (!piece(function () { L.seg(o); })) return null; }
    var endN = X.length; if (!piece(function () { put(96, 0); put(126, 0); })) return null;
    var N = X.length, fin = N - 1 - Math.round(120 / DS), TX = [], TZ = [], S = [], Y = [0], g = 0, mx = 0, cks = []; if (fin * DS > 3300) return null;
    for (i = 0; i < N; i++) { var i0 = Math.max(0, i - 1), i1 = Math.min(N - 1, i + 1); dx = X[i1] - X[i0]; dz = Z[i1] - Z[i0]; l = DM.hypot(dx, dz); TX.push(dx / l); TZ.push(dz / l); S.push(i * DS); }
    /* the lie of the road: grade first, height from it, so a slope is never a step */
    var u = L.up ? L.up(r) : [0, 0, 300, 0, 120], p1 = r() * 6.283, p2 = r() * 6.283, top = L.pass ? (down ? 0.30 + r() * 0.1 : 0.62 + r() * 0.1) : 0, gu = 0.066 + r() * 0.014, gd = 0.055 + r() * 0.015, gy = L.gully ? 0.05 + r() * 0.025 : 0, w1 = 260 + r() * 120;
    for (i = 1; i < N; i++) { var f = i / fin, a = u[1] * 6.283 / u[2] * DM.cos(S[i] / u[2] * 6.283 + p1) + u[3] * 6.283 / u[4] * DM.cos(S[i] / u[4] * 6.283 + p2); if (L.pass) a = (f < top ? gu : -gd) + 0.014 * DM.sin(S[i] / w1 * 6.283 + p1); if (L.climb) a = gu + 0.018 * DM.sin(S[i] / w1 * 6.283 + p1); if (gy && f > 0.38 && f < 0.68) a = a * 0.5 - gy; if (HP[i]) a *= 0.55; if (i < 24 || i > fin - 8) a = 0; a = clamp(a, -L.cap, L.cap); g += (a - g) * 0.14; Y.push(Y[i - 1] + g * DS); mx = Math.max(mx, Math.abs(g)); }
    var nCk = Math.max(3, Math.round(fin * DS / 300)); for (i = 1; i <= nCk; i++) cks.push(Math.round(fin * i / (nCk + 1))); cks.push(fin);
    /* how much narrower than its widest the road is, each side, along the way */
    var nw = [], q1 = hashSeed(seedStr + ':w') % 997; for (i = 0; i < N; i++) nw.push(L.nw * smoothstep(0.30, 0.72, rlN(S[i] / 150 + q1, 171)) * smoothstep(20, 45, i) * (1 - smoothstep(fin - 45, fin - 20, i)));
    var k0 = RL_LOOK[law]; return { seedStr: seedStr, biome: k0[0], theme: k0[1], look: k0[1] || k0[0], name: '', width: W, rlW: W, rlNw: nw, rlMark: o.mark.filter(function (m) { return m > 40 && m < fin - 40; }), rlPart: o.part, N: N, ds: DS, X: X, Z: Z, Y: Y, TX: TX, TZ: TZ, S: S, K: K, length: S[fin], totalLength: S[N - 1], finishIdx: fin, checkpoints: cks, maxSlope: mx, hills: 3, tier: 0, segments: [], startIdx: 5, rngState: r(), hillClimb: !!L.land };
  }
  function rlRoad(raceDate, hint) {
    var t = rlCandidate('TGK-RALLY-' + hint.law + '~' + hint.salt + '#' + hint.attempt, hint.law); if (!t) return null;
    t.attempt = hint.attempt; t.raceDate = raceDate; t.validation = { ok: true, errors: [], minRadius: 15 }; prepTrack(t); t.ramps = []; t.water = []; t.cuts = []; t.cliffs = []; t.noTrails = true; buildTerrain(t); buildProps(t, mulberry32(hashSeed(t.seedStr + ':feat'))); t.shortcutCount = 1; return t;
  }
  /** which surface comes where: the country's own mix, cut at places of the day's own. On the farm, mud lies on the asphalt just after some of the junctions */
  function rlSurfaces(t, G) {
    var r = mulberry32(hashSeed(t.seedStr + ':sf')), z0 = r() + r(), M = G.mix[Math.floor(r() * G.mix.length)], n = M.length, R = [], i, len = t.finishIdx - t.startIdx; for (i = 0; i < n; i++) R.push([i ? (i + 0.7 * (r() - 0.5)) / n : 0, M[i]]);
    if (t.rlMark.length && G.mud) t.rlMark.forEach(function (m) { var f = (m + 7 - t.startIdx) / len, e = (m + 19 - t.startIdx) / len, k = 0; for (i = 0; i < R.length; i++) if (R[i][0] <= f) k = i; if (R[k][1] !== 'asphalt' || (R[k + 1] && R[k + 1][0] < e + 0.02) || f - R[k][0] < 0.02 || r() < 0.35) return; R.splice(k + 1, 0, [f, G.mud], [e, 'asphalt']); }); return R;
  }
  /** a hill's lie for the land beside a road that climbs: every piece of road pulls the ground to its own height, the nearer the harder */
  function hillLand(t, x, z) { var a = 0, b = 0, i, dx, dz, d, w; for (i = 0; i < t.N; i += 3) { dx = x - t.X[i]; dz = z - t.Z[i]; d = dx * dx + dz * dz + 9; w = 1 / (d * d); a += w * t.Y[i]; b += w; } return a / b; }
  function generateTrackAt(raceDate, hint) {
    if (hint && hint.law) return rlRoad(raceDate, hint);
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
      if (gorgeNone(t) && attempt < maxA - 5) continue;       // (GORGE) a Gorge day must really have a bridge or a tunnel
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
      var road = sf.y - 0.12 * (1 - smoothstep(half, half + 3, d)); if (t.hillClimb) { var hq = smoothstep(half + 1, half + 8, d); road = road * (1 - hq) + hillLand(t, x, z) * hq; }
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
      if (!p.gorge) p.yw = m - 0.05;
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
      if (t.tunnelHill) { var thh = tunnelHillAt(t, xx, zz); if (thh > -1e8) h = Math.max(h, thh); }
      H[j * nx + i] = h;
    }
  }
  /* (Gorge preview) the height of the tunnel hill at a point, or -1e9 where there is none. Used for the terrain grid and for the rock that closes the slot over the vault. */
  function tunnelHillOne(t, th, xx, zz) {
        var thx = xx - th.x, thz = zz - th.z, tal = 1e9, tla = 1e9, thK = -1;
        if (thx * thx + thz * thz < 230 * 230 * (th.rw || 1) * (th.rw || 1)) {       /* measured from the ROAD, not a straight line: the hill follows the bends of the road through it */
          var thBd = 1e18, thq; for (thq = Math.max(0, th.idx - 50); thq <= Math.min(t.N - 1, th.idx + 50); thq++) { var thdx = xx - t.X[thq], thdz = zz - t.Z[thq], thd2 = thdx * thdx + thdz * thdz; if (thd2 < thBd) { thBd = thd2; thK = thq; } }
          if (thK >= 0) { tla = Math.abs((xx - t.X[thK]) * t.TZ[thK] - (zz - t.Z[thK]) * t.TX[thK]); tal = Math.abs(t.S[thK] - t.S[th.idx]); th.Y0 = t.Y[thK]; }
        }
        if (tla < 135 * (th.rw || 1) && tal < th.L / 2 + 76) {
          var thR = t.width / 2 + 1.6, thRW = th.rw || 1, thP = (th.H || 36) * (1 - smoothstep(thR + 14 * thRW, thR + 112 * thRW, tla)), thCap = 0.85 * Math.max(0, tla - (t.width / 2 + 0.8)), thM = smoothstep(th.L / 2 - 6, th.L / 2 + 4, tal), thW = tal <= th.L / 2 ? 1 : (1 - smoothstep(th.L / 2, th.L / 2 + 76, tal)) * (1 + (smoothstep(t.width / 2 + 2.9, t.width / 2 + 27, tla) - 1) * smoothstep(th.L / 2, th.L / 2 + 34, tal));       /* beyond the portal the road runs in a cutting whose sides ease up from the road edge, not a sheer wall */
          var thP0 = thP; thP = thP + (Math.min(thP, thCap) - thP) * thM;
          { var thFace = Math.min(thP0, 0.72 * (th.H || 36)) * (1 - smoothstep(th.L / 2 + 2, th.L / 2 + 18, tal)) * (1 - smoothstep(t.width / 2 + 7, t.width / 2 + 24, tla)); if (thFace > thP) thP = thFace; }       /* the mountain face stands up over each portal: rock above the arch, not open sky */       /* a cutting, not a cliff: past the portals the bank beside the road rises no steeper than about 1 in 1.8 */
          if (thP * thW > 0.01) return th.Y0 + thP * thW;
        }
    return -1e9;
  }
  function tunnelHillAt(t, xx, zz) { var L = t.tunnels || (t.tunnelHill ? [t.tunnelHill] : []), best = -1e9, k, v; for (k = 0; k < L.length; k++) { v = tunnelHillOne(t, L[k], xx, zz); if (v > best) best = v; } return best; }
  function terrainH0(t, x, z) {
    var T = t.terrain, fx = (x - T.x0) / T.cell, fz = (z - T.z0) / T.cell;
    var i = Math.max(0, Math.min(T.nx - 2, Math.floor(fx))), j = Math.max(0, Math.min(T.nz - 2, Math.floor(fz)));
    var tx = clamp(fx - i, 0, 1), tz = clamp(fz - j, 0, 1), H = T.H, nx = T.nx;
    var a = H[j * nx + i], b = H[j * nx + i + 1], c = H[(j + 1) * nx + i], d = H[(j + 1) * nx + i + 1];
    return (a * (1 - tx) + b * tx) * (1 - tz) + (c * (1 - tx) + d * tx) * tz;
  }

  /* ===== TERRAIN2 (Plan C, from PLANC.from on every course) =====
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
    forest: { S: 0.55, UE: 26, D0: 0.55, hbK: 0.7, WI: 2.3, Df: 0.38 }, countryside: { S: 0.40, UE: 22, D0: 0.60, hbK: 0.5, hbMax: 2.2, WI: 2.8, Df: 0.45, GS: 0.04, crown: -0.025, bmin: 0.02, bmax: 0.05 },
    desert: { S: 0.34, UE: 24, D0: 0.30, hbK: 0.45, hbMax: 1.8, WI: 3.2, Df: 0.22, GS: 0.03, crown: -0.015, bmin: 0.02, bmax: 0.04 }, industrial: { S: 0.50, UE: 18, D0: 0.42, hbK: 0.5, hbMax: 2.0, WI: 1.9, Df: 0.30, bmin: 0.01, bmax: 0.03 } };
  var BP_LOOK = { touge: { S: 0.62, UE: 26, D0: 0.45, hbK: 0.72, hbMax: 3.4, WI: 2.1, Df: 0.32, crown: -0.02, bmin: 0.03, bmax: 0.08 }, alps: { S: 0.72, UE: 30, D0: 0.5, hbK: 0.8, hbMax: 3.8 },
    beach: { S: 0.28, D0: 0.20, WI: 3.4, Df: 0.18, crown: -0.015, bmin: 0.015, bmax: 0.03 }, circuit: { S: 0.45, UE: 20, D0: 0.28, WI: 2.6, Df: 0.20, bmin: 0.04, bmax: 0.09, r0: 320, r1: 200 } };
  function t2Profile(t) { var o = {}, k, b = BP_BIOME[t.biome] || {}, l = BP_LOOK[t.theme] || {}; for (k in BP_REF) o[k] = BP_REF[k]; for (k in b) o[k] = b[k]; for (k in l) o[k] = l[k]; o.name = (t.biome || '?') + (t.theme ? '+' + t.theme : ''); if (t.__bpForce) { o = {}; for (k in BP_REF) o[k] = BP_REF[k]; for (k in BP_LOOK.touge) o[k] = BP_LOOK.touge[k]; o.name = 'touge-ref (forced)'; } return o; }
  function t2smax(a, b, k) { var h = clamp(0.5 + 0.5 * (a - b) / k, 0, 1); return b + (a - b) * h + k * h * (1 - h); }
  function t2smin(a, b, k) { return -t2smax(-a, -b, k); }
  function terrainH(t, x, z) { if (t.rw) return rwG(t, x, z, surface(t, x, z, undefined, _t2s)); var h = terrainH0(t, x, z); return t.t2 ? h + t2D(t, surface(t, x, z, undefined, _t2s), h) : h; }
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
    var uc = ub + (hb + D) / S + 0.6, Lb = hb + 0.18 * DM.sin(sf.s * 0.047 + P.ph) + (r - hb) * clamp((u - uc) / Math.max(2, ue - 2 - uc), 0, 1), cap = Math.max(Lb, e - Y), Tup = Y + (u < us ? rS : t2smin(Ld, cap, 0.9));
    // downhill (fill): a wider shoulder, then a recoverable 1:4 slope for its first ~1.1 m of fall, steepening to about 29 degrees, down to a toe line that runs back up into the existing slope; never above the existing ground
    var usd = Math.max(us + 0.6, 2.6), xe = u - usd, Le = u < usd ? rS : (-0.08 - 0.035 * usd) - 0.25 * xe - 0.3 * 0.8 * DM.log(1 + DM.exp((xe - 4.4) / 0.8)), Lt = r + P.pr.GS * (ue - u), Tdn = t2smin(e, Y + t2smax(Le, Lt, 0.5), 0.3);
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
    if (t.tunnelHill) { (t.tunnels || [t.tunnelHill]).forEach(function (tn) { var tnI = tn.idx !== undefined ? tn.idx : t.tunnelIdx, tnh = tn.hp || 11, tsd, ti; for (tsd = 0; tsd < 2; tsd++) for (ti = tnI - 2 * tnh; ti <= tnI + 2 * tnh; ti++) { if (ti < 0 || ti >= N) continue; var tdd = Math.abs(ti - tnI), tww = tdd <= tnh ? 1 : 1 - (tdd - tnh) / tnh; sides[tsd].en[ti] *= 1 - tww; } }); }       /* (Gorge preview) no road-corridor cut banks under the tunnel hill: the ridge itself is the ground there */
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
      var wasG = this.grounded, air0 = this.airTicks || 0, rolled0 = this.rolled, px0 = this.x, pz0 = this.z, py0 = this.y, vy0 = this.vy;
      var ev = step0.call(this, bits);
      if (t.land4 === true && (this.phase === 'racing' || this.phase === 'finished') && (this.rb || this.rbEnd)) { this.aOn = false; this.aWallK = 0;
        if (this.rb && !ev.fell && !ev.oob && !ev.recovered) { var hf = t.width / 2, sy4 = this.surf && this.surf.y !== undefined ? this.surf.y : this.gy; if (Math.abs(this.lat) > hf && this.y < sy4 - 14) { this.aFall = DM.hypot(this.u, this.v) < 1.0 && this.rb.touch ? (this.aFall || 0) + 1 : 0; if (this.aFall > 300 || this.rb.n > 1500) { this.recover(); ev.fell = true; this.aFall = 0; } } }
        return ev; }
      if (this.phase !== 'racing' || ev.fell || ev.oob || ev.recovered) { this.aOn = false; return ev; }
      var rmp4 = false; if (t.land4 === true && !this.rolled && wasG && Math.abs(this.lat) > t.width / 2 - 1.5 && this.aGP !== undefined && (!t.vehicle || vehGone(this)) && ((l4Edge(this, this.aGP, this.aGR) && !l4Trail(this)) || (rmp4 = l4Ramp(this)))) {       /* (LANDINGS 4) a wheel is over the edge: from here the car is a body with four wheels. It tips over the lip by its own weight, on the wheels and the floor that still have ground, and leaves with the speed it has */
        if (!this.grounded || this.vy < -3) { this.y = py0; this.vy = vy0 - 9.81 * DT; } l4Start(this, this.aGP, this.aGR, clamp(this.aPr || 0, -0.25, 0.25), clamp(this.aRr || 0, -0.25, 0.25)); this.rb.edge = true; this.rb.ramp = rmp4 ? 50 : 0; this.grounded = false; this.aOn = false; return ev; }
      var fx = DM.sin(this.yaw), fz = DM.cos(this.yaw), A0 = groundAt(t, this.x, this.z, this.idx, _a2a).gy, Af = groundAt(t, this.x + fx * 1.2, this.z + fz * 1.2, this.idx, _a2a).gy, Ar = groundAt(t, this.x + fz * 0.9, this.z - fx * 0.9, this.idx, _a2a).gy;
      var gP = DM.atan((Af - A0) / 1.2), gR = DM.atan((Ar - A0) / 0.9), steep = (A0 - Af) / 1.2;       // falling away ahead of the car
      // a face steeper than the tyres can hold (about 42 degrees): the car does not drive down it, it leaves it and falls
      if (t.vehicle && this.sTh !== undefined && !this.rolled) { gP = -DM.atan(this.sTh); gR = DM.atan(this.sPh); }       /* the car's own attitude, not the ground's */
      if (!t.vehicle && this.grounded && steep > 0.9 && Math.abs(this.lat) > t.width / 2 + 1) { this.grounded = false; this.y += 0.05; this.aSteep = (this.aSteep || 0) + 1; }
      /* STEEP-FACE LIMIT (wall1, staff experiment, needs its own physics ID): off the road, ground steeper than about 42 degrees (gradient 0.9, the same limit as
         the rule above for going down a face) is a wall, not a road. Tyres cannot hold the car on it: the part of the car's motion into the face is stopped there
         (a hard one is a crash), the part along the face is kept, gravity pulls the car down the face, and the car is off the ground until it reaches ground it can
         stand on. Same for every car; nothing here depends on speed caps or the car model. */
      if (this.grounded && !this.rolled && Math.abs(this.lat) > t.width / 2 + 1) {
        var we = 0.5, wgx = (groundAt(t, this.x + we, this.z, this.idx, _a2a).gy - groundAt(t, this.x - we, this.z, this.idx, _a2a).gy) / (2 * we), wgz = (groundAt(t, this.x, this.z + we, this.idx, _a2a).gy - groundAt(t, this.x, this.z - we, this.idx, _a2a).gy) / (2 * we), wG = Math.sqrt(wgx * wgx + wgz * wgz);
        if (wG > 0.9 && (!t.vehicle || (this.x - px0) * wgx + (this.z - pz0) * wgz > 0)) {
          var wnx = wgx / wG, wnz = wgz / wG, din = (this.x - px0) * wnx + (this.z - pz0) * wnz, cf = DM.sin(this.yaw), cg = DM.cos(this.yaw), vx = this.u * cf + this.v * cg, vz = this.u * cg - this.v * cf, vin = vx * wnx + vz * wnz;
          if (din > 0) { this.x -= din * wnx; this.z -= din * wnz; }
          if (vin > 0) { vx -= vin * wnx; vz -= vin * wnz; if (vin > 5) { ev.crash = Math.max(ev.crash || 0, Math.min(10, (vin - 5) * 0.8)); if (t.dmg2 === true) dmg2Hit(this, 0.5 * vin * vin, DMG2.face, 0, 0, -(wnx * cg - wnz * cf), -(wnx * cf + wnz * cg)); else this.damage = (this.damage || 0) + Math.min(0.5, (vin - 5) * 0.03); } }
          var ga = t.vehicle ? 0 : 9.81 * wG / (1 + wG * wG) * DT; vx -= wnx * ga; vz -= wnz * ga;
          this.u = vx * cf + vz * cg; this.v = vx * cg - vz * cf;
          var wvy = vx * wgx + vz * wgz; if (!t.vehicle) this.vy = Math.min(this.vy || 0, wvy, 0); this.gvF = Math.min(this.gvF || 0, 0);       /* the face does not throw the car up: its climb rate (horizontal speed x gradient) is not vertical speed once the car cannot follow the face */
          if (!t.vehicle) { this.y = groundAt(t, this.x, this.z, this.idx, _a2a).gy + 0.05; this.grounded = false; } this.aWall = (this.aWall || 0) + 1; this.aWallK = 90; this.aWallLast = { G: +wG.toFixed(2), vin: +Math.max(0, vin).toFixed(2) };
        }
      }
      if (!wasG && this.grounded && air0 > 12 && !rolled0) {                // a landing: judged on the speed into the ground and how far the body is from the ground's own angle
        var iv = Math.max(0, ev.land || 0), dP = (this.aP || gP) - gP, dR = (this.aR || gR) - gR; if (t.vehicle) { dP = gP - DM.atan((Af - A0) / 1.2); dR = gR - DM.atan((Ar - A0) / 0.9); } this.aLast = { iv: +iv.toFixed(2), dP: +dP.toFixed(2), dR: +dR.toFixed(2) }; if (t.dmg2 === true) dmg2Land(this, iv, dP, dR);
        if (Math.abs(dR) > 0.75 || iv > 24) { this.lean = clamp(dR, -1.2, 1.2); this.leanV = dR * 2; this.tip(dR >= 0 ? 1 : -1, ev); this.aLast.out = 'tumble'; }
        else if (dP < -0.85 && iv > 8) { this.tipPitch(ev, iv, Math.abs(this.u)); this.aLast.out = 'nose-in flip'; }
        else { var hard = clamp((iv - 7) / 14, 0, 1), side = clamp(Math.abs(dR) / 0.75, 0, 1), nose = clamp(Math.abs(dP) / 0.85, 0, 1);
          /* FOUR-CORNER LANDING (four-corner cars): the body arrives at its own attitude, so the corners meet the ground in turn. The body is handed to the
             car's own four springs and dampers already pitched and rolled the way it landed and moving down at the landing speed: the low corner compresses
             first and hardest, the others follow, and the dampers settle it (the model's own travel limits stop any corner going through its bump stop). */
          if (!t.vehicle && this.sZv !== undefined && this.sD) { var Dd = DCAR_RACE, hT = Dd.track / 2, Xc = [Dd.a1, Dd.a1, -Dd.a2, -Dd.a2], Yc = [hT, -hT, hT, -hT], hcs = [];
            for (var cq = 0; cq < 4; cq++) hcs.push(DM.sin(dP) * Xc[cq] + DM.sin(dR) * Yc[cq]);
            var ord = [0, 1, 2, 3].sort(function (a, b) { return hcs[a] - hcs[b]; });
            this.sZv = clamp(this.sZv - Math.min(3, iv * 0.32), -3, 3); this.sTh = clamp(-dP, -0.07, 0.07); this.sThv = clamp(this.sThv - (this.aPr || 0) * 0.8 - dP * 4, -4, 4); this.sPh = clamp(dR, -0.09, 0.09); this.sPhv = clamp(this.sPhv + (this.aRr || 0) * 0.8 + dR * 4, -4, 4);
            this.aLast.first = ['FL', 'FR', 'RL', 'RR'][ord[0]]; this.aLast.order = ord.map(function (q) { return ['FL', 'FR', 'RL', 'RR'][q]; }).join('>'); this.aLand = { t: 0, peak: [0, 0, 0, 0] }; }
          if (t.vehicle) { } else if (dP < -0.15) { this.u *= 1 - 0.12 * hard; } else if (dP > 0.15) { this.u *= 1 + 0.0 * hard; }       // nose-first digs in and costs more; tail-first rolls on
          if (!t.vehicle) { this.u *= 1 - 0.35 * hard - 0.15 * nose * hard; this.v *= 1 - 0.3 * hard; }
          if (!t.vehicle && side > 0.2) this.r = clamp(this.r + (dR > 0 ? 1 : -1) * side * (0.4 + 0.04 * Math.abs(this.u)), -3, 3);       // landing on one side: the car is knocked off its line
          if (hard > 0) { if (t.dmg2 !== true) this.damage = (this.damage || 0) + hard * 0.25; ev.crash = Math.max(ev.crash || 0, hard * 10); }
          this.aLast.out = hard > 0.5 ? 'hard' : hard > 0 ? 'firm' : 'clean'; }
        this.aPr = 0; this.aRr = 0; this.aOn = false;
      }
      if (this.grounded && !this.rolled) {                                   // on the ground the body follows the ground; remember how fast that attitude is changing
        if (this.aGP === undefined) { this.aGP = gP; this.aGR = gR; }
        var kq = Math.min(1, DT / 0.08); this.aPr = (this.aPr || 0) + ((gP - this.aGP) / DT - (this.aPr || 0)) * kq; this.aRr = (this.aRr || 0) + ((gR - this.aGR) / DT - (this.aRr || 0)) * kq;
        if (this.aWallK > 0 && this.aGP !== undefined) { var wl = 2.5 * DT; gP = this.aGP + clamp(gP - this.aGP, -wl, wl); gR = this.aGR + clamp(gR - this.aGR, -wl, wl); }       /* after sliding on a face (wall1): the body eases to the ground's angle instead of snapping to it */
        this.aGP = gP; this.aGR = gR; this.aP = gP; this.aR = gR; this.aOn = false;
      } else if (!this.grounded && !this.rolled) {                          // in the air: the attitude carries on at the rate it had when the wheels left the ground (a little air damping), it is not frozen
        if (!this.aOn) { this.aOn = true; this.aP = this.aGP === undefined ? gP : this.aGP; this.aR = this.aGR === undefined ? gR : this.aGR; this.aPr = clamp(this.aPr || 0, -1.0, 1.0); this.aRr = clamp(this.aRr || 0, -1.0, 1.0); this.aStats = (this.aStats || 0) + 1;
          /* going off an edge, the wheels still on it act as a pivot while the rest of the car is already over the drop: the slower the car crosses the edge, the longer gravity turns it
             (about g x CG distance / (k^2 + a^2) for the time the wheelbase takes to clear the edge, ~11/speed rad/s). A car going fast barely rotates; one rolling off slowly tips well over. */
          var spd = Math.max(4, Math.abs(this.u)), edgeK = Math.min(1.6, 11 / spd), dropF = (A0 - Af) / 1.2, dropR = (A0 - Ar) / 0.9, dropL = (A0 - groundAt(t, this.x - fz * 0.9, this.z + fx * 0.9, this.idx, _a2a).gy) / 0.9;
          if (dropF > 0.5 || dropR > 0.5 || dropL > 0.5) { this.aPr = 0; this.aRr = 0; } else { this.aPr = clamp(this.aPr, -0.6, 0.6); this.aRr = clamp(this.aRr, -0.6, 0.6); }       // an edge: its own rotation replaces the ground-following rate (which only saw the edge as a spike)
          if (dropF > 0.5) this.aPr -= edgeK * clamp((dropF - 0.5) / 0.8, 0, 1);
          if (dropR > 0.5) this.aRr -= edgeK * 0.6 * clamp((dropR - 0.5) / 0.8, 0, 1); else if (dropL > 0.5) this.aRr += edgeK * 0.6 * clamp((dropL - 0.5) / 0.8, 0, 1);
          if (t.vehicle) { var Vh = t.vehicle, tG = (Vh.a1 + Vh.a2) / spd - Math.sqrt(2 * (Vh.droop + Vh.mass * 9.81 / 4 / Vh.kF) / 9.81); this.aP = DM.atan2(this.vy, spd); this.aPr = -Math.max(0, tG) * Vh.mass * 9.81 * Vh.a1 / (Vh.a1 + Vh.a2) * Vh.a2 / Vh.iPitch; if (this.aPr < -1) this.aPr = -1; this.aRr = clamp(this.aRr, -0.15, 0.15); this.aWs = this.dw ? (this.dw[0] + this.dw[1] + this.dw[2] + this.dw[3]) / 4 : spd / Vh.wheelR; }
          this.aLaunch = { u: +spd.toFixed(1), pitchRate: +this.aPr.toFixed(2), rollRate: +this.aRr.toFixed(2) }; }
        if (this.aWallK > 80) { this.aPr = 0; this.aRr = 0; }       /* sliding on a face (wall1): no spin is built up from the face's own shape */
        this.aPr -= 0.35 * this.aPr * DT; this.aRr -= 0.35 * this.aRr * DT; this.aP += this.aPr * DT; this.aR += this.aRr * DT; if (t.vehicle && this.sTh !== undefined) { this.aP = gP; this.aR = gR; this.aPr = -this.sThv; this.aRr = this.sPhv; }
      }
      if (t.land4 === true && !this.grounded && !this.rolled && !this.rb && this.airTicks > LAND4.airMin && this.aOn && (!t.vehicle || Math.abs(this.aP) > 0.5 || Math.abs(this.aR) > 0.4 || this.y - A0 > 5)) l4Start(this, this.aP, this.aR, this.aPr, this.aRr);       /* (LANDINGS 4) */
      if (this.aWallK > 0) this.aWallK--;
      if (this.aLand && this.sD) { this.aLand.t += DT; for (var cz = 0; cz < 4; cz++) this.aLand.peak[cz] = Math.max(this.aLand.peak[cz], this.sD[cz]); if (this.aLand.t > 0.6) { if (this.aLast) this.aLast.peak = this.aLand.peak.map(function (v) { return +v.toFixed(3); }); this.aLand = null; } }
      // below the road after a fall: once the car has come to rest (or after 6 s in the air) it is put back on the road, instead of being reset in mid-air
      var half = t.width / 2, sfY = this.surf && this.surf.y !== undefined ? this.surf.y : this.gy;
      if (Math.abs(this.lat) > half && this.y < sfY - 14) {
        if (!this.grounded && (this.airTicks || 0) > 720) { this.recover(); ev.fell = true; this.aFall = 0; return ev; }
        if (this.grounded && DM.hypot(this.u, this.v) < 1.0) { this.aFall = (this.aFall || 0) + 1; if (this.aFall > 300) { this.recover(); ev.fell = true; this.aFall = 0; } } else this.aFall = 0;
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
    var ry = t.rd2 ? out.y + rdDH(t, out, out.lat) : out.y; out.ry = ry; if (t.rw) out.gy = rwG(t, x, z, out); else out.gy = wt <= 0 ? ry : ry * (1 - wt) + t2Ground(t, x, z, out) * wt;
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
    if (t.gorgeIdx !== undefined) { var gq, gw = t.width / 2 + 2.5, gl = t.gorges || [{ idx: t.gorgeIdx, hp: 8 }], gm; for (gm = 0; gm < gl.length; gm++) for (gq = gl[gm].idx - gl[gm].hp - 3; gq <= gl[gm].idx + gl[gm].hp + 3; gq++) { if (gq < 0 || gq >= t.N) continue; var gdx = x - t.X[gq], gdz = z - t.Z[gq]; if (gdx * gdx + gdz * gdz < gw * gw) return 0; } }       /* (Gorge preview) the river runs UNDER the bridge: the deck is dry */
    for (var k = 0; k < W.length; k++) {
      var p = W[k], dx = x - p.x, dz = z - p.z; if (dx * dx + dz * dz > p.R2) continue;
      var u = dx * p.c + dz * p.s, w = -dx * p.s + dz * p.c;
      if ((u / p.rx) * (u / p.rx) + (w / p.rz) * (w / p.rz) > 1.7) continue;
      var d = p.yw - (p.pool ? groundAt(t, x, z, undefined, {}).gy + 0.09 : terrainH(t, x, z)); if (d > 0) { _wy = p.yw; return d; }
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
    /* (Gorge preview, staff only) a deep river ravine cut ACROSS the road on a straight, flat stretch. The tarmac is its own surface, so driving is unchanged; the bridge is drawn by gorgeWorks. Off unless window.__gorge */
    if ((typeof window !== 'undefined' && window.__gorge) || t.theme === 'gorge') {
      /* several bridges and tunnels per course, each with its own seeded shape. The plan is drawn from the course itself (not from the generator's random stream), so every player sees the same layout and nothing else in the course moves. */
      var gseed = hashSeed(String(t.N) + ':' + Math.round(t.X[t.startIdx + 70] * 10) + ':' + Math.round(t.Z[Math.min(t.N - 1, t.finishIdx - 90)] * 10) + ':gorge'), grng = mulberry32(gseed), gi, gq2;
      var nb = 1 + (grng() < 0.55 ? 1 : 0) + (grng() < 0.2 ? 1 : 0), nt = 1 + (grng() < 0.55 ? 1 : 0) + (grng() < 0.2 ? 1 : 0), seq = [], fi;
      for (fi = 0; fi < nb; fi++) seq.push('b'); for (fi = 0; fi < nt; fi++) seq.push('t');
      for (fi = seq.length - 1; fi > 0; fi--) { var sj = Math.floor(grng() * (fi + 1)), st0 = seq[fi]; seq[fi] = seq[sj]; seq[sj] = st0; }
      var feats = [], MINSEP = 70, gl = [], tl = [];
      seq.forEach(function (kind) {
        var isB = kind === 'b', P = isB ? { rz: 10 + grng() * 14, rx: 55 + grng() * 35, drop: 11 + grng() * 13, depth: 3 + grng() * 2.6, style: Math.floor(grng() * 3) } : { hp: 5 + Math.floor(grng() * 16), H: 26 + grng() * 20, rw: 0.8 + grng() * 0.7, portal: Math.floor(grng() * 2) };
        if (isB) { P.hp = Math.max(7, Math.min(13, Math.ceil((P.rz * 1.5 + 9) / 3))); P.spans = Math.max(2, Math.min(5, Math.round(P.hp * 6 / 15))); }
        var win = isB ? 16 : P.hp + 2, best = -1, bsc = 1e9;
        for (gi = t.startIdx + 70; gi < t.finishIdx - 90 && gi < t.N - 30; gi += 3) {
          var okp = true; for (fi = 0; fi < feats.length; fi++) if (Math.abs(gi - feats[fi].idx) < MINSEP) okp = false; if (!okp) continue;
          var gk = 0; for (gq2 = -win; gq2 <= win; gq2++) gk = Math.max(gk, Math.abs(t.K[gi + gq2]));
          var gsc = gk * 400 + Math.abs(t.Y[gi + win] - t.Y[gi - win]); for (gq2 = 0; gq2 < ponds.length; gq2++) if (DM.hypot(t.X[gi] - ponds[gq2].x, t.Z[gi] - ponds[gq2].z) < (isB ? 90 : 40)) gsc += 50;
          /* the ravine water and the mountain must not reach any OTHER stretch of road (a hairpin or a return leg passing nearby): otherwise that road floods or is lifted by the hill */
          var bad = false, jj2; if (isB) { var ywC = t.Y[gi] - P.drop, cC = t.TZ[gi], sC = -t.TX[gi]; for (jj2 = 0; jj2 < t.N && !bad; jj2++) { if (Math.abs(jj2 - gi) <= P.hp + 8) continue; var dxC = t.X[jj2] - t.X[gi], dzC = t.Z[jj2] - t.Z[gi]; if (dxC * dxC + dzC * dzC > P.rx * P.rx * 2.4 * 1.2) continue; var uC = dxC * cC + dzC * sC, wC = -dxC * sC + dzC * cC; if ((uC / P.rx) * (uC / P.rx) + (wC / P.rz) * (wC / P.rz) <= 2.2 && ywC > t.Y[jj2] - 1.5) bad = true; } }
          else { var thC = { idx: gi, hp: P.hp, x: t.X[gi], z: t.Z[gi], tx: t.TX[gi], tz: t.TZ[gi], Y0: t.Y[gi], L: 6 * P.hp, H: P.H, rw: P.rw }; for (jj2 = 0; jj2 < t.N && !bad; jj2++) { if (Math.abs(jj2 - gi) <= P.hp + 14) continue; var hv = tunnelHillOne(t, thC, t.X[jj2], t.Z[jj2]); if (hv > -1e8 && hv > t.Y[jj2] - 0.5) bad = true; } }
          if (S5 && !isB && !bad) { var s5a = gi - P.hp, s5b = gi + P.hp, s5k; for (s5k = 0; s5k < (t.ramps || []).length; s5k++) if (t.ramps[s5k].i < s5b + 34 && t.ramps[s5k].j > s5a - 34) bad = true; for (s5k = 0; s5k < (t.axJumps || []).length; s5k++) if (t.axJumps[s5k][0] / DS < s5b + 6 && (t.axJumps[s5k][0] + t.axJumps[s5k][1]) / DS > s5a - 20) bad = true; }       /* (START 5) no jump on the way into a tunnel, over its hill or straight out of it */
          if (bad) gsc += 1e6;
          if (gsc < bsc) { bsc = gsc; best = gi; } }
        if (best < 0 || bsc >= 1e6) return; P.idx = best; feats.push(P);
        if (isB) { gl.push(P); ponds.push({ x: t.X[best], z: t.Z[best], rx: P.rx, rz: P.rz, c: t.TZ[best], s: -t.TX[best], depth: P.depth, yw: t.Y[best] - P.drop, R2: P.rx * P.rx * 2.4, gorge: true }); }
        else { P.x = t.X[best]; P.z = t.Z[best]; P.tx = t.TX[best]; P.tz = t.TZ[best]; P.Y0 = t.Y[best]; P.L = 6 * P.hp; tl.push(P); } });
      if (gl.length) { t.gorges = gl; t.gorgeIdx = gl[0].idx; }
      if (tl.length) { t.tunnels = tl; t.tunnelIdx = tl[0].idx; t.tunnelHill = tl[0]; t.tunnelHillFn = function (hx, hz) { return tunnelHillAt(t, hx, hz); }; }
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
    var ng = typeof t.raceDate === 'string' && t.raceDate >= GEN_FROM; t.water = []; planPonds(t, rng); t.cuts = t.noTrails ? [] : planCuts(t, rng, ng); if (S5) t.cuts = t.cuts.filter(function (c5) { return !nearTunnel(t, c5.i, c5.j, 34); }); if (ng && POP_CREEK) planCreeks(t); if (t.items) planFords(t); planCliffs(t, rng);
    if (t.cliffs && (t.gorgeIdx !== undefined || t.tunnelIdx !== undefined)) { var gcl = []; (t.gorges || []).forEach(function (g) { gcl.push(g.idx); }); (t.tunnels || []).forEach(function (g) { gcl.push(g.idx); }); if (!gcl.length) gcl = [t.gorgeIdx, t.tunnelIdx]; t.cliffs = t.cliffs.filter(function (cl) { return !gcl.some(function (gi) { return gi !== undefined && cl.i0 < gi + 40 && cl.i1 > gi - 40; }); }); }       /* (Gorge preview) no roadside cliff dressing across the bridge or tunnel */
    buildTerrain(t);
    buildProps(t, rng); if (ng && POP_CREEK) addPopRocks(t); if (t.items) addGapRocks(t);
    if (t.props && (t.tunnelHill || t.gorgeIdx !== undefined)) {       /* (Gorge preview) no boulders or posts on the bridge or tunnel approaches: they sat on the deck and the portal */
      var gP = t.props, gq, gtl = t.tunnels || (t.tunnelHill ? [t.tunnelHill] : []), ggl = t.gorges || (t.gorgeIdx !== undefined ? [{ idx: t.gorgeIdx }] : []);
      for (gq = 0; gq < gP.n; gq++) { var gx = gP.x[gq], gz = gP.z[gq], gin = false, gk2;
        for (gk2 = 0; gk2 < gtl.length && !gin; gk2++) { var gth = gtl[gk2], gdx = gx - gth.x, gdz = gz - gth.z, gal = Math.abs(gdx * gth.tx + gdz * gth.tz), gla = Math.abs(gdx * gth.tz - gdz * gth.tx); if (gal < gth.L / 2 + 80 && gla < 90) gin = true; }
        for (gk2 = 0; gk2 < ggl.length && !gin; gk2++) { var gex = gx - t.X[ggl[gk2].idx], gez = gz - t.Z[ggl[gk2].idx]; if (gex * gex + gez * gez < 90 * 90) gin = true; }
        if (gin) { gP.r[gq] = 0.001; gP.h[gq] = -100; } }
    }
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

  /* OFF-ROAD DRIVING 1 (t.off1). Acts only on a wheel, or a car, that is beyond the road's edge: with all four wheels on the road nothing here changes a single number.
     mu: grip on this ground in g, for a wide racing tire. drag: what the ground takes from a rolling wheel (m/s2 with the car's normal weight on it), vk: how fast that builds with speed. plow: what it takes when the wheel is dragged sideways through it.
     pk: loose ground lets go later and more gently than asphalt. bump: height of the unevenness (m) */
  var OFF1 = { grass: { mu: 0.66, drag: 0.6, vk: 6, plow: 0.8, pk: 1.25, bump: 0.020 }, dirt: { mu: 0.76, drag: 0.5, vk: 6, plow: 1.2, pk: 1.45, bump: 0.026 }, gravel: { mu: 0.68, drag: 6.2, vk: 14, plow: 3.0, pk: 1.6, bump: 0.018 }, sand: { mu: 0.66, drag: 3.4, vk: 12, plow: 2.4, pk: 1.6, bump: 0.026 }, rock: { mu: 0.95, drag: 0.3, vk: 3, plow: 0.2, pk: 1.1, bump: 0.030 }, concrete: null, asphalt: null };
  function offBump(x, z) { return 0.62 * DM.sin(x * 1.27 + 1.6 * DM.sin(z * 0.41)) * DM.sin(z * 1.09 + 1.3 * DM.sin(x * 0.37)) + 0.38 * DM.sin(x * 2.9 + z * 0.8) * DM.sin(z * 2.6 - x * 0.6); }
  /** one wheel: how far it is off the road (0..1), and its ground */
  function offWheel(s, t, i, wx, wz, lat, kb) {
    if (i === 0) s.oB = 0; var out = Math.abs(lat) - t.width / 2, K = t.surf ? (lat > 0 ? t.surf.kL : t.surf.kR)[s.idx] : 0, e = out - (K && KERB[K] ? KERB[K].w : 0), b = smoothstep(0.1, 1.1, e); if (!(b > 0)) { if (s.oPk && s.dPk) s.oPk[i] = 0; return; }
    if (s.offroad < b) b = Math.min(b, Math.max(0, s.offroad * 6)); if (!(b > 0)) return;       // a marked short cut is a track of its own and stays as it is
    s.oB += b / 4; var G = OFF1[l4Ground(t, s.idx, lat, s.sGo[i].onRamp)]; if (!G) return;
    var D = s.dCfg || DCAR, m0 = i < 2 ? D.muF : D.muR, wet = s.wMu ? s.wMu[i] : 1, v = Math.abs(s.u), sa = s.dSa ? Math.abs(DM.sin(s.dSa[i])) : 0;
    s.dMuW[i] += (G.mu / m0 * wet - s.dMuW[i]) * b; s.dDrW[i] += (G.drag * v / (v + G.vk) + G.plow * sa + (s.wDr ? s.wDr[i] : 0) - s.dDrW[i]) * b;
    if (!s.dPk) s.dPk = [1, 1, 1, 1]; s.dPk[i] = 1 + (Math.max(G.pk, s.dPk[i]) - 1) * b; kb[i] += G.bump * offBump(wx, wz) * b; }
  /** the hill: gravity along a slope is g sin, not g tan, and the tires are pressed on with g cos; over a brow the car goes light, in a dip it is heavy */
  function offHill(s, dt) {
    var b = s.oB || 0, q = s.gx * s.gx + s.gz * s.gz, v = Math.sqrt(s.u * s.u + s.v * s.v), fx = DM.sin(s.yaw), fz = DM.cos(s.yaw), gv = (s.u * fx + s.v * fz) * s.gx + (s.u * fz - s.v * fx) * s.gz;
    if (s.oV === undefined || !(b > 0)) { s.oV = gv; s.oA = 0; } var p = s.oV; s.oV += (gv - s.oV) * Math.min(1, dt / 0.09); s.oA += (clamp((s.oV - p) / dt, -20, 25) - s.oA) * Math.min(1, dt / 0.05);
    if (!(b > 0)) { s.oLd = 0; return 1; } var c = 1 / Math.sqrt(1 + q); s.oLd = (clamp(c * (1 + s.oA / 9.81), 0.05, 2.4) - 1) * b; return 1 - b + b * c * c; }
  /** a tree that breaks takes the energy it needs to break, no more: a slow hit nearly stops the car, a fast one goes through. The push acts where it touched */
  function offSnap(s, vn, vb, nx, nz, cx, cz) { var j = vn - Math.sqrt(Math.max(0, vn * vn - 0.8 * vb * vb)), fx = DM.sin(s.yaw), fz = DM.cos(s.yaw), arm = clamp((cz - nz * 0.98 - s.z) * nx - (cx - nx * 0.98 - s.x) * nz, -2, 2), m = 1 + arm * arm / CAR.kz; j /= m;
    s.u += j * (nx * fx + nz * fz); s.v += j * (nx * fz - nz * fx); s.r = clamp(s.r + arm * j / CAR.kz, -6, 6); offKick(s, j, nx, nz); }
  /** a hit pushes on the car below its middle of mass, and the body goes on over it: the nose dips in a head-on hit, the car leans over the side that was hit, and the springs take it from there */
  function offKick(s, j, nx, nz) { if (s.sThv === undefined || s.rb || !(j > 0)) return; var fx = DM.sin(s.yaw), fz = DM.cos(s.yaw), a = nx * fx + nz * fz, c = nx * fz - nz * fx; s.sThv = clamp(s.sThv - a * j * 0.13, -3, 3); s.sPhv = clamp(s.sPhv + c * j * 0.22, -3.5, 3.5); }
  var OFF18 = { from: '2026-12-30', redo: '2026-12-29' };
  function off18On(d, h) { if (typeof d !== 'string' || !h || h.law) return false; var dr = !!h.drift, e = d.slice(0, 10); if (!dr && h.gt3r !== 1) return false; return e >= OFF18.from || (e === OFF18.redo && (dr ? typeof h.dsalt === 'string' && h.dsalt.length === 4 && h.dsalt.slice(0, 2) === 'zz' : typeof h.salt === 'string' && h.salt.length === 7 && h.salt.slice(1, 4) === 'zzz')); }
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
    this.rb = null; this.rolled = false; this.stuck = false; this.arT = 0; this.tumAxis = 0; this.tumBounce = 0; this.ghostTicks = 0; this.rollPeak = 0; this.rollAng = 0; this.rollRate = 0; this.restAng = null; this.rollDir = 1; this.felled = {}; this.felledList = []; this.ro = null;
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
    this.rb = null; this.rolled = false; this.stuck = false; this.arT = 0; this.tumAxis = 0; this.tumBounce = 0; this.ghostTicks = 0; this.rollPeak = 0; this.rollAng = 0; this.rollRate = 0; this.restAng = null;
    this.wetTicks = 0; this.wet = 0; this.launchActive = false; this.lean = 0; this.leanV = 0; this.leanPeak = 0;
    this.events.recovered = true;
  };

  Sim.prototype.step = function (bits) {
    var SX = this.track.stx === true, CX = SX ? CAR_A : CAR;
    var ev = this.events; ev.hit = 0; ev.land = 0; ev.ckpt = false; ev.recovered = false; ev.finished = false; ev.go = false; ev.rolled = false; ev.oob = false; ev.fell = false;
    var t = this.track, dt = DT, half = t.width / 2;
    var RB = t.land4 === true && this.rb ? this.rb : null; this.rbEnd = false; if (RB) this.grounded = false;       /* (LANDINGS 4) */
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

    if (RB && !this.rb) RB = null; var rolled = RB ? false : this.rolled;
    var thr = (bits & B_THR) !== 0, brk = (bits & B_BRK) !== 0, hb = (bits & B_HB) !== 0;
    var tgt = ((bits & B_RIGHT) ? 1 : 0) - ((bits & B_LEFT) ? 1 : 0);
    var thrF = 1, brkF = 1;
    if (bits & 64) {                                               // analog controls (a wheel and pedals, or a gamepad): the input also carries HOW FAR the wheel is turned and each pedal is pressed
      var aq = (bits >> 7) & 31; if (aq > 30) aq = 30; tgt = (aq - 15) / 15;                                   // steering: 31 steps, full left to full right
      var tq = (bits >> 12) & 15, bq = (bits >> 16) & 15; thr = tq > 0; brk = bq > 0; thrF = tq / 15; brkF = bq / 15;       // each pedal: 16 steps, never more than a key held down
    }
    var rigOn = t.rig13 === true, gsel = rigOn ? (bits >>> 24) & 7 : 0; this.dRigOn = rigOn; this.dDirect = rigOn && (bits & 64) !== 0 && (bits & 134217728) !== 0; this.dClQ = rigOn ? (bits >>> 20) & 15 : 0; this.dGearSel = gsel; this.dNeut = gsel === 7;       /* (RIG13) sim rig: clutch pedal, chosen gear, direct steering */
    if (this.dDirect) { var aq2 = (bits >> 7) & 31; if (aq2 > 30) aq2 = 30; tgt = clamp((aq2 + ((bits >>> 28) & 7) / 8 - 15) / 15, -1, 1); }
    var roll2 = typeof t.raceDate === 'string' && t.raceDate >= ROLL2.from; this.roll2 = roll2;
    var roll3 = typeof t.raceDate === 'string' && t.raceDate >= ROLL3.from; this.roll3 = roll3;
    var hb2 = typeof t.raceDate === 'string' && t.raceDate >= HB2.from; this.hb2 = hb2;
    var d3 = hb2 && (t.d3 === true || (typeof t.raceDate === 'string' && t.raceDate >= DRIFT3.from)); this.d3on = d3; this.c3on = t.c3 === true || (typeof t.raceDate === 'string' && t.raceDate >= CRASH3.from); this.c4on = t.c4 === true || (typeof t.raceDate === 'string' && t.raceDate >= CRASH4.from); if (!this.felled) { this.felled = {}; this.felledList = []; } this.c2on = t.c2 === true || (typeof t.raceDate === 'string' && t.raceDate >= CRASH2.from);       /* (t.c2: the practice-only test switch, used before the start date; the server never sets it) */       // (v31) the drift can be held and steered
    var rev2 = typeof t.raceDate === 'string' && t.raceDate >= REV2.from;
    var tc = 1;                                                    // tyre contact while rolling: 1 on the wheels, 0 on its side or roof, nothing in the air
    if (rolled) { if (roll2 && !this.stuck) { tc = this.grounded ? clamp((DM.cos(this.rollAng) - 0.1) / 0.5, 0, 1) : 0; } else { thr = false; brk = false; hb = false; tgt = 0; } }
    var b1 = t.gt3r7 === true, bPd = brk ? brkF : 0, bOv = b1 && brk && thr && (bits & 64) !== 0 && this.u > 5;       /* (GT3R7) pedals */
    if (b1) { var bk1 = this.brkK || 0; if (bits & 64) bk1 = bPd; else { bk1 = clamp(bk1 + (brk ? dt / DCAR_GT3R7.brkUp : -dt / DCAR_GT3R7.brkDn), 0, 1); bPd = bk1 * bk1 * (3 - 2 * bk1); } this.brkK = bk1; }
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
    var wet = this.wet || 0; gs *= 1 - 0.62 * wet; var dmg = t.dmg2 === true && t.ax === true ? 0 : this.damage || 0;       /* (DAMAGE 2) in Arcade damage is looks only, as the game's rules say: no pull to one side, no lost traction */

    // --- steering (speed-sensitive, rate limited) ---
    var rate = (tgt !== 0 && Math.sign(tgt) === Math.sign(this.steer || tgt)) ? ((t.drift === true || t.gt3 === true) ? 7.0 : 4.6) : ((t.drift === true || t.gt3 === true) ? 10.0 : 8.0); if (t.vehicle) rate = tgt !== 0 && Math.sign(tgt) === Math.sign(this.steer || tgt) ? DRIVER.hand[0] : DRIVER.hand[1];       // (drift car: a quicker steering rack; the race is unchanged)
    var d = tgt - this.steer, step = rate * dt;
    this.steer += clamp(d, -step, step); if (this.dDirect) this.steer = tgt;       /* (RIG13) a real wheel is already where the driver holds it */
    var lim = (CAR.steerMax / (1 + DM.pow(au / CAR.steerSpeed, 1.5)) + CAR.steerMin) * ((SX && !(t.drift === true || t.gt3 === true)) ? 1.45 / (1 + DM.pow(Math.max(0, au - 60) / 30, 2)) : 1);
    if (drift > 0) lim += drift * 0.45 * clamp(Math.abs(v) / Math.max(au, 6) - 0.08, 0, 0.7);
    if (d3 && drift > 0 && this.steer * v > 0) lim = Math.max(lim, drift * Math.min(0.8, DM.atan(Math.abs(v) / Math.max(au, 6)) * 0.957)); /* (v31) opposite lock reaches the direction the car is actually travelling, so countersteering brings it back */       // a sliding car needs the wheels turned well past the usual speed limit to catch it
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
    var fx0 = DM.sin(this.yaw), fz0 = DM.cos(this.yaw), sl = t.vehicle ? 9.81 * vehShare(this, t.vehicle) : this.grounded ? 9.81 : 0;
    var du = acc + accHB + v * r - sl * (this.gx * fx0 + this.gz * fz0);
    var dv = ayF + ayR - u * r - sl * (this.gx * fz0 - this.gz * fx0);
    var dr = (CAR.a1 * ayF - CAR.a2 * ayR) / CAR.kz - r * (0.35 + 0.03 * au + (SX ? 0.03 * Math.max(0, au - 30) : 0)) * (1 - (d3 ? 0.102 : 0.35) * dfs) - (d3 ? r * Math.abs(r) * 1.2 * drift : 0);       // (less yaw damping while drifting, so a slide is not pulled straight at once)
    var low = clamp(1 - au / 4, 0, 1);
    if (!rolled) { dv -= v * low * 9; dr -= r * low * 5; }
    if (dmg > 0 && this.grounded) dr += this.dmgSide * (this.c2on ? 0 : 0.2) * dmg * clamp(au / 22, 0, 1);       // a crumpled corner drags the car to one side
    if (!wasGrounded) { du = 0; dv = 0; dr = RB || t.vehicle ? 0 : (this.steer * 0.9 * smoothstep(40, 100, airPrev) - r) * 3.0; }     // in the air: no tyres, no engine; after a third of a second the wheel swings the nose so you can square up (small crest hops are unaffected)

    var dfx = (t.drift === true || t.gt3 === true) && (wasGrounded || (t.vehicle && !RB)) && !rolled;       // the drift course drives on the real four-tyre model (driftDyn); everything else on this line is the race model, unchanged
    if (dfx) {                                                      // the ground under each of the four wheels, measured against the plane the car sits on: bumps, dips and the kerbs at the edge of the circuit
      if (!this.sG) { this.sG = [0, 0, 0, 0]; this.sGo = [{}, {}, {}, {}]; }
      var VS = t.vehicle || DCAR, WXs = [VS.a1, VS.a1, -VS.a2, -VS.a2], WYs = [VS.track / 2, -VS.track / 2, VS.track / 2, -VS.track / 2], wi2, kI = clamp(this.idx, 0, t.N - 1);
      var gz4 = [0, 0, 0, 0], kb4 = [0, 0, 0, 0];
      var wOn = false; if (t.wat2 === true && t.water && t.water.length) { if (!this.dWat) this.dWat = [0, 0, 0, 0]; var wsg = this.u >= 0 ? 3.4 : -3.4; wOn = (this.wd || 0) > 0 || this.dWat[0] > 0 || this.dWat[1] > 0 || this.dWat[2] > 0 || this.dWat[3] > 0 || waterDepthAt(t, this.x + fx0 * wsg, this.z + fz0 * wsg) > 0; if (!this.grounded && this.y > _wy + 0.45) wOn = false; }       /* only look under each wheel when the car is in, or about to reach, water */
      var sf2 = t.surf ? (this.sSf || (this.sSf = { h: 0, mu: 1, drag: 0, kind: 0 })) : null, dragS = 0; if (!this.dMuW) { this.dMuW = [1, 1, 1, 1]; this.sKind = [0, 0, 0, 0]; } if (sf2 && !this.dDrW) { this.dDrW = [0, 0, 0, 0]; this.dFxB = [0, 0, 0, 0]; this.dFyB = [0, 0, 0, 0]; }
      if (t.wx === true && sf2) wxCar(this, t);
      for (wi2 = 0; wi2 < 4; wi2++) { var wdx = fx0 * WXs[wi2] + fz0 * WYs[wi2], wdz = fz0 * WXs[wi2] - fx0 * WYs[wi2]; gz4[wi2] = groundAt(t, this.x + wdx, this.z + wdz, this.idx, this.sGo[wi2]).gy - this.gy;
        if (sf2) { sf2.spd = Math.abs(this.u); if (t.rally === true) { var ax9 = this.x + wdx - t.X[kI], az9 = this.z + wdz - t.Z[kI]; surfAt(t, kI, ax9 * t.TZ[kI] - az9 * t.TX[kI], t.S[kI] + ax9 * t.TX[kI] + az9 * t.TZ[kI], sf2); } else surfAt(t, kI, this.lat + wdx * t.TZ[kI] - wdz * t.TX[kI], t.S[kI] + wdx * t.TX[kI] + wdz * t.TZ[kI], sf2); kb4[wi2] = sf2.h; this.dMuW[wi2] = sf2.mu; var rawO = smoothstep(0, 6, Math.max(0, Math.abs(this.lat) - half)); if (rawO > 0 && this.offroad < rawO) { var cf2 = this.offroad / rawO; this.dMuW[wi2] = 0.82 + (sf2.mu - 0.82) * cf2; sf2.drag *= cf2; sf2.kind = cf2 < 0.5 ? 14 : sf2.kind; }       /* on a marked short cut the ground is packed dirt, whatever lies either side of it */ this.sKind[wi2] = sf2.kind; this.dDrW[wi2] = sf2.drag; if (t.rally === true) { if (!this.dLs) this.dLs = [0.4, 0.4, 0.4, 0.4]; this.dLs[wi2] = sf2.kind === 11 ? sf2.loose : 0.8; if (!this.dGr) this.dGr = [{}, {}, {}, {}]; groundMix(this.dGr[wi2], sf2.g, sf2.g, 0); }
          if (wOn) { var dW4 = waterDepthAt(t, this.x + wdx, this.z + wdz); this.dWat[wi2] = dW4; if (dW4 > 0) { this.dMuW[wi2] *= (1 - 0.3 * smoothstep(0.01, 0.05, dW4)) * (1 - 0.65 * smoothstep(0.03, 0.15, dW4) * smoothstep(10, 28, Math.abs(this.u))); this.sKind[wi2] = 15; } } else if (this.dWat) this.dWat[wi2] = 0; if (t.wx === true) wxWheel(this, t, wi2, t.S[kI] + (this.x + wdx - t.X[kI]) * t.TX[kI] + (this.z + wdz - t.Z[kI]) * t.TZ[kI], this.lat + wdx * t.TZ[kI] - wdz * t.TX[kI], sf2.kind);       /* (v43) WATER under THIS wheel: a wet tire grips less, and above about 35 km/h in standing water it starts to ride up on the water and lets go (aquaplaning), the more so the deeper and faster */
          continue; }
        var latW = Math.abs(this.lat + wdx * t.TZ[kI] - wdz * t.TX[kI]) - half; if ((t.drift === true || t.look === 'circuit') && latW > -0.15 && latW < DCAR.kerbW) kb4[wi2] = DCAR.kerbH * smoothstep(-0.15, 0.1, latW) * (1 - smoothstep(DCAR.kerbW - 0.3, DCAR.kerbW, latW)); }
      if (t.off1 === true && sf2) { if (!t.wx && this.dPk) this.dPk[0] = this.dPk[1] = this.dPk[2] = this.dPk[3] = 1; if (t.rally === true) this.oB = smoothstep(1.0, 2.5, Math.abs(this.lat) - half); else for (wi2 = 0; wi2 < 4; wi2++) { var oX = fx0 * WXs[wi2] + fz0 * WYs[wi2], oZ = fz0 * WXs[wi2] - fx0 * WYs[wi2]; offWheel(this, t, wi2, this.x + oX, this.z + oZ, this.sGo[wi2].lat, kb4); } sl *= offHill(this, dt); }
      // the road's own slope, crest or camber is not a bump: the body rides on the plane the four contact patches make, followed with a short lag (0.1 s). Only what is quicker than that (a bump, a dip, a rut) and the kerbs work the suspension. (Measuring against the slope at the car's centre alone read the road's 3 m facets as up to 17 mm of unevenness on smooth tarmac.)
      var plH = (gz4[0] + gz4[1] + gz4[2] + gz4[3]) / 4, plA = ((gz4[0] + gz4[1]) - (gz4[2] + gz4[3])) / 2 / (VS.a1 + VS.a2), plB = ((gz4[0] + gz4[2]) - (gz4[1] + gz4[3])) / 2 / VS.track, xm = (VS.a1 - VS.a2) / 2;
      if (!this.sPl) this.sPl = [plH, plA, plB]; else { var kp = Math.min(1, dt / 0.1); this.sPl[0] += (plH - this.sPl[0]) * kp; this.sPl[1] += (plA - this.sPl[1]) * kp; this.sPl[2] += (plB - this.sPl[2]) * kp; }
      for (wi2 = 0; wi2 < 4; wi2++) this.sG[wi2] = clamp(gz4[wi2] - (this.sPl[0] + this.sPl[1] * (WXs[wi2] - xm) + this.sPl[2] * WYs[wi2]) + kb4[wi2], -0.25, 0.25);
      if (t.vehicle) vehRoad(this, t.vehicle, gz4, kb4, dt);
      this.dCfg = t.drift === true ? (t.drift2 === true ? (t.drift4 === true ? (t.drift9 === true ? DCAR_DRIFT9 : t.drift6 === true ? DCAR_DRIFT6 : t.drift5 === true ? DCAR_DRIFT5 : DCAR_DRIFT4) : DCAR_DRIFT2) : DCAR) : (t.gt3r7 === true ? DCAR_GT3R7 : t.gt3r5 === true ? DCAR_GT3R5 : t.gt3r4 === true ? DCAR_GT3R4 : t.gt3r3 === true ? DCAR_GT3R3 : t.gt3r2 === true ? DCAR_GT3R2 : t.gt3r1 === true ? DCAR_GT3R1 : t.race3 === true ? DCAR_RACE3 : (t.race2 === true ? DCAR_RACE2 : DCAR_RACE));
      this.dBoth = t.wat2 === true && !!thr && !!brk || (b1 && !brk && bPd > 0);
      if (t.vehicle) this.dCfg = t.vehicle; (t.vehicle ? vehDrive : driftDyn)(this, this.u, this.v, this.r, this.steer, thr && (!brk || bOv || t.vehicle) ? thrF * (t.wat2 === true ? 1 - 0.6 * smoothstep(0.45, 0.9, this.wd || 0) : 1) : 0, bPd, t.vehicle && !hb ? 0 : lock, (t.surf ? (t.wat2 === true ? 1 - 0.5 * smoothstep(0.6, 1.0, this.wd || 0) : 1 - 0.62 * wet) : Math.max(gs, 0.74)) * (t.vehicle ? 1 : gripOn), t.surf ? 0 : 1.3 * off, sl * (this.gx * fx0 + this.gz * fz0), sl * (this.gx * fz0 - this.gz * fx0), dt, tgt === 0); u = this.dU; v = this.dV; r = this.dR; if (t.vehicle) { this.y = this.gy + this.sZ; this.vy = this.sZv; } }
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
    var fx, fz, rx, rz; if (RB) { l4Step(this, ev, RB, bits); u = this.u; v = this.v; r = this.r; fx = DM.sin(this.yaw); fz = DM.cos(this.yaw); rx = fz; rz = -fx; }
    else {
    this.yaw += r * dt;
    fx = DM.sin(this.yaw); fz = DM.cos(this.yaw); rx = fz; rz = -fx;
    if (!dfx && this.sGw) this.sGw = null;
    if (!wasGrounded && !dfx) {                                          // airborne: the car turns, the path through the air does not
      var wvx0 = u * DM.sin(yaw0) + v * DM.cos(yaw0), wvz0 = u * DM.cos(yaw0) - v * DM.sin(yaw0);
      u = wvx0 * fx + wvz0 * fz; v = wvx0 * fz - wvz0 * fx;
    }
    this.x += (u * fx + v * rx) * dt;
    this.z += (u * fz + v * rz) * dt;
    this.u = u; this.v = v; this.r = r;
    }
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
    if (RB && this.rb) { if (RB.rest) { this.grounded = true; this.airTicks = 0; } else { this.grounded = false; this.airTicks++; } }
    else if (RB && t.vehicle) { this.grounded = true; this.airTicks = 0; }
    else if (RB) { this.y = sf.gy; this.vy = gvT; this.grounded = true; this.airTicks = 0; }
    else if (t.vehicle && dfx) vehLand(this, ev, dt);
    else { this.vy -= 9.81 * dt; this.y += this.vy * dt;
    if (this.y <= sf.gy + 0.04) {
      if (!this.grounded && this.airTicks > 12) ev.land = Math.max(0, gv - this.vy);
      var tvi = gv - this.vy;
      if (roll3 && rolled && !this.stuck && !this.grounded && this.airTicks > 4 && tvi > 2.5 && this.tumBounce < 2) {       // (v29) a tumbling car bounces: up again with part of the impact, losing a little speed and spin each time
        this.tumBounce++; ev.bounce = tvi; this.y = sf.gy + 0.08; this.vy = gv + Math.min(4.6, 0.42 * tvi); this.airTicks = 0; this.rollRate *= 0.93; u *= 0.97; v *= 0.97;
      } else { this.y = sf.gy; this.vy = gvT; this.grounded = true; this.airTicks = 0; }
    } else { this.grounded = false; this.airTicks++; } }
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
      if (ev.land > 11 && !RB) { if (t.dmg2 !== true) this.damage = Math.min(1, this.damage + clamp((ev.land - 11) / 26, 0, 0.35)); this.crashes++; ev.crash = Math.max(ev.crash, ev.land * 0.6); }
      if (this.launchActive) {
        this.launchActive = false; var skipped = this.s - this.launchS;
        this.lastLanding = { x: this.x, z: this.z, s: this.s, lat: lat, u: u, tick: this.tick };
        if (airPrev >= 24 && skipped > 40) { this.jumps++; this.skipped += skipped; ev.jump = skipped; }
      }
    }

    // slope of the ground under the car (used next tick, and by the renderer)
    var g1 = groundAt(t, this.x + 0.8, this.z, sf.idx, this.g1), g2 = groundAt(t, this.x, this.z + 0.8, sf.idx, this.g2);
    this.gx = (g1.gy - sf.gy) / 0.8; this.gz = (g2.gy - sf.gy) / 0.8;
    if (t.drift === true && t.dslope5 === true) { var gA = groundAt(t, this.x + 0.4, this.z, sf.idx, this.g3 || (this.g3 = {})), gB = groundAt(t, this.x - 0.4, this.z, sf.idx, this.g4 || (this.g4 = {})), gC = groundAt(t, this.x, this.z + 0.4, sf.idx, this.g5 || (this.g5 = {})), gD = groundAt(t, this.x, this.z - 0.4, sf.idx, this.g6 || (this.g6 = {})); this.gx = (gA.gy - gB.gy) / 0.8; this.gz = (gC.gy - gD.gy) / 0.8; }       // (DSLOPE5) central difference
    var gm = DM.hypot(this.gx, this.gz); if (gm > 1.2) { this.gx *= 1.2 / gm; this.gz *= 1.2 / gm; }          // a ramp lip or pond bank is a cliff, not a slope

    // --- body roll. The car LEANS with lateral g, when it digs in sideways off the tarmac, and on cross-slopes. It only goes over once it is past the
    //     tipping point and still falling; until then easing off / steering into the slide brings it back (that is a "save"). ---
    if (RB && this.rb) { this.lean = 0; this.leanV = 0; }
    else if (this.rolled) { this.lean = this.rollAng; this.leanV = 0; }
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

  /* (LANDINGS 4) one rigid body for everything between leaving the ground and being back on four wheels.
     h: height of the centre of mass; k: turning inertia per kg about the width, the vertical and the length; droop, bump: wheel travel below and above where it stands; the spring carries the car's weight at rest; dmax: a real damper goes over to its blow-off valves, about 3 g for the whole car: a hard landing goes through the travel onto the stops */
  var LAND4 = { from: '2026-12-22', h: 0.45, k: [2.1, 2.4, 0.36], droop: 0.08, bump: 0.10, damp: 3.1, dmax: 8, airMin: 12 };
  var L4W = [0.81, 1.34, -0.81, 1.34, 0.81, -1.57, -0.81, -1.57];
  var L4B = [0.80, -0.24, 2.12, -0.80, -0.24, 2.12, 0.78, 0.12, 2.0, -0.78, 0.12, 2.0, 0.80, -0.20, -2.18, -0.80, -0.20, -2.18, 0.78, 0.32, -2.12, -0.78, 0.32, -2.12, 0.94, -0.02, 0.2, -0.94, -0.02, 0.2, 0.58, 0.70, 0.35, -0.58, 0.70, 0.35, 0.56, 0.70, -0.95, -0.56, 0.70, -0.95, 0.93, -0.16, 1.34, -0.93, -0.16, 1.34, 0.93, -0.16, -1.57, -0.93, -0.16, -1.57, 0, -0.32, 0.6, 0, -0.32, -0.7, 0, 0.71, -0.3];
  /* what is underneath. mu: bodywork sliding on it, e: how much it gives back, tyre: grip sideways, roll: drag on a rolling wheel, hard: how much of the hit the car has to take itself */
  var L4M = { asphalt: { mu: 0.42, e: 0.16, tyre: 1.15, roll: 0.015, hard: 1 }, concrete: { mu: 0.46, e: 0.16, tyre: 1.05, roll: 0.015, hard: 1.05 }, rock: { mu: 0.6, e: 0.14, tyre: 0.9, roll: 0.05, hard: 1.12 }, grass: { mu: 0.5, e: 0.07, tyre: 0.72, roll: 0.08, hard: 0.72 }, dirt: { mu: 0.58, e: 0.06, tyre: 0.8, roll: 0.10, hard: 0.78 }, gravel: { mu: 0.7, e: 0.03, tyre: 0.95, roll: 0.30, hard: 0.62 }, sand: { mu: 0.76, e: 0.02, tyre: 1.0, roll: 0.36, hard: 0.5 } };
  /* crumple. The bodywork gives way instead of ringing like a block: every point pushes back with a limited force (yield, m/s2 per kg of car, rising as the structure packs up) over a limited depth (m): nose and tail deep, sides, roof and floor shallow, and the wheels' mounts on their stops */
  var L4C = { yield: 75, rise: 5, nose: 0.45, tail: 0.42, side: 0.20, roof: 0.26, floor: 0.12, wheel: 0.10, wy: 110 };
  function l4Deep(i) { var y = L4B[i + 1], z = L4B[i + 2]; return y > 0.5 ? L4C.roof : y < -0.3 ? L4C.floor : z > 1.6 ? L4C.nose : z < -1.7 ? L4C.tail : L4C.side; }
  var L4RUN = ['grass', 'gravel', 'sand', 'concrete'], L4LOOK = { desert: 'sand', beach: 'sand', canyon: 'dirt', mountain: 'dirt', touge: 'dirt', gorge: 'dirt', forest: 'dirt', industrial: 'gravel', alps: 'grass', countryside: 'grass', circuit: 'grass' };
  function l4Ground(t, i, lat, onRamp) {
    if (onRamp) return 'rock'; var out = Math.abs(lat) - t.width / 2; if (out <= 0.2) return 'asphalt';
    if (t.surf && t.surf.roL && out < 9.5) { var k = (lat > 0 ? t.surf.roL : t.surf.roR)[i]; if (k) return L4RUN[k] || 'grass'; }
    return L4LOOK[t.theme] || L4LOOK[t.look] || L4LOOK[t.biome] || 'grass';
  }
  /* start: ap nose up, ar the +x side up (radians), with their rates; the turn about the vertical comes from the car */
  function l4Start(s, ap, ar, wp, wr) {
    var a = s.yaw / 2, b = -ap / 2, c = ar / 2, cy = DM.cos(a), sy = DM.sin(a), cx = DM.cos(b), sx = DM.sin(b), cz = DM.cos(c), sz = DM.sin(c);
    var w1 = cy * cx, x1 = cy * sx, y1 = sy * cx, z1 = -sy * sx, B = s.rb = { q: [w1 * cz + y1 * 0 - z1 * sz, x1 * cz + y1 * sz, y1 * cz - x1 * sz, w1 * sz + z1 * cz], L: [0, 0, 0], R: null, yO: s.y, vO: s.vy, rO: s.r, on: 0, touch: false, over: false, calm: 0, slow: 0, tries: 0, rest: false, n: 0, peak: 0, en: [0, 0, 0, 0, 0, 0], first: '', c4: [0, 0, 0, 0], was: 0, tiltMax: 0 };
    l4Mat(B); var R = B.R, wx = -wp, wz = wr, k = LAND4.k, bx = wx + s.r * R[3], by = s.r * R[4], bz = wz + s.r * R[5];       /* world vertical seen from the body */
    for (var i = 0; i < 3; i++) B.L[i] = R[i] * k[0] * bx + R[3 + i] * k[1] * by + R[6 + i] * k[2] * bz;
    s.rolled = false; s.stuck = false; return B;
  }
  /* columns: the body's +x, up and forward in the world, and the inverse inertia in the world */
  function l4Mat(B) {
    var q = B.q, w = q[0], x = q[1], y = q[2], z = q[3], k = LAND4.k, R = B.R = [1 - 2 * (y * y + z * z), 2 * (x * y + w * z), 2 * (x * z - w * y), 2 * (x * y - w * z), 1 - 2 * (x * x + z * z), 2 * (y * z + w * x), 2 * (x * z + w * y), 2 * (y * z - w * x), 1 - 2 * (x * x + y * y)], J = B.J = [0, 0, 0, 0, 0, 0], n = 0;
    for (var a = 0; a < 3; a++) for (var b = a; b < 3; b++) J[n++] = R[a] * R[b] / k[0] + R[3 + a] * R[3 + b] / k[1] + R[6 + a] * R[6 + b] / k[2];       /* xx xy xz yy yz zz */
  }
  /* is a wheel out over a real drop? The ground under it is more than 0.6 m below the plane the car is on, and still falling half a metre or more a little further out */
  function l4Edge(s, ap, ar) {
    var t = s.track, fx = DM.sin(s.yaw), fz = DM.cos(s.yaw), tp = DM.sin(ap), tr = DM.sin(ar), hw = t.width / 2, i; for (i = 0; i < 4; i++) { var X = L4W[i * 2], Z = i < 2 ? 1.5 : -1.7, o = groundAt(t, s.x + fz * X + fx * Z, s.z - fx * X + fz * Z, s.idx, _l4o[0]), g = o.gy; if (Math.abs(o.lat) < hw + 0.5 || s.y + tp * Z + tr * X - g < 0.6) continue;
      var rl = t.rail && s.rIn !== 0 && s.idx >= 0 ? t.rail[o.lat >= 0 ? 1 : -1][s.idx] : 0; if (rl && Math.abs(o.lat) > rl - 0.4) continue; var k = o.lat >= 0 ? 1 : -1; if (groundAt(t, s.x + fz * X + fx * Z + t.TZ[s.idx] * k * 1.2, s.z - fx * X + fz * Z - t.TX[s.idx] * k * 1.2, s.idx, _l4o[0]).gy < g - 0.5) return true; } return false;
  }
  /* a steep rise at speed (a berm, a bank, the foot of a hillside): off the road, ground that would have to throw the car upward at more than 5 m/s within a car's length is not followed, it is hit */
  /* a dirt shortcut is a road: where it climbs back to the tarmac, or crosses a rise, the car drives over it. It is not a berm to be thrown off */
  function l4Trail(s) { var cs = s.track.cuts, k, c, o; if (cs) for (k = 0; k < cs.length; k++) { c = cs[k]; if (c.cave === true) continue; o = polyNear(c, s.x, s.z, _l4t); if (o.d < (c.w || 6.5) / 2 + (o.s < 8 || o.s > c.cum[c.cum.length - 1] - 8 ? 11 : 4.5)) return true; } return false; }
  var _l4t = {};
  function l4Ramp(s) {
    var v = Math.sqrt(s.u * s.u + s.v * s.v); if (v < 7) return false; var t = s.track, fx = DM.sin(s.yaw), fz = DM.cos(s.yaw), dx = (s.u * fx + s.v * fz) / v, dz = (s.u * fz - s.v * fx) / v, o = groundAt(t, s.x + dx * 2.2, s.z + dz * 2.2, s.idx, _l4o[0]), g2 = o.gy, la = Math.abs(o.lat); if (la < t.width / 2 + 0.6 || o.onRamp) return false;
    var rl = t.rail && s.rIn !== 0 && s.idx >= 0 ? t.rail[o.lat >= 0 ? 1 : -1][s.idx] : 0; if (rl && la > rl - 0.4) return false; if (s._cvK === s.tick - 1 || s._cvK === s.tick) return false;
    var g1 = groundAt(t, s.x + dx, s.z + dz, s.idx, _l4o[0]).gy, g0 = groundAt(t, s.x, s.z, s.idx, _l4o[0]).gy, gm = groundAt(t, s.x - dx * 1.2, s.z - dz * 1.2, s.idx, _l4o[0]).gy; return ((g2 - g1) / 1.2 - (g0 - gm) / 1.2) * v > 5 && !l4Trail(s);
  }
  function l4Tip(s, roll, pitch, ev) {
    if (s.rb) return; l4Start(s, (s.aP || 0) + (pitch ? 0.12 : 0), s.lean || 0, pitch, roll); s.rb.touch = true; s.grounded = false; s.airTicks = 0; s.aOn = false; ev.rolled = true;
  }
  function l4End(s, ev, B, vn, dP, dR, off) {
    var R = B.R, hd = DM.atan2(R[6], R[8]), vx = s.u * DM.sin(s.yaw) + s.v * DM.cos(s.yaw), vz = s.u * DM.cos(s.yaw) - s.v * DM.sin(s.yaw), d = hd - s.yaw; d -= 2 * Math.PI * Math.round(d / (2 * Math.PI)); s.yaw += d;
    s.u = vx * DM.sin(s.yaw) + vz * DM.cos(s.yaw); s.v = vx * DM.cos(s.yaw) - vz * DM.sin(s.yaw);
    s.rb = null; s.rbEnd = true; s.l4Off = off; s.l4K = s.tick; s.rolled = false; s.stuck = false; s.rollAng = 0; s.rollRate = 0; s.restAng = null; s.rollPeak = 0; s.tumAxis = 0; s.lean = clamp(dR, -0.3, 0.3); s.leanV = 0; s.aGP = undefined; s.aGR = undefined; s.aPr = 0; s.aRr = 0; s.aOn = false; s.gvF = B.ramp !== undefined && B.edge ? clamp(s.vy, 0, 25) : 0;
    if (s.track.vehicle) vehFromBody(s, B); else if (s.sZv !== undefined && s.sD) { s.sZ = clamp(off, -0.1, 0.1); s.sZv = clamp(-Math.min(1.6, Math.max(0, vn) * 0.32), -3, 3); s.sTh = clamp(-dP, -0.07, 0.07); s.sThv = clamp(-dP * 4, -2, 2); s.sPh = clamp(dR, -0.09, 0.09); s.sPhv = clamp(dR * 4, -2, 2); if (!s.ax4) { s.lean = 0; } }
    if (s.dw && s.dw.length === 4) { var ws = s.u / (s.dCfg || DCAR).wheelR; s.dw[0] = s.dw[1] = s.dw[2] = s.dw[3] = ws; }
  }
  /* one contact's share of the damage. c[11]: energy the ground took by pushing back, c[12]: by dragging along; J per kg of car. Each part of the car (nose, tail, left, right, roof, floor, and the wheels on their stops)
     collects what it was given in one impact, and the first 3 J/kg of that bend nothing, as in every other crash (DMG2.min). Dragging mostly makes heat and sparks: an eighth of it tears bodywork. */
  function l4Bend(s, B, c, mat) {
    var w = c[6] === 1, bx = w ? 0 : L4B[c[7]], by = w ? -0.4 : L4B[c[7] + 1], bz = w ? 0 : L4B[c[7] + 2], z = w ? 6 : by > 0.5 ? 4 : by < -0.3 ? 5 : bz > 1.6 ? 0 : bz < -1.7 ? 1 : bx > 0 ? 2 : 3, R = B.R, e = c[11] + (w ? 0 : 0.125 * c[12]), A = B.z || (B.z = [0, 0, 0, 0, 0, 0, 0]), T = B.zt || (B.zt = [0, 0, 0, 0, 0, 0, 0]);
    B.en[w ? 1 : 0] += c[11]; B.en[2] += c[12]; if (B.n - T[z] > 30) A[z] = 0; T[z] = B.n; var x = Math.max(0, A[z] + e - DMG2.min) - Math.max(0, A[z] - DMG2.min); A[z] += e; if (w) { if (!B.wh) B.wh = [0, 0, 0, 0]; B.wh[c[7]] += c[11]; } if (!(x > 0)) return;
    var nx = c[3] * R[0] + c[4] * R[1] + c[5] * R[2], nz = c[3] * R[6] + c[4] * R[7] + c[5] * R[8], bz2 = z === 0 ? -1 : z === 1 ? 1 : nz, bx2 = z === 2 ? -1 : z === 3 ? 1 : nx * 0.3;       /* which way that part is pushed in: the nose back, the tail forward, a side inward */
    B.zd = B.zd || [0, 0, 0, 0, 0, 0, 0]; B.zd[z] += dmg2Hit(s, x + DMG2.min, DMG2.ground * mat.hard * (z === 4 ? DMG2.side : 1), bx, bz, z >= 4 ? 0 : z >= 2 ? bx2 : 0, z >= 4 ? -1 : bz2, z < 4 && x > 5 ? by + LAND4.h : undefined);
  }
  var _l4o = [{}, {}, {}, {}];
  function l4Step(s, ev, B, bits) {
    var t = s.track, dt = DT, H = LAND4.h, i, j, k; B.n++; if (B.rest) { s.u = s.v = s.r = 0; s.vy = 0; return; }
    var cs = DM.cos(s.yaw), sn = DM.sin(s.yaw), vx = s.u * sn + s.v * cs, vz = s.u * cs - s.v * sn, vy = s.vy, px = s.x, pz = s.z, py = s.y + H, L = B.L, R = B.R, J = B.J, dr = s.r - B.rO;
    if (dr !== 0) { for (i = 0; i < 3; i++) L[i] += dr * (R[i] * R[1] * LAND4.k[0] + R[3 + i] * R[4] * LAND4.k[1] + R[6 + i] * R[7] * LAND4.k[2]); }       /* a tree, rock or wall hit since the last step turned it */
    var arc = t.ax === true; if (arc && B.on === 0 && s.steer && B.n > 28 && R[4] > 0.5) L[1] += s.steer * 1.6 * dt;       /* Arcade only: the wheel still swings the nose a little in the air. It adds to the spin, it never takes it away */
    var wx = J[0] * L[0] + J[1] * L[1] + J[2] * L[2], wy = J[1] * L[0] + J[3] * L[1] + J[4] * L[2], wz = J[2] * L[0] + J[4] * L[1] + J[5] * L[2];
    var wat = t.water && t.water.length ? waterDepthAt(t, px, pz) : 0, wl = _wy, flo = -1e9; if (wat > 0 && py - H < wl) { var sub = clamp((wl - py + H) / 0.9, 0, 1), wk = 1 - 2.6 * sub * dt; vx *= wk; vz *= wk; vy = vy * (1 - 3.2 * sub * dt) + 8.2 * sub * dt; var wr2 = 1 - 1.6 * sub * dt; wx *= wr2; wy *= wr2; wz *= wr2; L[0] *= wr2; L[1] *= wr2; L[2] *= wr2; if (wat > 0.95) flo = wl - 0.5; if (!B.wet) { B.wet = true; ev.splash = Math.max(ev.splash, DM.hypot(vx, vz)); } }
    /* the ground under the four quarters of the car, along its heading */
    var A = 0.9, Z = 1.5, g = [], ramp = false; for (i = 0; i < 4; i++) { var ga = i & 1 ? A : -A, gb = i & 2 ? Z : -Z, o = groundAt(t, px + cs * ga + sn * gb, pz - sn * ga + cs * gb, s.idx, _l4o[i]); var rl = t.rail && s.rIn !== 0 && s.idx >= 0 ? t.rail[o.lat >= 0 ? 1 : -1][s.idx] : 0; g.push(Math.max(rl && Math.abs(o.lat) > rl - 0.15 && Math.abs(s.lat) < rl + 0.3 ? s.gy : o.gy, flo)); if (o.onRamp) ramp = true; }       /* between two walls the ground is the road: the hill on the far side of the wall is not something to climb */
    var g0c = groundAt(t, px, pz, s.idx, _l4o[0]).gy;
    /* boulders within reach, as rounded stones, not posts: a car can land on one, slide over its shoulder or stop against its side */
    var rk = [], PR = t.props, blk = t.biome === 'industrial'; if (PR && PR.n) { var gcx = Math.floor(px / PCELL), gcz = Math.floor(pz / PCELL), gi, gj, gk, gl; for (gi = -1; gi < 2; gi++) for (gj = -1; gj < 2; gj++) { gl = PR.grid[(gcx + gi) + ',' + (gcz + gj)]; if (gl) for (gk = 0; gk < gl.length; gk++) { var pi = gl[gk]; if (PR.kind[pi] === 1 && Math.abs(PR.x[pi] - px) < PR.r[pi] + 3 && Math.abs(PR.z[pi] - pz) < PR.r[pi] + 3 && py < PR.y[pi] + PR.h[pi] + 3) rk.push(pi); } } }
    var mat0 = L4M[l4Ground(t, s.idx, s.lat, ramp)], mat = mat0, C = [], on = 0, iv = 0, top = Math.max(g[0], g[1], g[2], g[3], g0c), near = py - 2.6 < top || rk.length > 0, CR = B.cr || (B.cr = {}), body = 0, worst = 0, slide = 0, C0 = 0, stone = false;
    function at(x, y, z) { at0(x, y, z); G.k = false; for (var ri = 0; ri < rk.length; ri++) { var pr = rk[ri], qa = px + x - PR.x[pr], qb = py + y - PR.y[pr], qc = pz + z - PR.z[pr], rr = PR.r[pr], rh = PR.h[pr]; if (blk) { var bq = Math.sqrt(qa * qa + qc * qc) || 1e-3, bs = rr - bq, bt = rh - qb; if (bs <= 0 || bt <= 0) continue; var bd = Math.min(bs, bt); if (bd > G.d) { G.d = bd; G.k = true; if (bt < bs) { G.x = 0; G.y = 1; G.z = 0; } else { G.x = qa / bq; G.y = 0; G.z = qc / bq; } } continue; }       /* a block or crate: a flat top and upright sides */
      if (qb < -0.5) qb = -0.5; var qq = (qa * qa + qc * qc) / (rr * rr) + qb * qb / (rh * rh); if (qq >= 1) continue; var ql = Math.sqrt(qq) || 1e-3, n1 = qa / (rr * rr), n2 = Math.max(0, qb) / (rh * rh) + 1e-4, n3 = qc / (rr * rr), nl = Math.sqrt(n1 * n1 + n2 * n2 + n3 * n3), dd = (1 - ql) * ql / nl; if (dd > G.d) { G.d = dd; G.x = n1 / nl; G.y = n2 / nl; G.z = n3 / nl; G.k = true; } } }
    var lipY = top - Math.min(g[0], g[1], g[2], g[3]) > 1.6 && !(t.rail && s.rIn !== 0) && flo < -1e8;
    function at0(x, y, z) {       /* height and normal of the ground under a point given from the centre of mass (world); writes G */
      if (lipY) { if (py + y > top + 0.3) { G.d = 0; return; } var e0 = groundAt(t, px + x, pz + z, s.idx, _l4o[0]).gy; if (py + y >= e0) { G.d = 0; G.x = 0; G.y = 1; G.z = 0; return; }       /* beside an edge every part of the car meets the ground that is really under it */
        var ex = clamp((groundAt(t, px + x + 0.3, pz + z, s.idx, _l4o[0]).gy - groundAt(t, px + x - 0.3, pz + z, s.idx, _l4o[0]).gy) / 0.6, -6, 6), ez = clamp((groundAt(t, px + x, pz + z + 0.3, s.idx, _l4o[0]).gy - groundAt(t, px + x, pz + z - 0.3, s.idx, _l4o[0]).gy) / 0.6, -6, 6), el = 1 / Math.sqrt(ex * ex + ez * ez + 1); G.d = Math.min(0.6, (e0 - py - y) * el); G.x = -ex * el; G.y = el; G.z = -ez * el; return; }
      var a = x * cs - z * sn, b = x * sn + z * cs, fa = clamp((a / A + 1) / 2, -0.4, 1.4), fb = clamp((b / Z + 1) / 2, -0.45, 1.45), sa = ((g[1] - g[0]) * (1 - fb) + (g[3] - g[2]) * fb) / (2 * A), sb = ((g[2] - g[0]) * (1 - fa) + (g[3] - g[1]) * fa) / (2 * Z), h0, ca = Math.abs(sa) > 1.3, cb = Math.abs(sb) > 1.3;
      if (ca) fa = fa >= 0.5 ? 1 : 0; if (cb) fb = fb >= 0.5 ? 1 : 0; h0 = (g[0] * (1 - fa) + g[1] * fa) * (1 - fb) + (g[2] * (1 - fa) + g[3] * fa) * fb;
      if ((ca || cb) && h0 - (py + y) < 0.5) { if (ca) sa = 0; if (cb) sb = 0; }       /* across an edge or beside a face: on top of it or at its foot the ground is level; deep inside it, the face itself is what was hit */
      var nx = -(sa * cs + sb * sn), nz = sa * sn - sb * cs, l = 1 / Math.sqrt(nx * nx + nz * nz + 1); G.d = (h0 - py - y) * l; G.x = nx * l; G.y = l; G.z = nz * l; }
    var G = { d: 0, x: 0, y: 1, z: 0 }, upx = R[3], upy = R[4], upz = R[5], push = 0, pnx = 0, pny = 1, pnz = 0, w2 = Math.sqrt(wx * wx + wy * wy + wz * wz), nS = !near && w2 < 6 ? 1 : w2 > 9 || near && vy < -6 ? 4 : w2 > 4 || near && !B.touch ? 2 : 1, ss, dT = dt; dt /= nS;       /* a fast spin or a first touch is worked out in two to four smaller steps, so no energy is made or lost by the size of the step */
    function hit(rx, ry, rz, nx, ny, nz, imp) {       /* one push at a point */
      vx += imp * nx; vy += imp * ny; vz += imp * nz; var a = (ry * nz - rz * ny) * imp, b = (rz * nx - rx * nz) * imp, c = (rx * ny - ry * nx) * imp; L[0] += a; L[1] += b; L[2] += c;
      wx += J[0] * a + J[1] * b + J[2] * c; wy += J[1] * a + J[3] * b + J[4] * c; wz += J[2] * a + J[4] * b + J[5] * c; }
    function inv(rx, ry, rz, nx, ny, nz) { var a = ry * nz - rz * ny, b = rz * nx - rx * nz, c = rx * ny - ry * nx; return 1 + a * (J[0] * a + J[1] * b + J[2] * c) + b * (J[1] * a + J[3] * b + J[4] * c) + c * (J[2] * a + J[4] * b + J[5] * c); }
    for (ss = 0; ss < nS; ss++) { vy -= 9.81 * dt; push = 0; C = []; on = 0; body = 0; upx = R[3]; upy = R[4]; upz = R[5];
    if (near) {
      for (i = 0; i < 4; i++) { B.c4[i] = 0; var X = L4W[i * 2], Zw = L4W[i * 2 + 1], Dv = t.vehicle, yb = -H - (Dv ? Dv.droop : LAND4.droop), rx = R[0] * X + upx * yb + R[6] * Zw, ry = R[1] * X + upy * yb + R[7] * Zw, rz = R[2] * X + upz * yb + R[8] * Zw; at(rx, ry, rz); var fc = upx * G.x + upy * G.y + upz * G.z; if (G.d <= 0 || fc < 0.35) continue;
        var cm = G.d / fc, tv = Dv ? Dv.droop + Dv.bump + 0.05 : LAND4.droop + LAND4.bump, hard = cm > tv ? cm - tv : 0; if (hard && CR[-1 - i]) hard = Math.max(1e-4, hard - CR[-1 - i]); if (hard) cm = tv; on++; B.c4[i] = cm; if (G.k) stone = true;
        var qx = rx + upx * cm, qy = ry + upy * cm, qz = rz + upz * cm, vn = (vx + wy * qz - wz * qy) * G.x + (vy + wz * qx - wx * qz) * G.y + (vz + wx * qy - wy * qx) * G.z; iv = Math.max(iv, -vn); if (!B.first && !B.touch) B.first += ['L', 'R', 'l', 'r'][i];
        var kv = Dv ? (i < 2 ? Dv.kF : Dv.kR) / Dv.mass : 0, F = Math.max(0, Dv ? 9.81 / 4 + kv * (cm - Dv.droop) + kv * Dv.bumpK * Math.max(0, cm - Dv.droop - Dv.bump) + (Dv.damp ? damper(i < 2 ? Dv.damp.f : Dv.damp.r, Dv.damp.knee, -vn) / Dv.mass : (i < 2 ? Dv.cF : Dv.cR) / Dv.mass * (vn < 0 ? Dv.susp.bump : Dv.susp.reb) * clamp(-vn, -3, 3)) : 9.81 / 4 / LAND4.droop * cm + clamp(-LAND4.damp * vn, -LAND4.dmax, LAND4.dmax)) * dt; B.en[3] -= F * vn; hit(qx, qy, qz, G.x, G.y, G.z, F);
        C.push([qx, qy, qz, G.x, G.y, G.z, hard > 0 ? 1 : 2, i, F, hard * fc, vn, 0, 0]); }
      for (i = 0; i < L4B.length; i += 3) { var bx = L4B[i], by = L4B[i + 1] + (t.vehicle && L4B[i + 1] < 0.3 ? t.vehicle.ride || 0 : 0), bz = L4B[i + 2], ax = R[0] * bx + upx * by + R[6] * bz, ay = R[1] * bx + upy * by + R[7] * bz, az = R[2] * bx + upz * by + R[8] * bz; if (py + ay > top + 0.05 && !rk.length) continue; at(ax, ay, az); if (CR[i]) G.d -= CR[i]; if (G.d <= 0) continue;
        var v0 = (vx + wy * az - wz * ay) * G.x + (vy + wz * ax - wx * az) * G.y + (vz + wx * ay - wy * ax) * G.z; body++; if (G.k) stone = true; C.push([ax, ay, az, G.x, G.y, G.z, 0, i, 0, G.d, v0, 0, 0]); }
      mat = stone ? L4M.rock : mat0;
      for (j = 0; j < C.length; j++) { var cw = C[j][6] === 1, ck = cw ? -1 - C[j][7] : C[j][7], cd = cw ? L4C.wheel : l4Deep(ck), cu = (CR[ck] || 0) / cd; C[j][13] = ck; C[j][14] = cd; C[j][15] = cu >= 1 ? 1e9 : C[j][8] + (cw ? L4C.wy : L4C.yield) * (1 + L4C.rise * cu * cu) * mat.hard * dt; }
      for (k = 0; k < 4; k++) for (j = 0; j < C.length; j++) { var c = C[j]; if (c[6] === 2) continue; var nX = c[3], nY = c[4], nZ = c[5], ux = vx + wy * c[2] - wz * c[1], uy = vy + wz * c[0] - wx * c[2], uz = vz + wx * c[1] - wy * c[0], un = ux * nX + uy * nY + uz * nZ;
        if (un >= 0) continue; var m0 = inv(c[0], c[1], c[2], nX, nY, nZ), back = k === 0 && un < -1.5 ? mat.e * (c[6] === 1 ? 0.5 : 1) : 0, imp = Math.min(-(1 + back) * un / m0, c[15] - c[8]); if (!(imp > 0)) continue; hit(c[0], c[1], c[2], nX, nY, nZ, imp); c[8] += imp;
        c[11] -= imp * (un + 0.5 * imp * m0); if (k === 0 && c[10] < -2.4) worst = Math.max(worst, -c[10]);       /* what this push took out of the car's motion: force times the way it moved */
        /* bodywork dragging along the ground */
        if (c[6] === 0) { ux = vx + wy * c[2] - wz * c[1]; uy = vy + wz * c[0] - wx * c[2]; uz = vz + wx * c[1] - wy * c[0]; un = ux * nX + uy * nY + uz * nZ; ux -= un * nX; uy -= un * nY; uz -= un * nZ; var us = Math.sqrt(ux * ux + uy * uy + uz * uz); if (us > 1e-4) { ux /= us; uy /= us; uz /= us; slide = Math.max(slide, us); var mt = inv(c[0], c[1], c[2], ux, uy, uz), jt = Math.min(us / mt, mat.mu * imp); hit(c[0], c[1], c[2], ux, uy, uz, -jt); c[12] += jt * (us - 0.5 * jt * mt); } } }
      for (j = 0; j < C.length; j++) { var h = C[j]; if (h[6] === 2 || h[8] < h[15] - 1e-9) continue; var hv = (vx + wy * h[2] - wz * h[1]) * h[3] + (vy + wz * h[0] - wx * h[2]) * h[4] + (vz + wx * h[1] - wy * h[0]) * h[5]; if (hv < 0) CR[h[13]] = Math.min(h[14], (CR[h[13]] || 0) + h[9] * 0 - hv * dt); }       /* what the force could not stop bends in */
      for (j = 0; j < C.length; j++) if (C[j][11] > 0 || C[j][12] > 0) l4Bend(s, B, C[j], mat);
      /* tyres: they roll forward and grip sideways, with the weight that is on each */
      var brk = (bits & B_BRK) !== 0 || (bits & B_HB) !== 0, thr = (bits & B_THR) !== 0 && !brk;
      for (j = 0; j < C.length; j++) { var d = C[j]; if (d[9] > push) { push = d[9]; pnx = d[3]; pny = d[4]; pnz = d[5]; } if (d[6] === 0 || !(d[8] > 0)) continue; var fr = d[7] < 2, st = fr ? s.steer * 0.32 : 0, cS = DM.cos(st), sS = DM.sin(st), fx = R[6] * cS + R[0] * sS, fy = R[7] * cS + R[1] * sS, fz = R[8] * cS + R[2] * sS, fn = fx * d[3] + fy * d[4] + fz * d[5]; fx -= fn * d[3]; fy -= fn * d[4]; fz -= fn * d[5]; var fl = Math.sqrt(fx * fx + fy * fy + fz * fz); if (fl < 0.2) continue; fx /= fl; fy /= fl; fz /= fl;
        var lx = d[4] * fz - d[5] * fy, ly = d[5] * fx - d[3] * fz, lz = d[3] * fy - d[4] * fx, N = Math.min(d[8], 1.2), pv = [vx + wy * d[2] - wz * d[1], vy + wz * d[0] - wx * d[2], vz + wx * d[1] - wy * d[0]], vl = pv[0] * lx + pv[1] * ly + pv[2] * lz, vf = pv[0] * fx + pv[1] * fy + pv[2] * fz;
        var ml = inv(d[0], d[1], d[2], lx, ly, lz), jl = Math.min(Math.abs(vl) / ml * 0.7, mat.tyre * N); hit(d[0], d[1], d[2], lx, ly, lz, vl > 0 ? -jl : jl); B.en[5] += jl * (Math.abs(vl) - 0.5 * jl * ml);
        vf = (vx + wy * d[2] - wz * d[1]) * fx + (vy + wz * d[0] - wx * d[2]) * fy + (vz + wx * d[1] - wy * d[0]) * fz; var mf = inv(d[0], d[1], d[2], fx, fy, fz), jf = Math.min(Math.abs(vf) / mf * 0.7, (brk ? mat.tyre * 0.85 : mat.roll) * N); B.en[5] += jf * (Math.abs(vf) - 0.5 * jf * mf);
        hit(d[0], d[1], d[2], fx, fy, fz, (vf > 0 ? -jf : jf) + (thr && vf < 60 ? Math.min(2, mat.tyre * N / dt * 0.8) * dt : 0)); }
      if (C.length) { if (!B.touch) { B.touch = true; var vin = Math.max(iv, worst, 0); ev.land = Math.max(ev.land, vin); B.iv = vin; if (vin > 11) s.crashes++; } else if (worst > 2.5) ev.bounce = Math.max(ev.bounce, worst); if (worst > 4) ev.crash = Math.max(ev.crash, Math.min(16, worst * 0.6)); if (body && slide > 4) ev.scrape = Math.max(ev.scrape, slide); B.peak = Math.max(B.peak, worst); }
    } else for (i = 0; i < 4; i++) B.c4[i] = 0;
    if (t.vehicle && !C.length && s.aWs !== undefined) { var Da = t.vehicle, w0 = s.aWs, bA = (bits & (B_BRK | B_HB)) !== 0, wT = bA ? 0 : (bits & B_THR) !== 0 ? Da.rpmLimit / 9.549297 / (Da.gears[(s.dGear || 1) - 1] * Da.final) : w0, rA = (bA ? 400 : 60) * dt; s.aWs += clamp(wT - w0, -rA, rA); var dA = -(s.aWs - w0) * Da.wheelI * 4 / Da.iPitch * LAND4.k[0]; L[0] += dA * R[0]; L[1] += dA * R[1]; L[2] += dA * R[2]; }
    if (arc && !C.length && !(B.peak > 4) && (B.edge || !B.touch) && R[4] > 0.5 && B.n < 420 && Math.abs(wx * R[6] + wy * R[7] + wz * R[8]) < 1.5) {       /* Arcade only: off a jump or over an edge the car no longer keeps turning nose first until it lands on it: the nose settles toward the way the car is flying. Gas holds it up (the driven wheels push back on the body), the brake lets it drop. A car that is rolling over is left alone, and so are Realistic and Drift */
      var aG = 6, aS = Math.sqrt(vx * vx + vz * vz), aV = DM.atan2(vy, Math.max(4, aS)), aB = (bits & B_BRK) !== 0, aT = (bits & B_THR) !== 0 && !aB, aW = aB ? clamp(aV - 0.08, -0.75, 0.2) : aT ? clamp(aV * 0.35, -0.24, 0.2) : clamp(aV * 0.65, -0.55, 0.2);
      var aP4 = DM.atan2(R[7], Math.sqrt(R[6] * R[6] + R[8] * R[8])), nu = -(wx * R[0] + wy * R[1] + wz * R[2]), aD = clamp((aW - aP4) * 2.4, -1.1, 1.1) - nu, aI = -aD * Math.min(1, aG * dt) * LAND4.k[0]; L[0] += aI * R[0]; L[1] += aI * R[1]; L[2] += aI * R[2]; }
    if (C.length) C0 = C.length; B.on = on;
    w2 = Math.sqrt(wx * wx + wy * wy + wz * wz); if (w2 > 20) { var cl = 20 / w2; B.cl = (B.cl || 0) + 1; L[0] *= cl; L[1] *= cl; L[2] *= cl; wx *= cl; wy *= cl; wz *= cl; }
    px += vx * dt; py += vy * dt; pz += vz * dt; if (push > 0.01) { var pu = Math.min(push * 0.25, 0.04) / nS;       /* what is left of an overlap is eased out at a walking pace; the speed into the ground was already stopped by the contact itself */ px += pnx * pu; py += pny * pu; pz += pnz * pu; B.en[4] += 9.81 * pny * pu; }
    var q = B.q, h2 = dt / 2, q0 = q[0], q1 = q[1], q2 = q[2], q3 = q[3]; q[0] -= h2 * (wx * q1 + wy * q2 + wz * q3); q[1] += h2 * (wx * q0 + wy * q3 - wz * q2); q[2] += h2 * (wy * q0 + wz * q1 - wx * q3); q[3] += h2 * (wz * q0 + wx * q2 - wy * q1); var ql = 1 / Math.sqrt(q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3]); for (i = 0; i < 4; i++) q[i] *= ql; l4Mat(B); R = B.R; J = B.J; wx = J[0] * L[0] + J[1] * L[1] + J[2] * L[2]; wy = J[1] * L[0] + J[3] * L[1] + J[4] * L[2]; wz = J[2] * L[0] + J[4] * L[1] + J[5] * L[2]; }
    dt = dT; for (var cq in CR) CR[cq] -= CR[cq] * 2.6 * dt;       /* a bent part does not leave the car standing in the ground: it is eased back up */
    if (C0 === 0) B.was = 0; else B.was++;
    /* hand the plain numbers back: heading follows the nose (or the tail, end over end) without ever jumping */
    var upright = R[4] > 0.3, fxz = R[6] * R[6] + R[8] * R[8], hd; if (fxz > 0.12) { hd = DM.atan2(R[6], R[8]) - s.yaw; hd -= (upright ? 2 : 1) * Math.PI * Math.round(hd / ((upright ? 2 : 1) * Math.PI)); s.yaw += clamp(hd, -9 * dt, 9 * dt); }
    cs = DM.cos(s.yaw); sn = DM.sin(s.yaw); s.x = px; s.z = pz; s.y = B.yO = py - H; s.vy = B.vO = vy; s.u = vx * sn + vz * cs; s.v = vx * cs - vz * sn; s.r = B.rO = wy;
    s.rollAng = DM.atan2(R[1], R[4]); s.rollRate = wx * R[6] + wy * R[7] + wz * R[8]; s.lean = 0; s.leanV = 0; if (R[4] < B.tilt || B.tilt === undefined) B.tilt = R[4];
    if (R[4] < 0.35 && !B.over) { B.over = true; ev.rolled = true; s.rollDir = s.rollRate >= 0 ? 1 : -1; } s.rolled = B.over;
    if (!C0) { B.calm = 0; B.slow = 0; return; }
    /* back on its wheels? judged against the ground it is on */
    G.d = 0; at0(0, -H, 0); if (stone) { B.calm = 0; } var un2 = R[3] * G.x + R[4] * G.y + R[5] * G.z, vN = vx * G.x + vy * G.y + vz * G.z, dP = DM.atan2(R[6] * G.x + R[7] * G.y + R[8] * G.z, Math.max(0.05, un2)), dR = DM.atan2(R[0] * G.x + R[1] * G.y + R[2] * G.z, Math.max(0.05, un2)), wp = Math.abs(wx * R[0] + wy * R[1] + wz * R[2]), wr = Math.abs(wx * R[6] + wy * R[7] + wz * R[8]);
    var off4 = py - H - groundAt(t, px, pz, s.idx, _l4o[0]).gy, sits = Math.abs(off4) < 0.2; if (sits && B.edge && l4Edge(s, dP, dR)) sits = false; if (B.ramp > 0 && (B.ramp = C0 ? B.ramp - 1 : B.ramp) > 0) sits = false;       /* only where the car really is on the ground that driving would put it on: beside an edge that can be the top of the cliff */
    if (t.vehicle && Math.abs(off4) < 0.25 && !stone && !B.over && on >= 2 && G.y > 0.75 && un2 > 0.94 && Math.abs(dP) < 0.26 && Math.abs(dR) < 0.20 && wp < 2.2 && wr < 1.8 && -vN < 8 && !(B.edge && l4Edge(s, dP, dR))) { l4End(s, ev, B, -vN, dP, dR, off4); return; }       /* the four springs of its own suspension take it from here */
    if (sits && !stone && G.y > 0.75 && un2 > 0.97 && Math.abs(dP) < 0.15 && Math.abs(dR) < 0.15) { if (B.was <= 1 && B.iv < 3.6 && wp < 0.8 && wr < 0.8) { l4End(s, ev, B, -vN, dP, dR, off4); return; } if (on >= 3 && Math.abs(vN) < 0.9 && wp < 0.7 && wr < 0.9) { if (++B.calm >= 2) { l4End(s, ev, B, -vN, dP, dR, off4); return; } } else B.calm = 0; } else B.calm = 0;
    var arcU = arc && !(Math.abs(s.lat) > t.width / 2 && s.surf && s.surf.y !== undefined && s.y < s.surf.y - 14);       /* at the foot of a cliff the car stays where it ends up until it is put back on the road */
    var sp = Math.sqrt(vx * vx + vy * vy + vz * vz); if (sp < 1.0 && w2 < 0.6) B.slow++; else if (B.slow > 0) B.slow = Math.max(0, B.slow - 2);
    if (B.slow > 60 && R[4] > 0.6) { if (sits && !stone && on >= 2 && G.y > 0.7) { l4End(s, ev, B, 0, dP, dR, off4); return; } }
    if (B.slow > 60 && (R[4] <= 0.6 || stone) || B.slow > 240 || B.n > 1800 || arcU && B.tries < 6 && R[4] < 0.6 && B.was > 60 && sp < 11) {
      if (arcU && B.tries < 6) { B.tries++; B.slow = 0; B.was = 0; var an = DM.atan2(R[1], R[4]), hop = 3.7, om = -an / (2 * hop / 9.81) * 0.98, fxw = om * LAND4.k[2]; s.vy = B.vO = hop; if (stone && rk.length) { var ax4 = s.x - PR.x[rk[0]], az4 = s.z - PR.z[rk[0]], al4 = Math.sqrt(ax4 * ax4 + az4 * az4) || 1; ax4 *= 4 / al4; az4 *= 4 / al4; s.u = ax4 * sn + az4 * cs; s.v = ax4 * cs - az4 * sn; } L[0] = R[6] * fxw; L[1] = R[7] * fxw; L[2] = R[8] * fxw; s.r = B.rO = R[7] * om; }       /* Arcade: a car left on its roof or side throws itself back over with a real hop and roll, not a snap */
      else { B.rest = true; s.rolled = true; s.stuck = true; s.u = s.v = s.r = 0; s.vy = 0; } }
  }
  /** past the point of no return: start the tumble from the current lean, in the direction it was falling */
  Sim.prototype.tip = function (dirL, ev) {
    if (this.track.land4 === true) { l4Tip(this, dirL * clamp(Math.abs(this.leanV), 2.0, 6), 0, ev); return; }       /* (LANDINGS 4) it goes over because of the speed and lean it has: nothing throws it into the air */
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
    if (this.track.land4 === true) { l4Tip(this, 0, clamp(hit * 0.1, 1, 4), ev); return; }
    this.rolled = true; this.tumAxis = 1; this.rollDir = 1; this.restAng = null; this.rollAng = 0.25; this.rollPeak = 0; this.tumBounce = 0; this.stuck = false;
    this.rollRate = clamp(1.8 + hit * 0.11, 2.6, 6.5);
    this.u = Math.max(this.u, 0.55 * u0); this.vy += 3.2 + 0.07 * u0; this.grounded = false; this.airTicks = 0; this.ghostTicks = 70; ev.rolled = true; ev.pitch = true;
  };
  /* rock launch (v27, made to really launch in v28): a rock met at a glancing angle lifts the car off the ground, like riding up its face, and does not hurt it; a steeper or harder hit is exactly as before */
  var GROUND2 = { from: '2026-12-01' };      // (v29c) the road under the car: when it is more than 6 m from the stretch it was last on, look for the TRUE nearest road. Before this, a car on the tarmac of a later stretch that passes within 60 m of an earlier one was treated as 40-58 m OFF the road (off-road drag and grip, tipping, the earlier stretch's ground height) until it drove clear of that stretch.
  var REV2 = { from: '2026-12-02' };      // (v30) reversing works off the road: before this, grass and dirt held the car harder than reverse gear could pull
  var CRASH3 = { from: '2026-12-04' };      // (v33) trees snap when hit at speed (the thicker the tree, the harder the hit it takes) (the car is slowed and dented but carries on, and the tree stays down for the rest of the run), and the car is harder to roll in a corner or on a sideways landing
  var CRASH4 = { from: '2026-12-14' };     // (v35, TEST MODEL: not live. Set this to a race day to ship it.) Collisions that follow the hit: the contact is taken at the car's body where it touches, so a corner hit turns the car; speed is lost to the bounce, to the crumple and to rubbing along the object; each material has its own bounce and friction; a glancing hit scrapes and marks the paint; only thin trees snap, thick trunks stop the car; containers are boxes with flat sides and corners. Staff can switch it on for practice (runs do not count).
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
  /* (DAMAGE 2) damage follows the energy of the hit. e: energy at the contact per kg of car (0.5 v2, already reduced for a hit away from the centre of mass); mat: how much of it the car's metal has to take, by what was hit;
     lx, lz: where on the car (right, forward); nx, nz: the push on the car in its own frame. The nose and tail are built to crumple, doors are not, and a small overlap on one corner bends more than a full-width hit. */
  var DMG2 = { from: '2026-12-22', e0: 555, e0Arcade: 760, min: 3, tree: 1.0, snap: 0.42, rock: 1.12, steel: 0.88, concrete: 1.06, face: 0.85, ground: 0.9, side: 1.5, rear: 1.08, corner: 1.18, susp: 6.2 };
  function dmg2Hit(sim, e, mat, lx, lz, nx, nz, dentY) {
    if (!(e > DMG2.min)) return 0; var sd = Math.min(1, Math.abs(nx)), k = (1 - sd) * (nz > 0 ? DMG2.rear : 1) + sd * DMG2.side; if (sd < 0.75 && Math.abs(lx) > 0.55) k *= DMG2.corner;
    var x = (e - DMG2.min) * mat * k / (sim.track.stx === true && sim.track.ax === true ? DMG2.e0Arcade : DMG2.e0), add = 1 - DM.exp(-x); sim.damage = 1 - (1 - Math.min(1, sim.damage || 0)) * (1 - add);
    sim.lastDmg = add; if (add > 0.012 && dentY !== undefined) { sim.dents.push({ x: lx, y: dentY, z: lz, nx: nx, nz: nz, m: 1 - DM.exp(-x * 2.6) }); if (sim.dents.length > 10) sim.dents.shift(); }
    return add;
  }
  /* a landing: the springs take the first part of the fall when the wheels meet the ground square; the more the body is tipped, the less they can take and the more the nose, tail, sill or floor does */
  function dmg2Land(sim, iv, dP, dR) {
    var tilt = Math.min(1, DM.hypot(dP / 0.8, dR / 0.7)), s = DMG2.susp * (1 - 0.85 * tilt), e = 0.5 * (iv * iv - s * s) * (1 + 0.9 * tilt); if (iv <= s) return 0;
    if (tilt < 0.3) return dmg2Hit(sim, e, DMG2.ground, 0, 0, 0, -1);       /* flat: the floor and the suspension, no bent panel */
    if (Math.abs(dR) / 0.7 > Math.abs(dP) / 0.8) return dmg2Hit(sim, e, DMG2.ground * 0.8, dR > 0 ? -0.92 : 0.92, 0, dR > 0 ? 1 : -1, 0, 0.35);
    return dmg2Hit(sim, e, DMG2.ground, 0, dP < 0 ? 2.1 : -2.2, 0, dP < 0 ? -1 : 1, 0.35);
  }
  /** trees and rocks: solid. Push the car out, bounce it, spin it, dent it. Deterministic like everything else. */
  Sim.prototype.collide = function (t, ev) {
    var P = t.props, yaw = this.yaw, fx = DM.sin(yaw), fz = DM.cos(yaw), rx = fz, rz = -fx, hit = 0, hE = 0, hMat = 1, hX = 0, hZ = 0, hNx = 0, hNz = 0, pop = null, u0 = this.u, seenRB = this.c4on ? {} : null;
    if (this.ghostTicks > 0) { this.ghostTicks--; return; }       // (v29) just flipped over a rock: it passes clear of it
    if (this.rockCd > 0) this.rockCd--; if (this.scrCd > 0) this.scrCd--;
    var jumpOn = typeof t.raceDate === 'string' && t.raceDate >= JUMP.from;
    for (var ci = 0; ci < 4; ci++) {
      var cx = this.x + fx * CIRC[ci], cz = this.z + fz * CIRC[ci], gx = Math.floor(cx / PCELL), gz = Math.floor(cz / PCELL);
      for (var a = -1; a <= 1; a++) for (var b = -1; b <= 1; b++) {
        var list = P.grid[(gx + a) + ',' + (gz + b)]; if (!list) continue;
        for (var q = 0; q < list.length; q++) {
          var p = list[q], dx = cx - P.x[p], dz = cz - P.z[p], pR = P.r[p]; if (t.land4 === true && P.kind[p] === 1 && t.biome !== 'industrial' && this.y > P.y[p]) { var hR = Math.min(1, (this.y - P.y[p]) / P.h[p]); pR *= Math.sqrt(Math.max(0, 1 - hR * hR)); } var rr = 0.98 + pR, d2 = dx * dx + dz * dz;
          if (d2 >= rr * rr || this.y > P.y[p] + P.h[p]) continue; if (this.rb && P.kind[p] === 1) continue;       /* (LANDINGS 4) a tumbling car meets a boulder or a block as a solid with a top and sides, in l4Step */
          if (this.c3on && P.kind[p] !== 1) { if (this.felled[p]) continue;       /* (v33) a tree already knocked down is out of the way */
            if (t.biome !== 'industrial') { var d0 = Math.sqrt(d2) || 1e-3, n0x = dx / d0, n0z = dz / d0, vn0 = (this.u * fx + this.v * rx) * n0x + (this.u * fz + this.v * rz) * n0z;
              if (-vn0 >= (9 + Math.max(0, P.r[p] - 0.38) * 40) * ((t.stx === true && !(t.drift === true || t.gt3 === true)) ? 0.4 : 1) && (!this.c4on || (t.stx === true && !(t.drift === true || t.gt3 === true)) || (t.rw ? rwSnaps(t, P.sp[p]) : P.r[p] < C4_THIN))) { this.felled[p] = 1;       /* every tree (and cactus) breaks if it is hit hard enough: about 20 mph for the thinnest, 40 mph for the thickest */ this.felledList.push(p); if (t.off1 === true) offSnap(this, -vn0, 9 + Math.max(0, P.r[p] - 0.38) * 40, n0x, n0z, cx, cz); else { this.u *= (t.stx === true && !(t.drift === true || t.gt3 === true)) ? 0.96 : 0.80; this.v *= (t.stx === true && !(t.drift === true || t.gt3 === true)) ? 0.96 : 0.80; var tq0 = (cz - this.z) * n0x - (cx - this.x) * n0z; this.r = clamp(this.r + tq0 * (-vn0) * 0.03, -4, 4); }       /* a thin tree hit at over 20 mph snaps: a fifth of the speed is gone and the car is knocked a little off line, but it is not stopped dead */
                if (t.dmg2 === true) { var eT = 0.5 * vn0 * vn0; if (eT * DMG2.snap > hE * hMat) { hE = eT; hMat = DMG2.snap; hX = (cx - this.x) * rx + (cz - this.z) * rz; hZ = (cx - this.x) * fx + (cz - this.z) * fz; hNx = n0x * rx + n0z * rz; hNz = n0x * fx + n0z * fz; } }
                if (-vn0 * 0.6 > hit) { hit = -vn0 * 0.6; this.lastImpact = { x: (cx - this.x) * rx + (cz - this.z) * rz, z: (cx - this.x) * fx + (cz - this.z) * fz, nx: n0x * rx + n0z * rz, nz: n0x * fx + n0z * fz, m: hit, rock: false }; } continue; } } }
          var d = Math.sqrt(d2) || 1e-3, nx = dx / d, nz = dz / d, pen = rr - d, c4 = this.c4on, boxy = c4 && t.biome === 'industrial' && P.kind[p] === 1, rbOn = false, rbx = 0, rbz = 0;
          if (c4 && !boxy) {                                             // (v35c) the car's own outline, a box with rounded corners, met once per object per tick. The four circles only find what is near; where it touches is worked out on the outline. (Taken on the nearest circle, a hit on the middle of a door acted 0.45-0.95 m from the centre and the scalloped sides pointed the push along the car, so a side or glancing hit spun the car far too hard.)
            if (seenRB[p]) continue; seenRB[p] = 1;
            var olx = (P.x[p] - this.x) * rx + (P.z[p] - this.z) * rz, olz = (P.x[p] - this.x) * fx + (P.z[p] - this.z) * fz, oqx = clamp(olx, -RB_W, RB_W), oqz = clamp(olz, -RB_R, RB_F), oex = olx - oqx, oez = olz - oqz, oed = Math.sqrt(oex * oex + oez * oez), olim = RB_C + pR;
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
          if (t.sol3 === true && !this.grounded && this.vy < 0 && P.kind[p] === 1 && !boxy && pen > 0.4 && this.y > P.y[p] + P.h[p] - 0.45) {       /* (SOLIDS 3) coming down on top of a rock: the floor takes it and the car skips off, it is not thrown out sideways */
            dmg2Hit(this, 0.5 * this.vy * this.vy, DMG2.rock, 0, 0, 0, -1); ev.bounce = Math.max(ev.bounce || 0, -this.vy); this.y = P.y[p] + P.h[p] + 0.02; this.vy = 0.8 - 0.2 * this.vy; this.u *= 0.93; this.v *= 0.93; continue; }
          if (t.land4 === true && pen > 0.25) pen = 0.25;       /* (LANDINGS 4) a car that came down into the middle of something is eased out over a few steps, never thrown clear in one */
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
            if (t.off1 === true) offKick(this, j, nx, nz); if (c4) this.r *= sc0;       // (v35c) the crumple takes its share of the turning too: it soaks up energy from the whole motion of the body at the point that hit, not only from its straight-line speed (before this a hard hit lost up to 28% of its speed but none of its spin)
            var impact = -vn;
            if (t.dmg2 === true && c4 && !gl) { var e2 = 0.5 * vnp * vnp / (1 + arm4 * arm4 / CAR.kz), m2 = boxy ? DMG2.steel : rock ? DMG2.rock : DMG2.tree; if (e2 * m2 > hE * hMat) { hE = e2; hMat = m2; hX = relx * rx + relz * rz; hZ = relx * fx + relz * fz; hNx = nx * rx + nz * rz; hNz = nx * fx + nz * fz; } }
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
    if (t.dmg2 === true && hE > 0) dmg2Hit(this, hE, hMat, hX, hZ, hNx, hNz, 0.68);
    if (hit > 2) {
      ev.crash = Math.max(ev.crash, hit);
      if (hit > 3.5) {
        if (t.dmg2 !== true) this.damage = Math.min(1, this.damage + clamp((hit - 3) / 22, 0, 0.45));
        this.crashes++; var li = this.lastImpact; if (t.dmg2 !== true) this.dents.push({ x: li.x, y: 0.68, z: li.z, nx: li.nx, nz: li.nz, m: Math.min(1, hit / 22) });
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

  var stepT0 = Sim.prototype.step; Sim.prototype.step = function () { if (this.track.rally === true && this.phase === 'countdown' && !this.dw) rallySeat(this); var ev = stepT0.apply(this, arguments); if (this.track.rally === true && this.phase === 'racing') rallyThingsStep(this, this.track, ev || {}, DT); return ev; };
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
  /* (GT3R phase 1, Realistic only, from GT3R1.from) CLUTCH-PACK LIMITED-SLIP DIFFERENTIAL instead of the viscous-style one. ENGINEERING APPROXIMATION (the real car's differential settings are not published): the locking torque is
     preload + pwr * (axle drive torque) while driving + cst * (axle engine-braking torque) while off the throttle, capped at max, and it moves torque from the faster rear wheel to the slower one (Coulomb friction, so it does not fade
     as the speed difference shrinks; the move is limited so one 120 Hz sub-step can never reverse the speed difference). Nothing else changes: grip, power, aero, gearing and every earlier day drive exactly as before. */
  var GT3R1 = { from: '2026-12-15' }, DCAR_GT3R1 = Object.freeze(Object.assign({}, DCAR_RACE3, { lsd: { pre: 120, pwr: 0.36, cst: 0.45, max: 2600 } }));
  /* (DRIFT5, Phase 2 DEVELOPMENT, NOT ACTIVE) Drift car only. The two gates below are PLACEHOLDER dates far in the future: no real day reaches them, so every historical and every current Drift day drives exactly as before. They are two separate switches so the ground-slope correction can be measured apart from the drivetrain.
     DRIFT5 (drivetrain): (1) clutch-pack LSD in place of the viscous diff (lsd: preload Nm, power-side lock per Nm of axle drive torque, coast-side lock per Nm of engine braking, torque-transfer ceiling Nm, tau / tauUp = seconds for the lock to fall / rise when the throttle changes). (2) Drift traction control: full throttle with the wheel turned (or a slide, or the handbrake) releases it to a slip ceiling (tc5.sr) and holds it released until the car has been straight 0.4 s; past tc5.spin0 rad the engine fades out (a spin guard). (3) shift5 (rpm): the gearbox also shifts up when the ENGINE speed (rear wheel speed, wheelspin included) passes this rpm, not only on road speed, so sustained wheelspin cannot pin the engine on the limiter in a low gear. DSLOPE5 (ground): the ground slope under the car is a CENTRAL difference (x, z +-0.4 m) instead of a one-sided step (+0.8 m). */
  var DRIFT5 = { from: '2026-12-15' }, DSLOPE5 = { from: '2026-12-15' }, DNOCUT = { from: '2026-12-15' };       // (DNOCUT) from this day the drift course has no shortcut trails
  /* (GT3R phase 2, Realistic only, from GT3R2.from) AERO PLATFORM. Downforce no longer depends on speed alone: the front and the rear each gain downforce as that end of the body sits lower and lose it as it rises (splitter and floor working closer to the road), so braking
     (nose down), heavy loads and bump/droop move the aero balance, and the drag follows the downforce. ENGINEERING APPROXIMATION: the real car's aero map is not published, so the sensitivities are plain numbers chosen for plausibility: +5% front / +3% rear downforce
     per 10 mm lower (height ABOVE THE GROUND under that end, smoothed over 60 ms), clamped to 0.75..1.25 x. CALIBRATION: at the reference speed vRef (55 m/s) with the springs settled under that downforce the multipliers are exactly 1, so downforce there and the front/rear split are the same as before; below it the car sits higher
     (a little less than before), above it lower (a little more). dragK = share of the drag that follows the downforce. */
  var GT3R2 = { from: '2026-12-15' }, DCAR_GT3R2 = Object.freeze(Object.assign({}, DCAR_GT3R1, { aero: { kF: 5, kR: 3, lo: 0.75, hi: 1.25, vRef: 55, dragK: 0.25, tau: 0.06 } }));
  /* (GT3R phase 3, Realistic only, from GT3R3.from) PORSCHE 911 GT3 R-INSPIRED REFERENCE CAR. This is not a Porsche replica and it is not applied to any other TGK vehicle or mode. PUBLIC FACTS used: about 416 kW (565 hp), a six-speed sequential gearbox, rear-wheel drive,
     a homologated weight of about 1250 kg before the driver. ENGINEERING APPROXIMATIONS (not published): the torque curve is shaped (naturally aspirated flat-six, flat and strong high up) so that it peaks at exactly 416 kW at 8400 rpm; the rev limit is 9000 rpm;
     the six ratios and the final drive are chosen so that top gear reaches the limiter at about the car's drag-limited top speed; the 1320 kg is the 1250 kg plus driver and gear; rolling resistance is that of a racing slick (0.2 m/s^2, was the shared 0.5); the
     springs, dampers, anti-roll bars and the three inertias are scaled with the mass, so ride frequencies and the roll balance stay what they were. The weight distribution is NOT changed here: the car's reference point is its centre of gravity, and moving it would shift the
     wheels against the car model and the track-limit check (see the report). */
  var GT3R3 = { from: '2026-12-15' }, mS3 = 1320 / DCAR_RACE3.mass, DCAR_GT3R3 = Object.freeze(Object.assign({}, DCAR_GT3R2, { mass: 1320, izK: DCAR_RACE3.izK, iPitch: DCAR_RACE3.iPitch * mS3, iRoll: DCAR_RACE3.iRoll * mS3, kF: DCAR_RACE3.kF * mS3, kR: DCAR_RACE3.kR * mS3, cF: DCAR_RACE3.cF * mS3, cR: DCAR_RACE3.cR * mS3, arbF: DCAR_RACE3.arbF * mS3, arbR: DCAR_RACE3.arbR * mS3, rollRes: 0.2,
    torque: [[1500, 300], [2500, 345], [3500, 395], [5000, 445], [6500, 468], [7500, 478], [8400, 473], [9000, 440]], rpmIdle: 1500, rpmLimit: 9000, gears: [3.15, 2.30, 1.78, 1.42, 1.16, 0.98], final: 3.90, shiftUp: 8600, shiftDown: 5400, shiftTime: 0.07 }));
  /* (GT3R phase 4, Realistic only, from GT3R4.from) TYRE TEMPERATURE AND CAMBER. One temperature per tyre (a lumped surface/carcass value, no layers): sliding heats it (a share kh (35%) of the friction power force x slip speed), the air cools it (more at speed) toward the air
     temperature, and grip follows a bell around the working temperature tOpt: a tyre that is cold or cooked grips less (never below lo). Camber: the wheel's static camber plus the body roll the suspension does not take out (1 - gain) puts it away from the best
     camber gOpt, and grip falls with the square of the miss. ENGINEERING APPROXIMATIONS: the real tyre's temperature window, heat capacity and camber figures are not published. CALIBRATION: at tOpt and gOpt the grip is exactly the old grip, the tyres start near tOpt (85 C), and the
     camber loss at the static settings is under 0.1%, so the car feels as before and the temperature and camber then shape how it changes with how it is driven (it holds near tOpt in steady cornering, heats when the car slides and cools slowly on straights). */
  var GT3R4 = { from: '2026-12-15' }, DCAR_GT3R4 = Object.freeze(Object.assign({}, DCAR_GT3R3, { tyre: { t0: 85, tA: 25, tOpt: 90, tW: 30, kT: 0.12, lo: 0.8, C: 8000, kh: 0.35, kc: 11, vC: 40, camF: -3.4, camR: -2.6, gOpt: -3.0, gainF: 0.75, gainR: 0.65, kG: 0.004 } }));
  /* (GT3R phase 5, Realistic only, from GT3R5.from) SUSPENSION GEOMETRY AND DAMPING. The springs used to carry ALL the load transfer, with the roll and pitch axes at the ground. Now: (1) ROLL CENTRES (front rcF, rear rcR, m above the ground): the roll axis sits above the ground at the centre of gravity,
     so the body rolls less for the same cornering force, and part of each axle's side-to-side load transfer goes straight through the links (instantly, with no body roll) instead of through the springs; (2) ANTI-DIVE (the share ad of the front braking force) and
     ANTI-SQUAT (the share as of the drive force) work the same way front to back: that part of the nose-down or tail-down load transfer goes through the links, so the nose dives and the tail squats less. The TOTAL load transfer is unchanged: only how fast it arrives and how much the body
     moves. (3) The dampers resist more on rebound than on bump (bump 0.75 x, rebound 1.25 x the old single value), which helps the wheels follow kerbs and rough ground. Each wheel is still its own independent spring and damper. ENGINEERING APPROXIMATIONS: the real car's pickup points are not published; the
     numbers are typical double-wishbone race-car values. */
  var GT3R5 = { from: '2026-12-15' }, DCAR_GT3R5 = Object.freeze(Object.assign({}, DCAR_GT3R4, { susp: { rcF: 0.055, rcR: 0.090, ad: 0.25, as: 0.20, bump: 0.75, reb: 1.25 } }));
  /* (GT3R7) gt3-r7.1: brakes, balance, traction control and countersteer. Realistic only, see tools/env-crash/gt3r7.py */
  var GT3R7 = { from: '2026-12-26' }, DCAR_GT3R7 = Object.freeze(Object.assign({}, DCAR_GT3R5, { brkF: 0.70, ebd: 1.10, absNow: 1, absLat: 0.8, brkUp: 0.10, brkDn: 0.07, brakeT: 13440,
    muF: 1.80, muR: 1.92, shapeC: 1.5, shapeB: 1.7320508075688772, saPeakF: 0.15, saPeakR: 0.12, relax: 0.35, arbF: 14000, arbR: 13000, tcLat: 0.4, tcB0: 0.035, tcB1: 0.105, csK: 0.3, csB0: 0.09, csB1: 0.12, csV0: 20, csV1: 32 }));
  /* (v48) DRIFT car only, from DRIFT2.from: it breaks the rear wheels loose more easily. The traction control lets the rear tyres spin up to a slip ratio of 0.18 (it was 0.13) and the engine makes 10% more torque (pwr). Nothing else about the drift car changes, and neither does the race car; days before DRIFT2.from drive exactly as they did. */
  var DRIFTLEAD = { from: '2026-12-08', lead: 115 }, DRIFT2 = { from: '2026-12-08' }, DCAR_DRIFT2 = Object.freeze(Object.assign({}, DCAR, { tcSlip: 0.18, pwr: 1.10 })), DRIFTGEAR = { from: '2026-12-08' }, DCAR_DRIFT4 = Object.freeze(Object.assign({}, DCAR_DRIFT2, { gearHold: 1 }));
  var DCAR_DRIFT5 = Object.freeze(Object.assign({}, DCAR_DRIFT4, { lsd: { pre: 300, pwr: 0.85, cst: 0.35, max: 4500, tau: 0.10, tauUp: 0.03 }, tc5: { sr: 0.70, spin0: 1.25, spin1: 1.55, thr: 0.85, st: 0.40 }, shift5: 7000 }));       // (DRIFT5) the Phase 2 drift car: parameters documented above
  /* (DRIFT6, Phase 3, LIVE from 2026-12-15) Drift car only, on top of DRIFT5. Drift car only, existing numbers changed: faster tyre force build-up (relax), faster steering (steerRate) and a little more rear grip (muR). No new code path. */
  var DRIFT6 = { from: '2026-12-15' }, DRIFT9 = { from: '2026-12-24' };       /* (DRIFT9) realism stage 1: suspension geometry and drift tires */
  var DCAR_DRIFT6 = Object.freeze(Object.assign({}, DCAR_DRIFT5, { relax: 0.5, steerRate: 6, muR: 1.68, shiftHyst: 1.15 }));
  var DCAR_DRIFT9 = Object.freeze(Object.assign({}, DCAR_DRIFT6, { susp: { rcF: 0.055, rcR: 0.090, ad: 0.25, as: 0.20, bump: 0.75, reb: 1.25 }, tyre: { t0: 80, tA: 25, tOpt: 110, tW: 50, kT: 0.06, lo: 0.9, C: 10000, kh: 0.28, kc: 12, vC: 40, camF: -3.5, camR: -1.5, gOpt: -3.0, gainF: 0.75, gainR: 0.65, kG: 0.004 } }));
  /* ============ THE TIRE (V1 stage 2): ONE FUNCTION, EVERY CAR ============
     A tire is a list of numbers, the ground is a list of numbers. Nothing in here knows what car it is on.
     TIRE    width, radius (m) . mu: grip of the rubber on dry asphalt at the rated load . F0: rated load (N) . n: how fast grip falls as load rises . kP, aP: slip ratio and slip angle (rad) at the peak on asphalt
             bite: tread, 0 slick to 1 gravel . edge: how suddenly it lets go past its peak, 1 as the ground alone would have it (left out: 1), less for a tall soft carcass that lets go little by little . stud: steel studs, 0 none to 1 a full rally set (left out: none) . lagX, lagY: metres of rolling for the force to build . trail: how far behind the middle of the patch the side force acts (m) . roll: rolling resistance, share of load . heat: numbers for temperature and camber, for tires that have them
     GROUND  rub: how much of the rubber's own grip counts here (all of it on asphalt, little on stones) . hold: the grip the ground itself gives, stone on stone . stud: what a full set of studs adds by cutting into it (ice and packed snow; nothing on stones) . key: how much more of that a full tread takes . C: shape past the peak (1.5 falls to 71%, 1.2 to 95%) . spread: how much later the peak comes . depth (m) and dens (kg/m3) of loose material . push: the most it can push back, share of load */
  var GROUND = {
    asphalt: { rub: 1.00, hold: 0.00, key: 0.00, C: 1.50, spread: 1.00, depth: 0, dens: 0, push: 0 },
    packed: { rub: 0.15, hold: 0.652, key: 0.35, C: 1.44, spread: 1.15, depth: 0.005, dens: 1800, push: 0.30 },
    loose: { rub: 0.10, hold: 0.506, key: 0.45, C: 1.32, spread: 1.55, depth: 0.025, dens: 1700, push: 0.32 },
    deep: { rub: 0.05, hold: 0.357, key: 0.60, C: 1.22, spread: 1.95, depth: 0.055, dens: 1600, push: 0.34 },
    grass: { rub: 0.15, hold: 0.31, key: 0.50, C: 1.30, spread: 1.40, depth: 0.015, dens: 1300, push: 0.30 },
    sand: { rub: 0.05, hold: 0.31, key: 0.30, C: 1.20, spread: 2.10, depth: 0.070, dens: 1600, push: 0.34 }
    ,wetPacked: { rub: 0.12, hold: 0.53, key: 0.35, C: 1.36, spread: 1.25, depth: 0.006, dens: 1900, push: 0.30 },
    wetLoose: { rub: 0.08, hold: 0.43, key: 0.48, C: 1.28, spread: 1.65, depth: 0.028, dens: 1850, push: 0.33 },
    mud: { rub: 0.03, hold: 0.29, key: 0.65, C: 1.20, spread: 2.05, depth: 0.060, dens: 1750, push: 0.35 },
    wetGrass: { rub: 0.08, hold: 0.24, key: 0.60, C: 1.28, spread: 1.50, depth: 0.020, dens: 1400, push: 0.30 },
    ice: { rub: 0.08, hold: 0.20, key: 0.40, C: 1.30, spread: 1.20, depth: 0.004, dens: 400, push: 0.25, stud: 0.62 },       /* packed snow, polished to ice in the wheel lanes */
    snow: { rub: 0.05, hold: 0.25, key: 0.60, C: 1.24, spread: 1.55, depth: 0.040, dens: 380, push: 0.32, stud: 0.46 },
    deepSnow: { rub: 0.03, hold: 0.20, key: 0.70, C: 1.18, spread: 2.00, depth: 0.140, dens: 320, push: 0.38, stud: 0.26 },
    dirt: { rub: 0.30, hold: 0.52, key: 0.35, C: 1.40, spread: 1.10, depth: 0.003, dens: 1600, push: 0.30 },
    asphaltDust: { rub: 0.82, hold: 0.04, key: 0.10, C: 1.42, spread: 1.10, depth: 0.002, dens: 1500, push: 0.20 },
    wetAsphalt: { rub: 0.80, hold: 0.00, key: 0.00, C: 1.46, spread: 1.00, depth: 0, dens: 0, push: 0 },
    glare: { rub: 0.05, hold: 0.10, key: 0.30, C: 1.36, spread: 1.05, depth: 0, dens: 0, push: 0, stud: 0.60 },       /* bare lake ice: only studs hold on it */
    dryPacked: { rub: 0.15, hold: 0.59, key: 0.35, C: 1.40, spread: 1.20, depth: 0.008, dens: 1700, push: 0.30 }
  }, GKEY = ['rub', 'hold', 'key', 'C', 'spread', 'depth', 'dens', 'push', 'stud', 'pave', 'snow', 'ice', 'mud', 'grass', 'soil', 'sand', 'wet', 'roll', 'rise', 'm', 'fall', 'keep', 'wid'];
  /** what each ground is made of, 0 to 1 (the rest is stone). No force reads these. They are mixed together with the numbers above, so a picture of a wheel's track shows the very ground that wheel stands on */
  var MADE = { asphalt: { pave: 1 }, asphaltDust: { pave: 1 }, wetAsphalt: { pave: 1, wet: 1 }, grass: { grass: 1 }, wetGrass: { grass: 1, wet: 1 }, sand: { sand: 1 }, wetPacked: { mud: 0.45, wet: 1 }, wetLoose: { mud: 0.65, wet: 1 }, mud: { mud: 1, wet: 1 }, ice: { ice: 0.6, snow: 0.4 }, snow: { snow: 1 }, deepSnow: { snow: 1 }, glare: { ice: 1 }, dirt: { soil: 1 }, dryPacked: { sand: 0.3 } };
  (function () { for (var k in GROUND) for (var i = 8; i < GKEY.length; i++) if (GROUND[k][GKEY[i]] === undefined) GROUND[k][GKEY[i]] = (MADE[k] && MADE[k][GKEY[i]]) || 0; })();
  /** what a road is made of: where the wheels have swept it, where it lies loose, where it is heaped up, and what is beside it */
  var ROADS = { gravel: ['packed', 'loose', 'deep', 'grass'], wet: ['wetPacked', 'wetLoose', 'mud', 'wetGrass'], snow: ['ice', 'snow', 'deepSnow', 'deepSnow'], dry: ['dryPacked', 'loose', 'sand', 'sand'], sandy: ['dryPacked', 'loose', 'sand', 'grass'], dirt: ['dirt', 'dirt', 'deep', 'grass'], asphalt: ['asphalt', 'asphaltDust', 'loose', 'grass'], wetAsphalt: ['wetAsphalt', 'wetAsphalt', 'wetLoose', 'wetGrass'], ice: ['glare', 'ice', 'snow', 'deepSnow'], cleared: ['wetAsphalt', 'wetAsphalt', 'snow', 'deepSnow'], thaw: ['wetPacked', 'mud', 'mud', 'deepSnow'] };
  /** a road can change along the way. L: [[where it starts (m), road], ...]. Writes the two roads at s and how far it has gone from the first to the second; they run into each other over 14 m, along a ragged edge */
  function roadAt(L, s, lat, o) { var i = L.length - 1, q; s += 5 * (rlN(lat * 0.45 + 7, 41) - 0.5) + 3 * (rlN(s * 0.2 + lat * 0.7, 43) - 0.5); while (i > 0 && s < L[i][0] - 7) i--; q = i ? (s - L[i][0] + 7) / 14 : 1; o.A = L[i ? i - 1 : 0][1]; o.B = L[i][1]; o.w = q >= 1 ? 1 : q * q * (3 - 2 * q); return o; }
  /** the same roads with the grip, peak and fall-off of the reference guide (28 Dec 2026). Friction is written in 'hold' for a gravel tire; stud adds what a studded one cuts out. C: how much is left far past the peak (1.41: 80%, 1.26: 92%, 1.15: 97%). roll: rolling resistance of the ground itself, on top of the tire's 0.015 and the 0.02 of loose stone that every gravel road here already has: 0.04 to 0.05 in all */
  var GUIDE_GROUND = (function () { var g = function (hold, C, spread, roll, o) { return Object.assign({ rub: 0, hold: hold, key: 0, C: C, spread: spread, roll: roll, stud: 0 }, o || {}); }, a = function (r) { return { rub: r, hold: 0, key: 0, C: 1.41, spread: 1, roll: 0 }; };
    return { asphalt: a(1), asphaltDust: a(0.92), wetAsphalt: a(0.82), packed: g(0.78, 1.26, 2.0, 0.005), dirt: g(0.78, 1.26, 2.0, 0.004), dryPacked: g(0.76, 1.24, 2.05, 0.005), wetPacked: g(0.72, 1.24, 2.1, 0.006), loose: g(0.63, 1.15, 2.5, 0.010), wetLoose: g(0.61, 1.15, 2.5, 0.012), deep: g(0.58, 1.12, 2.7, 0.014), mud: g(0.56, 1.12, 2.7, 0.015), sand: g(0.55, 1.12, 2.7, 0.015), grass: g(0.52, 1.24, 2.0, 0.008), wetGrass: g(0.42, 1.24, 2.0, 0.008),
      ice: g(0.25, 1.35, 1.7, 0.004, { stud: 0.47 }), snow: g(0.27, 1.35, 1.8, 0.008, { stud: 0.42 }), deepSnow: g(0.25, 1.24, 2.1, 0.012, { stud: 0.33 }), glare: g(0.10, 1.35, 1.6, 0.000, { stud: 0.55 }) }; })();
  /** THE PROGRESSIVE GRAVEL TIRE (stage 5.9 experiment T). The rubber's own share stays as it was; what the ground gives is lower than the hard road, never above it, and the peak comes later: hard gravel at about 14 degrees, loose at 19, deep at 22, studs in snow at 14. The rest of the numbers are untouched */
  var PROG_GROUND = { packed: { hold: 0.66, key: 0.25, C: 1.40, spread: 1.65 }, dirt: { hold: 0.55, key: 0.25, C: 1.40, spread: 1.60 }, dryPacked: { hold: 0.60, key: 0.25, C: 1.38, spread: 1.70 }, wetPacked: { hold: 0.54, key: 0.25, C: 1.36, spread: 1.75 }, loose: { hold: 0.54, key: 0.25, C: 1.26, spread: 2.2 }, wetLoose: { hold: 0.47, key: 0.28, C: 1.24, spread: 2.25 }, deep: { hold: 0.44, key: 0.35, C: 1.18, spread: 2.55 }, mud: { hold: 0.36, key: 0.38, C: 1.18, spread: 2.6 }, ice: { spread: 1.55, stud: 0.50 }, snow: { spread: 1.75, stud: 0.38 }, deepSnow: { spread: 2.2, stud: 0.23 } };
  /** CURVE SHAPES (tire study after stage 5.9). m: how the force builds up to its peak, as in a brush tire: 1 - (1 - slip)^m; a small m builds slowly (deep, soft ground), a big one quickly (hard ground). keep: share of the peak that is left when the tire is sliding far past it. wid: how far past the peak half of the loss has happened, in peaks. rise and fall say how much of these shapes counts: 0 is the stage 5.9 curve, bit for bit */
  var SHAPE = { asphalt: [4.5, .76, 1.3], asphaltDust: [4.5, .82, 1.4], wetAsphalt: [4.5, .74, 1.3], packed: [4.6, .86, 1.2], dirt: [4.6, .83, 1.2], dryPacked: [4.4, .85, 1.2], loose: [4.4, .93, 1.5], deep: [4.0, .99, 1.5], sand: [3.2, 1, 1.5], wetPacked: [4.4, .88, 1.2], wetLoose: [4.2, .94, 1.5], mud: [3.4, 1, 1.5], grass: [3.6, .85, 1.3], wetGrass: [3.6, .80, 1.3], snow: [4.4, .96, 1.5], ice: [5.0, .82, 1.1], deepSnow: [3.6, 1, 1.5], glare: [5.5, .68, 1.0] };
  /** the study's switches, one change each on top of stage 5.9. b: gravel and dirt let go past the peak. p: gravel and dirt build up slower. d: dirt grip. n: sand. w: snow, ice, mud and wet gravel, each with a curve of its own. k: asphalt lets go past the peak */
  var STUDY = { b: { on: ['packed', 'dirt', 'dryPacked', 'loose', 'deep'], set: { fall: 1 } }, p: { on: ['packed', 'dirt', 'dryPacked', 'loose', 'deep'], set: { rise: 1 } }, d: { on: ['dirt'], set: { hold: 0.466 } }, n: { on: ['sand'], set: { spread: 2.9, depth: 0.09, push: 0.40, roll: 0.05, rise: 1, fall: 1 } }, w: { on: ['wetPacked', 'wetLoose', 'mud', 'snow', 'ice', 'deepSnow', 'glare'], set: { rise: 1, fall: 1 }, more: { mud: { roll: 0.03, depth: 0.07 }, deepSnow: { roll: 0.02 }, snow: { depth: 0.05 } } }, k: { on: ['asphalt', 'asphaltDust', 'wetAsphalt'], set: { fall: 1 } } };
  function groundStudy(x) { for (var g in GROUND) { var q = SHAPE[g] || [4, .9, 1.3]; GROUND[g].m = q[0]; GROUND[g].keep = q[1]; GROUND[g].wid = q[2]; GROUND[g].rise = GROUND[g].fall = 0; } for (var k in STUDY) if (x.indexOf(k) >= 0) STUDY[k].on.forEach(function (n) { Object.assign(GROUND[n], STUDY[k].set, STUDY[k].more && STUDY[k].more[n]); }); }
  var OWN_GROUND = JSON.parse(JSON.stringify(GROUND));
  function groundsOf(guide) { for (var k in OWN_GROUND) Object.assign(GROUND[k], OWN_GROUND[k], guide === 'prog' ? PROG_GROUND[k] : guide ? GUIDE_GROUND[k] : null); }
  var _gm = {};
  function groundRoad(o, l, q) { groundGravel(o, l, ROADS[q.B]); if (q.w < 1) groundMix(o, groundGravel(_gm, l, ROADS[q.A]), o, q.w); return o; }
  /* (V1.1 STAGE 1) */ var V11T = false, SHAPE1 = { asphalt: [2.8, 0.569, 1], asphaltDust: [2.7, 0.66, 1.1], wetAsphalt: [2.8, 0.456, 1], packed: [2.8, 0.731, 1.4], dirt: [2.8, 0.672, 1.38], dryPacked: [2.8, 0.683, 1.45], wetPacked: [2.6, 0.812, 1.5], loose: [2.5, 0.938, 1.75], wetLoose: [2.4, 0.945, 1.9], deep: [2.2, 0.985, 2.4], sand: [2, 0.985, 2.9], mud: [2, 0.985, 2.6], grass: [2.6, 0.751, 1.4], wetGrass: [2.6, 0.591, 1.5], snow: [2.5, 0.931, 1.65], deepSnow: [2.1, 0.985, 2.2], ice: [2.8, 0.626, 1.4], glare: [3, -0.409, 1.05] };
  (function () { for (var g in GROUND) { var q = SHAPE1[g] || [2.6, .88, GROUND[g].spread]; GROUND[g].k1 = q[0]; GROUND[g].e1 = q[1]; GROUND[g].p1 = q[2]; if (OWN_GROUND[g]) { OWN_GROUND[g].k1 = q[0]; OWN_GROUND[g].e1 = q[1]; OWN_GROUND[g].p1 = q[2]; } } GKEY.push('k1', 'e1', 'p1'); })();
  function groundMix(o, a, b, k) { for (var i = 0; i < GKEY.length; i++) { var q = GKEY[i]; o[q] = a[q] + (b[q] - a[q]) * k; } return o; }
  /** gravel by how much loose stone lies on it: 0 swept hard, half loose, 1 deep */
  function groundGravel(o, l, R) { R = R || ROADS.gravel; return l < 0.5 ? groundMix(o, GROUND[R[0]], GROUND[R[1]], l * 2) : groundMix(o, GROUND[R[1]], GROUND[R[2]], l * 2 - 1); }
  /** T tire, S ground, fz load, sr slip ratio, sa slip angle, vl, vc: how fast the tread runs over the ground along the wheel, and how fast the tire moves across it (m/s), k: temperature, camber and local grip. Writes o.f: friction, against the way the patch slides; o.px, o.py: what the loose material adds along and across; o.rho: how hard the tire is working (1 = peak); o.trail (m) */
  function tireForce(T, S, fz, sr, sa, vl, vc, k, o) {
    var sp1 = V11T ? S.p1 : S.spread, sx = sr / (T.kP * sp1), sy = sa / (T.aP * sp1), rho = Math.sqrt(sx * sx + sy * sy); o.rho = rho; o.f = 0; o.pl = 0; o.px = 0; o.py = 0; o.trail = T.trail * clamp(1 - rho / 1.4, 0, 1); if (!(fz > 1) || rho < 1e-9) return o;
    // loose material: the tire has to throw it aside. More of it, a wider tire and more speed push back harder, up to what the heap can hold; the heap also carries part of the weight, so the rubber under it has less. Along the wheel it is the tread that digs. Across, it is the side of the tire that pushes the heap, and it does so whether the wheel spins, rolls or stands
    var fp = 0; if (S.depth > 0) { var most = S.push * fz, c = 0.5 * S.dens * S.depth * T.width / most, ql = c * vl * vl, qc = c * vc * vc; o.px = most * ql / (1 + ql); o.py = most * qc / (1 + qc); fp = Math.max(o.px, o.py); }
    var fr = fz - 0.5 * fp, mu = (T.mu * S.rub + S.hold * (1 + S.key * T.bite) + (T.stud || 0) * S.stud) * (1 + T.n) / (1 + T.n * fr / T.F0) * k, Cx = T.edge === undefined ? S.C : 1 + (S.C - 1) * T.edge, h = Math.PI / (2 * Cx), B = DM.sin(h) / DM.cos(h);
    if (V11T) {       /* the Magic Formula, its four constants worked out from start stiffness, peak and what is left */
      var c1 = 2 - 2 / Math.PI * DM.atan2(S.e1, Math.sqrt(1 - S.e1 * S.e1)), h1 = Math.PI / (2 * c1), t1 = DM.sin(h1) / DM.cos(h1), b1 = S.k1 / c1, q1 = b1 * rho, e1 = (b1 - t1) / (b1 - DM.atan(b1));
      o.pl = fp; o.f = mu * fr * DM.sin(c1 * DM.atan(q1 - e1 * (q1 - DM.atan(q1)))); o.cap = mu * fr + fp; o.cx = S.k1 * mu * fr / (T.kP * sp1); o.cy = S.k1 * mu * fr / (T.aP * sp1); return o; }
    o.pl = fp; var sh = DM.sin(Cx * DM.atan(B * rho)); if (rho < 1) { if (S.rise > 0) sh += S.rise * (1 - DM.pow(1 - rho, S.m) - sh); } else if (S.fall > 0) { var ov = (rho - 1) / S.wid; sh += S.fall * (S.keep + (1 - S.keep) / (1 + ov * ov) - sh); } o.f = mu * fr * sh; o.cap = mu * fr + fp; return o;
  }
  /** brakes: pedal to line pressure to pads to torque, the same for every car. BRAKE p: pressure at a full pedal (Pa) . front, rear: { mu, A: piston area on one side (m2), r: where the pads act (m) } . limiter: { knee, slope }: a valve that holds back the rear line under hard stops . lever: pressure of the handbrake */
  function brakeLines(B, pedal, lever, o) { var p = pedal * B.p, pr = p, V = B.limiter; if (V && pr > V.knee) pr = V.knee + (pr - V.knee) * V.slope; o.f = 2 * B.front.mu * B.front.A * B.front.r * p; o.r = 2 * B.rear.mu * B.rear.A * B.rear.r * pr; o.h = 2 * B.rear.mu * B.rear.A * B.rear.r * lever * B.lever; return o; }
  /** parts a car may have fitted. abs: { slip, gain, down, up, min }: opens a wheel's brake valve when the wheel slips too much, closes it again when it has recovered. tcs: { slip, lat, gain, down, up, min }: cuts engine torque when the driven wheels spin, sooner in a corner */
  function carUnits(s, D, u, brk, thr, dt) {
    var i, U = D.abs, T = D.tcs, w = s.dw; if (U) { if (!s.dAb) s.dAb = [1, 1, 1, 1]; for (i = 0; i < 4; i++) s.dAb[i] = brk > 0.02 && Math.abs(u) > 1.5 ? clamp(s.dAb[i] + clamp((U.slip + s.dSr[i]) * U.gain, -U.down, U.up) * dt, U.min, 1) : 1; }
    if (T) { if (s.dTq === undefined) s.dTq = 1; var wd = D.awd ? (w[0] + w[1] + w[2] + w[3]) / 4 : (w[2] + w[3]) / 2, sl = (Math.abs(wd) * D.wheelR - Math.abs(u)) / Math.max(Math.abs(u), 5), lim = T.slip * (1 - T.lat * Math.min(1, Math.abs(s.dAyF || 0) / 12)); s.dTq = thr > 0.02 ? clamp(s.dTq + clamp((lim - sl) * T.gain, -T.down, T.up) * dt, T.min, 1) : 1; }
  }
  /* ============ THE SHARED VEHICLE ENGINE (V1) ============
     One set of equations for every car. It reads a specification (plain numbers about a physical car), the ground under each wheel and what the driver does with the steering, pedals and lever. It never asks which car or which game this is.
       vehDriver   the driver: turns keys, thumbs or a steering wheel into hands on the steering and feet on the pedals. It reads nothing about the car but its speed. It does not know the car is sliding and never helps.
       vehStep     the car: suspension, tires, engine, driveline, brakes, body.
     Taken from the game's four-tire model, term for term. */
  /** the driver's hands and feet, the same for every car. hand: how fast a key or thumb asks for steering and lets go of it (per second). low, high, speed: how far a held key turns the front wheels (rad), less at speed, the same in both directions and whatever the car is doing. out, back: how fast hands turn the wheels, and let them come back (rad/s). cross, again: going straight from one side to the other (within this many seconds) is a throw of the wheel: faster, and the longer the key is held (from tap to throwT seconds) the further, up to most (rad). The faster the car, the less of the wheel hands throw: half as much at fast (m/s). (Up to stage 5 it was a full armful at any speed, and at 65 mph a caught slide became a bigger one the other way.) A tap is a small correction, at any speed. flick (stage 5.6; 0.55 there, 0.42 from 5.8, which has the grip to need less): the first moment of such a throw is an armful, wound straight back off: up to this many rad, less the faster the car (half at flickV, m/s), over flickT seconds from the key going down (full by the first, held to the second, back to the ordinary throw by the third). A key held all the way across used to stop at 11 to 16 degrees. In a slide of 20 that only pointed the front wheels where the car was already going, so the front tires pushed neither way and the next bend had to wait. Once for each change of side, not for each press. It looks at the player's own buttons and at nothing about the car.
      arm: how stiffly hands hold the wheel (Nm/rad at the front wheels) and give: how much they damp it. gasOn, gasOff, brakeOn, brakeOff, leverOff: a foot and a hand take this long (s). A quick dab of the brake is a light one; a held one goes to the floor and will lock the wheels. (Up to stage 5.4 the foot took 0.35 s to the floor: a tap of 0.12 s reached a third of the pedal and did no more than lifting off the gas.) trail: for a driver who asked for it (s.dTrail), how much of the brake pedal the foot gives back at full steering. A button is all or nothing; a foot is not. It follows the player's two buttons and nothing about the car: it does not know whether a wheel slips */
  var DRIVER = Object.freeze({ hand: [30, 30], low: 0.60, high: 0.08, speed: 12, out: 2.6, back: 4, cross: 7, again: 0.5, tap: 0.05, throwT: 0.45, most: 0.42, fast: 36, flick: 0.42, flickV: 38, flickT: Object.freeze([0.14, 0.22, 0.42]), arm: 6000, give: 180, gasOn: 0.06, gasOff: 0.06, brakeOn: 0.25, brakeOff: 0.08, leverOff: 0.06, trail: 0.40 });
  /* (V1.1 STAGE 4) ease: how a push begins (share of the whole per s), grow: how it gathers, back: letting go, over: across to the other side, cap: s a held button needs at least; trail: m, give: Nm s/rad, friction, push, hold: Nm at the front wheels: the steering's own, a hand that steers with the road's pull, two hands that hold or bring it back; run: how far toward rolling freely the wheel is let go; past: share of the reach used beyond that  */
  var V11S = 0, HD = { ease: 4.0, grow: 12, back: 6, over: 20, trail: 0.035, give: 120, friction: 12, push: 250, hold: 420, run: 0.60, past: 0.22, rest: 0.4, turn: 0, c0: 0.06, c1: 0.20, v0: 20, v1: 30 };
  function hands(s, D, u, steer, dt) {
    var h = s.hH || 0, t = clamp(steer, -1, 1), a = Math.abs(h), rate, sp = Math.sqrt(u * u + (s.dV || 0) * (s.dV || 0));
    if (t === 0 || (h !== 0 && t * h < 0)) { rate = t === 0 ? HD.back * (0.35 + 0.65 * Math.min(1, a * 2)) : HD.over; if (t !== 0) s.hThrow = Math.max(s.hThrow || 0, a); h = h > 0 ? Math.max(0, h - rate * dt) : Math.min(0, h + rate * dt); if (t === 0) s.hThrow = 0; }
    else if (a < Math.abs(t)) { rate = HD.ease + HD.grow * a + 16 * (s.hThrow || 0); h += (t > 0 ? 1 : -1) * Math.min(rate * dt, Math.abs(t) - a); }       /* thrown over from full lock the hands are already moving */
    else { s.hThrow = 0; h -= (h > 0 ? 1 : -1) * Math.min(HD.back * dt, a - Math.abs(t)); }
    s.hH = h; var same = false, big = 0, lim = DRIVER.low / (1 + DM.pow(sp / DRIVER.speed, 1.5)) + DRIVER.high,       /* as far as before at every speed */ c = s.hC || 0;
    if (V11S < 3) {       /* where the front wheels would roll without side slip. The road pulls them there; hands that are not asked to hold the wheel against it. Only when the driver himself steers that way do his push and the road's pull work together, and the wheel runs through his hands until it bites */
      var F = s.dFz ? s.dFz[0] + s.dFz[1] : 0, roll = clamp(DM.atan2((s.dV || 0) + D.a1 * (s.dR || 0), Math.max(u, 2)), -D.steerLock, D.steerLock), against = t * roll < 0, goal; same = t * roll > 0; big = smoothstep(HD.v1, HD.v0, sp) * smoothstep(0.3, 0.6, Math.abs(roll)) * smoothstep(0, 0.9, -(roll > 0 ? 1 : -1) * (s.dR || 0)); if (t === 0 || t * (s.hT0 || 0) <= 0) s.hCatch = t !== 0 && same && !(s.hThrow > 0.5) ? smoothstep(HD.c0, HD.c1, Math.abs(roll)) : 0; s.hT0 = t;       /* what the push is for is settled when the button goes down: from rest, the more the car is already sliding (front wheels rolling 3 to 11 degrees off straight) the more it is to catch the slide and stays short of throwing the car the other way; straight across from the other side it is a change of direction, with all there is */
      goal = (same ? HD.run : against ? HD.turn : V11S === 2 ? HD.rest : 0) * roll; var e = goal - c, road = F * 0.9 * HD.trail * smoothstep(1.5, 6, sp), Nm = e * roll > 0 && !against ? road + (same ? HD.push * Math.abs(h) : 0) : HD.hold;
      c += (e > 0 ? 1 : -1) * Math.min(Math.abs(e), Math.max(0, Nm - HD.friction) / HD.give * dt); }
    s.hC = c; var d = c + h * lim; if (same) { d = c + h * (lim * HD.past * (1 - big) + D.steerLock * big);       /* far sideways and not fast, as out of a hairpin: all the lock there is for as long as the nose is still swinging, and less as it stops. With every wheel spinning the car goes where the front wheels point */ if (Math.abs(d) < Math.abs(h) * lim) d += (h * lim - d) * (1 - (s.hCatch || 0)); }       /* an ordinary turn: never less than the push gives when driving straight */ s.dTgt = clamp(d, -D.steerLock, D.steerLock); s.dRack = 12; }
  /* (VIDEO) start, full: how fast hands turn the wheels as a button goes down and once it is held (rad/s), over which time; cross: the same start going straight across; less: size of that throw; up, gas, brake, roll: revs for the next gear up, and most revs a lower gear may give on the gas, on the brake (plus brk), rolling */
  var V11Z = false, V11K = false, V11Q = false, KEEP = 1300, V11P = false, V11E = false, VT = { start: 1.8, full: 3.4, t0: 0.03, t1: 0.10, cross: 4, back: 5, less: 0.6 }, VE = { up: 6800, gas: 5500, brake: 5600, brk: 1500, roll: 4400 };
  function vehDriver(s, D, u, steer, thr, brk, hb, dt, free) {
    if (s.dThF === undefined) { s.dThF = thr; s.dHbF = 0; s.dBrF = 0; } s.dThF += (thr - s.dThF) * (1 - DM.exp(-dt / (thr > s.dThF ? DRIVER.gasOn : DRIVER.gasOff))); if (thr === 0 && s.dThF < 0.04) s.dThF = 0; s.dHbF = hb > s.dHbF ? hb : Math.max(hb, s.dHbF - dt / DRIVER.leverOff);
    s.dDirect2 = s.dDirect === true; s.hIn = steer; if (s.dDirect2) s.dTgt = steer * D.steerLock; else if (V11S) hands(s, D, u, free ? 0 : steer, dt);
    else { var lim = DRIVER.low / (1 + DM.pow(Math.abs(u) / DRIVER.speed, 1.5)) + DRIVER.high;
      var sd = free ? 0 : steer > 0 ? 1 : -1; if (sd !== 0 && sd !== s.dSide) { s.dCross = s.dSide !== undefined && s.dGone < DRIVER.again; s.dSide = sd; s.dFlick = s.dCross; } else if (sd === 0) s.dFlick = false; s.dHeld = sd !== 0 && sd === s.dSd0 ? (s.dHeld || 0) + dt : 0; s.dSd0 = sd; s.dGone = sd === 0 ? (s.dGone || 0) + dt : 0; if (s.dGone > DRIVER.again) s.dCross = false;
      var far = s.dCross ? lim + Math.max(0, Math.min((V11P ? VT.less : 1) * DRIVER.most / (1 + u * u / (DRIVER.fast * DRIVER.fast)), D.steerLock) - lim) * smoothstep(DRIVER.tap, DRIVER.throwT, s.dHeld) : lim, FT = DRIVER.flickT;
      if (s.dFlick) far = Math.max(far, lim + (Math.min((V11P ? VT.less : 1) * DRIVER.flick / (1 + u * u / (DRIVER.flickV * DRIVER.flickV)), D.steerLock) - lim) * smoothstep(DRIVER.tap, FT[0], s.dHeld) * (1 - smoothstep(FT[1], FT[2], s.dHeld)));
      s.dTgt = clamp(steer * far, -D.steerLock, D.steerLock);       /* the key and the speed, nothing else: the tires' pull on the steering never adds lock */ s.dRack = free ? (V11P ? VT.back : DRIVER.back) : V11P ? (s.dCross ? VT.cross : VT.start) + ((s.dCross ? DRIVER.cross : VT.full) - (s.dCross ? VT.cross : VT.start)) * smoothstep(VT.t0, VT.t1, s.dHeld) : s.dCross ? DRIVER.cross : DRIVER.out; }
    if (s.dTrail === true && !s.dDirect2 && !s.dRev) brk *= 1 - DRIVER.trail * Math.min(1, Math.abs(steer));
    s.dBrF += clamp(brk - s.dBrF, -dt / DRIVER.brakeOff, dt / DRIVER.brakeOn); s.dThr = s.dThF; s.dBrk = s.dBrF; s.dHb = s.dHbF;
  }
  /** one tick of the car. u forward, v sideways, r yaw rate; thr, brk, hb: pedals and lever, 0..1; s.dTgt: where the hands hold the front wheels; gsurf: grip of the ground (1 = the specification's own); slU, slV: gravity along the slope. Writes s.dU, s.dV, s.dR */
  function vehStep(s, D, u, v, r, thr, brk, hb, gsurf, extraDrag, slU, slV, dt) {
    if (V11C) D = chassis(D, !!(s.track && s.track.r7 === true)); else s.wHt = null; s.vCfg = D;
    if (s.dLc === undefined) { s.dLc = s.dLf = s.dLr = 0; } if (!s.dw || !(s.sZ + s.sTh + s.sPh + s.dw[0] + s.dw[1] + s.dw[2] + s.dw[3] + s.dAxN + s.dAyN === s.sZ + s.sTh + s.sPh + s.dw[0] + s.dw[1] + s.dw[2] + s.dw[3] + s.dAxN + s.dAyN) || Math.abs(s.dw[2]) > 1e4) driftInit(s, u);
    var L = D.a1 + D.a2, hT = D.track / 2, n = 4, h = dt / n, w = s.dw, k, i, sp0 = Math.sqrt(u * u + v * v), awd = D.awd;
    // --- steering: the hands pull the front wheels toward where they want them, the tires pull back. Side force acts behind the steering axis (caster, and the tire's own trail), so the driver holds against it and the wheels give way a few degrees. A real steering wheel is already where the driver holds it
    var dl = s.dDel || 0, dn = s.dDirect2 ? clamp((s.dTgt - dl) / dt, -30, 30) : clamp(((s.dTgt - dl) * DRIVER.arm + (s.dMzS || 0)) / DRIVER.give, -s.dRack, s.dRack); s.dDel = clamp(dl + dn * dt, -D.steerLock, D.steerLock);
    var delta = s.dDel, cd = DM.cos(delta), sd = DM.sin(delta), mzs = 0, TO = s.dTo || (s.dTo = {}), BL = s.dBl || (s.dBl = {}); if (!s.dSx) { s.dSx = [0, 0, 0, 0]; s.dSp = [1, 1, 1, 1]; s.dRh = [0, 0, 0, 0]; s.dPl = [0, 0, 0, 0]; }
    vehLag(s, D, thr, brk, hb, dt); carUnits(s, D, u, brk, thr, dt); brakeLines(D.brakes, brk, hb, BL);
    var dnf = 0.5 * 1.2 * D.downCl * sp0 * sp0, dnf0 = dnf, aeroX = 0, ckIn = s.dRigOn === true && ((s.dClQ || 0) >= 8 || s.dNeut === true), CL = D.clutch, hook = V11L && D.hook ? V11G ? { t: BX.join, max: 3000 } : { t: 0.4, max: 2600 } : D.hook, cut = V11L ? D.lever === 'rear' && hb <= 0.1 && hook !== undefined && s.dHk < 1 : D.lever === 'rear' && (hb > 0.1 || (hook !== undefined && s.dHk < 1)), clutch = (hb > 0.1 && CL.lever === true && !cut) || ckIn; if (V11G) { if (hb > 0.1) s.gReady = 0.35; else if (s.gReady > 0) { s.gReady -= dt; if (thr > 0.1 || !(s.dEr > 0) || s.dEr < Math.abs(u) / D.wheelR * D.gears[s.dGear - 1] * D.final * 9.549297 + 300) s.gReady = 0; else clutch = true; } }       /* cut: a car whose lever unhooks the rear axle from the shaft instead of opening the clutch. hook: { t, max }: a plate coupling takes it up again, squeezed harder and harder over t seconds, up to max Nm; until then it drags the rear wheels up to the speed of the shaft */
    if (hook) s.dHk = hb > 0.1 ? 0 : Math.min(1, (s.dHk === undefined ? 1 : s.dHk) + dt / hook.t);       // the lever opens the clutch only if the car is built that way
    // --- gearbox: by road speed, or the driver's own gear on a rig; a short torque cut on each shift ---
    if (s.hR === 1) s.dRev = false; else if (s.hR === 2) s.dRev = u < 0.6;       /* (HOLD22) own gears */
    else if (thr > 0.02 || brk < 0.02 || s.dBoth === true) s.dRev = false; else if (u < 0.6 && u > -1.2 && Math.abs(v) < 2) s.dRev = true;       // reverse goes in only from a standstill: rolling backward the brake pedal is still a brake
    var G = s.dRev ? -D.reverse * D.final : D.gears[s.dGear - 1] * D.final, roadRpm = Math.abs(u) / D.wheelR * Math.abs(G) * 9.549297, engRpm = clutch || s.dEr > 0 ? roadRpm : Math.max(roadRpm, s.dRpm || 0);       // clutch in: by the road. Otherwise the gears change by the engine's own revs, as the driver hears them: wheels that spin up run it up and call for the next gear
    if (V11G) { s.dShift = 0; if (s.dRev) { s.gPh = 0; s.dGear = 1; } else { G = gearbox(s, D, u, thr, brk, hb, dt, clutch); if (s.gPh > 0) clutch = true; } }
    else if (!s.dRev) {
      if (s.dRigOn === true && s.dGearSel > 0 && s.dGearSel < 7) { var gM = Math.min(s.dGearSel, D.gears.length); if (gM !== s.dGear) { s.dGear = gM; s.dShift = D.shiftTime; } }
      if (s.dShift > 0) s.dShift -= dt;
      else if (s.dRigOn === true && s.dGearSel > 0) { }
      else if (engRpm > D.shiftUp && s.dGear < D.gears.length && roadRpm * D.gears[s.dGear] / D.gears[s.dGear - 1] > D.shiftDown) {       /* not into a gear the car is too slow for: with the wheels spinning in a tight corner the driver holds the gear he has */ s.dGear++; s.dShift = D.shiftTime; }
      else if (engRpm < D.shiftDown * (D.gears[s.dGear - 1] / D.gears[Math.max(0, s.dGear - 2)]) * 1.0 && s.dGear > 1 && engRpm * D.gears[s.dGear - 2] / D.gears[s.dGear - 1] < D.shiftUp * 0.93) { s.dGear--; s.dShift = D.shiftTime; }
      G = D.gears[s.dGear - 1] * D.final;
    }
    // the engine's own inertia, felt at the wheels it drives
    var loose = clutch || s.dEr > 0, IrF = awd && !loose ? D.wheelI + D.engineI * G * G / (cut ? 2 : 4) : D.wheelI, Ir = loose || cut ? D.wheelI : D.wheelI + D.engineI * G * G / (awd ? 4 : 2), W = D.mass * 9.81, Fzf0 = W * D.a2 / L / 2, Fzr0 = W * D.a1 / L / 2, mov, sp, dnF = dnf * D.downFront / 2, dnR = dnf * (1 - D.downFront) / 2, sGv = s.sGv, spin = 0;
    var X = [D.a1, D.a1, -D.a2, -D.a2], Y = [hT, -hT, hT, -hT], axN = 0, ayN = 0;
    // the tires as springs of their own, for a car whose specification has them. Kt: up and down stiffness (N/m), Ct: its damping. Each wheel then has its own height and weight between the road and the suspension: a sharp stone first squeezes the tire, and a wheel can leave the road before the suspension has let it go
    var Kt = D.tireKz, zw = s.wHt, zv = s.wVt, gy0 = s.gy || 0, Mb = Kt ? D.mass - 4 * D.unsprung : D.mass, link = [0, 0, 0, 0], fresh = Kt && (!s.sInit || !zw || !(Math.abs(zw[0] + zw[1] + zw[2] + zw[3]) < 1e6));
    if (Kt) { if (!zw) { zw = s.wHt = [0, 0, 0, 0]; zv = s.wVt = [0, 0, 0, 0]; } for (i = 0; i < 4; i++) { var h9 = s.sZ - s.sTh * X[i] + s.sPh * Y[i]; if (fresh) { zv[i] = s.sG[i] - h9 < -D.droop ? s.sZv : 0; zw[i] = Math.max(s.sG[i], h9 - D.droop); s.sDp[i] = zw[i] - h9; } else zw[i] -= gy0; } }
    for (k = 0; k < n; k++) {
      // --- aero that follows ride height, for a car whose specification has it ---
      if (D.aero) { var Ae = D.aero, qCL = 0.5 * 1.2 * D.downCl * sp0 * sp0, qRef = 0.5 * 1.2 * D.downCl * Ae.vRef * Ae.vRef, hfR = -qRef * D.downFront / 2 / D.kF, hrR = -qRef * (1 - D.downFront) / 2 / D.kR;
        var hfA = (s.sZ - s.sTh * D.a1) - (s.sG[0] + s.sG[1]) / 2, hrA = (s.sZ + s.sTh * D.a2) - (s.sG[2] + s.sG[3]) / 2, aFt = clamp(1 + Ae.kF * (hfR - hfA), Ae.lo, Ae.hi), aRt = clamp(1 + Ae.kR * (hrR - hrA), Ae.lo, Ae.hi), kAe = 1 - DM.exp(-h / Ae.tau), aF, aR;
        if (s.aeF === undefined) { s.aeF = aFt; s.aeR = aRt; } else { s.aeF += (aFt - s.aeF) * kAe; s.aeR += (aRt - s.aeR) * kAe; } aF = s.aeF; aR = s.aeR;
        dnF = qCL * D.downFront * aF / 2; dnR = qCL * (1 - D.downFront) * aR / 2; dnf = 2 * dnF + 2 * dnR; aeroX = dnf0 > 1 ? CAR.drag * sp0 * sp0 * Ae.dragK * (dnf / dnf0 - 1) : 0; }
      // --- suspension: each corner's spring and damper is worked by the gap between its own wheel and the body above it. The four forces are the tire loads, and they move the body in heave, pitch and roll. Body height, pitch and roll are measured in the world, gravity always pulls, and nothing here asks whether the car is on the ground or in the air: a wheel carries load while its leg is long enough to reach the road, and none when it is not. sG: height of the road under each wheel; sGv: how much that changed during this tick ---
      var Fz = [0, 0, 0, 0], FX = 0, FY = 0, MZ = 0, Fxw = [0, 0, 0, 0], dF = [0, 0, 0, 0], sG = s.sG, c;
      for (c = 0; c < 4; c++) { var hc = s.sZ - s.sTh * X[c] + s.sPh * Y[c], road = sG[c] - (sGv ? sGv[c] * (n - 1 - k) / n : 0), dc = (Kt ? zw[c] : road) - hc, dv2 = (dc - s.sDp[c]) / h, fr2 = c < 2; if (k === 0 && !s.sInit) dv2 = 0; s.sDp[c] = dc;
        var fS = (fr2 ? D.kF : D.kR) * dc + (D.damp ? damper(fr2 ? D.damp.f : D.damp.r, D.damp.knee, dv2) : (fr2 ? D.cF : D.cR) * (D.susp ? (dv2 > 0 ? D.susp.bump : D.susp.reb) : 1) * clamp(dv2, -3, 3)); if (D.ends) fS += travelEnds(D.ends, D, dc, dv2, fr2); else if (dc > D.bump) { var fB = (fr2 ? D.kF : D.kR) * D.bumpK * (dc - D.bump); fS += D.stop ? (dv2 > 0 ? fB + (D.stop.zone ? 0 : D.stop.c * Math.min(dv2, 8) * Math.min(1, (dc - D.bump) / 0.03)) : fB * (1 - D.stop.loss)) : fB; } if (D.stop && D.stop.zone && dv2 > 0 && dc > D.stop.from) fS += D.stop.c * Math.min(dv2, 8) * Math.min(1, (dc - D.stop.from) / D.stop.zone);       /* from, zone (stage 5.8): a long-stroke rally damper closes harder the deeper it goes, so a landing is caught over the whole travel and not all at the end */       /* the end of the travel. stop: a hydraulic one resists how fast it is closed and gives back only part of what it took */
        if (Kt) { var pt = road - zw[c], fT = (c < 2 ? Fzf0 : Fzr0) + Kt * pt + D.tireCz * ((sGv ? sGv[c] / dt : 0) - zv[c]); Fz[c] = fT > 0 ? fT : 0; if (dc < -D.droop) fS += (fr2 ? D.kF : D.kR) * 8 * (dc + D.droop); }
        dF[c] = fS; s.sC[c] = dc < -D.droop ? 0 : 1; s.sD[c] = dc < -D.droop ? -D.droop : dc; }
      var ar = D.arbF * (s.sD[0] - s.sD[1]); dF[0] += ar; dF[1] -= ar; ar = D.arbR * (s.sD[2] - s.sD[3]); dF[2] += ar; dF[3] -= ar; s.sInit = 1;
      for (c = 0; c < 4; c++) { var f0 = (c < 2 ? Fzf0 : Fzr0), fU = D.unsprung * 9.81, air = s.sC[c] === 0; if (Kt) { if (dF[c] < -(f0 - fU) && s.sDp[c] > -D.droop) dF[c] = -(f0 - fU); s.sC[c] = Fz[c] > 0 ? 1 : 0; continue; } if (dF[c] < -(f0 - fU)) dF[c] = -(f0 - fU); Fz[c] = air ? 0 : f0 + dF[c]; if (air) dF[c] = -f0; }       /* (up to stage 5.1 the load was cut off at 3.5 times the resting one, and the travel at the stops: a hard landing had to be faked) */
      var gFr = 0, rArm = D.cgH;
      if (D.susp) { var Sp = D.susp, aX = s.dAxN, aY = s.dAyN, gB = aX < 0 ? Sp.ad : Sp.as, Tgf = D.mass * (D.a2 / L) * aY * Sp.rcF / D.track, Tgr = D.mass * (D.a1 / L) * aY * Sp.rcR / D.track, Gp = -D.mass * aX * D.cgH / L * gB;       // load that goes through the links
        gFr = gB; rArm = D.cgH - (Sp.rcF * (D.a2 / L) + Sp.rcR * (D.a1 / L));
        if (Kt) { link[0] = Gp / 2 - Tgf; link[1] = Gp / 2 + Tgf; link[2] = -Gp / 2 - Tgr; link[3] = -Gp / 2 + Tgr; if (air4(Fz)) link[0] = link[1] = link[2] = link[3] = 0; } else if (!air4(Fz)) { Fz[0] += Gp / 2 - Tgf; Fz[1] += Gp / 2 + Tgf; Fz[2] += -Gp / 2 - Tgr; Fz[3] += -Gp / 2 + Tgr; for (c = 0; c < 4; c++) if (Fz[c] < 0 || s.sC[c] === 0) Fz[c] = 0; } }
      if (Kt) for (c = 0; c < 4; c++) { zv[c] += (Fz[c] - (c < 2 ? Fzf0 : Fzr0) - dF[c] - link[c]) / D.unsprung * h; zw[c] += zv[c] * h; }       /* the wheel: pushed up by the road, down by its spring and by the links */
      var zdd = (dF[0] + dF[1] + dF[2] + dF[3] - dnf) / Mb, thdd = (-(X[0] * (dF[0] + dF[1]) + X[2] * (dF[2] + dF[3])) - D.mass * s.dAxN * D.cgH * (1 - gFr) + D.a1 * dnF * 2 - D.a2 * dnR * 2 - spin) / D.iPitch, phdd = (Y[0] * (dF[0] + dF[2]) + Y[1] * (dF[1] + dF[3]) + D.mass * s.dAyN * rArm) / D.iRoll;
      s.sZv += zdd * h; s.sZ += s.sZv * h; s.sThv += thdd * h; s.sTh += s.sThv * h; s.sPhv += phdd * h; s.sPh += s.sPhv * h; spin = 0;
      // --- tires: slip along and across share one budget of grip ---
      sp = Math.sqrt(u * u + v * v); mov = clamp(sp / 2.5, 0, 1);
      for (i = 0; i < 4; i++) {
        var fz = Fz[i] > 0 ? Fz[i] : 0, vx = u - r * Y[i] - (V11C ? s.sThv * D.cgH * (1 - gFr) : 0), vy = v + r * X[i] + (V11C ? s.sPhv * rArm : 0), vxw = vx, vyw = vy, front = i < 2;
        if (front) { vxw = vx * cd + vy * sd; vyw = -vx * sd + vy * cd; }
        // slip, with the lag of a tire that has to roll before its force has built up
        var T = front ? D.tireF : D.tireR, S = s.dGr ? s.dGr[i] : GROUND.asphalt, den = Math.max(Math.abs(vxw), 3), srRaw = (w[i] * D.wheelR - vxw) / den, saRaw = DM.atan2(vyw, den), gv = V11T ? Math.max(0.1, 1 - s.dRh[i]) : 1, lx = V11T ? Math.max(0.03, (s.dCx ? s.dCx[i] : 90000) / 190000 * gv) : T.lagX, ly = V11T ? Math.max(0.03, (s.dCy ? s.dCy[i] : 50000) / 120000 * gv) : T.lagY, sr = s.dSx[i] + (srRaw - s.dSx[i]) * Math.min(1, den * h / lx), saf = s.dSaF[i] + (saRaw - s.dSaF[i]) * Math.min(1, den * h / ly), sa = D.toe ? saf - D.toe * s.sD[i] * (i % 2 ? -1 : 1) * (front ? 1 : -0.5) : saf; s.dSaF[i] = saf; s.dSx[i] = sr;
        var lk = gsurf * (s.dMuW ? s.dMuW[i] : 1), H = T.heat, vl = Math.abs(w[i] * D.wheelR - vxw), vc = Math.abs(vyw);
        if (H) { if (!s.tT) s.tT = [H.t0, H.t0, H.t0, H.t0]; var dTm = (s.tT[i] - H.tOpt) / H.tW, dGm = H.cam + (1 - H.gain) * (-s.sPh * (Y[i] > 0 ? 1 : -1)) * 57.29578 - H.gOpt; lk *= Math.max(H.lo, 1 - H.kT * dTm * dTm) * Math.max(0.9, 1 - H.kG * dGm * dGm); }
        tireForce(T, S, fz, sr, sa, vl, vc, lk, TO); var F = TO.f, st = DM.tan ? DM.tan(sa) : DM.sin(sa) / Math.max(0.05, DM.cos(sa)), sl2 = Math.sqrt(sr * sr + st * st);
        if (H) { var Tn = s.tT[i] + h * (H.kh * F * den * sl2 - H.kc * (1 + sp / H.vC) * (s.tT[i] - H.tA)) / H.C; s.tT[i] = Tn < H.tA ? H.tA : Tn > 160 ? 160 : Tn; }
        var fxw = sl2 > 1e-9 ? F * sr / sl2 + (sr > 0 ? 1 : -1) * TO.px * Math.min(1, Math.abs(sr) * 50) : 0, fyw = sl2 > 1e-9 ? -(F * st / sl2 + (sa > 0 ? 1 : -1) * TO.py * Math.min(1, Math.abs(sa) * 50)) * mov : 0, fx = fxw, fy = fyw;       // friction points against the way the contact patch slides over the ground: the two speeds along and across, not the angle. (Up to stage 3.4 the angle was used. In a deep slide with spinning wheels that left the tire almost no grip across)
        if (front) { fx = fxw * cd - fyw * sd; fy = fxw * sd + fyw * cd; }
        if (front) mzs -= fyw * (TO.trail + D.steer.caster);
        if (fz > 0) { var vq = Math.sqrt(vx * vx + vy * vy), fd = (T.roll + (S.roll || 0) + (s.dDrW ? s.dDrW[i] : 0) / 9.81) * fz * clamp(vq, 0, 1); if (vq > 1e-6) { fx -= fd * vx / vq; fy -= fd * vy / vq; } }       // rolling resistance and soft ground hold back this wheel, at its own contact patch
        if (s.dWat && s.dWat[i] > 0.01) { var wdp = s.dWat[i] < 0.9 ? s.dWat[i] : 0.9, vq2 = vx * vx + vy * vy, pl = 1 - 0.5 * smoothstep(10, 28, Math.sqrt(vq2)) * (1 - smoothstep(0.1, 0.3, wdp)), fwt = (250 * 0.22 * (wdp < 0.6 ? wdp : 0.6) * pl + (wdp > 0.3 ? 250 * 0.5 * (wdp - 0.3) : 0)) * vq2; if (fwt > 6000) fwt = 6000; if (vq2 > 1e-6) { var vqw = Math.sqrt(vq2); fx -= fwt * vx / vqw; fy -= fwt * vy / vqw; } }       // and so does standing water
        s.dSr[i] = sr; FX += fx; FY += fy; MZ += X[i] * fy - Y[i] * fx; Fxw[i] = fxw; if (k === n - 1 && s.dDrW) { s.dFxB[i] = fx; s.dFyB[i] = fy; }
        if (k === n - 1) { s.dSa[i] = sa; s.dUse[i] = fz > 1 && TO.cap > 1 ? Math.min(1.5, Math.sqrt(fxw * fxw + fyw * fyw) / TO.cap) : 0; s.dFz[i] = fz; s.dSp[i] = S.spread; s.dRh[i] = TO.rho; if (V11T) { if (!s.dCx) { s.dCx = [9e4, 9e4, 9e4, 9e4]; s.dCy = [5e4, 5e4, 5e4, 5e4]; } if (TO.f > 0) { s.dCx[i] = TO.cx; s.dCy[i] = TO.cy; } } if (s.tele) { s.dWx[i] = fxw; s.dWy[i] = fyw; } s.dPl[i] = TO.pl; }
      }
      // --- body ---
      var ax = FX / D.mass, ay = FY / D.mass;
      if (Math.abs(u) > 0.05) ax -= (u > 0 ? 1 : -1) * (CAR.drag * u * u + extraDrag + aeroX);
      var du = ax + v * r - slU, dv = ay - u * r - slV, dr = MZ / (D.mass * D.izK), low = clamp(1 - sp / 3, 0, 1);
      dv -= v * low * 9; dr -= r * low * 5;       // (standstill only)
      // --- engine ---
      // launch: pulling away in first the clutch slips and holds the engine at these revs, by how far the gas is down, until the wheels have caught up
      var wAv = cut ? (w[0] + w[1]) / 2 : awd ? (w[0] + w[1]) / 2 * awd.f + (w[2] + w[3]) / 2 * (1 - awd.f) : (w[2] + w[3]) / 2, rpm = Math.max((D.launch || (V11Z && s.zGo === 1)) && s.dGear === 1 ? D.rpmIdle + ((V11Z && s.zGo === 1 ? 6500 : D.launch) - D.rpmIdle) * thr : D.rpmIdle, Math.abs(wAv * G) * 9.549297), Te = 0, Tck = 0;
      // clutch open: the engine is on its own and turns with its own weight, fuel and friction. Closing: the plates drag engine and wheels together, up to the torque they can carry, then they turn as one
      var eR = rpm; if (clutch) { if (!(s.dEr > 0)) s.dEr = rpm; s.dClP = 0; } if (s.dEr > 0) eR = s.dEr;
      if (s.dRev && !(s.dEr > 0)) Te = dTorque(rpm, D) * brk * 0.55 * (u > -9 ? 1 : 0);
      else if (s.dShift > 0 && !(s.dEr > 0)) Te = 0;
      else if (V11G && (s.gPh === 1 || (s.gSy && !clutch && eR > rpm + 60))) { Te = -D.engineBrake * eR / D.rpmLimit; s.gBl = 0; }
      else if (V11G && s.gPh === 2) { s.gBl = clamp((s.gTgt + 60 - eR) / 250, 0, 1); Te = s.gBl * dTorque(eR, D) * (D.pwr || 1) * (0.45 + 0.55 * s.dBst) - (1 - s.gBl) * D.engineBrake * eR / D.rpmLimit; }
      else if (V11G && hb > 0.1 && clutch && Math.abs(u) > 4) Te = clamp((BX.lever - eR) / 300, -0.3, 1) * dTorque(eR, D) * (D.pwr || 1) * (0.45 + 0.55 * s.dBst);
      else if (thr > 0.02) { Te = dTorque(eR, D) * (D.pwr || 1) * thr * clamp((D.rpmLimit + 250 - eR) / 250, 0, 1); if (V11D && eR > 8000) Te *= tail(eR) / dTorque(eR, D); if (D.turbo) Te *= 0.45 + 0.55 * s.dBst; if (D.tcs) Te *= s.dTq; if (V11Q) Te *= 0.8 + 0.2 * (V11Z ? s.zGo || 0 : 0); if (V11D) Te -= (1 - thr) * D.engineBrake * eR / D.rpmLimit; }
      else Te = -D.engineBrake * eR / D.rpmLimit;
      if (s.gOv === true && !(s.gPh > 0) && !s.dRev) { if (eR > D.rpmLimit) Te = Math.min(Te, -D.engineBrake * eR / D.rpmLimit); else if (!s.gSy) s.gOv = false; }       /* (DOWN22) over-revved: fuel cut, the engine brakes */
      if (s.dEr > 0) { var gap = s.dEr - rpm;
        if (!clutch) { s.dClP = Math.min(1, s.dClP + h / CL.bite); Tck = (gap > 0 ? 1 : -1) * (V11G && s.gSy ? Math.min(BX.sync, Math.abs(gap) / 9.549297 / h / (1 / D.engineI + G * G / (4 * D.wheelI + D2.shaft))) : CL.max) * s.dClP * (s.dRigOn === true ? clamp(1 - (s.dClQ || 0) / 8, 0, 1) : 1); }
        s.dEr = Math.max(D.rpmIdle, s.dEr + (Te - Tck) / D.engineI * 9.549297 * h); Te = 0; if (!clutch && ((s.dEr - rpm) * gap <= 0 || (V11G && s.gSy && Math.abs(s.dEr - rpm) < 80))) { s.dEr = 0; eR = rpm; } else eR = s.dEr; }
      // --- differentials ---
      var Tax = (Te + Tck) * G * D.eff, Tl;
      if (D.lsd) { var Lk = D.lsd, dwr = w[2] - w[3], Tlk = Math.min(Lk.max, Lk.pre + (Tax > 0 ? Lk.pwr * Tax : -Lk.cst * Tax)), Tst = 0.9 * Math.abs(dwr) * Ir / (2 * h); if (Lk.tau) { if (!(s.dLkS >= 0)) s.dLkS = Tlk; s.dLkS += (Tlk - s.dLkS) * Math.min(1, h / (Tlk > s.dLkS ? Lk.tauUp : Lk.tau)); Tlk = s.dLkS; } Tl = (dwr > 0 ? 1 : dwr < 0 ? -1 : 0) * Math.min(Tlk, Tst); }
      else Tl = 0;
      var TaxF = 0, TaxR = Tax, TlF = 0; if (awd) {       // three differentials: each splits the drive, and its plates drag the faster side back toward the slower one with up to the torque they are squeezed to
        var Tcc = plates(((w[2] + w[3]) - (w[0] + w[1])) / 2, s.dLc, (Ir + IrF) / 2, h); TaxF = Tax * awd.f + Tcc; if (cut) { TaxF = Tax; if (hook && s.dHk > 0) TaxF -= plates(((w[0] + w[1]) - (w[2] + w[3])) / 2, s.dHk * s.dHk * hook.max, 4 * Ir * IrF / (Ir + IrF), h); } TaxR = Tax - TaxF; TlF = plates(w[0] - w[1], awd.ramp ? ramps(awd.ramp.front, TaxF) : s.dLf, IrF, h) / 2; Tl = plates(w[2] - w[3], awd.ramp ? ramps(awd.ramp.rear, TaxR) : s.dLr, Ir, h) / 2; if (s.tele && !V11D) { s.dTax = Tax; s.dAx = [TaxF, TaxR]; s.dCap = [s.dLf, s.dLr]; s.dMv = [-2 * TlF, -2 * Tl]; } }
      var W2 = null; if (V11D && awd) { var slip = loose || Math.abs(wAv * G) * 9.549297 < rpm - 1, hk2 = s.dHk < 1 || hb > 0.1 ? (hb > 0.1 ? (V11K ? KEEP : 0) : Math.max(V11K ? KEEP : 0, s.dHk * s.dHk * hook.max)) : Math.abs(w[0] + w[1] - w[2] - w[3]) > 2 ? Math.max(hook ? hook.max : 0, 2600) : 1e9; W2 = driveline(s, D, Tax, D2.shaft + (slip ? 0 : D.engineI * G * G), hk2, Fxw, s.dRev ? 0 : BL.f, (s.dRev ? 0 : BL.r) + BL.h, h); }
      for (i = 0; i < 4; i++) {
        var rear = i >= 2, I = rear ? Ir : IrF, Td = rear ? TaxR / 2 + (i === 2 ? -Tl : Tl) : TaxF / 2 + (i === 0 ? -TlF : TlF), wn = w[i] + h * (Td - Fxw[i] * D.wheelR) / I, tbi = s.dRev ? (rear ? BL.h : 0) : (rear ? BL.r : BL.f) * (D.abs ? s.dAb[i] : 1) + (rear ? BL.h : 0);       // the lever works past the anti-lock unit, on its own line
        var db = h * tbi / I; if (s.tele && !W2) { s.dTd[i] = Td; s.dTb[i] = tbi; }
        if (db > 0) { if (Math.abs(wn) <= db) wn = 0; else wn -= (wn > 0 ? 1 : -1) * db; }
        if (W2) wn = W2[i];
        if (s.sC[i] === 0) spin += D.wheelI * (wn - w[i]) / h;       /* a wheel that hangs free and is spun up or braked turns the body the other way */
        w[i] = wn;
      }
      u += du * h; v += dv * h; r += dr * h;
      s.dAxF += (ax - s.dAxF) * Math.min(1, h / D.suspTau); s.dAyF += (ay - s.dAyF) * Math.min(1, h / D.suspTau); axN = ax; ayN = ay; s.dRpm = eR; s.dAxN = clamp(s.dAxN + (ax - s.dAxN) * Math.min(1, h / 0.02), -40, 40); s.dAyN = clamp(s.dAyN + (ay - s.dAyN) * Math.min(1, h / 0.02), -40, 40);
    }
    if (Kt) for (i = 0; i < 4; i++) zw[i] += gy0;
    s.dU = u; s.dV = v; s.dR = r; s.dAxNow = axN; s.dAyNow = ayN; s.dDelta = delta; s.dBeta = DM.atan2(v, Math.max(Math.abs(u), 3)); s.dSlipR = (s.dSa[2] + s.dSa[3]) / 2; s.dThr = thr; s.dHb = hb; s.dBrk = brk; s.dMzS = mzs / n;       // (steering torque, Nm at the front wheels: what a steering wheel will one day push back with)
  }
  /** once a tick: what takes time in the engine and driveline: turbo, and the pressure on the plates of the differentials */
  function vehLag(s, D, thr, brk, hb, dt) {
    if (s.dBst === undefined) s.dBst = 0.6; var rp = s.dRpm || 1200, A = D.awd;
    if (D.turbo) { var T = D.turbo, bt = thr > 0.05 ? thr * smoothstep(T.r0, T.r1, rp) : T.off; if (T.hold) { if (thr > 0.05) s.dAls = 0; else { s.dAls = (s.dAls || 0) + dt; bt = s.dAls < T.hold && (rp > T.holdRpm || s.dAls > dt * 1.5 && s.dAlsOn) ? T.off : 0.2; s.dAlsOn = bt === T.off; } }       /* hold: fuel burned in the manifold keeps the turbo turning this many seconds after the driver lifts */
      var bs = 1 - DM.exp(-dt / (bt > s.dBst ? T.up : T.down)); s.dBst += (Math.max(T.min, bt) - s.dBst) * bs; }
    if (!A) return;
    // the plates of each differential are squeezed by the gas, the brake or the speed of the car, whichever asks for most. Gas and brake together use the center's own setting for left-foot braking; the lever lets the center go
    var v = Math.abs(s.dU || 0), gas = s.dRev ? brk : thr, br = s.dRev ? 0 : brk, k = 1 - DM.exp(-dt / A.lag), c = hb > A.lever ? 0 : gas > 0.05 && br > 0.05 ? A.center.both : lockOf(A.center, gas, br, v);
    s.dLc += (c * A.center.max - s.dLc) * k; s.dLf += (lockOf(A.front, gas, br, v) * A.front.max - s.dLf) * k; s.dLr += (lockOf(A.rear, gas, br, v) * A.rear.max - s.dLr) * k;
  }
  function map3(m, x) { return x < 0.5 ? m[0] + (m[1] - m[0]) * x * 2 : m[1] + (m[2] - m[1]) * (Math.min(x, 1) * 2 - 1); }
  /** share of its full torque a differential is locked to: gas, brake: at none, half and full pedal; speed: at 0, 25 and 50 m/s */
  function lockOf(P, gas, brk, v) { return Math.max(map3(P.gas, gas), map3(P.brake, brk), map3(P.speed, v / 50)); }
  /** a damper with two slopes each way: steep up to the knee (m/s), where its valves open, flatter beyond. P: { bl, bh, rl, rh } closing and opening, slow and fast (Ns/m) */
  function damper(P, knee, v) { var a = v < 0 ? -v : v, lo = v > 0 ? P.bl : P.rl, hi = v > 0 ? P.bh : P.rh, f = a < knee ? lo * a : lo * knee + hi * (a - knee); return v > 0 ? f : -f; }
  /** the two ends of the travel. last (m) before full bump a rubber that hardens with the square of how far it is pressed, k at full bump (N), with damping of its own; past that the metal stop. In the last out (m) of droop the opening damper gets up to grow times stiffer */
  function travelEnds(E, D, d, v, front) { var f = 0, p = d - (D.bump - E.last), q = -D.droop + E.out - d; if (p > 0) { var x = p / E.last; f = E.k * x * x * (v < 0 ? 1 - E.loss : 1) + (v > 0 ? E.c * Math.min(v, 8) * Math.min(1, x) : 0); } if (E.deep && d > E.deep.from) f += (v > 0 ? E.deep.c * Math.min(v, 8) : E.deep.back * v) * Math.min(1, (d - E.deep.from) / E.deep.zone);       /* deep: a bypass damper works harder the deeper it is pressed, closing (c) and opening (back) */ if (q > 0 && v < 0) f += (E.grow - 1) * Math.min(1, q / E.out) * damper(front ? D.damp.f : D.damp.r, D.damp.knee, v); return f; }
  /** a differential with ramps: drive torque spreads its rings and squeezes the plates. P: { pre: always on (Nm), pwr, cst: share of the torque under power and when the engine holds back } */
  function ramps(P, T) { return P.pre + (T > 0 ? P.pwr * T : -P.cst * T); }
  /** torque through a set of plates: against the difference in speed, never more than they are squeezed to, never more than brings both sides together */
  function plates(d, most, I, h) { return (d > 0 ? 1 : d < 0 ? -1 : 0) * Math.min(most, 0.9 * Math.abs(d) * I / (2 * h)); }
  /* (V1.1 STAGE 2) the whole driveline in one go. w: wheel speeds; Tax: engine torque at the shaft (Nm, after the gears); Je: what turns with the shaft (kg m2, as felt at the wheels); hook: most the coupling to the rear axle can carry (Nm), 1e9 when it is locked; bf, br: brake torque a wheel.
     Unknown are the torques through the two differentials, across their plates and at the brakes. They are found by going round them until they agree. A plate or a brake can only hold back, never more than it is squeezed to, and stops pulling once both sides turn alike */
  var V11D = false, V11L = false, D2 = { front: { pre: 60, pwr: 0.298, cst: 0.17 }, rear: { pre: 80, pwr: 0.337, cst: 0.263 }, shaft: 0.6, tail: [[8500, 542], [9000, 478]] };
  function tail(r) { var T = D2.tail; return r < T[0][0] ? 600 + (T[0][1] - 600) * (r - 8000) / (T[0][0] - 8000) : r < T[1][0] ? T[0][1] + (T[1][1] - T[0][1]) * (r - T[0][0]) / (T[1][0] - T[0][0]) : T[1][1]; }
  /* (V1.1 GEARBOX) a six-speed dog box with a drum, worked by a paddle or by a driver who thinks ahead. Times in s, revs in rpm. out: dogs out and drum turned, up and down; most: a blip gives up after this; dwell: the drum's ratchet back before the next pull; sync: most the plates pass while they even out the revs (Nm at the crank: more is a harder kick that spins the wheels on loose ground); stop: no lower gear goes in above these revs. lever: revs the driver keeps with his right foot while the handbrake is up and the clutch is down, so the wheels take hold the moment it comes up; join: s until the rear axle pulls as hard as the front */
  var V11G = false, BX = { up: 0.033, dn: 0.042, most: 0.10, dwell: 0.033, near: 300, sync: 300, stop: 8700, lever: 6500, join: 0.10 };
  function boxAuto(s, D, g, eng, now, low, thr, brk, hb) {       /* the gear a driver in a hurry wants. now: revs the wheels ask for in this gear, low: in the next lower one at the moment it will go in */
    var top = D.gears.length, b = Math.max(brk, hb > 0.1 ? 0.8 : 0), c;
    if (g < top && b < 0.05 && thr > 0.1 && eng > (V11E ? VE.up : D.shiftUp) && now * D.gears[g] / D.gears[g - 1] > D.shiftDown * (s.gSpin > 0 ? 1 : 0.8)) return g + 1;
    if (g < top && now > 8950) return g + 1;
    if (g < 2) return g;
    /* the ceiling: braking hard he takes the lower gear as soon as the engine can stand it, rolling he waits, on the gas he wants the pull. First is for hairpins only: on the brake down to about 35 mph, on the lever alone about 22, or it just spins the wheels on the way out */
    if (b > 0.05) c = g === 2 ? (brk > 0.05 ? 5200 + 1100 * brk : 3900) : V11E ? VE.brake + VE.brk * b : 6600 + 1700 * b; else if (thr > 0.3) c = s.gLev > 0 ? 0 : g === 2 ? 3300 : V11E ? VE.gas : 7000; else c = g === 2 ? 3600 : V11E ? VE.roll : 5600;
    return low < c ? g - 1 : g; }
  function gearbox(s, D, u, thr, brk, hb, dt, open) {       /* open: the clutch is held down */
    var w = s.dw, K = D.final * 9.549297, g = s.dGear, road = (V11S ? Math.sqrt(u * u + (s.dV || 0) * (s.dV || 0)) : Math.abs(u)) / D.wheelR, av = hb > 0.1 ? 0 : Math.abs(w[0] + w[1] + w[2] + w[3]) / 4, wh = Math.max(road, av), z;
    s.gSpin = av > road * 1.15 ? 1 : 0; s.gHold = Math.max(0, (s.gHold || 0) - dt); s.gLev = hb > 0.1 ? 0.6 : Math.max(0, (s.gLev || 0) - dt);       /* just off the lever and on the gas: pull in the gear you have, no change of gear now */ if (!(s.dEr > 0)) s.gSy = false;
    if (s.gPh > 0) {
      s.gT += dt; s.gTgt = Math.max(av, road * 0.8) * D.gears[s.gTo - 1] * K; if (s.gOv === true && s.gPh === 2 && s.gTgt > D.rpmLimit) s.gTgt = D.rpmLimit;       /* (DOWN22) the engine brings itself no further than its limiter */       /* what the wheels are doing now, not the road: braked wheels turn a little slower */
      if (s.gPh === 1 ? s.gT >= BX.up - 1e-6 : s.gT >= BX.dn - 1e-6 && (s.dEr >= s.gTgt - BX.near || s.gT >= BX.most)) {
        if (s.gPh === 2 && s.dn22 !== true && wh * D.gears[s.gTo - 1] * K > BX.stop + 200) s.gTo = g;       /* the car has sped up meanwhile: the dogs stay out of the lower gear and go back */
        s.dGear = s.gTo; s.gPh = 0; s.gHold = BX.dwell; s.gSy = !open; s.dClP = open ? 0 : 1; z = s.gEv[s.gEv.length - 1]; z.done = s.gT; z.rpm = s.dEr || s.dRpm; z.tgt = s.gTgt; z.to = s.dGear; s.gN = (s.gN || 0) + 1; }
    } else if (s.gHold <= 0 && !s.gSy && !s.dNeut) {
      var man = s.dRigOn === true && s.dGearSel > 0 && s.dGearSel < 7, now = wh * D.gears[g - 1] * K, low = g > 1 ? Math.max(0, wh + Math.min(0, s.dAxF || 0) * 0.07 / D.wheelR) * D.gears[g - 2] * K : 0, eng = open || s.dEr > 0 ? now : Math.max(now, s.dRpm || 0);
      var want = s.gWant = man ? Math.min(s.dGearSel, D.gears.length) : boxAuto(s, D, g, eng, now, low, thr, brk, hb), to = want > g ? g + 1 : want < g && (low < BX.stop || (man && s.dn22 === true)) ? g - 1 : g;
      if (to < g) s.gOv = low >= BX.stop;       /* (DOWN22) a downshift the driver asks for always goes in */
      if (to !== g) { s.gPh = to > g ? 1 : 2; s.gFrom = g; s.gTo = to; s.gT = 0; s.gTgt = wh * D.gears[to - 1] * K; if (!s.gEv) s.gEv = []; if (s.gEv.length > 15) s.gEv.shift(); s.gEv.push({ n: s.gSt = (s.gSt || 0) + 1, up: to > g, from: g, to: to, r0: s.dRpm || 0, r1: s.gTgt, gas: thr, tick: s.tick || 0, done: 0 }); }
    }
    return D.gears[s.dGear - 1] * D.final; }
  /* (V1.1 STAGE 3) */ var V11C = false, CH3 = { tireKz: 200000, tireCz: 500 }, CHM = null, CHD = null, CHJ = false; /* (R7, 1 Jan 2027) big jumps: 30% more damping, 25 cm of upward travel (was 19), and an end stop that starts sooner and throws nothing back */ var CH7 = { tireKz: 200000, tireCz: 500, bump: 0.25, cF: 5070, cR: 4680, stop: { c: 3500, loss: 0.97, from: 0.04, zone: 0.16 } }; function chassis(D, j) { if (CHM !== D || CHJ !== j) { CHM = D; CHJ = j; CHD = Object.assign({}, D, j ? CH7 : CH3); } return CHD; }
  function driveline(s, D, Tax, Je, hook, F, bf, br, h) {
    var w = s.dw, Iw = D.wheelI, R = D.wheelR, a = w[0] - h * F[0] * R / Iw, b = w[1] - h * F[1] * R / Iw, c = w[2] - h * F[2] * R / Iw, d = w[3] - h * F[3] * R / Iw, sh = (hook < 1e9 ? (w[0] + w[1]) / 2 : (w[0] + w[1] + w[2] + w[3]) / 4) + h * Tax / Je;
    var K = 1 / (2 * Iw) + 1 / Je, C = 1 / Je, det = K * K - C * C, TF = 0, TR = 0, PF = 0, PR = 0, B = [0, 0, 0, 0], q = h / Iw, n, e1, e2, x, y, m, bl = [bf, bf, br, br], W = [a, b, c, d], j, z;
    for (n = 0; n < 24; n++) {
      e1 = (sh - (W[0] + W[1]) / 2) / h; e2 = (sh - (W[2] + W[3]) / 2) / h;       /* the shaft and both differentials turn together */
      if (hook >= 1e9) { x = (K * e1 - C * e2) / det; y = (K * e2 - C * e1) / det; } else { x = e1 / K; y = 0; }
      TF += x; W[0] += x / 2 * q; W[1] += x / 2 * q; sh -= x * h / Je;
      if (hook < 1e9) { e2 = (sh - (W[2] + W[3]) / 2) / h; y = clamp(TR + e2 / K, -hook, hook) - TR; }
      TR += y; W[2] += y / 2 * q; W[3] += y / 2 * q; sh -= y * h / Je;
      m = ramps(D2.front, TF) / 2; x = clamp(PF + (W[1] - W[0]) / (2 * q), -m, m) - PF; PF += x; W[0] += x * q; W[1] -= x * q;
      m = ramps(D2.rear, TR) / 2; x = clamp(PR + (W[3] - W[2]) / (2 * q), -m, m) - PR; PR += x; W[2] += x * q; W[3] -= x * q;
      for (j = 0; j < 4; j++) if (bl[j] > 0) { z = clamp(B[j] - W[j] / q, -bl[j], bl[j]) - B[j]; B[j] += z; W[j] += z * q; }
    }
    if (s.tele) { s.dTd = [TF / 2 + PF, TF / 2 - PF, TR / 2 + PR, TR / 2 - PR]; s.dTb = [-B[0], -B[1], -B[2], -B[3]]; s.dAx = [TF, TR]; s.dTax = Tax; s.dCap = [ramps(D2.front, TF), ramps(D2.rear, TR)]; s.dMv = [2 * PF, 2 * PR]; }
    return W;
  }
  /** driver and car together, for the game and for the bench tests */
  function vehDrive(s, u, v, r, steer, thr, brk, hb, gsurf, extraDrag, slU, slV, dt, free) {
    if (!s.dw) driftInit(s, u);
    V11Z = !!(s.track && s.track.r5 === true); if (V11Z) { if (!(s.raceTick > 2)) s.zGo = s.track.r6 === true && thr < 0.3 ? 0 : 1; else if (s.zGo > 0 && (s.zGo < 1 || Math.abs(u) > 26.8 || (thr < 0.3 && s.raceTick > 60))) s.zGo = Math.max(0, s.zGo - dt / 0.7); if (s.zGo === 1 && s.raceTick < 240) s.dBst = 1; } else s.zGo = 0;
    V11T = !!(s.track && s.track.r5 === true); V11D = false; V11G = !!(s.track && s.track.r5 === true); V11K = false; V11Q = !!(s.track && s.track.r5 === true); V11P = !!(s.track && s.track.r5 === true); V11E = false; V11C = !!(s.track && s.track.r5 === true); V11S = 0; if (!V11S) s.hC = s.hH = 0; if (!V11G) { s.gPh = 0; s.gSy = false; } V11L = false; if (s.tele && !s.dWx) { s.dWx = [0, 0, 0, 0]; s.dWy = [0, 0, 0, 0]; s.dTd = [0, 0, 0, 0]; s.dTb = [0, 0, 0, 0]; }       /* tele: only writes down what was worked out anyway */
    vehDriver(s, s.dCfg, u, steer, thr, brk, hb, dt, free); vehStep(s, s.dCfg, u, v, r, s.dThr, s.dBrk, s.dHb, gsurf, extraDrag, slU, slV, dt);
  }
  /* ============ SPECIFICATIONS: numbers about physical cars and nothing else ============ */
  /** tires */
  var TIRES = {
    gravel: { width: 0.205, radius: 0.33, mu: 1.12, F0: 3400, n: 0.16, kP: 0.12, aP: 0.13, bite: 1, lagX: 0.20, lagY: 0.38, trail: 0.030, roll: 0.020 },       /* tall, medium rubber, open tread */
    gravelSoft: { width: 0.205, radius: 0.33, mu: 1.28, F0: 3400, n: 0.16, kP: 0.13, aP: 0.14, bite: 1, lagX: 0.20, lagY: 0.40, trail: 0.030, roll: 0.022 },       /* soft rubber for cold and wet stages */
    gravelHard: { width: 0.205, radius: 0.33, mu: 1.04, F0: 3600, n: 0.15, kP: 0.12, aP: 0.13, bite: 1, lagX: 0.19, lagY: 0.36, trail: 0.030, roll: 0.018 },       /* hard rubber for hot, rough stages */
    snowStud: { width: 0.145, radius: 0.33, mu: 1.00, F0: 3400, n: 0.10, kP: 0.12, aP: 0.13, bite: 1, stud: 1, lagX: 0.18, lagY: 0.34, trail: 0.024, roll: 0.018 },       /* narrow, to cut down through the snow, with about 380 steel studs */
    slickF: { width: 0.325, radius: 0.33, mu: 1.80, F0: 3493, n: 0.22, kP: 0.11, aP: 0.15, bite: 0, lagX: 0.12, lagY: 0.35, trail: 0.028, roll: 0.020, heat: { t0: 85, tA: 25, tOpt: 90, tW: 30, kT: 0.12, lo: 0.8, C: 8000, kh: 0.35, kc: 11, vC: 40, cam: -3.4, gOpt: -3, gain: 0.75, kG: 0.004 } },
    slickR: { width: 0.325, radius: 0.33, mu: 1.80, F0: 3900, n: 0.22, kP: 0.11, aP: 0.12, bite: 0, lagX: 0.12, lagY: 0.35, trail: 0.028, roll: 0.020, heat: { t0: 85, tA: 25, tOpt: 90, tW: 30, kT: 0.12, lo: 0.8, C: 8000, kh: 0.35, kc: 11, vC: 40, cam: -2.6, gOpt: -3, gain: 0.65, kG: 0.004 } },       /* same rubber, a bigger rear tire: it is rated for more load */
    semi: { width: 0.265, radius: 0.33, mu: 1.48, F0: 3500, n: 0.20, kP: 0.12, aP: 0.15, bite: 0.15, lagX: 0.15, lagY: 0.45, trail: 0.030, roll: 0.018 },
    road: { width: 0.225, radius: 0.33, mu: 1.02, F0: 4200, n: 0.14, kP: 0.12, aP: 0.13, bite: 0.35, lagX: 0.18, lagY: 0.50, trail: 0.035, roll: 0.012 }
  };
  var SPEC_RALLY = {
    /* body */ mass: 1300, a1: 1.20, a2: 1.40, track: 1.62, cgH: 0.50, izK: 2.00, iPitch: 27720 / 13, iRoll: 6336 / 13, unsprung: 42, steerLock: 0.66, steer: { caster: 0.025 },
    tireF: TIRES.gravel, tireR: TIRES.gravel, wheelR: TIRES.gravel.radius, wheelI: 1.7, toe: 0.22,
    /* engine, 420 hp (28 Dec 2026, Jon 16:51; 480 before, pwr 0.7064; 600 in stages 5.7 and 5.8, pwr 0.883), and six gears */ pwr: 0.6181, torque: [[1000, 620], [2000, 770], [4000, 790], [5500, 760], [7000, 690], [8000, 600]], turbo: { r0: 1500, r1: 3400, up: 0.10, down: 0.55, off: 0.80, min: 0.60 }, rpmIdle: 1500, rpmLimit: 9000, engineI: 0.13, engineBrake: 120, gears: [2.75, 2.15, 1.73, 1.43, 1.21, 1.04], final: 5.0, reverse: 3.2, eff: 0.90, shiftUp: 8200, shiftDown: 3900, shiftTime: 0.06, clutch: { lever: true, max: 1100, bite: 0.04 },
    /* three differentials, 48:52 to the axles. The center one is only lightly held: locked hard it drags the rear wheels along when the front ones lock or spin, and the tail lets go. max: Nm between the two sides, at the wheels */ awd: { f: 0.52, lag: 0.05, lever: 0.08,
      center: { max: 500, gas: [0.05, 0.30, 0.50], brake: [0.07, 0.14, 0.21], speed: [0.07, 0.13, 0.20], both: 0.06 },
      front: { max: 1000, gas: [0.08, 0.30, 0.50], brake: [0.08, 0.25, 0.40], speed: [0.08, 0.10, 0.12] },
      rear: { max: 1200, gas: [0.12, 0.32, 0.50], brake: [0.12, 0.18, 0.25], speed: [0.12, 0.16, 0.22] } },
    /* 300 mm gravel discs, a rear pressure limiter, no anti-lock. A full pedal asks for about what the tires can hold: held to the floor the front wheels are just short of locking. Balance: smaller front pistons, bigger rear ones, and a limiter that lets the rear axle do its share (stage 5.4; in 5.3 it held the rear back, so the light rear wheels stayed planted and the car would not rotate on the brakes). The handbrake's own pressure is lowered by as much as its pistons grew: it pulls as before */ brakes: { p: 4.8e6, front: { mu: 0.42, A: 0.001843, r: 0.125 }, rear: { mu: 0.42, A: 0.001404, r: 0.125 }, limiter: { knee: 3.0e6, slope: 0.50 }, lever: 1.1e7 * 0.00130 / 0.001404 },
    /* suspension */ kF: 30000, kR: 29000, cF: 3900, cR: 3600, arbF: 8000, arbR: 8000, bump: 0.19, droop: 0.13, bumpK: 5, stop: { c: 3500, loss: 0.7, from: 0.04, zone: 0.12 }, ride: 0.12, susp: { rcF: 0.05, rcR: 0.08, ad: 0.031, as: 0.05, bump: 0.85, reb: 1.25 }, suspTau: 0.11,
    /* aero */ downCl: 1.3, downFront: 0.42 };
  /** what a team fits for a stage: its road, the tires, and the brake pressure those tires can use. The car is otherwise the same */
  var RALLY_KIT = {
    gravel: { road: 'gravel', tire: 'gravel', brake: 6.7e6 }, wet: { road: 'wet', tire: 'gravelSoft', brake: 6.4e6 }, snow: { road: 'snow', tire: 'snowStud', brake: 6.4e6 }, dry: { road: 'dry', tire: 'gravelHard', brake: 6.7e6 }, sandy: { road: 'sandy', tire: 'gravel', brake: 6.4e6 } };
  /** two ways a team can set the car up. slide: a tall soft carcass that lets go little by little, more roll stiffness at the rear, so the car can be held at an angle on the gas. The engine sits over the front wheels (56% of the weight), which presses them down so they pull it out of a bend; the front differential holds tighter on the gas, stays free on a dab of the brake so the two front wheels can turn at their own speeds and the nose answers (stage 5.5), and holds as before on a full stop; stage 5.8: a tread that keys deeper into loose ground, a little less of the drive to the front wheels so they can steer, brakes to match the grip, and softer, longer springs; and a bigger rear wing steadies the tail, more the faster it goes. grip: the setup up to stage 4.1, on the tread that bites hardest */
  var SETUP = {
    slide: { tire: function (T) { return Object.assign({}, T, { edge: 0.4, aP: T.aP * 1.15, kP: T.kP * 1.15, bite: 1.7 }); }, car: { a1: 1.15, a2: 1.45, izK: 1.75, arbF: 3500, arbR: 7500, downCl: 1.6, downFront: 0.34 }, f: 0.48, front: { max: 1400, gas: [0.08, 0.36, 0.60], brake: [0.08, 0.10, 0.40] }, brake: 1.056 },
    /* the reference guide's car, number for number where it gives one, the middle where it gives a range (28 Dec 2026). A Rally1 car: 1,410 kg with crew, 52% on the front, 270 mm of travel, 285 kW through an air restrictor, five gears, one solid shaft between the axles, plate differentials with ramps, and a lever that unhooks the rear axle */
    guide: { ground: true, tire: function (T) { return Object.assign({}, T, { mu: 1.2 * T.mu / 1.12, F0: 3450, n: 0.095, kP: 0.108, aP: 0.148, edge: 1, bite: 1, roll: 0.015 }); }, f: 0.5, brake: 0.84, front: {},
      ramp: { front: { pre: 80, pwr: 0.38, cst: 0.14 }, rear: { pre: 100, pwr: 0.45, cst: 0.16 } },
      car: { mass: 1410, a1: 1.262, a2: 1.368, track: 1.67, iPitch: 27720 / 13 * 1.085, iRoll: 6336 / 13 * 1.085, izK: 1.75, downCl: 1.6, downFront: 0.34, lever: 'rear',
        kF: 40000, kR: 37000, arbF: 11500, arbR: 10000, bump: 0.155, droop: 0.115, damp: { knee: 0.20, f: { bl: 3250, bh: 1530, rl: 5550, rh: 2870 }, r: { bl: 3000, bh: 1415, rl: 5130, rh: 2650 } }, ends: { last: 0.030, k: 14000, c: 2500, loss: 0.5, out: 0.018, grow: 2.5 },
        pwr: 1, torque: [[1500, 230], [2500, 380], [3500, 465], [5500, 465], [6000, 453], [6500, 419], [7000, 372], [7500, 325]], turbo: { r0: 1500, r1: 3400, up: 0.10, down: 0.45, off: 0.90, min: 0.20, hold: 2, holdRpm: 3500 }, rpmLimit: 7200, launch: 4000, engineBrake: 90, gears: [2.60, 1.95, 1.55, 1.25, 1.02], final: 4.25, shiftUp: 6600, shiftDown: 4600, shiftTime: 0.05 } },
    grip: { tire: function (T) { return T.stud ? T : Object.assign({}, T, { bite: 1.65 }); }, car: {}, f: 0.52, brake: 1 } };
  /** STAGE 5.9 EXPERIMENTS: one change each to the stage 5.8 car, nothing else about it. s: two-speed dampers, progressive ends of the travel, tires with a spring of their own. t: the progressive gravel tire (its grounds are in tire.js). h: the lever unhooks the rear shaft; the engine keeps pulling the front wheels through a held center. c: center locked solid. a: anti-lag that lasts 2 seconds and needs revs */
  var TRY = {
    s: { damp: { knee: 0.20, f: { bl: 2900, bh: 1650, rl: 4900, rh: 2950 }, r: { bl: 2600, bh: 1450, rl: 4400, rh: 2600 } }, ends: { last: 0.035, k: 14000, c: 3500, loss: 0.85, out: 0.020, grow: 2.5, deep: { from: 0.04, zone: 0.12, c: 3500, back: 3500 } }, tireKz: 200000, tireCz: 700 },
    h: { lever: 'rear', hook: { t: 0.25, max: 2600 } },
    a: { turbo: { r0: 1500, r1: 3400, up: 0.10, down: 0.55, off: 0.80, min: 0.30, hold: 2, holdRpm: 3500 } } };
  function tryCar(D, x) { x = x || ''; ['s', 'h', 'a'].forEach(function (k) { if (x.indexOf(k) >= 0) Object.assign(D, TRY[k]); }); if (x.indexOf('c') >= 0) D.awd = Object.assign({}, D.awd, { center: { max: 1e5, gas: [1, 1, 1], brake: [1, 1, 1], speed: [1, 1, 1], both: 1 }, f: 0.5 }); return D; }
  function rallyCar(kit, ride, setup, x) { return tryCar(rallyCar0(kit, ride, setup), setup === 'guide' ? '' : x); }
  function rallyCar0(kit, ride, setup) { var U = SETUP[setup] || SETUP.slide, T = U.tire(TIRES[kit.tire]); return Object.assign({}, SPEC_RALLY, U.car, { ride: ride === undefined ? SPEC_RALLY.ride : ride, tireF: T, tireR: T, wheelR: T.radius, awd: Object.assign({}, SPEC_RALLY.awd, U.ramp ? { f: U.f, ramp: U.ramp, rigid: true, center: { max: 1e5, gas: [1, 1, 1], brake: [1, 1, 1], speed: [1, 1, 1], both: 1 } } : { f: U.f, front: Object.assign({}, SPEC_RALLY.awd.front, U.front) }), brakes: Object.assign({}, SPEC_RALLY.brakes, { p: kit.brake * U.brake }) }); }
  var SPEC_GT3 = {
    mass: 1320, a1: 1.34, a2: 1.57, track: 1.62, cgH: 0.5, izK: 3.6, iPitch: 27720 / 13, iRoll: 6336 / 13, unsprung: 42, steerLock: 1.05, steer: { caster: 0.020 },
    tireF: TIRES.slickF, tireR: TIRES.slickR, wheelR: TIRES.slickF.radius, wheelI: 1.7,
    torque: [[1500, 300], [2500, 345], [3500, 395], [5000, 445], [6500, 468], [7500, 478], [8400, 473], [9000, 440]], rpmIdle: 1500, rpmLimit: 9000, engineI: 0.2, engineBrake: 95, gears: [3.15, 2.3, 1.78, 1.42, 1.16, 0.98], final: 3.9, reverse: 3.2, eff: 0.9, shiftUp: 8600, shiftDown: 5400, shiftTime: 0.07, clutch: { lever: true, max: 900, bite: 0.10 },
    lsd: { pre: 120, pwr: 0.36, cst: 0.45, max: 2600 }, tcs: { slip: 0.09, lat: 0.62, gain: 60, down: 14, up: 5, min: 0.05 },
    brakes: { p: 8.3e6, front: { mu: 0.45, A: 0.0038, r: 0.165 }, rear: { mu: 0.45, A: 0.0026, r: 0.155 }, limiter: { knee: 4e6, slope: 0.4 }, lever: 5e6 }, abs: { slip: 0.10, gain: 80, down: 25, up: 12, min: 0.05 },
    kF: 152307.6923076923, kR: 107630.76923076922, cF: 9544.615384615385, cR: 7412.3076923076915, arbF: 14000, arbR: 13000, bump: 0.055, droop: 0.07, bumpK: 6, susp: { rcF: 0.055, rcR: 0.09, ad: 0.155, as: 0.2, bump: 0.75, reb: 1.25 }, suspTau: 0.11,
    downCl: 2.6, downFront: 0.42, aero: { kF: 5, kR: 3, lo: 0.75, hi: 1.25, vRef: 55, dragK: 0.25, tau: 0.06 } };
  var SPEC_DRIFT = Object.assign({}, SPEC_GT3, { mass: 1300, tireF: TIRES.semi, tireR: TIRES.semi, wheelR: TIRES.semi.radius, torque: [[1000, 420], [2500, 600], [4000, 730], [5500, 760], [7000, 700], [8000, 610]], pwr: 1.1, rpmIdle: 1200, rpmLimit: 7900, gears: [2.9, 1.95, 1.42, 1.1, 0.88], shiftUp: 7000, shiftDown: 3700, shiftTime: 0.10, lsd: { pre: 300, pwr: 0.85, cst: 0.35, max: 4500, tau: 0.1, tauUp: 0.03 }, tcs: undefined, abs: undefined, kF: 150000, kR: 106000, cF: 9400, cR: 7300, arbF: 9000, arbR: 2000, aero: undefined, brakes: { p: 7e6, front: { mu: 0.42, A: 0.0032, r: 0.150 }, rear: { mu: 0.42, A: 0.0020, r: 0.140 }, limiter: { knee: 3.5e6, slope: 0.5 }, lever: 1.2e7 } });
  /** an everyday 300 hp rear-drive car */
  var SPEC_ROAD = Object.assign({}, SPEC_DRIFT, { mass: 1500, cgH: 0.52, izK: 2.0, tireF: TIRES.road, tireR: TIRES.road, wheelR: TIRES.road.radius, torque: [[1000, 250], [2000, 380], [4500, 400], [6000, 360], [6800, 300]], pwr: 1, rpmIdle: 800, rpmLimit: 6800, gears: [4.4, 2.6, 1.7, 1.25, 1.0, 0.83], final: 3.2, shiftUp: 6400, shiftDown: 2400, shiftTime: 0.15, lsd: { pre: 40, pwr: 0.1, cst: 0.05, max: 500 }, tcs: { slip: 0.10, lat: 0.4, gain: 40, down: 8, up: 2.5, min: 0.05 }, abs: { slip: 0.12, gain: 70, down: 16, up: 8, min: 0.05 }, kF: 32000, kR: 30000, cF: 3000, cR: 2800, arbF: 12000, arbR: 5000, bump: 0.08, droop: 0.09, susp: { rcF: 0.04, rcR: 0.09, ad: 0.2, as: 0.2, bump: 0.8, reb: 1.2 }, downCl: 0, brakes: { p: 8e6, front: { mu: 0.40, A: 0.0025, r: 0.130 }, rear: { mu: 0.40, A: 0.0013, r: 0.120 }, limiter: { knee: 4e6, slope: 0.5 }, lever: 8e6 } });
  /* (RALLY 1, STAFF PREVIEW ONLY) a gravel stage and one shared rally setup. Everything here is behind t.rally === true, which no race day ever sets: Arcade, Realistic and Drift never reach it. */
  /** THE CAR AND THE ROAD (stage 5.2). The car has one height and one vertical speed, y and vy, and only the vehicle engine moves them. Before its tick the engine is told where the road is under each wheel, measured from the same height; after it, y and vy are read back. There is no grounded state to switch: grounded only reports whether any wheel carries load. */
  function gv2(x, z, k) { var i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); return (rlH(i, j * 7919 + k) * (1 - f) + rlH(i + 1, j * 7919 + k) * f) * (1 - g) + (rlH(i, (j + 1) * 7919 + k) * (1 - f) + rlH(i + 1, (j + 1) * 7919 + k) * f) * g - 0.5; }
  function gravel(x, z) { return 0.036 * gv2(x / 1.25, z / 1.25, 71) + 0.021 * gv2(x / 0.62, z / 0.62, 73) + 0.011 * gv2(x / 0.31, z / 0.31, 79); }
  function vehRoad(s, D, gz, kb, dt) {
    var i, W = s.sGw, sG = s.sG, V = s.sGv || (s.sGv = [0, 0, 0, 0]), New = !W || s.vRec !== s.recoveries, g;
    if (!W) W = s.sGw = [0, 0, 0, 0]; for (i = 0; i < 4; i++) { sG[i] = gz[i] + kb[i]; g = sG[i] + s.gy; V[i] = New ? 0 : g - W[i]; W[i] = g; }
    s.sZ = s.y - s.gy; s.sZv = s.vy; s.dTrail = s.track.rlTrail === true;
    if (New && !s.vKeep) { s.sTh = -((sG[0] + sG[1]) - (sG[2] + sG[3])) / 2 / (D.a1 + D.a2); s.sPh = ((sG[0] + sG[2]) - (sG[1] + sG[3])) / 2 / D.track; s.sThv = s.sPhv = 0; }       // set down on the road (start, or put back by the driver): level with it
    if (New) s.sInit = 0; s.vKeep = false; s.vRec = s.recoveries;
  }
  /** after the tick: how fast the road came up to the car, if this is the end of a flight */
  function vehLand(s, ev, dt) {
    var C = s.sC, on = C[0] + C[1] + C[2] + C[3], i, g = 0; if (!on) { s.grounded = false; s.airTicks++; s.vFall = s.vy; return; }
    if (!s.grounded && s.airTicks > 12) { for (i = 0; i < 4; i++) if (C[i]) g += s.sGv[i] / dt / on; ev.land = Math.max(0, g - (s.vFall || 0)); } s.grounded = true; s.airTicks = 0;
  }
  /** share of the car's weight its wheels carry: only a wheel that stands on a slope is pushed down it */
  function vehShare(s, D) { var F = s.dFz; if (!F || !s.sGw) return 1; return (F[0] + F[1] + F[2] + F[3]) / (D.mass * 9.81 + 0.6 * D.downCl * (s.u * s.u + s.v * s.v)); }
  /** past what four springs can describe: tipped far over, or down on its floor with a side of it hanging over a drop */
  function vehGone(s) { var C = s.sC, d = s.sDp; return Math.abs(s.sTh) > 0.45 || Math.abs(s.sPh) > 0.4 || (C[0] + C[1] + C[2] + C[3] < 3 && Math.max(d[0], d[1], d[2], d[3]) > 0.22); }
  /** back from a tumble: the same height, speed, attitude and turning it had */
  function vehFromBody(s, B) { var R = B.R, J = B.J, L = B.L, wx = J[0] * L[0] + J[1] * L[1] + J[2] * L[2], wy = J[1] * L[0] + J[3] * L[1] + J[4] * L[2], wz = J[2] * L[0] + J[4] * L[1] + J[5] * L[2];
    s.sTh = -R[7] / Math.sqrt(R[6] * R[6] + R[8] * R[8]); s.sPh = R[1] / Math.sqrt(R[0] * R[0] + R[2] * R[2]); s.sThv = wx * R[0] + wy * R[1] + wz * R[2]; s.sPhv = wx * R[6] + wy * R[7] + wz * R[8]; s.sGw = null; s.vKeep = true; s.l4Off = 0; }
  /** the car waits at the start already standing on its springs, on the road as it is under each wheel. (Up to stage 5 the springs were worked out from the first tick after GO, and the body rose 4 to 10 cm as the car set off.) */
  function rallySeat(s) { var t = s.track, k, q = t._seat; if (!q) { var g = new Sim(t); g._sit = true; g.phase = 'racing'; g.tick = g.cdTicks + 1; g.raceTick = 1; var x = g.x, z = g.z, w = g.yaw; for (k = 0; k < 360; k++) { g.step(0); g.x = x; g.z = z; g.yaw = w; g.u = g.v = g.r = 0; } q = t._seat = { y: g.y, sGw: g.sGw, sZ: g.sZ, sTh: g.sTh, sPh: g.sPh, sD: g.sD, sDp: g.sDp, sG: g.sG, sPl: g.sPl }; }
    s.dCfg = t.vehicle; if (!s.sGo) s.sGo = [{}, {}, {}, {}]; driftInit(s, 0); for (k in q) s[k] = Array.isArray(q[k]) ? q[k].slice() : q[k]; s.sInit = 1; s.vRec = s.recoveries; s.sGv = [0, 0, 0, 0]; }
  function rlH(i, k) { var h = Math.imul(i | 0, 374761393) + Math.imul(k | 0, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  function rlN(x, k) { var i = Math.floor(x), f = x - i; f = f * f * (3 - 2 * f); return rlH(i, k) * (1 - f) + rlH(i + 1, k) * f; }
  function rlG(x) { x = 1 - x * x * 0.22; return x <= 0 ? 0 : x * x * x * x; }
  /** the gravel at s metres along, lat metres from the middle: o.h height over the road plane, o.rut 0..1, o.l2 lateral from the middle of the ruts. The picture and the wheels use this same function. */
  /** how many cars have been over the road: rut: how deep the wheel lanes are worn, sweep: how clean they are, side: how much stone lies heaped beside them, chat: how much the braking and exit places have broken up into ripples (m) */
  var WORN = { 1: { rut: 0.35, sweep: 0.40, side: 0.40, chat: 0 }, 10: { rut: 1, sweep: 1, side: 1, chat: 0.003 }, 40: { rut: 1.65, sweep: 1.10, side: 1.55, chat: 0.009 } };
  function rallyRelief(t, s, lat, o) {
    var hw = t.width / 2, a = Math.abs(lat), l2 = lat - (rlN(s * 0.05, 3) - 0.5) * 0.7, k = lat > 0 ? 1 : 2, rut = rlG((Math.abs(l2) - 0.82) / 0.32), rid = rlG(l2 / 0.36), berm = rlG((a - hw + 0.2 + (rlN(s * 0.13, 4 + k) - 0.5) * 0.4) / 0.5) * (0.5 + 0.7 * rlN(s * 0.3, k));
    var e = clamp((a - hw - 0.2) / 1.9, 0, 1), AG = t.worn || WORN[10], h = 0.10 - rut * AG.rut * (0.045 + 0.035 * rlN(s * 0.21, 9)) + rid * 0.03 * AG.rut + berm * 0.12 * (0.4 + 0.6 * AG.side) + (rlN(s * 0.45, 12) - 0.5) * 0.035 + (rlN(s * 0.31 + 50, 20 + k) - 0.5) * 0.035 + (rlN(s * 0.09 + 80, 24 + k) - 0.5) * 0.05;
    if (t.rough) for (var q = 0; q < t.rough.length; q++) { var g = t.rough[q]; if (s > g[0] && s < g[1]) h += 0.042 * (1 - DM.cos(6.28318 * (s - g[0]) / 4.6 + lat * 0.12)) * clamp((s - g[0]) / 3, 0, 1) * clamp((g[1] - s) / 3, 0, 1); }       // rolling bumps right across the road
    if (AG.chat && t.ripple) { var rp = t.ripple[clamp(Math.floor((s - t.S[0]) / 3), 0, t.ripple.length - 1)]; if (rp) h += AG.chat * rp * DM.sin(s * 7.4 + 1.3 * rlN(s * 0.7, 51)) * clamp(1.2 - a / hw, 0, 1); }       // washboard: ripples 85 cm apart where cars brake and pull away
    if (t.roads) { roadAt(t.roads, s, lat, _rr); var sm = (SMOOTH[_rr.A] || 0) * (1 - _rr.w) + (SMOOTH[_rr.B] || 0) * _rr.w; h = 0.10 + (h - 0.10) * (1 - sm); rut *= 1 - sm; }       // a paved road has no ruts to speak of
    o.h = h * (1 - e) - 0.03 * e; o.rut = rut * (1 - e); o.berm = berm; o.l2 = l2; return o;
  }
  var _rl = {}, _r2 = {}, _rr = {}, SMOOTH = { asphalt: 0.88, wetAsphalt: 0.88, cleared: 0.85, ice: 0.65, dirt: 0.25 };
  function rallySurf(t, idx, latS, s, o) {
    var out = Math.abs(latS) - t.width / 2, R = rallyRelief(t, s, latS, _rl), v = o.spd === undefined ? 1 : o.spd / (o.spd + 12), m = 1 + (rlN(s * 0.035, 31) - 0.5) * 0.08;
    var AG = t.worn || WORN[10], h0 = R.h, h1 = rallyRelief(t, s - 0.09, latS, _r2).h, h2 = rallyRelief(t, s + 0.09, latS, _r2).h;       // the tire stands on a footprint about 20 cm long, not on a point
    o.h = 0.5 * h0 + 0.25 * (h1 + h2); o.loose = clamp(0.75 - 0.75 * AG.sweep * R.rut + 0.5 * R.berm * AG.side + (rlN(s * 0.06, 33) - 0.5) * 0.35, 0, 1); o.mu = m; o.drag = (0.25 + 0.5 * R.berm) * v; o.kind = 11;
    var b = t.rw ? rwEdge(t, s, latS) : clamp((out - 1.4) / 2.2, 0, 1); var q = roadAt(t.roads, s, latS, _rr), pv = ((SMOOTH[q.A] || 0) > 0.8 ? 1 - q.w : 0) + ((SMOOTH[q.B] || 0) > 0.8 ? q.w : 0); if (pv > 0) o.loose += (clamp(0.05 + 0.40 * clamp((out + 1) / 1.2, 0, 1) + (rlN(s * 0.11, 35) - 0.5) * 0.16, 0, 0.6) - o.loose) * pv;       /* STAGE 5.5: a paved road is a hard surface with a little dust, and stones only along its edges. Up to stage 5.4 'how loose is it here' was read from the wheel ruts alone. A paved road has no ruts, so all of it counted as unswept: 11 to 16 mm of loose stone on the asphalt, under every wheel */
    o.g = groundRoad(o.g || {}, o.loose, q); o.drag *= 1 - 0.9 * pv; if (pv > 0.5) o.kind = 0; if (b > 0) { groundMix(o.g, o.g, GROUND[ROADS[q.w > 0.5 ? q.B : q.A][3]], b); o.drag += (RUNOFF[t.surf.base].drag * v - o.drag) * b; if (b > 0.5) o.kind = 10 + t.surf.base; }       // grass and ditch
    return o;
  }
  /* ===== RALLY WORLD (STAFF PREVIEW ONLY): the land a stage is cut through. Everything here is behind t.rw, which only a stage with 'world' in its entry gets. =====
     The road is not laid on the land: the land is cut away for it on the high side, built up under it on the low side, and drained by a ditch where water would run. One function, rwG, gives the height
     of the ground at a point. The wheels stand on it and the picture is drawn from it, so what is seen is what is driven on. Nothing here knows about the car. */
  function rwN2(x, z, k) { var i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); var a = rlH(i + Math.imul(j, 7919), k), b = rlH(i + 1 + Math.imul(j, 7919), k), c = rlH(i + Math.imul(j + 1, 7919), k), d = rlH(i + 1 + Math.imul(j + 1, 7919), k); return (a * (1 - f) + b * f) * (1 - g) + (c * (1 - f) + d * f) * g; }
  /** what a kind of country is like. W: road width (m), rel: how much the land rolls (m), tilt: how much higher one side of the road lies than the other, both: how deep the road lies in the land, dit: ditch depth, cut: how steep a cut bank stands (rise over run), ver: gravel verge (m), bal: land falls toward the outside */
  /** ... kit: which trees grow (conifer: 0-2 pine, 3-5 fir, 6-8 young fir, 9 birch; warm kits: 0-2 old broadleaf, 3 tall broadleaf, 4 young tree, 5-7 bushes, 8 tree aloe, 9 palm-like aloe), wood: when the land is wooded, dens: how thickly, rock: how rarely a boulder lies (0.96: often), near: how far beyond the verge the first solid thing may stand (m) */
  var RW_LAND = {
    peak: { W: 8.6, kit: 'conifer', rel: 15, tilt: 4.4, both: 1.5, base: 0.6, dit: 0.30, cut: 0.78, fill: 0.46, ver: 0.8, near: 5.0, gap: 3.8, wood: [0.36, 0.52], dens: 0.80, rock: 0.93, stump: 0.95, logs: 0.03, crag: 0.42 },
    forest: { W: 9.0, kit: 'conifer', rel: 7.5, tilt: 3.6, both: 1.5, base: 0.55, dit: 0.48, cut: 0.70, fill: 0.42, ver: 0.7, near: 5.0, gap: 3.5, wood: [0.20, 0.36], dens: 0.90, rock: 0.965, stump: 0.945, logs: 0.085, crag: 0.22 },
    rain: { W: 9.0, kit: 'conifer', rel: 8.5, tilt: 3.4, both: 1.6, base: 0.55, dit: 0.52, cut: 0.70, fill: 0.42, ver: 0.7, near: 5.0, gap: 3.5, wood: [0.18, 0.33], dens: 0.92, rock: 0.965, stump: 0.94, logs: 0.11, crag: 0.22 },
    farm: { W: 9.0, kit: 'farm', rel: 5.0, tilt: 1.7, both: 0.7, base: 0.25, dit: 0.42, cut: 0.60, fill: 0.40, ver: 0.8, near: 5.0, gap: 4.4, wood: [0.55, 0.64], dens: 0.72, rock: 0.992, stump: 0.988, logs: 0.01, crag: 0 },
    alps: { W: 9.0, kit: 'alpine', rel: 15, tilt: 4.2, both: 1.5, base: 0.55, dit: 0.34, cut: 0.70, fill: 0.44, ver: 0.8, near: 5.0, gap: 3.8, wood: [0.33, 0.47], dens: 0.86, rock: 0.952, stump: 0.95, logs: 0.03, crag: 0.30 },
    desert: { W: 9.0, kit: 'desert', rel: 7.0, tilt: 3.0, both: 1.2, base: 0.25, dit: 0.20, cut: 0.72, fill: 0.42, ver: 1.0, near: 5.0, gap: 5.0, wood: [0.30, 0.60], dens: 0.34, rock: 0.925, stump: 2, logs: 0, crag: 0.40 },
    coast: { W: 9.0, kit: 'coast', rel: 2.6, tilt: 1.2, both: 0.5, base: 0.20, dit: 0.12, cut: 0.42, fill: 0.34, ver: 1.0, near: 5.0, gap: 4.6, wood: [0.42, 0.60], dens: 0.46, rock: 0.975, stump: 2, logs: 0, crag: 0 }
  };
  function rwInit(t, kind) {
    var L = RW_LAND[kind], N = t.N, i, k, sd, u, o = t.rw = { L: L, kind: kind, side: [] }, half; t.width = t.rlW || L.W; half = t.width / 2; t.t2 = null; t.ramps = []; t.cuts = []; t.caves = []; t.cave = undefined; t.cliffs = []; t.solids = null;
    var sm = function (a, r) { var q, m, b = new Float64Array(N); for (q = 0; q < N; q++) { var s = 0, w = 0; for (m = Math.max(0, q - r); m <= Math.min(N - 1, q + r); m++) { var g = r + 1 - Math.abs(m - q); s += a[m] * g; w += g; } b[q] = s / w; } return b; }, low = function (a, r) { var q, m, b = new Float64Array(N); for (q = 0; q < N; q++) { b[q] = 1e9; for (m = Math.max(0, q - r); m <= Math.min(N - 1, q + r); m++) b[q] = Math.min(b[q], a[m]); } return b; };
    for (sd = 0; sd < 2; sd++) { var sg = sd ? -1 : 1, ue = new Float64Array(N), R = new Float64Array(N), V = new Float64Array(N), D = new Float64Array(N), C = new Float64Array(N);
      for (i = 0; i < N; i++) { var nx = t.TZ[i] * sg, nz = -t.TX[i] * sg, clear = 40; for (u = 1; u <= 40; u += 1.5) { var x = t.X[i] + nx * (half + u), z = t.Z[i] + nz * (half + u); if (Math.abs(nearest(t, x, z) - i) > 6) { clear = Math.max(1, u - 1.5); break; } } ue[i] = clear; }
      ue = sm(low(ue, 4), 3);
      for (i = 0; i < N; i++) { var s = i * 3, room = smoothstep(5, 26, ue[i]), x2 = t.X[i] + t.TZ[i] * sg * (half + 13), z2 = t.Z[i] - t.TX[i] * sg * (half + 13), own = clamp(terrainH0(t, x2, z2) - t.Y[i], -3, 3), start = 1 - 0.85 * Math.max(1 - clamp(Math.abs(i - t.startIdx - 4) / 16, 0, 1), 1 - clamp(Math.abs(i - t.finishIdx) / 14, 0, 1));
        var tl = (rlN(s / 105, 61) + 0.5 * rlN(s / 41, 62) - 0.75) / 0.75, bo = (rlN(s / 150, 63) + 0.4 * rlN(s / 47, 64) - 0.7) / 0.7;
        R[i] = clamp((L.base + L.both * bo * 1.4 + sg * L.tilt * clamp(tl * 1.7, -1.2, 1.2) + 0.45 * own + 0.9 * (rlN(s / 23, 65 + sd) - 0.5)) * (0.25 + 0.75 * room) * start, -4.6, 5.4);
        V[i] = L.ver * (0.45 + 1.2 * rlN(s / 31, 67 + sd)); D[i] = L.dit * (0.45 + 0.9 * rlN(s / 58, 69 + sd)) * start; C[i] = L.cut * (0.72 + 0.5 * rlN(s / 37, 71 + sd)); }
      o.side.push({ ue: ue, r: sm(R, 3), v: sm(V, 1), d: sm(D, 2), c: sm(C, 2) }); }
    /* the road's own fall: a crown on the straights, all to one side in the bends, and never quite the same twice */
    if (t.rd2) for (i = 0; i < N; i++) { var w1 = 0.022 * (rlN(i * 3 / 26, 73) - 0.5), w2 = 0.022 * (rlN(i * 3 / 19, 74) - 0.5); t.rd2.sL[i] += w1; t.rd2.sR[i] += w2 - (w1 > 0 ? 0 : 0); }
    if (kind === 'coast') rwShore(t, o);
    o.crown = true; return o;
  }
  /** the shore: the road runs out on a cape, with water all round it but on one side, where the land goes on. Of 24 directions for the land, the one that leaves most of the road by the water */
  function rwShore(t, o) { var N = t.N, best = null, a, i, mx = 0, mz = 0, lo = 1e9; for (i = 0; i < N; i++) { mx += t.X[i] / N; mz += t.Z[i] / N; lo = Math.min(lo, t.Y[i]); }
    for (a = 0; a < 24; a++) { var sx = DM.cos(a * Math.PI / 12), sz = DM.sin(a * Math.PI / 12), hi = -1e9, li = 1e9, n = 0; for (i = 0; i < N; i++) { var al = (t.X[i] - mx) * sx + (t.Z[i] - mz) * sz; hi = Math.max(hi, al); li = Math.min(li, al); } var ln = li + 0.62 * (hi - li); for (i = 0; i < N; i += 3) if ((t.X[i] - mx) * sx + (t.Z[i] - mz) * sz < ln) n++; if (!best || n > best.n) best = { n: n, sx: sx, sz: sz, ln: ln }; }
    o.shore = { sx: best.sx, sz: best.sz, ln: best.ln, mx: mx, mz: mz, sea: lo - 2.6 }; }
  /** how far out to sea a point lies (m); below zero: inland. d: distance to the road's edge */
  function rwSd(t, x, z, d) { var O = t.rw.shore; if (d === undefined) { var i = nearest(t, x, z), a = x - t.X[i], b = z - t.Z[i]; d = Math.sqrt(a * a + b * b) - t.width / 2; } return Math.min(d - 44 - 34 * rwN2(x / 74, z / 74, 97) - 7 * rwN2(x / 21, z / 21, 98), O.ln - 40 * rwN2(x / 90, z / 90, 98) - (x - O.mx) * O.sx - (z - O.mz) * O.sz); }
  var _rwE = {};
  /** what the side of the road is like at a point: sf from surface(). v: how wide the verge is, r: how high the land beside the road lies over it, d: ditch, c: how steep a bank stands, ue: how far out this road decides the ground */
  function rwSide(t, sf, o) { var A = t.rw.side[sf.lat > 0 ? 0 : 1], i = sf.idx, j = sf.along >= 0 ? Math.min(t.N - 1, i + 1) : Math.max(0, i - 1), f = Math.min(1, Math.abs(sf.along) / DS); o.v = A.v[i] + (A.v[j] - A.v[i]) * f; o.r = A.r[i] + (A.r[j] - A.r[i]) * f; o.d = A.d[i] + (A.d[j] - A.d[i]) * f; o.c = A.c[i] + (A.c[j] - A.c[i]) * f; o.ue = A.ue[i] + (A.ue[j] - A.ue[i]) * f; return o; }
  /** the land as it lies away from any road */
  function rwLand(t, x, z, d) {
    var h = terrainH0(t, x, z), L = t.rw.L, k, m = smoothstep(9, 60, d); if (m <= 0) return h + 0.35 * (rwN2(x / 5.5, z / 5.5, 86) - 0.5);
    for (k = 0; k < (t.water || []).length; k++) { var w = t.water[k]; if (w.pool) continue; var p = (x - w.x) * w.c + (z - w.z) * w.s, q = -(x - w.x) * w.s + (z - w.z) * w.c, e = Math.sqrt((p / w.rx) * (p / w.rx) + (q / w.rz) * (q / w.rz)); m *= smoothstep(1.35, 2.6, e); }
    if (t.rw.shore) { var O = t.rw.shore, sd = rwSd(t, x, z, d), n = 0.35 * (rwN2(x / 5.5, z / 5.5, 86) - 0.5); h += m * L.rel * ((rwN2(x / 95, z / 95, 81) - 0.45) * 1.5 + (rwN2(x / 38, z / 38, 82) - 0.4) * 0.8) + 16 * smoothstep(70, 175, d) * smoothstep(20, 110, -sd); h = Math.max(h, O.sea + 1.5 + 0.02 * Math.max(0, -sd)); var fl = smoothstep(-32, 6, sd); h = h * (1 - fl) + (O.sea + 0.9 - 0.075 * (sd + 14)) * fl; return Math.max(h, O.sea - 9) + n; }
    return h + m * L.rel * ((rwN2(x / 95, z / 95, 81) - 0.45) * 1.5 + (rwN2(x / 38, z / 38, 82) - 0.5) * 0.62 + (rwN2(x / 15, z / 15, 83) - 0.5) * 0.2) + 0.35 * (rwN2(x / 5.5, z / 5.5, 86) - 0.5);
  }
  /** the height of the ground, road included */
  function rwG(t, x, z, sf) {
    var half = t.width / 2, a = Math.abs(sf.lat), ry = sf.y + (t.rd2 ? rdDH(t, sf, sf.lat) : 0), u = a - half; if (u <= 0) return ry;
    var dx = x - t.X[sf.idx], dz = z - t.Z[sf.idx], far = Math.sqrt(dx * dx + dz * dz), E = rwSide(t, sf, _rwE), w = smoothstep(0.4 * E.ue, E.ue, Math.max(u, far - half - 2)); if (w >= 1) return rwLand(t, x, z, far - half);
    var cu = smoothstep(0.25, 1.0, E.r), fi = smoothstep(0.25, 1.0, -E.r), fl = 1 - cu - fi, us = E.v, g0 = -0.03 - 0.05 * u, g1 = -0.03 - 0.05 * us, T = 0, q;
    if (u <= us) T = g0; else {
      if (cu > 0 || fl > 0) { var D = E.d * (cu + 0.55 * fl), wi = 1.9, b = us + wi; q = u < b ? g1 - (D + g1) * (0.5 - 0.5 * DM.cos(Math.PI * (u - us) / wi)) : -D + (u - b - 0.3 > 0 ? (u - b - 0.3) * (E.c * cu + 0.34 * fl) : 0); T += (cu + fl) * t2smin(q, E.r + 0.05 * (u - b) * cu, 0.55 + 0.35 * cu); }
      if (fi > 0) T += fi * t2smax(g1 - 0.10 * (Math.min(u, us + 0.6) - us) - Math.max(0, u - us - 0.6) * t.rw.L.fill, E.r, 0.6);
      var gr = smoothstep(us + 0.5, us + 4, u); if (gr > 0) T += gr * (0.50 * (rwN2(x / 4.7, z / 4.7, 84) - 0.5) + 0.22 * (rwN2(x / 1.6, z / 1.6, 85) - 0.5) + 0.8 * cu * (rwN2(x / 8.5, z / 8.5, 87) - 0.5));
    }
    return (ry + T) * (1 - w) + (w > 0 ? rwLand(t, x, z, far - half) * w : 0);
  }
  /** how thickly the forest stands: 0 a clearing, 1 closed. The picture and the solid trunks both ask here */
  function rwWood(t, x, z) { var c = rwN2(x / 62, z / 62, 91), e = rwN2(x / 21, z / 21, 92); var W = (t.rw ? t.rw.L : RW_LAND.forest).wood; return smoothstep(W[0], W[1], c * 0.72 + e * 0.28); }
  /** what grows here (numbers as in RW_LAND.kit). q, r: 0..1 drawn for this one, edge: how close to the open */
  function rwKind(kit, x, z, q, r, edge) { var p = rwN2(x / 85, z / 85, 93), b = rwN2(x / 44, z / 44, 94), v;
    if (kit === 'farm') return q < 0.20 + 0.45 * edge ? (r < 0.4 ? 5 : r < 0.7 ? 6 : 7) : b > 0.6 && r < 0.5 ? 4 : r < 0.30 ? 0 : r < 0.55 ? 3 : r < 0.8 ? 1 : 2;
    if (kit === 'desert') return q < 0.80 ? (r < 0.35 ? 5 : r < 0.75 ? 6 : 7) : r < 0.75 ? 8 : 9;
    if (kit === 'coast') return q < 0.40 ? (r < 0.3 ? 6 : 7) : b > 0.45 ? 9 : r < 0.5 ? 2 : 1;
    if (q < 0.16 + 0.40 * edge) return r < 0.4 ? 6 : r < 0.72 ? 7 : 8; if (kit !== 'alpine' && b > 0.70 && r < 0.5) return 9; if (p + 0.35 * (r - 0.5) > (kit === 'alpine' ? 0.66 : 0.5)) return Math.floor(r * 2.999); v = Math.floor(((r * 7) % 1) * 5.999); return 3 + (v < 3 ? 0 : v < 5 ? 1 : 2); }
  function rwWarm(kit) { return kit === 'farm' || kit === 'desert' || kit === 'coast'; }
  /** how big it is: a factor on the size it was scanned at */
  function rwSize(kit, k, q, r, far) { if (rwWarm(kit)) return k === 9 ? (kit === 'coast' ? 1.7 + 0.8 * q : 0.8 + 0.6 * q) : k > 4 && k < 8 ? 0.65 + 0.6 * r + (far ? 0.4 : 0) : 0.85 + 0.45 * q; return k === 9 ? 1.6 + 0.8 * q : k > 5 ? (far ? 1.2 : 0.45) + 0.6 * r : 1.0 + 0.45 * q; }
  var RW_TR = [0.15, 0.16, 0.15, 0.15, 0.16, 0.15, 0.05, 0.045, 0.04, 0.055], RW_TW = [0.36, 0.26, 0.24, 0.34, 0.09, 0.05, 0.05, 0.04, 0.15, 0.17];
  /** trunks, boulders, stumps and stacked timber beside the road, all solid: the same list is drawn */
  function rwProps(t) { var LL = t.rw.L;
    var P = { n: 0, x: [], z: [], y: [], r: [], h: [], kind: [], sc: [], rot: [], grid: {}, sp: [] }, half = t.width / 2, seen = {}, G = t.rw.L.gap, sf = {}, i, l, E = {}, piles = [], N = t.N; t.rw.piles = piles;
    function put(x, z, r, h, kind, sc, rot, sp) { var n = P.n++, key; P.x.push(x); P.z.push(z); P.r.push(r); P.h.push(h); P.kind.push(kind); P.sc.push(sc); P.rot.push(rot); P.sp.push(sp); P.y.push(rwG(t, x, z, surface(t, x, z, undefined, sf))); key = Math.floor(x / PCELL) + ',' + Math.floor(z / PCELL); (P.grid[key] || (P.grid[key] = [])).push(n); return n; }
    /* timber stacked at the roadside, on level verge outside the corners' line */
    for (i = t.startIdx + 45; i < t.finishIdx - 30; i++) { if (rlH(i, 101) > 0.10 || (LL.kit !== 'conifer' && LL.kit !== 'alpine') || piles.length > 3 || piles.some(function (p) { return Math.abs(p.i - i) < 70; })) continue; var bs = -1; for (l = 0; l < 2; l++) { var A = t.rw.side[l], ok = A.ue[i] > 16; for (var q = i - 2; q <= i + 2; q++) if (Math.abs(A.r[q]) > 1.1 || Math.abs(t.K[q]) > 0.010) ok = false; if (ok) bs = l; } if (bs < 0) continue; piles.push({ i: i, sd: bs ? -1 : 1, lat: (bs ? -1 : 1) * (half + 8.2), n: 5 + Math.floor(rlH(i, 102) * 3) }); }
    piles.forEach(function (p) { for (var q = -2; q <= 2; q++) { var c = rallyAt(t, p.i + q * 0.55, p.lat); put(c.x, c.z, 0.95, 1.3, 1, 1, 0, 40); } });
    /* what people have put beside the road: a pasture fence, a power line, the ends of drain pipes, warning boards. Posts are thin and snap; the poles, pipes and headwalls do not give */
    var M = t.rw.made = { fence: [], poles: [], pipes: [], boards: [] }; function sideAt(i, sg, v) { var A = t.rw.side[sg > 0 ? 0 : 1], b = Math.max(0, Math.min(N - 1, Math.round(i))); return rallyAt(t, i, sg * (half + A.v[b] + v)); }
    function flat(i, l) { var B = t.rw.side[l]; return Math.abs(B.r[i]) < 1.5 && B.ue[i] > 18; }
    (function () { var best = null, l, a, b; for (l = 0; l < 2; l++) for (a = t.startIdx + 40; a < t.finishIdx - 40; a++) { b = a; while (b < t.finishIdx - 40 && flat(b, l)) b++; if (b - a > 9 && (!best || b - a > best[1] - best[0])) best = [a, Math.min(b, a + 34), l]; a = b; } if (!best) return; var sg = best[2] ? -1 : 1, run = []; for (a = best[0]; a <= best[1]; a += 0.95) { var c = sideAt(a, sg, 5.4); run.push(put(c.x, c.z, 0.055, 1.15, 0, 1, DM.atan2(c.tx, c.tz), 50)); } M.fence.push(run); M.fenceAt = [best[0], best[1], sg]; })();
    (function () { var from = t.startIdx + Math.round((t.finishIdx - t.startIdx) * 0.60), a, sg = 1, run = []; for (a = from; a < from + 90 && a < t.finishIdx - 20; a += 13) { if (a > from + 45) sg = -1; var ok = -1, d; for (d = 0; d < 5; d++) if (t.rw.side[sg > 0 ? 0 : 1].r[a + d] > -2 && t.rw.side[sg > 0 ? 0 : 1].ue[a + d] > 14) { ok = a + d; break; } if (ok < 0) continue; var c = sideAt(ok, sg, 7.0); run.push([put(c.x, c.z, 0.40, 8, 0, 1, DM.atan2(c.tx, c.tz), 51), ok]); } M.poles = run; })();
    (function () { var a, last = -99; for (a = t.startIdx + 25; a < t.finishIdx - 20; a++) { if (a - last < 85) continue; var lowest = t.Y[a] <= t.Y[a - 6] && t.Y[a] <= t.Y[a + 6]; if (!lowest && rlH(a, 118) > 0.03) continue; var l = t.rw.side[0].r[a] < t.rw.side[1].r[a] ? 0 : 1; if (t.rw.side[l].r[a] < -2.6 || t.rw.side[l].ue[a] < 12) continue; var sg = l ? -1 : 1, c = sideAt(a, sg, 1.0); M.pipes.push({ i: a, sg: sg, p: put(c.x, c.z, 0.001, -100, 1, 1, DM.atan2(c.tx, c.tz), 52) }); last = a; } })();
    [[t.finishIdx - 34, 'y', 1], [t.finishIdx - 34, 'y', -1], [t.finishIdx - 2, 'r', 1], [t.finishIdx - 2, 'r', -1]].forEach(function (b) { var c = sideAt(b[0], b[2], 2.6); M.boards.push({ k: b[1], p: put(c.x, c.z, 0.05, 1.5, 0, 1, DM.atan2(c.tx, c.tz), 53) }); });
    function made(i, lat, u) { var F = M.fenceAt; if (F && i >= F[0] - 1 && i <= F[1] + 1 && lat * F[2] > 0 && u < 7.6) return true; return M.pipes.some(function (p) { return Math.abs(p.i - i) < 2 && lat * p.sg > 0 && u < 4; }) || M.poles.some(function (p) { return Math.abs(p[1] - i) < 1.5 && u < 11 && u > 5; }); }
    /* rock standing out of the deepest cuts, and trunks the wind has thrown over: solid along their whole length */
    var crags = t.rw.crags = [], logs = t.rw.logs = []; for (i = t.startIdx + 20; i < t.finishIdx - 20; i++) for (l = 0; l < 2; l++) { var B = t.rw.side[l], sg = l ? -1 : 1; if (B.r[i] < 3.0 || B.ue[i] < 16 || rlH(i * 2 + l, 103) > LL.crag || crags.some(function (c) { return Math.abs(c.i - i) < 5 && c.sg === sg; })) continue; var c = rallyAt(t, i, sg * (half + B.v[i] + 5.6)), s2 = 0.62 + 0.4 * rlH(i, 104); crags.push({ i: i, sg: sg, x: c.x, z: c.z, y: rwG(t, c.x, c.z, surface(t, c.x, c.z, i, sf)), s: s2, rot: DM.atan2(-c.tz * sg, c.tx * sg) + (sg > 0 ? 0 : 0) + (rlH(i, 105) - 0.5) * 0.5 }); for (var q = -1; q <= 1; q++) { var c2 = rallyAt(t, i + q * 0.45 * s2, sg * (half + B.v[i] + 5.9)); put(c2.x, c2.z, 1.15 * s2, 2.4 * s2, 1, 1, 0, 41); } }
    for (i = t.startIdx + 18; i < t.finishIdx - 14; i++) { if (rlH(i, 106) > LL.logs) continue; var sl = rlH(i, 107) < 0.5 ? 1 : -1, c = rallyAt(t, i, sl * (half + 9 + 10 * rlH(i, 108))), bg = rlH(i, 109) < 0.45, s2 = bg ? 1.1 + 0.4 * rlH(i, 110) : 1.6 + 0.9 * rlH(i, 110), ro = 6.283 * rlH(i, 100), hl = (bg ? 2.0 : 1.5) * s2, ya = 0, yb = 0; surface(t, c.x, c.z, undefined, sf); if (Math.abs(sf.idx - i) > 4 || rwWood(t, c.x, c.z) < 0.3) continue; var ex = DM.cos(ro) * hl, ez = -DM.sin(ro) * hl; surface(t, c.x + ex, c.z + ez, undefined, sf); ya = rwG(t, c.x + ex, c.z + ez, sf); if (Math.abs(sf.lat) < half + 6.2) continue; surface(t, c.x - ex, c.z - ez, undefined, sf); yb = rwG(t, c.x - ex, c.z - ez, sf); if (Math.abs(sf.lat) < half + 6.2 || Math.abs(ya - yb) > 1.6 * hl) continue; logs.push({ x: c.x, z: c.z, y: Math.min((ya + yb) / 2, rwG(t, c.x, c.z, surface(t, c.x, c.z, undefined, sf)) + 0.1), rot: ro, s: s2, big: bg, tilt: DM.atan2(ya - yb, 2 * hl) }); for (var q = -3; q <= 3; q++) put(c.x + ex * q / 3, c.z + ez * q / 3, (bg ? 0.36 : 0.14) * s2, (bg ? 0.62 : 0.26) * s2, 1, 1, 0, 42); }
    for (i = 0; i < N; i++) for (l = -30; l <= 30; l += 1.6) { var X = t.X[i] + t.TZ[i] * l, Z = t.Z[i] - t.TX[i] * l, gx = Math.floor(X / G), gz = Math.floor(Z / G), k = gx + ',' + gz; if (seen[k]) continue; seen[k] = 1;
      var e = rlH(gx + Math.imul(gz, 7919), 111), x = (gx + 0.12 + 0.76 * rlH(gx + Math.imul(gz, 7919), 112)) * G, z = (gz + 0.12 + 0.76 * rlH(gx + Math.imul(gz, 7919), 113)) * G; surface(t, x, z, undefined, sf); var u = Math.hypot ? Math.sqrt((x - t.X[sf.idx]) * (x - t.X[sf.idx]) + (z - t.Z[sf.idx]) * (z - t.Z[sf.idx])) - half : 0; if (u < 1.9 || u > 24) continue; rwSide(t, sf, E);
      var r2 = rlH(gx + Math.imul(gz, 7919), 114), r3 = rlH(gx + Math.imul(gz, 7919), 115), open = Math.max(1 - clamp(Math.abs(sf.idx - t.startIdx - 6) / 13, 0, 1), 1 - clamp(Math.abs(sf.idx - t.finishIdx) / 10, 0, 1)) > 0.02 && u < 11, wood = rwWood(t, x, z), edge = 1 - smoothstep(3, 10, u); if (open || made(sf.idx, sf.lat, u) || crags.some(function (c) { return Math.abs(c.x - x) < 2.6 && Math.abs(c.z - z) < 2.6; })) continue; if (piles.some(function (p) { return Math.abs(p.i - sf.idx) < 5 && sf.lat * p.sd > 0 && u < 10; })) continue;
      /* nothing grows on the verge or in the ditch; how near the first trunks stand changes along the road */
      var bare = E.v + t.rw.L.near + 4.5 * rwN2(x / 26, z / 26, 95) * rwN2(x / 11, z / 11, 96) * 2; if (u > bare && e < LL.dens * wood * (0.62 + 0.38 * smoothstep(2, 9, u))) { var kit = LL.kit, warm = rwWarm(kit), kd = rwKind(kit, x, z, r2, r3, edge * (wood < 0.9 ? 1 : 0.7)), sc = rwSize(kit, kd, r2, r3); put(x, z, (warm ? RW_TW : RW_TR)[kd] * sc, (warm ? kd > 4 && kd < 8 : kd > 5 && kd < 9) ? 2.4 : 6.5, 0, sc, r3 * 40, kd); }
      else if (u > E.v + t.rw.L.near + 1.5 && e > LL.rock) { var rr = 0.30 + 0.62 * r2 * r2; put(x, z, rr, rr * 0.95, 1, rr, r3 * 6.283, 20 + Math.floor(r3 * 10.99)); }
      else if (u > E.v + t.rw.L.near + 1.5 && e > LL.stump) put(x, z, 0.34, 0.42, 1, 0.62 + 0.3 * r2, r3 * 6.283, 31 + (r3 > 0.5 ? 1 : 0)); }
    return P;
  }
  /** what gives way when it is hit hard: young trees, birches, posts and boards. A grown trunk stops a car */
  function rwSnaps(t, k) { return k === 50 || k === 53 || (rwWarm(t.rw.L.kit) ? k > 3 && k < 8 : k > 5 && k < 10); }
  function rwStart(t) { rwInit(t, t.rlStage.world); }
  /** after the crests and dips are in the road: everything that stands on the ground */
  function rwDress(t) { t.obs = t.obs.filter(function (o) { return o.k !== 'narrow'; }); t._rnotes = null; t.props = rwProps(t); }
  /** how much of the edge is gravel verge: 0 on the road, 1 on what grows beside it. The wheels' grip and the picture both ask here */
  function rwEdge(t, s, lat) { var out = Math.abs(lat) - t.width / 2, i = clamp((s - t.S[0]) / 3, 0, t.N - 1.001), a = Math.floor(i), A = t.rw.side[lat > 0 ? 0 : 1], v = A.v[a] + (A.v[a + 1] - A.v[a]) * (i - a); if (t.rlNw && (a = t.rlNw[a] + (t.rlNw[a + 1] - t.rlNw[a]) * (i - a)) > 0.02) v = v * (1 - Math.min(1, a / 0.4)) - a; return clamp((out - v + 0.15) / 0.75, 0, 1); }
  /** turns a finished course into a gravel stage: narrower, no kerbs or gravel traps, with crests to fly over */
  function makeRally(t) {
    var i, j, P = t.surf, N = t.N, H0 = [], q, n = 0, last = -99; t.rally = true; t.rlTrail = false; { var kit = RALLY_KIT[t.rlStage && t.rlStage.kit] || RALLY_KIT.gravel; var su9 = 'slide', x9 = 'thcabdnw'; groundsOf((SETUP[su9] || {}).ground || (x9.indexOf('t') >= 0 && 'prog')); groundStudy(x9); t.vehicle = rallyCar(kit, t.rlStage && t.rlStage.ride, 'slide', x9); var len = t.finishIdx - t.startIdx; t.roads = (t.rlLaid || (t.rlStage && t.rlStage.roads) || [[0, kit.road]]).map(function (r) { return [r[0] ? t.S[t.startIdx + Math.round(len * r[0])] : -1e9, r[1]]; }); t.hold = function (s) { var T = t.vehicle.tireF, m = 9; [-12, 0, 12].forEach(function (d) { var q = roadAt(t.roads, s + d, 0, {}), S = GROUND[ROADS[q.B][0]]; m = Math.min(m, T.mu * S.rub + S.hold * (1 + S.key * T.bite) + (T.stud || 0) * S.stud); }); return Math.min(1, m / 1.13); }; } t.width = 9.4; if (t.rlStage && t.rlStage.world) rwStart(t); t.worn = WORN[10]; ['kL', 'kR', 'eL', 'eR', 'roL', 'roR'].forEach(function (k) { if (P && P[k]) for (i = 0; i < P[k].length; i++) P[k][i] = k === 'roL' || k === 'roR' ? P.base : 0; });
    var pr = t.props; if (pr && pr.n) for (i = 0; i < pr.n; i++) { q = nearest(t, pr.x[i], pr.z[i]); H0.push([q, groundAt(t, pr.x[i], pr.z[i], q, {}).gy]); }
    rallyExtras(t); t.ripple = []; for (i = 0; i < N; i++) t.ripple.push(0); rallyNotes(t).forEach(function (n) { if (!n.dir || n.sev > 5) return; for (i = 1; i <= 9; i++) { if (n.i0 - i > 0) t.ripple[n.i0 - i] = Math.max(t.ripple[n.i0 - i], 1 - i / 10); if (n.i1 + i < N) t.ripple[n.i1 + i] = Math.max(t.ripple[n.i1 + i], 0.7 * (1 - i / 10)); } });
    if (pr && pr.n) for (i = 0; i < pr.n; i++) pr.y[i] += groundAt(t, pr.x[i], pr.z[i], H0[i][0], {}).gy - H0[i][1];
    rallyPools(t); if (t.rw) rwDress(t); t.things = rallyThings(t); return t;
  }
  /** the par run on a rally stage: left, right, gas and brake in short taps, looking at where the car is going and steering against a slide. It drives the player's own car through the player's own controls. */
  function rallyPar(t) {
    var best = null, S = t.rlStage && t.rlStage.pace ? (t.worn === WORN[10] && true ? [t.rlStage.pace, t.rlStage.pace * 0.96, t.rlStage.pace * 0.92, t.rlStage.pace * 0.95, t.rlStage.pace * 0.94, t.rlStage.pace * 0.90, t.rlStage.pace * 0.86] : [t.rlStage.pace, t.rlStage.pace * 0.82, t.rlStage.pace * 0.68, t.rlStage.pace * 0.56]) : [0.85, 0.75, 0.65, 0.55, 0.45], q, N = t.N, i, j;
    for (q = 0; q < S.length; q++) { var V = [], sc = S[q], s = new Sim(t), log = [], last = -1, k, off = 0, duty = 0;
      var CR = []; (t.crests || []).forEach(function (c) { for (var z = c - 5; z <= c + 9; z++) CR[z] = 1; }); for (i = 0; i < N; i++) { var km = 0.003; for (j = -2; j <= 2; j++) km = Math.max(km, Math.abs(t.K[clamp(i + j, 0, N - 1)])); V.push(Math.min(CR[i] ? 23 : 48, t.vmax ? t.vmax[i] * (0.7 + 0.3 * sc) : 48, Math.sqrt(6.6 * sc * t.hold(t.S[i]) / km))); } for (i = N - 2; i >= 0; i--) V[i] = Math.min(V[i], Math.sqrt(V[i + 1] * V[i + 1] + 33 * sc * t.hold(t.S[i])));
      for (k = 1; k < COUNTDOWN_TICKS + 120 * 240 && s.phase !== 'finished'; k++) { var b = 0; if (s.phase === 'racing') { var sp = Math.sqrt(s.u * s.u + s.v * s.v), n = Math.min(N - 1, s.idx + Math.max(2, Math.round((5 + 0.42 * sp) / 3))), lo = t.line ? t.line[n] : 0, dx = t.X[n] + t.TZ[n] * lo - s.x, dz = t.Z[n] - t.TX[n] * lo - s.z, be = DM.atan2(s.v, Math.max(4, s.u)), e = DM.atan2(dx, dz) - s.yaw - be; e -= 2 * Math.PI * Math.round(e / (2 * Math.PI));
          if (k % 14 === 0) duty = clamp(2.4 * (2.6 * e + 0.55 * (2 * sp * DM.sin(e) / Math.max(5, Math.sqrt(dx * dx + dz * dz)) - s.r) + 1.25 * be), -1, 1); if (Math.abs(duty) > 0.12 && (k % 14) / 14 < Math.abs(duty)) b |= duty > 0 ? B_RIGHT : B_LEFT; var vt = V[Math.min(N - 1, s.idx + 3)]; if (sp > vt + 2.2) b |= B_BRK; else if (sp < vt) b |= B_THR; if (Math.abs(s.lat) > t.width / 2 + 1) off++; }
        if (b !== last) { log.push([k, b]); last = b; } s.step(b); }
      if (s.phase !== 'finished') continue; var run = { ms: s.finishMs, log: log, cd: COUNTDOWN_TICKS, t: 0, par: true, crashes: s.crashes, offTicks: off, slideTicks: 0, scale: sc, clean: s.crashes === 0 && off < 120 }; if (!best || (run.clean && !best.clean)) best = run; if (run.clean) break; }
    return (t._g3par = best);
  }
  /* (RALLY 3.5, STAFF PREVIEW ONLY) the things people put beside a stage: straw bales, the stakes that carry the tape, and the legs of the arches. They have a place, a size and a mass, and a car that meets them trades momentum with them. The picture is drawn from this same list. */
  var THINGS = {
    bale: { hx: 0.675, hz: 0.33, h: 0.62, m: 90, e: 0.05, mu: 0.55, mat: 0.35 },          // damp straw, about 90 kg
    stake: { hx: 0.03, hz: 0.03, h: 1.25, m: 2.5, e: 0.1, mu: 0.2, mat: 0.1 },            // a wooden stake: it snaps
    cone: { hx: 0.17, hz: 0.17, h: 0.50, m: 3, e: 0.2, mu: 0.3, mat: 0.05 },
    log: { hx: 1.90, hz: 0.27, h: 0.54, m: 420, e: 0.05, mu: 0.6, mat: 0.8 },             // a felled trunk laid along the road
    rock: { hx: 0.42, hz: 0.36, h: 0.48, m: 260, e: 0.08, mu: 0.6, mat: 0.9 },            // a boulder at the inside of a tight corner, so nobody cuts it
    leg: { hx: 0.55, hz: 0.55, h: 3.4, m: 0, e: 0.25, mu: 0.5, mat: 0.4 }                 // the arch, blown up hard and tied down: it gives a little and stays where it is
  };
  /** what the course asks of a driver besides its corners. The rarest places go first to what needs the most room; each thing is spread over the stage and nothing stands within 24 m of the next. Heights are changed in t.Y, so road, scenery and wheels all know them */
  var STAGEKIT = {       // K: how much the road may bend; a, b: how far that must hold before and after (3 m steps)
    crest: { K: 0.0085, a: 9, b: 17 }, jump: { K: 0.0065, a: 10, b: 22 }, bumps: { K: 0.017, a: 2, b: 13 }, water: { K: 0.0135, a: 4, b: 9 }, narrow: { K: 0.0115, a: 3, b: 11 } };
  function rallyExtras(t) {
    var W = (t.rlStage && t.rlStage.extras) || [['jump', 1], ['crest', 2], ['water', 2], ['narrow', 1], ['bumps', 1]], P = [], used = [], i, j, k, N = t.N, len = t.finishIdx - t.startIdx; if (t.rw) W = W.filter(function (w) { return w[0] !== 'water' && w[0] !== 'narrow'; }); t.crests = []; t.obs = []; t.line = []; t.vmax = []; for (i = 0; i < N; i++) { t.line.push(0); t.vmax.push(60); used.push(0); }
    function ok(kd, i) { var q = STAGEKIT[kd], j; if (i - q.a < t.startIdx + 24 || i + q.b > t.finishIdx - 14) return false; for (j = i - q.a; j <= i + q.b; j++) if (Math.abs(t.K[j]) > q.K || used[j]) return false; if (kd === 'water') for (j = i - 4; j <= i + 4; j++) if (Math.abs(t.Y[j + 1] - t.Y[j]) > 0.13) return false; if (t.gorgeIdx !== undefined && Math.abs(i - t.gorgeIdx) < 40) return false; if ((t.ramps || []).some(function (r) { return Math.abs(nearest(t, r.x, r.z) - i) < 30; })) return false; return true; }
    /* a brow in the road, where the land already rises: the road comes up to it, rounds over and falls away. No built ramps */
    function brow(i, amp, a, b) { for (var j = -a; j <= b; j++) { var u = j <= 0 ? 1 + j / a : 1 - j / b; t.Y[i + j] += amp * (1 - DM.cos(Math.PI * u)) / 2; } }
    var Y0 = t.Y.slice ? t.Y.slice() : Array.prototype.slice.call(t.Y); function high(i) { return Y0[i] - (Y0[Math.max(0, i - 12)] + Y0[Math.min(N - 1, i + 14)]) / 2; }
    W.forEach(function (w, n) { for (k = 0; k < w[1]; k++) { var best = -1, sc = -1e9, want = t.startIdx + len * ((k + 0.5) / w[1]); for (i = t.startIdx + 26; i < t.finishIdx - 22; i++) { var c = -Math.abs(i - want) * (w[0] === 'crest' || w[0] === 'jump' ? 0.25 : 1) + (w[0] === 'crest' || w[0] === 'jump' ? 40 * high(i) : 0); if (c <= sc || !ok(w[0], i)) continue; if (P.some(function (p) { return p[0] === w[0] && Math.abs(p[1] - i) < 60; })) continue; sc = c; best = i; } if (best < 0) continue; P.push([w[0], best]); var q = STAGEKIT[w[0]]; for (j = best - q.a - 2; j <= best + Math.min(q.b, q.b); j++) used[j] = 1; } });
    P.sort(function (a, b) { return a[1] - b[1]; }).forEach(function (p) { var kd = p[0], i = p[1], e = i;
      if (kd === 'jump') { brow(i, t.off1 === true ? 1.7 : 3.0, 9, 15); t.crests.push(i); e = i + 10; } else if (kd === 'crest') { brow(i, t.off1 === true ? 1.0 : 1.35, 7, 11); t.crests.push(i); e = i + 6; }
      else if (kd === 'bumps') { e = i + 11; (t.rough || (t.rough = [])).push([t.S[i], t.S[e]]); for (j = i; j <= e; j++) t.vmax[j] = 27; }
      else if (kd === 'water') { for (j = -4; j <= 4; j++) t.Y[i + j] -= 0.16 * (1 + DM.cos(Math.PI * j / 5)); e = i + 3; t.vmax[i] = 24; }
      else { e = i + 6; for (j = i - 1; j <= e; j++) t.vmax[j] = 32; }
      t.obs.push({ k: kd, i0: kd === 'bumps' || kd === 'narrow' ? i : i - 4, i1: e }); });
  }
  /** water splashes: a shallow pool across the road, in the dip made for it */
  function rallyPools(t) { t.obs.forEach(function (o) { if (o.k !== 'water') return; var i = o.i0 + 4, l = Math.sqrt(t.TX[i] * t.TX[i] + t.TZ[i] * t.TZ[i]), c = t.TX[i] / l, s = t.TZ[i] / l; (t.water || (t.water = [])).push({ x: t.X[i], z: t.Z[i], rx: 6.2, rz: 4.3, c: c, s: s, depth: 0.4, yw: t.Y[i] + 0.28, R2: 90, pool: true }); }); }
  /** the pace notes: every real corner and crest, worked out from the course itself. dir: +1 right, -1 left. sev 1 (hairpin) .. 6 (flat) */
  function rallyNotes(t) {
    if (t._rnotes) return t._rnotes; var K = [], i, j, N = t.N, L = [], o; for (i = 0; i < N; i++) { var a = Math.max(0, i - 2), b = Math.min(N - 1, i + 2); K.push(((t.TX[b] - t.TX[a]) * t.TZ[i] - (t.TZ[b] - t.TZ[a]) * t.TX[i]) / ((b - a) * 3)); }
    for (i = t.startIdx; i < t.finishIdx; i++) { if (Math.abs(K[i]) < 0.0055) continue; var d = K[i] > 0 ? 1 : -1, pk = 0, i0 = i, ang = 0; while (i < t.finishIdx && K[i] * d > 0.0045) { pk = Math.max(pk, K[i] * d); ang += K[i] * d * 3; i++; } if (ang < 0.16) continue; var r = 1 / pk, end = 0; for (j = Math.max(i0, i - 5); j < i; j++) end = Math.max(end, K[j] * d); var st = 0; for (j = i0; j < Math.min(i, i0 + 6); j++) st = Math.max(st, K[j] * d);
      L.push({ i: i0, i0: i0, i1: i, dir: d, sev: r < 22 ? 1 : r < 32 ? 2 : r < 45 ? 3 : r < 68 ? 4 : r < 110 ? 5 : 6, len: (i - i0) * 3, mod: (i - i0) * 3 > 95 ? 'LONG' : st < pk * 0.55 ? 'TIGHTENS' : end < pk * 0.55 ? 'OPENS' : '' }); }
    (t.obs || []).forEach(function (o) { L.push({ i: o.i0, i0: o.i0, i1: o.i1, dir: 0, sev: 9, len: 0, k: o.k, nm: { jump: 'JUMP', crest: 'CREST', bumps: 'BUMPS', water: 'WATER', narrow: 'NARROWS' }[o.k], mod: o.k === 'water' ? 'SLOW' : o.k === 'narrow' ? 'LOGS' : '' }); }); (t.roads || []).forEach(function (r, n) { if (!n || (n > 1 && r[0] - t.roads[n - 1][0] < 60) || t.roads[n - 1][1] === r[1]) return; for (var i = t.startIdx; i < t.finishIdx && t.S[i] < r[0]; i++); L.push({ i: i, i0: i, i1: i + 2, dir: 0, sev: 9, len: 0, k: 'road', nm: { asphalt: 'ASPHALT', wetAsphalt: 'WET ASPHALT', cleared: 'ASPHALT', ice: 'ICE', snow: 'SNOW', thaw: 'MUD', dirt: 'DIRT', gravel: 'GRAVEL', wet: 'GRAVEL', dry: 'GRAVEL', sandy: 'SAND' }[r[1]], mod: r[1] === 'ice' ? 'SLIPPERY' : 'SURFACE' }); }); L.sort(function (a, b) { return a.i - b.i; }); return (t._rnotes = L);
  }
  function rallyAt(t, i, lat) { var a = clamp(Math.floor(i), 0, t.N - 2), f = i - a, tx = t.TX[a] + (t.TX[a + 1] - t.TX[a]) * f, tz = t.TZ[a] + (t.TZ[a + 1] - t.TZ[a]) * f, l = Math.sqrt(tx * tx + tz * tz); tx /= l; tz /= l; return { x: t.X[a] + (t.X[a + 1] - t.X[a]) * f + tz * lat, z: t.Z[a] + (t.Z[a + 1] - t.Z[a]) * f - tx * lat, tx: tx, tz: tz }; }
  /** is there room beside the road here: nothing standing, level enough, and no other piece of road */
  function rallyRoom(t, i, lat) { var p = rallyAt(t, i, lat), P = t.props, k, j = Math.round(i), n; if (P && P.n) for (k = 0; k < P.n; k++) if (P.r[k] > 0.05 && Math.abs(P.x[k] - p.x) < 6 && DM.hypot(P.x[k] - p.x, P.z[k] - p.z) < P.r[k] + 1.1) return false; if (Math.abs(groundAt(t, p.x, p.z, j, {}).gy - t.Y[clamp(j, 0, t.N - 1)]) >= 1.8) return false; n = nearest(t, p.x, p.z); return Math.abs(n - i) < 14; }
  /** what stands where. T: the things; L: runs of tape (the numbers of their stakes); Z: where people stand */
  function rallyThings(t) {
    var HW = t.width / 2, T = [], L = [], Z = [], B = {};
    function add(k, i, lat, turn) { var p = rallyAt(t, i, lat), y = groundAt(t, p.x, p.z, clamp(Math.round(i), 0, t.N - 1), {}).gy, D = THINGS[k], q = Math.floor(i / 8); T.push({ k: k, D: D, x: p.x, z: p.z, y: y, ry: DM.atan2(p.tx, p.tz) + (turn || 0), i: i }); (B[q] || (B[q] = [])).push(T.length - 1); return T.length - 1; }
    /* off: how far from the road's edge the tape runs; people stand behind it. grp: how many of the big groups. No i0..i1 of tape for a marshal on their own */
    function side(i0, i1, sd, n, seed, off, grp) { var l = [], i; for (i = i0; i <= i1 + 0.01; i += 1.0) l.push(add('stake', i, sd * (HW + off))); L.push(l); Z.push({ i0: i0, i1: i1, sd: sd, n: n, seed: seed, off: off, grp: grp || 0 }); }
    function marshal(i, sd, seed) { for (var o = 5.5; o < 9; o += 1) if (rallyRoom(t, i, sd * (HW + o + 1))) { Z.push({ i0: i - 1, i1: i + 1, sd: sd, n: 1, seed: seed, off: o, grp: 0, solo: 1 }); return true; } return false; }
    var s, k, a = t.startIdx, b = t.finishIdx, j, q;
    t.obs.forEach(function (o, n) { var i = o.i0; 
      if (o.k === 'narrow' && !t.rw) for (s = -1; s <= 1; s += 2) { for (q = 0; q < 4; q++) add('log', i + q * 1.45, s * (HW - 0.75), Math.PI / 2 + (q ? 0 : -s * 0.12)); add('cone', i - 1.2, s * (HW - 0.4)); }
      if (o.k === 'water') for (s = -1; s <= 1; s += 2) add('cone', i + 1.6, s * (HW + (t.rw ? 1.0 : -0.2))); });
    rallyNotes(t).forEach(function (n) { if (!t.rw && n.dir && n.sev <= 2) { var c = (n.i0 + n.i1) / 2; for (q = -1; q <= 1; q++) add('rock', c + q * 0.7, n.dir * (HW + 1.3 + 0.25 * (q & 1)), 0.7 * q + n.i0); } }); for (k = 0; k < 2; k++) for (s = -1; s <= 1; s += 2) add('leg', k ? b : a + 5, s * (HW + 1.4));
    /* where the crowds are: the start and the finish, and a few marked viewing places. Everywhere else the stage is empty */
    for (s = -1; s <= 1; s += 2) { side(a + 1, a + 17, s, 15, s * 40 + 90, 4.5, 2); for (k = 0; k < 3; k++) add('bale', a + 5.4 + k * 0.5, s * (HW + 2.8), Math.PI / 2); side(b - 10, b + 12, s, 16, s * 60 + 200, 6.5, 2); }
    /* a viewing place: outside a slow corner, well back from the road, with bales in front. Never where cars arrive fast, land from a jump or have just left the start. At most three, far apart */
    var notes = rallyNotes(t), pick = [], far = Math.max(90, (b - a) * 0.2);
    notes.filter(function (n) { var c = (n.i0 + n.i1) / 2; return n.dir && n.sev >= 2 && n.sev <= 4 && c > a + 50 && c < b - 50 && !t.crests.some(function (q) { return c - q > -6 && c - q < 26; }); }).sort(function (p, q) { return p.sev - q.sev || q.len - p.len || p.i - q.i; }).forEach(function (n) { if (pick.length >= 3) return; var c = Math.round((n.i0 + n.i1) / 2), out = -n.dir, ok = 0, z; if (pick.some(function (e) { return Math.abs(e - c) < far; })) return; for (z = -6; z <= 6; z += 3) if (rallyRoom(t, c + z, out * (HW + 8.5))) ok++; if (ok < 3) return; pick.push(c); side(c - 6, c + 6, out, 9, 300 + pick.length * 37, 7.5, 1); for (k = 0; k < 7; k++) if (rallyRoom(t, c - 1.5 + k * 0.5, out * (HW + 3.6))) add('bale', c - 1.5 + k * 0.5, out * (HW + 3.6), Math.PI / 2); });
    /* marshals on their own: at hairpins without a crowd, before big jumps, and at every third timing point */
    var mp = [], put9 = function (i, sd) { if (i < a + 40 || i > b - 40 || mp.length >= 7 || mp.concat(pick).some(function (e) { return Math.abs(e - i) < 28; })) return; if (marshal(i, sd, 900 + i) || marshal(i, -sd, 900 + i)) mp.push(i); };
    notes.forEach(function (n) { if (n.dir && n.sev <= 2) put9(Math.max(0, n.i0 - 5), n.dir); }); t.obs.forEach(function (o) { if (o.k === 'jump') put9(o.i0 - 6, 1); }); (t.gates || []).forEach(function (g, n) { var gi = typeof g === 'number' ? g : g && (g.idx !== undefined ? g.idx : g.i); if (n % 3 === 1 && gi > 0) put9(gi, n % 2 ? 1 : -1); });
    return { T: T, L: L, Z: Z, B: B };
  }
  /** one tick. s.ro: what this run has moved: { m: number of a thing -> where it is now, cut: tape that is down } */
  function rallyThingsStep(s, t, ev, dt) {
    var W = t.things; if (!W) return; var R = s.ro || (s.ro = { m: {}, l: [], cut: {}, px: s.x, pz: s.z }), fx = DM.sin(s.yaw), fz = DM.cos(s.yaw), rx = fz, rz = -fx, tum = s.rb ? s.rb.rest === true : s.rolled,       /* in the air and tumbling it still trades momentum; only a car that has come to rest on its roof is left alone */ k, a, b, i, near = [], seen = {}, q0 = Math.floor(s.idx / 8);
    var cvx = tum ? (s.x - R.px) / dt : s.u * fx + s.v * rx, cvz = tum ? (s.z - R.pz) / dt : s.u * fz + s.v * rz; R.px = s.x; R.pz = s.z; if (cvx * cvx + cvz * cvz > 10000) return;
    for (k = q0 - 1; k <= q0 + 1; k++) if (W.B[k]) for (i = 0; i < W.B[k].length; i++) { near.push(W.B[k][i]); seen[W.B[k][i]] = 1; } for (i = 0; i < R.l.length; i++) if (!seen[R.l[i]]) near.push(R.l[i]);
    var D1 = s.dCfg || DCAR, m1 = D1.mass, I1 = m1 * (D1.izK || CAR.kz), hw = RB_W + RB_C, hl = (RB_F + RB_R) / 2 + RB_C, mid = (RB_F - RB_R) / 2, top = 0;
    for (a = 0; a < near.length; a++) { var id = near[a], o = W.T[id], D = o.D, g = R.m[id]; if (g && o.k === 'stake') continue;       /* snapped: it lies there or flies off, and the car runs over it */ var ox = g ? g.x : o.x, oz = g ? g.z : o.z, oy = g ? g.y : o.y, or = g ? g.ry : o.ry, cx = s.x + fx * mid, cz = s.z + fz * mid, dx = cx - ox, dz = cz - oz; if (dx * dx + dz * dz > 14 || s.y > oy + D.h || s.y + 1.5 < oy) continue;
      // the car and the thing are two boxes on the ground: the side with the least overlap is where they meet
      var ex = DM.cos(or), ez = -DM.sin(or), gx = DM.sin(or), gz = DM.cos(or), AX = [[rx, rz], [fx, fz], [ex, ez], [gx, gz]], best = 1e9, nx = 0, nz = 0, hit = true;
      for (b = 0; b < 4 && hit; b++) { var A = AX[b], d = dx * A[0] + dz * A[1], ra = hw * Math.abs(rx * A[0] + rz * A[1]) + hl * Math.abs(fx * A[0] + fz * A[1]) + D.hx * Math.abs(ex * A[0] + ez * A[1]) + D.hz * Math.abs(gx * A[0] + gz * A[1]), pen = ra - Math.abs(d); if (pen <= 0) hit = false; else if (pen < best) { best = pen; nx = d < 0 ? -A[0] : A[0]; nz = d < 0 ? -A[1] : A[1]; } }
      if (!hit) continue;
      // where they touch: the corners of either that lie in the other
      var px = 0, pz = 0, n = 0, c1, c2, X, Zz, u1, w1; for (c1 = -1; c1 <= 1; c1 += 2) for (c2 = -1; c2 <= 1; c2 += 2) { X = cx + rx * hw * c1 + fx * hl * c2; Zz = cz + rz * hw * c1 + fz * hl * c2; u1 = (X - ox) * ex + (Zz - oz) * ez; w1 = (X - ox) * gx + (Zz - oz) * gz; if (Math.abs(u1) <= D.hx && Math.abs(w1) <= D.hz) { px += X; pz += Zz; n++; } X = ox + ex * D.hx * c1 + gx * D.hz * c2; Zz = oz + ez * D.hx * c1 + gz * D.hz * c2; u1 = (X - cx) * rx + (Zz - cz) * rz; w1 = (X - cx) * fx + (Zz - cz) * fz; if (Math.abs(u1) <= hw && Math.abs(w1) <= hl) { px += X; pz += Zz; n++; } }
      if (n) { px /= n; pz /= n; } else { px = ox; pz = oz; }
      var fixed = D.m === 0, i2 = fixed ? 0 : 1 / D.m, I2 = fixed ? 0 : 12 / (D.m * 4 * (D.hx * D.hx + D.hz * D.hz) + 1e-9), ax = px - s.x, az = pz - s.z, bx = px - ox, bz = pz - oz, r1 = tum ? 0 : s.r, vx = cvx + r1 * az - (g ? g.vx + g.w * bz : 0), vz = cvz - r1 * ax - (g ? g.vz - g.w * bx : 0), vn = vx * nx + vz * nz, a1 = az * nx - ax * nz, a2 = bz * nx - bx * nz;
      if (!fixed && !g) { g = R.m[id] = { x: ox, z: oz, y: oy, ry: or, vx: 0, vy: 0, vz: 0, w: 0, a: 0, on: 1, idx: Math.round(o.i) }; R.l.push(id); }
      var sh = fixed ? 1 : D.m / (D.m + m1), out = Math.min(best, 0.25); if (!tum) { s.x += nx * out * sh; s.z += nz * out * sh; cx = s.x + fx * mid; cz = s.z + fz * mid; } if (g) { g.x -= nx * best * (tum ? 1 : 1 - sh); g.z -= nz * best * (tum ? 1 : 1 - sh); g.on = 1; }
      if (vn >= 0) continue;
      var J = -(1 + D.e) * vn / (1 / m1 + a1 * a1 / I1 + i2 + a2 * a2 * I2), tx = -nz, tz = nx, vt = vx * tx + vz * tz, t1 = az * tx - ax * tz, t2 = bz * tx - bx * tz, F = Math.min(Math.abs(vt) / (1 / m1 + t1 * t1 / I1 + i2 + t2 * t2 * I2), D.mu * J) * (vt > 0 ? -1 : 1), ix = J * nx + F * tx, iz = J * nz + F * tz;
      if (!tum) { cvx += ix / m1; cvz += iz / m1; s.r = clamp(s.r + (J * a1 + F * t1) / I1, -9, 9); s.u = cvx * fx + cvz * fz; s.v = cvx * rx + cvz * rz;
        var dv = J / m1, eq = fixed ? -vn : dv * 1.6; if (fixed && s.dw && s.dw.length === 4) for (b = 0; b < 4; b++) if (Math.abs(s.dw[b] - s.u / D1.wheelR) * D1.wheelR > 2) s.dw[b] = s.u / D1.wheelR;
        if (eq > 1.2) { var lx = ax * rx + az * rz, lz = ax * fx + az * fz, lnx = nx * rx + nz * rz, lnz = nx * fx + nz * fz; if (eq > top) { top = eq; s.lastImpact = { x: lx, z: lz, nx: lnx, nz: lnz, m: eq, rock: false }; } if (t.dmg2 === true) dmg2Hit(s, 0.5 * vn * vn * (fixed ? 1 : D.m / (D.m + m1)), D.mat, lx, lz, lnx, lnz, 0.45); } }
      if (g) { g.vx -= ix / D.m; g.vz -= iz / D.m; g.w = clamp(g.w - (J * a2 + F * t2) * I2, -12, 12); g.vy = Math.max(g.vy, Math.min(4, -vn * (o.k === 'stake' ? 0.16 : 0.12))); if (o.k === 'stake') { g.vx *= 0.5; g.vz *= 0.5; } } }       // a sloping nose lifts what it hits
    var wet9 = s.dWat && !tum ? Math.max(s.dWat[0], s.dWat[1], s.dWat[2], s.dWat[3]) : 0; if (wet9 > 0.06 && !R.wet && s.grounded) { if (cvx * cvx + cvz * cvz > 49) ev.splash = Math.max(ev.splash || 0, Math.sqrt(cvx * cvx + cvz * cvz) * 0.6); R.wet = 1; } else if (wet9 < 0.01) R.wet = 0;       /* into a pool */
    if (top > 2) { ev.crash = Math.max(ev.crash || 0, top); if (top > 3.5) s.crashes++; }
    // tape: thin plastic. The car goes through it and it falls
    if (!tum || s.y < 9e9) for (a = 0; a < W.L.length; a++) { var l = W.L[a], j0 = W.T[l[0]].i, j1 = W.T[l[l.length - 1]].i; if (s.idx < j0 - 3 || s.idx > j1 + 3) continue; for (b = 1; b < l.length; b++) { var key = a + ':' + b; if (R.cut[key]) continue; var A0 = W.T[l[b - 1]], A1 = W.T[l[b]]; if (R.m[l[b - 1]] || R.m[l[b]]) { R.cut[key] = 1; continue; } if (s.y > A0.y + 1.1) continue;
          var sx = A1.x - A0.x, sz = A1.z - A0.z, qx = s.x - A0.x, qz = s.z - A0.z, lo = 0, hi = 1, pr, dd; for (k = 0; k < 2 && lo <= hi; k++) { var U = k ? [fx, fz] : [rx, rz], hf = k ? hl : hw, p0 = -(qx * U[0] + qz * U[1]) - (k ? mid : 0); pr = sx * U[0] + sz * U[1]; if (Math.abs(pr) < 1e-6) { if (Math.abs(p0) > hf) lo = 2; continue; } var h0 = (-hf - p0) / pr, h1 = (hf - p0) / pr; lo = Math.max(lo, Math.min(h0, h1)); hi = Math.min(hi, Math.max(h0, h1)); } if (lo <= hi) R.cut[key] = 1; } }
    // what is loose flies, lands, slides and stops
    for (a = 0; a < R.l.length; a++) { g = R.m[R.l[a]]; if (!g.on) continue; D = W.T[R.l[a]].D; g.vy -= 9.81 * dt; g.x += g.vx * dt; g.z += g.vz * dt; g.y += g.vy * dt; g.ry += g.w * dt; var gr = groundAt(t, g.x, g.z, g.idx, {}).gy, v = Math.sqrt(g.vx * g.vx + g.vz * g.vz), low = g.y <= gr; if (low) { g.y = gr; if (g.vy < 0) g.vy = g.vy < -1.5 ? -g.vy * 0.2 : 0; var k1 = v > 1e-6 ? Math.max(0, 1 - 7 * dt / v) : 0; g.vx *= k1; g.vz *= k1; g.w *= Math.max(0, 1 - 5 * dt); }
      g.a += (v > 2 ? v * 1.3 : 0) * dt; if (v <= 2 && low) { var rest = Math.round(g.a / (Math.PI / 2)) * Math.PI / 2; g.a += (rest - g.a) * Math.min(1, dt * 8); if (v < 0.05 && Math.abs(g.vy) < 0.1 && Math.abs(g.w) < 0.05 && Math.abs(rest - g.a) < 0.01) { g.on = 0; g.vx = g.vz = g.vy = g.w = 0; } } if (v > 1) g.idx = nearest(t, g.x, g.z, g.idx); }
  }
  function air4(F) { return F[0] <= 0 && F[1] <= 0 && F[2] <= 0 && F[3] <= 0; }       // (GT3R5) all four wheels off the ground: no link forces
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
  var DSHAPE_B = 2.6418;        // tan(pi / (2 * shapeC)): puts the peak of the grip curve at combined slip = 1
  function dTorque(rpm, Dc) { var T = (Dc && Dc.torque) || DCAR.torque, i; if (rpm <= T[0][0]) return T[0][1]; for (i = 1; i < T.length; i++) if (rpm <= T[i][0]) return T[i - 1][1] + (T[i][1] - T[i - 1][1]) * (rpm - T[i - 1][0]) / (T[i][0] - T[i - 1][0]); return T[T.length - 1][1]; }
  function driftInit(s, u) { var w = (u || 0) / DCAR.wheelR; s.tT = null; s.aeF = undefined; s.aeR = undefined; s.dw = [w, w, w, w]; s.dGear = 1; s.dShift = 0; s.gPh = 0; s.gSy = false; s.gHold = 0; s.dAxF = 0; s.dAyF = 0; s.dAxN = 0; s.dAyN = 0; s.sInit = 0; s.dRev = false; s.dRpm = DCAR.rpmIdle; s.dSr = [0, 0, 0, 0]; s.dSa = [0, 0, 0, 0]; s.dSaF = [0, 0, 0, 0]; s.dDel = 0; s.dAlign = 0; s.sZ = 0; s.sZv = 0; s.sTh = 0; s.sThv = 0; s.sPh = 0; s.sPhv = 0; s.sD = [0, 0, 0, 0]; s.sDp = [0, 0, 0, 0]; s.sC = [1, 1, 1, 1]; if (!s.sG) s.sG = [0, 0, 0, 0]; s.dUse = [0, 0, 0, 0]; s.dFz = [0, 0, 0, 0]; s.dDelta = 0; s.dBeta = 0; }
  /** one physics tick of the drift car. u forward, v sideways, r yaw rate; steer -1..1, thr / brk / hb 0..1; gsurf = grip of the surface (1 tarmac); slU / slV = gravity along the slope; extraDrag m/s^2. Writes s.dU, s.dV, s.dR. */
  function driftDyn(s, u, v, r, steer, thr, brk, hb, gsurf, extraDrag, slU, slV, dt, free) {
    if (!s.dw || !(s.sZ + s.sTh + s.sPh + s.dw[0] + s.dw[1] + s.dw[2] + s.dw[3] + s.dAxN + s.dAyN === s.sZ + s.sTh + s.sPh + s.dw[0] + s.dw[1] + s.dw[2] + s.dw[3] + s.dAxN + s.dAyN) || Math.abs(s.dw[2]) > 1e4) driftInit(s, u);
    var D = s.dCfg || DCAR, L = D.a1 + D.a2, hT = D.track / 2, n = 4, h = dt / n, w = s.dw, k, i;
    var au0 = Math.abs(u), beta0 = DM.atan2(v, Math.max(au0, 3)), sp0 = Math.sqrt(u * u + v * v);
    var lim = D.steerLow / (1 + DM.pow(au0 / D.steerSpeed, 1.5)) + D.steerHigh; if (s.dDirect === true) lim = D.steerLock;       /* (RIG13) direct steering: no speed-based lock limit */
    if (D.hsTurn) lim *= 1 + (D.hsTurn - 1) * smoothstep(D.hsLo, D.hsHi, au0);       // (v49) REAL car from RACE3.from: slightly sharper turn-in at speed
    if (steer * v > 0) lim = Math.max(lim, Math.min(D.steerLock, Math.abs(beta0) * 1.05 + 0.12));       // opposite lock: the wheels can reach the way the car is really going, and a little past it. The driver still has to steer there
    // hands off the wheel (no steering key held): the front wheels castor round to point the way the car is travelling, as a released steering wheel really does. It catches part of a slide; holding it and steering out of it is still the driver's job
    var alignT = free && s.dDirect !== true && sp0 > 4 ? clamp(beta0 * D.selfAlign, -D.steerLock, D.steerLock) : 0; s.dAlign = (s.dAlign || 0) + clamp(alignT - (s.dAlign || 0), -D.alignRate * dt, D.alignRate * dt);
    var deltaT = clamp(steer * lim + s.dAlign, -D.steerLock, D.steerLock); if (D.csK && s.dDirect !== true && steer * v > 0 && au0 > D.csV0) { var cs5 = clamp(beta0 + D.csK * (DM.atan2(v + r * D.a1, au0) - beta0), -D.steerLock, D.steerLock) * Math.abs(steer); deltaT += (cs5 - deltaT) * smoothstep(D.csB0, D.csB1, Math.abs(beta0)) * smoothstep(D.csV0, D.csV1, au0); } var stR13 = s.dDirect === true ? 30 : D.steerRate; s.dDel = (s.dDel || 0) + clamp(deltaT - (s.dDel || 0), -stR13 * dt, stR13 * dt);       // the front wheels take time to swing from lock to lock
    var delta = s.dDel, cd = DM.cos(delta), sd = DM.sin(delta);
    // traction control for a car going straight: it trims the engine so the rear tyres hook up. The moment the driver turns the wheel, pulls the handbrake or the car is sliding, it lets go completely and all 760 hp reaches the tyres
    var in5 = D.tc5 !== undefined && thr > D.tc5.thr && Math.abs(steer) > D.tc5.st && sp0 > 6;       // (DRIFT5) full throttle with the wheel turned is the driver asking for the tail to come out
    if (hb > 0.05 || Math.abs(beta0) > D.tcBeta1 || in5) { s.dArm = 1; s.dArmT = 0; } else if (s.dArm && Math.abs(beta0) < D.tcBeta0) { s.dArmT = (s.dArmT || 0) + dt; if (s.dArmT > 0.4) s.dArm = 0; } else s.dArmT = 0;       // a drift is ON from an e-brake pull (or a slide already past the limit) until the car has been straight again for a moment
    var tcs = s.dArm ? 0 : 1, tcT5 = 0;       // (fixed GT3 calibration: it works in corners too, so the car stays planted under power. It only lets go while the car is actually sliding, which is what the e-brake is for)
    var dnf = 0.5 * 1.2 * D.downCl * sp0 * sp0, dnf0 = dnf, aeroX = 0, ckIn = s.dRigOn === true && ((s.dClQ || 0) >= 8 || s.dNeut === true), clutch = hb > 0.1 || ckIn;       // aerodynamic downforce from the splitter, wing and floor; pulling the hydraulic handbrake drops the clutch, as a drift car's does
    // reverse gear: brake held at a standstill
    if (s.hR === 1) s.dRev = false; else if (s.hR === 2) s.dRev = u < 0.6;       /* (HOLD22) own gears */
    else if (thr > 0.02 || brk < 0.02 || s.dBoth === true) s.dRev = false; else if (u < 0.6 && Math.abs(v) < 2) s.dRev = true;       /* (v43) both pedals down: the brakes hold the car where it is. It never selects reverse (that is what lets a driver sit on the 2-step) */
    var G = s.dRev ? -D.reverse * D.final : D.gears[s.dGear - 1] * D.final, roadRpm = (D.gearHold ? Math.hypot(u, v) : Math.abs(u)) / D.wheelR * Math.abs(G) * 9.549297;       /* (DRIFTGEAR) from 2026-12-08 the drift gearbox goes by the car's total speed, not just its forward part, so a sideways slide keeps its gear (it used to drop to first with the car still doing 60 mph) */
    if (!s.dRev) {                                                  // the gearbox picks the gear from road speed; a short torque cut on each shift
      if (s.dRigOn === true && s.dGearSel > 0 && s.dGearSel < 7) { var gM = Math.min(s.dGearSel, D.gears.length); if (gM !== s.dGear) { s.dGear = gM; s.dShift = D.shiftTime; s.dLimT = 0; s.dUpT = 0; } }       /* (RIG13) manual: the driver's gear */
      if (s.dShift > 0) s.dShift -= dt;
      else if (s.dRigOn === true && s.dGearSel > 0) { }       /* (RIG13) manual or neutral: the automatic gearbox stays out of it */
      else if (s.track.start5 === true && s.track.drift === true && s.dArm && sp0 > 6) {       /* (START 5) a drift car stays in its gear for the whole slide, the engine up on the limiter and the rear tires spinning. It only changes up when the car itself outruns the gear, and down when the engine is about to fall off its power */ var wR5 = Math.abs((w[2] + w[3]) / 2 * G) * 9.549297; if (s.track.dgear8 === true) s.dLimT = (wR5 >= D.rpmLimit - 60 && thr > 0.5) ? (s.dLimT || 0) + dt : 0;       /* (DGEAR 8) time the engine has spent bouncing off the limiter on the gas in this slide */
        if ((roadRpm > D.rpmLimit || (s.track.dgear8 === true && s.dLimT > 0.35 && (s.track.dgear10 === true ? wR5 * D.gears[s.dGear] / D.gears[s.dGear - 1] > 5000 : roadRpm * D.gears[s.dGear] / D.gears[s.dGear - 1] > 3800))) && s.dGear < D.gears.length) { s.dGear++; s.dShift = D.shiftTime; s.dLimT = 0; if (s.track.dgear10 === true) s.dUpT = 0.5; } else if (s.dGear > 1 && !clutch && (s.dUpT > 0 ? (s.dUpT -= dt, wR5 < 3200) : wR5 < 4600) && roadRpm * D.gears[s.dGear - 2] / D.gears[s.dGear - 1] < D.shiftUp * 0.93) { s.dGear--; s.dShift = D.shiftTime; } }
      else if ((roadRpm > D.shiftUp || (D.shift5 && Math.abs((w[2] + w[3]) / 2) * Math.abs(G) * 9.549297 > D.shift5 && !(D.shiftHyst && roadRpm < D.shiftDown * D.shiftHyst))) && s.dGear < D.gears.length) { s.dGear++; s.dShift = D.shiftTime; }
      else if (roadRpm < D.shiftDown * (D.gears[s.dGear - 1] / D.gears[Math.max(0, s.dGear - 2)]) * 1.0 && s.dGear > 1 && roadRpm * D.gears[s.dGear - 2] / D.gears[s.dGear - 1] < D.shiftUp * 0.93) { s.dGear--; s.dShift = D.shiftTime; }
      G = D.gears[s.dGear - 1] * D.final;
    }
    var Ir = (clutch || s.dEr > 0) ? D.wheelI : D.wheelI + D.engineI * G * G / 2, W = D.mass * 9.81, Fzf0 = W * D.a2 / L / 2, Fzr0 = W * D.a1 / L / 2, mov, sp, dnF = dnf * D.downFront / 2, dnR = dnf * (1 - D.downFront) / 2;
    var X = [D.a1, D.a1, -D.a2, -D.a2], Y = [hT, -hT, hT, -hT], axN = 0, ayN = 0;
    for (k = 0; k < n; k++) {
      // --- suspension: each corner's spring and damper is worked by the gap between its own wheel (on its own bit of ground) and the body above it. The four forces are the tyre loads, and they move the body in heave, pitch and roll ---
      if (D.aero) { var Ae = D.aero, qCL = 0.5 * 1.2 * D.downCl * sp0 * sp0, qRef = 0.5 * 1.2 * D.downCl * Ae.vRef * Ae.vRef, hfR = -qRef * D.downFront / 2 / D.kF, hrR = -qRef * (1 - D.downFront) / 2 / D.kR;       // (GT3R2) ride height of each end against its settled height at the reference speed
        var hfA = (s.sZ - s.sTh * D.a1) - (s.sG[0] + s.sG[1]) / 2, hrA = (s.sZ + s.sTh * D.a2) - (s.sG[2] + s.sG[3]) / 2;       // height of each end ABOVE THE GROUND under it (body height minus the ground at that axle), so a kerb or bump that lifts a wheel lowers the floor's clearance instead of lifting the body in the air
        var aFt = clamp(1 + Ae.kF * (hfR - hfA), Ae.lo, Ae.hi), aRt = clamp(1 + Ae.kR * (hrR - hrA), Ae.lo, Ae.hi), kAe = 1 - DM.exp(-h / Ae.tau), aF, aR;
        if (s.aeF === undefined) { s.aeF = aFt; s.aeR = aRt; } else { s.aeF += (aFt - s.aeF) * kAe; s.aeR += (aRt - s.aeR) * kAe; } aF = s.aeF; aR = s.aeR;       // the flow under the car follows the ride height over a car length, not instantly (60 ms time constant); starts from the settled value
        dnF = qCL * D.downFront * aF / 2; dnR = qCL * (1 - D.downFront) * aR / 2; dnf = 2 * dnF + 2 * dnR; aeroX = dnf0 > 1 ? CAR.drag * sp0 * sp0 * Ae.dragK * (dnf / dnf0 - 1) : 0; }
      var Fz = [0, 0, 0, 0], FX = 0, FY = 0, MZ = 0, Fxw = [0, 0, 0, 0], dF = [0, 0, 0, 0], sG = s.sG, c;
      for (c = 0; c < 4; c++) { var hc = s.sZ - s.sTh * X[c] + s.sPh * Y[c], dc = clamp(sG[c] - hc, -D.droop - 0.04, D.bump + 0.035), dv2 = (dc - s.sDp[c]) / h, fr2 = c < 2; if (k === 0 && !s.sInit) dv2 = 0; s.sDp[c] = dc;
        var fS = (fr2 ? D.kF : D.kR) * dc + (fr2 ? D.cF : D.cR) * (D.susp ? (dv2 > 0 ? D.susp.bump : D.susp.reb) : 1) * clamp(dv2, -3, 3); if (dc > D.bump) fS += (fr2 ? D.kF : D.kR) * D.bumpK * (dc - D.bump);       // bump stop
        dF[c] = fS; s.sD[c] = dc; }
      var ab = D.arbF * (s.sD[0] - s.sD[1]); dF[0] += ab; dF[1] -= ab; ab = D.arbR * (s.sD[2] - s.sD[3]); dF[2] += ab; dF[3] -= ab; s.sInit = 1;
      for (c = 0; c < 4; c++) { var f0 = (c < 2 ? Fzf0 : Fzr0), fU = D.unsprung * 9.81, air = s.sD[c] < -D.droop; if (dF[c] < -(f0 - fU) || air) dF[c] = -(f0 - fU); Fz[c] = air ? 0 : Math.min(f0 + dF[c], f0 * 3.5 + (c < 2 ? dnF : dnR)); if (air) dF[c] = -f0; else if (dF[c] > f0 * 2.5) dF[c] = f0 * 2.5; s.sC[c] = air ? 0 : 1; }       // an unloaded spring still leaves the weight of the wheel, hub and brake on the tyre while it can reach the ground; past full droop the wheel is in the air and carries nothing
      var gFr = 0, rArm = D.cgH;
      if (D.susp) { var Sp = D.susp, aX = s.dAxN, aY = s.dAyN, gB = aX < 0 ? Sp.ad * D.brakeBias : Sp.as, Tgf = D.mass * (D.a2 / L) * aY * Sp.rcF / D.track, Tgr = D.mass * (D.a1 / L) * aY * Sp.rcR / D.track, Gp = -D.mass * aX * D.cgH / L * gB;       // (GT3R5) load that goes through the links
        gFr = gB; rArm = D.cgH - (Sp.rcF * (D.a2 / L) + Sp.rcR * (D.a1 / L));
        if (!air4(Fz)) { Fz[0] += Gp / 2 - Tgf; Fz[1] += Gp / 2 + Tgf; Fz[2] += -Gp / 2 - Tgr; Fz[3] += -Gp / 2 + Tgr; for (c = 0; c < 4; c++) if (Fz[c] < 0) Fz[c] = 0; } }
      var zdd = (dF[0] + dF[1] + dF[2] + dF[3] - dnf) / D.mass, thdd = (-(X[0] * (dF[0] + dF[1]) + X[2] * (dF[2] + dF[3])) - D.mass * s.dAxN * D.cgH * (1 - gFr) + D.a1 * dnF * 2 - D.a2 * dnR * 2) / D.iPitch, phdd = (Y[0] * (dF[0] + dF[2]) + Y[1] * (dF[1] + dF[3]) + D.mass * s.dAyN * rArm) / D.iRoll;
      s.sZv = clamp(s.sZv + zdd * h, -3, 3); s.sZ = clamp(s.sZ + s.sZv * h, -0.12, 0.12); s.sThv = clamp(s.sThv + thdd * h, -4, 4); s.sTh = clamp(s.sTh + s.sThv * h, -0.07, 0.07); s.sPhv = clamp(s.sPhv + phdd * h, -4, 4); s.sPh = clamp(s.sPh + s.sPhv * h, -0.09, 0.09);       // (the body cannot sit further than its bump stops and droop allow)
      sp = Math.sqrt(u * u + v * v); mov = clamp(sp / 2.5, 0, 1);
      for (i = 0; i < 4; i++) {
        var fz = Fz[i] > 0 ? Fz[i] : 0, vx = u - r * Y[i], vy = v + r * X[i], vxw = vx, vyw = vy, front = i < 2;
        if (front) { vxw = vx * cd + vy * sd; vyw = -vx * sd + vy * cd; }
        var den = Math.max(Math.abs(vxw), 3), sr = (w[i] * D.wheelR - vxw) / den, saRaw = DM.atan2(vyw, den), saf = s.dSaF[i] + (saRaw - s.dSaF[i]) * Math.min(1, den * h / D.relax), sa = saf; s.dSaF[i] = saf;       // a tyre needs to roll about half a metre before its side force has built up or let go (relaxation length): grip does not snap back
        var pkw = s.dPk ? s.dPk[i] : 1, sx = sr / (D.srPeak * pkw), sy = sa / ((front ? D.saPeakF : D.saPeakR) * pkw), rho = Math.sqrt(sx * sx + sy * sy), fz0 = front ? Fzf0 : Fzr0;
        var tyF = 1, Ty = D.tyre;
        if (Ty) { if (!s.tT) s.tT = [Ty.t0, Ty.t0, Ty.t0, Ty.t0]; var dTm = (s.tT[i] - Ty.tOpt) / Ty.tW, gam = (front ? Ty.camF : Ty.camR) + (1 - (front ? Ty.gainF : Ty.gainR)) * (-s.sPh * (Y[i] > 0 ? 1 : -1)) * 57.29578, dGm = gam - Ty.gOpt;       // (GT3R4) grip from the tyre's temperature and its camber
          tyF = Math.max(Ty.lo, 1 - Ty.kT * dTm * dTm) * Math.max(0.9, 1 - Ty.kG * dGm * dGm); }
        var mu = (front ? D.muF : D.muR) * (1 - D.loadSens * (fz / fz0 - 1)) * gsurf * (s.dMuW ? s.dMuW[i] : 1) * tyF, F = rho > 1e-9 ? mu * fz * DM.sin(D.shapeC * DM.atan((D.shapeB || DSHAPE_B) * rho)) : 0;
        var tsa = sa, sl2 = Math.sqrt(sr * sr + tsa * tsa);
        if (Ty) { var Tn = s.tT[i] + h * (Ty.kh * F * den * sl2 - Ty.kc * (1 + sp / Ty.vC) * (s.tT[i] - Ty.tA)) / Ty.C; s.tT[i] = Tn < Ty.tA ? Ty.tA : Tn > 160 ? 160 : Tn; }       // the force points against the way the contact patch is actually sliding over the road (its slip velocity), so a spinning wheel still holds the car sideways in proportion
        var fxw = sl2 > 1e-9 ? F * sr / sl2 : 0, fyw = sl2 > 1e-9 ? -F * tsa / sl2 * mov : 0, fx = fxw, fy = fyw;
        if (front) { fx = fxw * cd - fyw * sd; fy = fxw * sd + fyw * cd; }
        if (s.dDrW && s.dDrW[i] > 0 && fz > 0) { var vq = Math.sqrt(vx * vx + vy * vy), fd = s.dDrW[i] * fz / 9.81 * clamp(vq, 0, 1); if (vq > 1e-6) { fx -= fd * vx / vq; fy -= fd * vy / vq; } }       /* loose ground drags on THIS wheel, at its own contact patch, against the way that patch is moving and in proportion to the load on it: two wheels in the gravel pull the car toward the gravel */
        if (s.dWat && s.dWat[i] > 0.01) { var wdp = s.dWat[i] < 0.9 ? s.dWat[i] : 0.9, vq2 = vx * vx + vy * vy, pl = 1 - 0.5 * smoothstep(10, 28, Math.sqrt(vq2)) * (1 - smoothstep(0.1, 0.3, wdp)), fwt = (250 * 0.22 * (wdp < 0.6 ? wdp : 0.6) * pl + (wdp > 0.3 ? 250 * 0.5 * (wdp - 0.3) : 0)) * vq2; if (fwt > 6000) fwt = 6000; if (vq2 > 1e-6) { var vqw = Math.sqrt(vq2); fx -= fwt * vx / vqw; fy -= fwt * vy / vqw; } }       /* (v43) water piles up against this wheel (and, once it is over the sills, against the body): the drag grows with the SQUARE of speed and with depth, and acts at this wheel, so two wheels in the water pull the car toward the water. A tire that is planing in shallow water pushes less of it. */
        if (D.absNow) s.dSr[i] = sr; FX += fx; FY += fy; MZ += X[i] * fy - Y[i] * fx; Fxw[i] = fxw; if (k === n - 1 && s.dDrW) { s.dFxB[i] = fx; s.dFyB[i] = fy; }
        if (k === n - 1) { s.dSr[i] = sr; s.dSa[i] = sa; s.dUse[i] = mu * fz > 1 ? Math.min(1.5, Math.sqrt(fxw * fxw + fyw * fyw) / (mu * fz)) : 0; s.dFz[i] = fz; }
      }
      var ax = FX / D.mass, ay = FY / D.mass;
      if (Math.abs(u) > 0.05) ax -= (u > 0 ? 1 : -1) * ((D.rollRes === undefined ? CAR.rollRes : D.rollRes) + CAR.drag * u * u + extraDrag + aeroX);
      var du = ax + v * r - slU, dv = ay - u * r - slV, dr = MZ / (D.mass * D.izK), low = clamp(1 - sp / 3, 0, 1);
      dv -= v * low * 9; dr -= r * low * 5;
      // --- the wheels ---
      var rpm = Math.max(D.rpmIdle, Math.abs((w[2] + w[3]) / 2 * G) * 9.549297), Te = 0, Tck = 0;
      if (s.dRigOn === true) {       /* (RIG13) clutch out: the engine revs freely. Pedal coming up with the engine above the wheels: the clutch slips that spin into the rear axle (clutch kick), then locks */
        if (ckIn) { if (!(s.dEr > 0)) s.dEr = rpm; var tgtE = thr > 0.02 ? D.rpmIdle + (D.rpmLimit - D.rpmIdle) * thr : D.rpmIdle; s.dEr += clamp(tgtE - s.dEr, -4000 * h, 12000 * h); }
        else if (s.dEr > 0) { if (s.dEr > rpm + 30) { Tck = Math.min(450 * clamp(1 - (s.dClQ || 0) / 8, 0, 1), 0.6 * (s.dEr - rpm)); s.dEr -= Tck / D.engineI * 9.549297 * h; if (s.dEr <= rpm) s.dEr = 0; } else s.dEr = 0; } }
      if (s.dRev) Te = dTorque(rpm, D) * brk * 0.55 * (u > -9 ? 1 : 0);
      else if (s.dShift > 0 || clutch) Te = 0;
      else if (thr > 0.02) { Te = dTorque(rpm, D) * (D.pwr || 1) * thr * clamp((D.rpmLimit + 250 - rpm) / 250, 0, 1); if (D.tc5) { if (s.dArm && Math.abs(beta0) < D.tcBeta1) { tcs = 1; tcT5 = D.tc5.sr; } var ab5 = Math.abs(beta0); if (ab5 > D.tc5.spin0) Te *= clamp(1 - (ab5 - D.tc5.spin0) / (D.tc5.spin1 - D.tc5.spin0), 0, 1); } if (tcs > 0) { var srA = ((w[2] + w[3]) / 2 * D.wheelR - u) / Math.max(Math.abs(u), 7); var tcT = tcT5 > 0 ? tcT5 : D.tcSlip * (1 - (D.tcLat === undefined ? 0.8 : D.tcLat + (0.8 - D.tcLat) * smoothstep(D.tcB0, D.tcB1, Math.abs(s.dBeta || 0))) * Math.min(1, Math.abs(s.dAyF) / 11)); Te *= 1 - tcs * (1 - clamp(1 - (srA - tcT) / 0.06, 0.12, 1)); } }       // in a corner it allows far less wheelspin, so the rear tyres keep their side grip       // the limiter cuts the engine: this is what caps the wheelspin in each gear
      else Te = -D.engineBrake * rpm / D.rpmLimit;
      var Tax = (Te + Tck) * G * D.eff, Tl;
      if (D.lsd) { var Lk = D.lsd, dwr = w[2] - w[3], Tlk = Math.min(Lk.max, Lk.pre + (Tax > 0 ? Lk.pwr * Tax : -Lk.cst * Tax)), Tst = 0.9 * Math.abs(dwr) * Ir / (2 * h); if (Lk.tau) { if (s.dLkS < 0) s.dLkS = Tlk; s.dLkS += (Tlk - s.dLkS) * Math.min(1, h / (Tlk > s.dLkS ? Lk.tauUp : Lk.tau)); Tlk = s.dLkS; } Tl = (dwr > 0 ? 1 : dwr < 0 ? -1 : 0) * Math.min(Tlk, Tst); }       // (GT3R1) clutch-pack LSD: Tl > 0 takes torque from rear wheel 2 (faster) and gives it to wheel 3
      else Tl = clamp(D.diffLock * (w[2] - w[3]), -D.diffMax, D.diffMax);
      var Tb = s.dRev ? 0 : brk * D.brakeT * (s.track && s.track.stx === true ? 1.1 : 1), bF1 = D.brkF === undefined ? D.brakeBias : D.brkF, bR1 = 1 - bF1, FzA = Fz[0] + Fz[1] + Fz[2] + Fz[3]; if (D.ebd && FzA > 1) bR1 = Math.min(bR1, D.ebd * (Fz[2] + Fz[3]) / FzA); var TbF = Tb * bF1 / 2, TbR = Tb * bR1 / 2 + hb * D.hbT;
      for (i = 0; i < 4; i++) {
        var rear = i >= 2, I = rear ? Ir : D.wheelI, Td = rear ? Tax / 2 + (i === 2 ? -Tl : Tl) : 0, wn = w[i] + h * (Td - Fxw[i] * D.wheelR) / I, tbi = rear ? TbR : TbF;
        if (Tb > 0) { var aS1 = rear && D.absSlipR !== undefined ? D.absSlipR : D.absSlip; if (D.absLat && !rear) { var sy1 = s.dSaF[i] / D.saPeakF; aS1 *= 1 - D.absLat * Math.min(1, sy1 * sy1); } var abs = clamp(1 - (-s.dSr[i] - aS1) / 0.06, D.absMin === undefined ? 0.1 : D.absMin, 1); tbi = rear ? Tb * bR1 / 2 * abs + hb * D.hbT : TbF * abs; }       // anti-lock brakes (fixed calibration) on the foot brake only: the handbrake is allowed to lock the rears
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
    o.h = 0; o.mu = 1; o.drag = 0; o.kind = 0; if (t.rally === true) return rallySurf(t, idx, latS, sAlong, o);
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
    var wL = t.wx === true ? wxLine(t, off, v) : null; if (wL) for (i = 0; i < N; i++) { var kw = Math.max(kp[i], 1e-4), cw = ca * wL.m[i]; v[i] = Math.min(wL.cap[i], kw > cw * 1.05 ? Math.min(vTop, Math.sqrt(g0 * wL.m[i] / (kw - cw))) : vTop); }
    v[N - 1] = Math.min(v[N - 1], vTop);
    for (i = N - 2; i >= 0; i--) { var vn = v[i + 1], dec = (D.muF * 9.81 + D.muF * 0.5 * 1.2 * D.downCl * vn * vn / D.mass) * 0.62 * scale * (wL ? wL.m[i] : 1); v[i] = Math.min(v[i], Math.sqrt(vn * vn + 2 * dec * DS)); }       // braking points: back from every corner at a braking effort the tyres can hold
    var wet = false; if (wL) for (i = 0; i < N; i++) if (wL.m[i] < 0.97) { wet = true; break; }
    return (t[key] = { px: px, pz: pz, v: v, kp: kp, wet: wet });
  }
  function gt3Pilot(s, t, P, st) {
    var N = t.N, au = Math.abs(s.u), look = 3.5 + 0.36 * au, j = Math.min(N - 1, s.idx + Math.max(2, Math.round(look / DS))), dx = P.px[j] - s.x, dz = P.pz[j] - s.z, fx = DM.sin(s.yaw), fz = DM.cos(s.yaw), mg = P.wet && s.wMu ? clamp((s.wMu[0] + s.wMu[1] + s.wMu[2] + s.wMu[3]) / 4, 0.15, 1) : 1, ang = DM.atan2(dx * fz - dz * fx, dx * fx + dz * fz) - (mg < 1 ? Math.min(1, (1 - mg) / 0.4) * (0.01 * (s.dBeta || 0) + 0.15 * ((s.r || 0) - s.u * t.K[Math.min(N - 1, s.idx + 2)])) : 0), dist = Math.max(3, DM.hypot(dx, dz)), bits = 0;
    var D = DCAR_RACE, want = DM.atan(2 * (D.a1 + D.a2) * DM.sin(ang) / dist), lim = D.steerLow / (1 + DM.pow(au / D.steerSpeed, 1.5)) + D.steerHigh, need = clamp(1.8 * Math.abs(want) / lim, 0, 1), beta = s.dBeta || 0, sliding = Math.abs(beta) > 0.10 + 0.10 * (1 - mg);       // pure pursuit: the front-wheel angle that carries the car through the point it is aiming at, as a share of the lock available at this speed
    st.ph = (st.ph + 1) % 8;
    if (!sliding) { if (Math.abs(want) > 0.004 && st.ph < Math.ceil(need * 8)) bits |= want > 0 ? B_RIGHT : B_LEFT; }       // the share is delivered as short dabs on the key, the way a player feathers it
    else if (Math.abs(beta) > 0.3 && st.ph < 4) bits |= beta * s.u > 0 ? B_RIGHT : B_LEFT;       /* a real slide: hands mostly off so the wheel castors into it, a dab of opposite lock if it is a big one */
    var vt = P.v[Math.min(N - 1, s.idx + 2)];
    if (s.u > vt + 1.0) bits |= B_BRK;
    else if (s.u < vt - 0.3) { var load = Math.abs(s.dAyF || 0) / mg, duty = sliding ? 0 : (s.dArm ? 3 : load > 11 ? 3 : load > 7 ? 5 : 8); if (st.ph < duty) bits |= B_THR; }       // progressive throttle: part throttle while the tyres are loaded sideways, none while sliding
    if (au < 1) st.stuck++; else st.stuck = 0; if (st.stuck > 240) { bits = B_RECOVER; if (st.stuck > 242) st.stuck = 0; }
    return bits;
  }
  /** the par lap for a GT3 race day: { ms, log, cd, crashes, scale }. It first drives at the full plan; if that lap is not clean it backs the plan off a step and drives again, and the quickest clean lap is the par. */
  function gt3Par(t) {
    if (t._g3par !== undefined) return t._g3par;
    var scales = [1, 0.94, 0.88, 0.8, 0.7], best = null, si; if (t.rally === true) return rallyPar(t); if (t.wx === true && gt3Plan(t, 1).wet) scales = [0.96, 0.90, 0.84, 0.78, 0.72, 0.65, 0.57, 0.5];       /* (WEATHER) one lucky or unlucky lap no longer sets the par of a wet day */
    for (si = 0; si < scales.length; si++) {
      var P = gt3Plan(t, scales[si]), s = new Sim(t), st = { ph: 0, stuck: 0 }, log = [], last = -1, k, off = 0, sl = 0;
      for (k = 1; k < COUNTDOWN_TICKS + 120 * 200 && s.phase !== 'finished'; k++) { var bits = s.phase === 'racing' ? gt3Pilot(s, t, P, st) : 0; if (bits !== last) { log.push([k, bits]); last = bits; } s.step(bits); if (s.phase === 'racing') { if (s.offroad > 0.5) off++; if (Math.abs(s.dBeta || 0) > 0.2 && s.u > 5) sl++; } }
      if (s.phase !== 'finished') continue;
      var run = { ms: s.finishMs, log: log, cd: COUNTDOWN_TICKS, t: 0, par: true, crashes: s.crashes, offTicks: off, slideTicks: sl, scale: scales[si] }, clean = s.crashes === 0 && off < 120 && sl < 180;
      if (clean && (!best || !best.clean || run.ms < best.ms)) { run.clean = true; best = run; }       // a clean lap: no crash, under a second off the road, under a second and a half sliding. The quickest clean lap is the par
      else if (!best || (!best.clean && (run.crashes < best.crashes || (run.crashes === best.crashes && run.ms < best.ms)))) best = run;
      if (scales.length === 8 ? best && best.clean && best !== run : clean) break;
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
    for (var a = 0; a < 300; a++) { var t = candidate(base + '#' + a); if (!t) continue; var v = validate(t); if (!v.ok) continue; t.attempt = a; t.raceDate = raceDate; t.validation = v; var dl = (raceDate >= PLANC.from) ? lookOfDay(raceDate, '', 6) : null; if (dl) { t.biome = dl[0]; t.theme = dl[1]; t.look = dl[1] || dl[0]; } else { t.theme = 'circuit'; t.look = 'circuit'; } prepTrack(t); attachPlan(t, null, a); var c = findShortcutCandidates(t); buildFeatures(t, c); if (gorgeNone(t) && a < 280) continue; t.drift = true; t.name = 'Drift Park'; t.dzones = driftZones(t); return t; }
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
    Sim.prototype.reset = function () { var r = reset0.apply(this, arguments); this.dFar = -1; this.dFarT = 0; this.dLkS = -1; this.dScore = 0; this.dPend = 0; this.dChain = 0; this.dGap = 0; this.dMult = 1; this.dAng = 0; this.dCr = 0; this.dDir = 0; this.dSeg = 0; this.dSegPk = 0; this.dLostN = 0; this.driftScore = 0; this.dw = null; this.sPl = null; if (this.track && this.track.gt3r7 === true) this.brkK = 0; this.jT = 0; this.jOn = 0; this.jAng = 0; this.jThr = 0; this.jStr = 0; this.jZ = 0; this.jLine = 0; this.jHit = 0; this.jLinks = 0; this.jLast = 0; this.jLastN = 0; return r; };
    /** the judges' sheet for a drift run, each out of 100: line (clipping points), angle, fluidity (linked transitions), commitment (time sliding and on the throttle), control (drifts lost, straightening) */
    Sim.prototype.driftJudge = function () { var Zn = (this.track.dzones || []).length, T = Math.max(1, this.jT), on = this.jOn / T, c100 = function (x) { return Math.round(clamp(x, 0, 1) * 100); };
      return { line: c100(Zn ? this.jLine / Zn : 0), angle: c100(this.jOn ? (this.jAng / this.jOn) / 0.70 : 0), fluidity: c100(Zn > 1 ? this.jLinks / (Zn - 1) : 0), commitment: c100(0.65 * on / 0.75 + 0.35 * this.jThr / T), control: c100(1 - 0.2 * (this.dLostN || 0) - 1.2 * this.jStr / T - 0.02 * (this.crashes || 0)), zones: Zn, hit: this.jHit }; };
    Sim.prototype.step = function (bits) { var r = step0.call(this, bits); if (this.track.drift) driftTick(this, this.events); return r; }; })();
  /* (GORGE RAILS) solid bridge parapets, tunnel walls and low approach walls on Gorge days. Same rule as the staff review page's rails, now inside the physics so the server re-drives it identically. Only on race days from GRAIL.from; every other day and every other look is untouched. */
  var GRAIL = { from: '2026-12-18' };
  function gorgeRailBuild(t) {
    var N = t.N, half = t.width / 2, R = { 1: new Float32Array(N), '-1': new Float32Array(N) }, q;
    (t.gorges || []).forEach(function (F) { var sp = F.hp || 8, a0 = Math.max(2, F.idx - sp), b0 = Math.min(N - 3, F.idx + sp); for (q = a0; q <= b0; q++) { R[1][q] = half + 0.5; R[-1][q] = half + 0.5; } });
    (t.tunnels || []).forEach(function (F) { var sp = F.hp || 11, a0 = Math.max(2, F.idx - sp), b0 = Math.min(N - 3, F.idx + sp), gI, gSd, gnx, gnz, gmx, gOf, gh;
      for (q = Math.max(0, a0 - 1); q <= Math.min(N - 1, b0 + 1); q++) { R[1][q] = half + 0.3; R[-1][q] = half + 0.3; }
      for (gI = Math.max(0, a0 - 85); gI <= Math.min(N - 1, b0 + 85); gI++) for (gSd = -1; gSd <= 1; gSd += 2) { gnx = t.TZ[gI] * gSd; gnz = -t.TX[gI] * gSd; gmx = -9; for (gOf = 1; gOf <= 16; gOf += 1.5) { gh = groundAt(t, t.X[gI] + gnx * (half + gOf), t.Z[gI] + gnz * (half + gOf), gI, {}).gy - t.Y[gI]; if (gh > gmx) gmx = gh; } if (gmx > 1.2 && !R[gSd][gI]) R[gSd][gI] = half + 0.46; } });
    return R;
  }
  function gorgeRailStep(sim, ev) {
    var t = sim.track, R = t.rail, i = sim.idx; if (i === undefined || i < 0 || i >= t.N) return;
    var tx = t.TX[i], tz = t.TZ[i], nx = tz, nz = -tx, lat = (sim.x - t.X[i]) * nx + (sim.z - t.Z[i]) * nz, side = lat >= 0 ? 1 : -1, inner = R[side][i]; if (!inner || sim.y > t.Y[i] + 1.1) return;
    var cf = Math.sin(sim.yaw), cg = Math.cos(sim.yaw), ext = 1.2 * Math.abs(cf * tx + cg * tz) + 2.3 * Math.abs(cf * tz - cg * tx), over = side * lat + ext - (inner - 0.03); if (over <= 0) return;
    sim.x -= side * over * nx; sim.z -= side * over * nz;
    var vx = sim.u * cf + sim.v * cg, vz = sim.u * cg - sim.v * cf, vin = side * (vx * nx + vz * nz);
    if (vin > 0) { vx -= 1.25 * vin * side * nx; vz -= 1.25 * vin * side * nz; vx *= 0.985; vz *= 0.985; if (vin > 4 && ev) { ev.crash = Math.max(ev.crash || 0, Math.min(10, (vin - 4) * 0.8)); sim.damage = (sim.damage || 0) + Math.min(0.4, (vin - 4) * 0.03); } }
    sim.u = vx * cf + vz * cg; sim.v = vx * cg - vz * cf;
  }
  /* (GORGE WALLS 2) a wall answers only a car that was on its road side on the step before; one already outside is never moved. sim.rIn: 1 held by the wall, 0 outside it, undefined no wall here. */
  var GRAIL2 = { from: '2026-12-22' };
  function gorgeRailStep2(sim, ev, px, pz, pyaw) {
    var t = sim.track, R = t.rail, i = sim.idx; if (i === undefined || i < 0 || i >= t.N) return;
    var tx = t.TX[i], tz = t.TZ[i], nx = tz, nz = -tx, lat = (sim.x - t.X[i]) * nx + (sim.z - t.Z[i]) * nz, side = lat >= 0 ? 1 : -1, inner = R[side][i]; if (!inner || sim.y > t.Y[i] + 1.1) { sim.rIn = undefined; return; }
    var cf = DM.sin(sim.yaw), cg = DM.cos(sim.yaw), ext = 1.2 * Math.abs(cf * tx + cg * tz) + 2.3 * Math.abs(cf * tz - cg * tx), over = side * lat + ext - (inner - 0.03); if (over <= 0) { sim.rIn = 1; return; }
    var was = side * ((px - t.X[i]) * nx + (pz - t.Z[i]) * nz); if (sim.rIn === undefined) sim.rIn = was < inner ? 1 : 0;       /* the wall starts here: is the car on its road side? */
    if (sim.rIn === 0) return;
    var pf = DM.sin(pyaw), pg = DM.cos(pyaw), pover = was + 1.2 * Math.abs(pf * tx + pg * tz) + 2.3 * Math.abs(pf * tz - pg * tx) - (inner - 0.03);
    if (pover > 0.04) over = Math.min(over, Math.max(0, over - pover) + 0.04);       /* already across the line when the wall began: undo this step's own movement and ease it in, never a jump */
    sim.x -= side * over * nx; sim.z -= side * over * nz;
    var vx = sim.u * cf + sim.v * cg, vz = sim.u * cg - sim.v * cf, vin = side * (vx * nx + vz * nz);
    if (vin > 0) { vx -= 1.25 * vin * side * nx; vz -= 1.25 * vin * side * nz; vx *= 0.985; vz *= 0.985; if (vin > 4 && ev) { ev.crash = Math.max(ev.crash || 0, Math.min(10, (vin - 4) * 0.8)); if (t.dmg2 === true) dmg2Hit(sim, 0.5 * vin * vin, DMG2.concrete, clamp(side * (nx * cg - nz * cf) * 6, -1, 1) * 0.95, clamp(side * (nx * cf + nz * cg) * 6, -1, 1) * 2.1, -side * (nx * cg - nz * cf), -side * (nx * cf + nz * cg), 0.6); else sim.damage = (sim.damage || 0) + Math.min(0.4, (vin - 4) * 0.03); } }
    sim.u = vx * cf + vz * cg; sim.v = vx * cg - vz * cf;
  }
  /* (SOLIDS 3) large rocks and bank trees the course itself places, and walls that are solid from both sides */
  var SOL3 = { from: '2026-12-22', n: { mountain: 24, touge: 22, alps: 14, countryside: 12, forest: 14, beach: 8, canyon: 10, desert: 9, gorge: 9, industrial: 3, circuit: 0 }, lo: 9.5, hi: 34, thick: 0.6 };
  function solids3(t) {
    var P = t.props, half = t.width / 2, rng = mulberry32(hashSeed('solid3:' + t.N + ':' + Math.round(t.X[t.startIdx + 40] * 10) + ':' + Math.round(t.Z[Math.min(t.N - 1, t.finishIdx - 40)] * 10))), look = t.theme && SOL3.n[t.theme] !== undefined ? t.theme : t.biome, want = Math.round((SOL3.n[look] || 0) * Math.min(1.5, t.totalLength / 1800)), tmp = {}, pt = {}, tries = 0, got = 0, rA = [], k;
    if (!P) return; t.sol3n = P.n;
    var caves = t.caves && t.caves.length ? t.caves : t.cave && !t.cave.dropped ? [t.cave] : [];
    function free(x, z, r, gap) {       /* clear of the road, water, jumps with their landing, trails, caves, drops and everything already standing */
      if (roadDist(t, x, z, tmp) < half + gap + r) return false; var q, w, u, v, cx = Math.floor(x / PCELL), cz = Math.floor(z / PCELL), a, b, l;
      for (q = 0; q < (t.water || []).length; q++) { w = t.water[q]; u = (x - w.x) * w.c + (z - w.z) * w.s; v = -(x - w.x) * w.s + (z - w.z) * w.c; if ((u / w.rx) * (u / w.rx) + (v / w.rz) * (v / w.rz) < 1.9) return false; }
      for (q = 0; q < (t.ramps || []).length; q++) { w = t.ramps[q]; if (segDist(x, z, w.x - DM.sin(w.yaw) * (w.D0 + 34), w.z - DM.cos(w.yaw) * (w.D0 + 34), w.x + DM.sin(w.yaw) * (w.len + w.Rt + 40), w.z + DM.cos(w.yaw) * (w.len + w.Rt + 40)) < 10 + r) return false; }
      for (q = 0; q < (t.cuts || []).length; q++) if (polyNear(t.cuts[q], x, z, pt).d < t.cuts[q].w / 2 + 5 + r) return false;
      for (q = 0; q < caves.length; q++) { w = caves[q].c || (t.cuts && t.cuts[caves[q].cut]); if (w && polyNear(w, x, z, pt).d < 40) return false; }
      for (a = -1; a <= 1; a++) for (b = -1; b <= 1; b++) { l = P.grid[(cx + a) + ',' + (cz + b)]; if (l) for (q = 0; q < l.length; q++) if (DM.hypot(x - P.x[l[q]], z - P.z[l[q]]) < r + P.r[l[q]] + 2.4) return false; }       /* room for a car to be pushed out, never into the next object */
      return true;
    }
    function add(x, z, r, h, kind, sc) { var n = P.n++, key = Math.floor(x / PCELL) + ',' + Math.floor(z / PCELL); P.x.push(x); P.z.push(z); P.r.push(r); P.h.push(h); P.kind.push(kind); P.sc.push(sc); P.rot.push(rng() * 6.283); P.y.push(terrainH(t, x, z)); (P.grid[key] || (P.grid[key] = [])).push(n); }
    function flat(x, z, lim) { var e = 2.5; return Math.abs(terrainH(t, x + e, z) - terrainH(t, x - e, z)) / (2 * e) < lim && Math.abs(terrainH(t, x, z + e) - terrainH(t, x, z - e)) / (2 * e) < lim; }
    while (got < want && tries++ < want * 30) {
      var i = t.startIdx + 25 + Math.floor(rng() * (t.finishIdx - t.startIdx - 40)), sd = rng() < 0.5 ? -1 : 1, r = 0.8 + DM.pow(rng(), 1.7) * 1.4, d = half + SOL3.lo + r + DM.pow(rng(), 1.4) * (SOL3.hi - SOL3.lo), x = t.X[i] + t.TZ[i] * sd * d, z = t.Z[i] - t.TX[i] * sd * d, bad = false;
      for (k = 0; k < (t.cliffs || []).length; k++) { var cl = t.cliffs[k]; if (sd * cl.side > 0 && i >= cl.i0 - 8 && i <= cl.i1 + 8) bad = true; }
      if (bad || !free(x, z, r, SOL3.lo - 1) || !flat(x, z, 0.35) || Math.abs(terrainH(t, x, z) - t.Y[i]) > 9) continue;
      add(x, z, r, r + 0.7, 1, 0.8 + rng() * 0.6); got++;       /* the height is for passing over it: enough that a car on the uphill side still meets it at the edge */
    }
    t.sol3r = P.n;
    if (t.theme === 'gorge') { var L = (t.gorges || []).concat(t.tunnels || []), trees = 0; tries = 0;
      while (L.length && trees < 70 && tries++ < 1400) {
        var F = L[Math.floor(rng() * L.length)], j = Math.max(2, Math.min(t.N - 3, F.idx + Math.round((rng() - 0.5) * 34))), s2 = rng() < 0.5 ? -1 : 1, d2 = half + 5.5 + rng() * 36, x2 = t.X[j] + t.TZ[j] * s2 * d2, z2 = t.Z[j] - t.TX[j] * s2 * d2;
        if (!free(x2, z2, 0.45, 5) || !flat(x2, z2, 0.7) || terrainH(t, x2, z2) < t.Y[j] - 3.5) continue;
        add(x2, z2, 0.38 + rng() * 0.22, 6.5, 0, 0.8 + rng() * 0.6); trees++;
      } }
  }
  /* sim.rIn: 1 on the road side of the wall, 0 behind it, undefined no wall here */
  function wallStep3(sim, ev, px, pz, pyaw) {
    var t = sim.track, R = t.rail, i = sim.idx; if (i === undefined || i < 0 || i >= t.N) return;
    var tx = t.TX[i], tz = t.TZ[i], nx = tz, nz = -tx, lat = (sim.x - t.X[i]) * nx + (sim.z - t.Z[i]) * nz, side = lat >= 0 ? 1 : -1, inner = R[side][i]; if (!inner || sim.y > t.Y[i] + 1.1) { sim.rIn = undefined; return; }
    var cf = DM.sin(sim.yaw), cg = DM.cos(sim.yaw), pf = DM.sin(pyaw), pg = DM.cos(pyaw), was = side * ((px - t.X[i]) * nx + (pz - t.Z[i]) * nz), d = side * lat, outer = inner + SOL3.thick;
    if (sim.rIn === undefined) sim.rIn = was < inner + SOL3.thick / 2 ? 1 : 0; else if (sim.rIn === 0 && d < inner) sim.rIn = 1; else if (sim.rIn === 1 && d > outer + 1) sim.rIn = 0;       /* the last two only after a recovery put the car somewhere else */
    var ext = 1.2 * Math.abs(cf * tx + cg * tz) + 2.3 * Math.abs(cf * tz - cg * tx), pext = 1.2 * Math.abs(pf * tx + pg * tz) + 2.3 * Math.abs(pf * tz - pg * tx), s = sim.rIn ? -side : side, over = sim.rIn ? d + ext - (inner - 0.03) : outer + 0.03 - (d - ext), pover = sim.rIn ? was + pext - (inner - 0.03) : outer + 0.03 - (was - pext);
    if (over <= 0) return; if (pover > 0.04) over = Math.min(over, Math.max(0, over - pover) + 0.04);
    var ax = s * nx, az = s * nz; sim.x += ax * over; sim.z += az * over;
    /* rigid-body hit at the corner that touched: along the wall in line with the car it is a push with no turning, at an angle the nose is thrown off the wall */
    var vx = sim.u * cf + sim.v * cg, vz = sim.u * cg - sim.v * cf, vn = vx * ax + vz * az, nR = ax * cg - az * cf, nF = ax * cf + az * cg, lx = -clamp(nR * 6, -1, 1) * 0.95, lz = -clamp(nF * 6, -1, 1) * 2.1, prx = lx * cg + lz * cf, prz = -lx * cf + lz * cg, arc = t.ax === true, kz = CAR.kz * (arc ? 1.7 : 1), arm = prz * ax - prx * az, vnp = vn + sim.r * arm; if (vnp >= 0) return;
    var e = arc ? 0.2 : 0.12, mu = arc ? 0.16 : 0.34, j = -(1 + e) * vnp / (1 + arm * arm / kz), ttx = -az, ttz = ax, armT = prz * ttx - prx * ttz, vt = vx * ttx + vz * ttz + sim.r * armT, fr = Math.min(Math.abs(vt) / (1 + armT * armT / kz), mu * j) * (vt > 0 ? 1 : -1), hitV = -vnp;
    vx += j * ax - fr * ttx; vz += j * az - fr * ttz; sim.r = clamp(sim.r + (arm * j - armT * fr) / kz, -6, 6);
    var sc = 1 - clamp((hitV - 2) * 0.005, 0, 0.2); sim.u = (vx * cf + vz * cg) * sc; sim.v = (vx * cg - vz * cf) * sc; sim.r *= sc;
    if (sim.dw && sim.dw.length === 4) { var wr = (sim.dCfg || DCAR).wheelR, ws = sim.u / wr; for (var w = 0; w < 4; w++) if (Math.abs(sim.dw[w] - ws) * wr > 2) sim.dw[w] = ws; }
    if (hitV > 4 && ev) ev.crash = Math.max(ev.crash || 0, Math.min(10, (hitV - 4) * 0.8)); else if (ev && Math.abs(vt) > 5) ev.scrape = Math.abs(vt);
    if (hitV > 4) dmg2Hit(sim, 0.5 * hitV * hitV / (1 + arm * arm / kz), DMG2.concrete, lx, lz, nR, nF, 0.6);
  }
  /* (START 5) the mountain round a tunnel is solid. The low walls only answer a car near road height, and the ground is cut open along the road, so a car in the air beside a portal flew into the hill and drove on between the vault and the rock.
     Now the portal face stops everything that is not going through the opening, and the vault holds a car at any height. A car that drops in from the top of the hill is put back on the road. */
  function tunLoc(t, F, x, z, o) { var k, b = 1e18, q = F.idx, n0 = Math.max(0, F.idx - F.hp - 8), n1 = Math.min(t.N - 1, F.idx + F.hp + 8); for (k = n0; k <= n1; k++) { var dx = x - t.X[k], dz = z - t.Z[k], d = dx * dx + dz * dz; if (d < b) { b = d; q = k; } } o.k = q; o.al = (q - F.idx) * DS + (x - t.X[q]) * t.TX[q] + (z - t.Z[q]) * t.TZ[q]; o.la = (x - t.X[q]) * t.TZ[q] - (z - t.Z[q]) * t.TX[q]; return o; }
  var _tn0 = {}, _tn1 = {};
  function tunHit(s, ev, ax, az, over) {       /* push out along (ax, az) and answer the corner that touched, as the other walls do */
    s.x += ax * over; s.z += az * over; var t = s.track, cf = DM.sin(s.yaw), cg = DM.cos(s.yaw), nF = ax * cf + az * cg, nR = ax * cg - az * cf, vx = s.u * cf + s.v * cg, vz = s.u * cg - s.v * cf, lx = -clamp(nR * 6, -1, 1) * 0.95, lz = -clamp(nF * 6, -1, 1) * 2.1, prx = lx * cg + lz * cf, prz = -lx * cf + lz * cg, kz = CAR.kz * (t.ax === true ? 1.7 : 1), arm = prz * ax - prx * az, vnp = vx * ax + vz * az + s.r * arm; if (vnp >= 0) return;
    var j = -1.15 * vnp / (1 + arm * arm / kz), hitV = -vnp; vx += j * ax; vz += j * az; s.r = clamp(s.r + arm * j / kz, -6, 6); s.u = vx * cf + vz * cg; s.v = vx * cg - vz * cf;
    if (s.dw && s.dw.length === 4) { var wr = (s.dCfg || DCAR).wheelR, ws = s.u / wr; for (var w = 0; w < 4; w++) if (Math.abs(s.dw[w] - ws) * wr > 2) s.dw[w] = ws; }
    if (hitV > 3) { s.lastImpact = { x: lx, z: lz, nx: nR, nz: nF, m: hitV, rock: true }; s.crashes++; if (ev) { ev.crash = Math.max(ev.crash || 0, hitV); ev.hit = Math.max(ev.hit || 0, hitV); } dmg2Hit(s, 0.5 * hitV * hitV / (1 + arm * arm / kz), DMG2.rock, lx, lz, nR, nF, 0.6); }
  }
  function tunnelSolid(s, ev, px, pz) {
    var t = s.track, L = t.tunnels, q, hw = t.width / 2, R = hw + 0.5; if (!L || (s.phase !== 'racing' && s.phase !== 'finished')) return;
    for (q = 0; q < L.length; q++) {
      var F = L[q], Lh = F.hp * DS, ddx = s.x - F.x, ddz = s.z - F.z; if (ddx * ddx + ddz * ddz > (Lh + 30) * (Lh + 30)) continue;
      var a = tunLoc(t, F, s.x, s.z, _tn1), la = Math.abs(a.la), al = Math.abs(a.al); if (la > hw + 9) continue;
      var tx = t.TX[a.k], tz = t.TZ[a.k], cf = DM.sin(s.yaw), cg = DM.cos(s.yaw), c1 = Math.abs(cf * tx + cg * tz), c2 = Math.abs(cf * tz - cg * tx), ext = 2.1 * c1 + 0.95 * c2; if (al >= Lh + ext) continue;
      var Y = t.Y[a.k], top = Y + 1.4 + Math.sqrt(Math.max(0, R * R - Math.min(la, R) * Math.min(la, R))) - 1.2, bore = la <= hw + 0.5 && s.y <= Math.max(top, Y + 1.1);
      if (s.y > Y + 1.4 + R + 2.5) continue;       /* over the vault with the hill still under it: not in the rock yet */
      var on = s.tnK === s.tick - 1 && s.tnF === q; s.tnK = s.tick; s.tnF = q;
      if (!on || al > Lh - 1) { if (al > Lh - 6 || bore) s.tnIn = bore ? 1 : 0; else { s.tnK = -9; s.recover(); ev.fell = true; return; } }
      if (s.tnIn === 1) {
        if (s.y > top && s.y > Y + 0.3) { s.y = Math.max(top, Y + 0.3); if (s.vy > 0) s.vy = 0; }
        if (s.y > Y + 1.0 || la > hw + 1.2) { var lim = hw + 0.3 - (1.2 * c1 + 2.3 * c2); if (la > lim) { var sg = a.la >= 0 ? -1 : 1, p0 = Math.abs(tunLoc(t, F, px, pz, _tn0).la); tunHit(s, ev, sg * tz, -sg * tx, Math.min(la - lim, Math.max(0, la - p0) + 0.04)); } }
      } else {
        var sd = a.al >= 0 ? 1 : -1, b0 = Math.abs(tunLoc(t, F, px, pz, _tn0).al), ov = Lh + ext - al; tunHit(s, ev, sd * tx, sd * tz, Math.min(ov, Math.max(0, b0 - al) + 0.04));
      }
      return;
    }
  }
  (function () { var step1 = Sim.prototype.step;
    Sim.prototype.step = function (bits) { var px = this.x, pz = this.z, pyaw = this.yaw, ev = step1.call(this, bits), t = this.track;
      if (t && t.grail === true) { if (t.rail === undefined) t.rail = gorgeRailBuild(t); if (t.sol3 === true) wallStep3(this, ev, px, pz, pyaw); else if (t.grail2 === true) gorgeRailStep2(this, ev, px, pz, pyaw); else gorgeRailStep(this, ev); }
      if (t && t.start5 === true && t.tunnels) tunnelSolid(this, ev, px, pz);
      return ev; };
  })();

  /* (HOLD22) the handbrake holds a car that has stopped; with own gears the brake only brakes and reverse is its own gear (tools/hold-reverse) */
  function pedalTo(b, from, to) { var a = (b & 64) ? (b >>> (from === B_THR ? 12 : 16)) & 15 : 0; return ((b & ~(B_THR | B_BRK | 1044480)) | to | (a << (to === B_THR ? 12 : 16))) >>> 0; }
  (function () { var stepH = Sim.prototype.step; Sim.prototype.step = function (bits) {
    var t = this.track; if (!t || (t.hold22 !== true && t.hold22m !== true)) return stepH.call(this, bits);
    if (t.hold22 !== true) { if (this.phase === 'countdown') { if (this.tick === 0) { this.hM = false; this.hD = false; } if (((bits >>> 20) & 127) === 122 || ((bits >>> 20) & 127) === 123) { this.hM = true; if (((bits >>> 20) & 127) === 123) this.hD = true; bits = (bits & ~133169152) >>> 0; } } if (this.hM !== true) return stepH.call(this, bits); }       /* (2027-01-01 only) the run says at its start that it is driven this way */
    this.hR = 0; this.dn22 = false; if (this.phase !== 'racing') { this.dEo = 0; this.dOv = false; this.dNew = false; this.gOv = false; this.inR = false; this.held = false; return stepH.call(this, bits); }
    var rig = (bits >>> 20) & 127, own = (rig >> 4) > 0 && (t.man21 === true || t.rig13 === true), ax = t.man21 === true && !!t.ax, b = bits, gas = (bits & 64) ? ((bits >>> 12) & 15) > 0 : (bits & B_THR) !== 0, brk = (bits & 64) ? ((bits >>> 16) & 15) > 0 : (bits & B_BRK) !== 0, hb = (bits & B_HB) !== 0;
    if (own && rig === 122) { if (this.inR !== true && this.u < 2) this.inR = true; b = ((bits & ~133169152) | (this.inR ? 16777216 : 117440512)) >>> 0; } else this.inR = false;
    this.dn22 = own && !this.inR && (t.hold22 === true || this.hD === true);       /* (DOWN22) a downshift always goes in (tools/hold-reverse/down.py) */
    if (own) {
      if (this.inR) { if (brk) { b = (b & ~(B_THR | 61440)) >>> 0; gas = false; this.hR = 1; } else { this.hR = 2; if (gas) b = pedalTo(b, B_THR, B_BRK); } } else this.hR = 1;
      if (ax && brk && this.u <= 0.4) b = this.u < -0.5 ? pedalTo(b, B_BRK, B_THR) : (b & ~(B_THR | B_BRK | 1044480)) >>> 0;       /* Arcade's own simple pedals: rolling backward its gas is the brake */
    }
    var px = this.x, pz = this.z, pw = this.yaw, ev = stepH.call(this, b), lim = ax && own && brk ? 0.55 : 0.3;
    this.held = !gas && (hb || (own && brk)) && this.phase === 'racing' && this.grounded && !this.rolled && !(ev && ev.recovered) && this.u * this.u + this.v * this.v < lim * lim && Math.abs(this.r) < 0.2;
    if (this.held) { this.x = px; this.z = pz; this.yaw = pw; this.u = 0; this.v = 0; this.r = 0; if (this.dw) this.dw = [0, 0, 0, 0]; }
    return ev; }; })();

  return {
    WX: TGKWX, wxFor: wxFor, wxBiome: wxBiome, wxTire: wxTire, WEATHER: WEATHER,
    DM: DM, canary: canary, DT: DT, CAR: CAR, DS: DS, OOB: OOB, GATE_SLACK: GATE_SLACK, COUNTDOWN_TICKS: COUNTDOWN_TICKS,
    version: 'v28',
    BITS: { THR: B_THR, BRK: B_BRK, LEFT: B_LEFT, RIGHT: B_RIGHT, HB: B_HB, RECOVER: B_RECOVER },
    hashSeed: hashSeed, mulberry32: mulberry32, smoothstep: smoothstep, clamp: clamp,
    generateTrack: function (d, h) { var tk = generateTrack(d, h); if (tk && tk.theme === 'gorge' && typeof d === 'string' && d.slice(0, 10) >= GRAIL.from) tk.grail = true; if (tk && tk.grail === true && (d.slice(0, 10) >= GRAIL2.from || (h && h.rail2 === 1))) tk.grail2 = true; if (tk && typeof d === 'string' && (d.slice(0, 10) >= DMG2.from || (h && h.dmg2 === 1))) tk.dmg2 = true;       /* (GORGE RAILS) decided from the real race day: Arcade rewrites tk.raceDate to 2026-12-03 */ if (tk) tk.stx = true; if (tk && !tk.drift && typeof d === 'string' && d.slice(0, 10) >= GT3.from) tk.gt3 = true; if (tk && tk.gt3 && d.slice(0, 10) >= GFIX.from) tk.gfix = true; if (tk && tk.gt3 && d.slice(0, 10) >= RACE2.from) tk.race2 = true; if (tk && tk.gt3 && d.slice(0, 10) >= RACE3.from) tk.race3 = true; if (tk && h && h.gt3r === 1 && tk.gt3 && tk.race3 && d.slice(0, 10) >= GT3R1.from) tk.gt3r1 = true; if (tk && tk.gt3r1 && d.slice(0, 10) >= GT3R2.from) tk.gt3r2 = true; if (tk && tk.gt3r2 && d.slice(0, 10) >= GT3R3.from) tk.gt3r3 = true; if (tk && tk.gt3r3 && d.slice(0, 10) >= GT3R4.from) tk.gt3r4 = true; if (tk && tk.gt3r4 && d.slice(0, 10) >= GT3R5.from) tk.gt3r5 = true; if (tk && tk.gt3r5 && d.slice(0, 10) >= GT3R7.from) tk.gt3r7 = true; if (tk && tk.drift === true && typeof d === 'string' && d.slice(0, 10) >= DRIFT2.from) tk.drift2 = true; if (tk && tk.drift === true && typeof d === 'string' && d.slice(0, 10) >= DRIFTGEAR.from) tk.drift4 = true; if (tk && tk.drift === true && typeof d === 'string' && d.slice(0, 10) >= DRIFT6.from) tk.drift6 = true; if (tk && tk.drift === true && typeof d === 'string' && d.slice(0, 10) >= DRIFT9.from) tk.drift9 = true; if (tk && tk.drift === true && typeof d === 'string' && d.slice(0, 10) >= DNOCUT.from) { tk.cuts = []; tk.shortcutCount = 0; if (tk.shortcutKinds) tk.shortcutKinds = []; } if (tk && tk.drift === true && typeof d === 'string' && d.slice(0, 10) >= DRIFT5.from) tk.drift5 = true; if (tk && tk.drift === true && typeof d === 'string' && d.slice(0, 10) >= DSLOPE5.from) tk.dslope5 = true; if (tk && (tk.gt3 || tk.drift === true) && d.slice(0, 10) >= SURF2.from && !tk.surf) tk.surf = surfPlan(tk);       /* (v40) the drift course has the same kerbs and surfaces */ if (tk && tk.surf && typeof d === 'string' && d.slice(0, 10) >= WATER2.from) tk.wat2 = true; if (tk && typeof d === 'string' && d.slice(0, 10) >= PLANC.from) { rdEnable(tk); t2Enable(tk); t2Air(tk); }       /* Plan C environment (after every other per-date flag, so kerbs and surfaces are in place) */ if (tk && !tk.proving && typeof d === 'string' && (d.slice(0, 10) >= SOL3.from || (h && h.sol3 === 1))) { tk.sol3 = true; tk.dmg2 = true; if (tk.grail === true) tk.grail2 = true; solids3(tk); }       /* (SOLIDS 3) last, on the finished course */ if (tk && tk.air2 && !tk.proving && typeof d === 'string' && (d.slice(0, 10) >= LAND4.from || (h && h.land4 === 1))) { tk.land4 = true; tk.dmg2 = true; } if (tk && typeof d === 'string' && (d.slice(0, 10) >= WEATHER.from || (h && (h.wx === 1 || (d.slice(0, 10) === WEATHER.redo && new7On(d, h.salt))))) && tk.gt3r5 === true) tk.wx = true;       /* (WEATHER) under the tires in Realistic only. Drift is always dry; Arcade shows the weather but its handling does not change */ return tk; }, finalizeTrack: finalizeTrack, validateTrack: validate, nearest: nearest, surface: surface, groundAt: groundAt, terrainH: terrainH, rampY: rampY, waterDepthAt: waterDepthAt, cutDist: cutDist, PCELL: PCELL, launchTest: launchTest,
    internals: { rlSurfaces: rlSurfaces, rwG: rwG, rwSide: rwSide, rwLand: rwLand, rwWood: rwWood, rwKind: rwKind, rwSize: rwSize, rwWarm: rwWarm, rwSd: rwSd, rwEdge: rwEdge, rwN2: rwN2, rlN: rlN, rlH: rlH, surface: surface, rallyNotes: rallyNotes, rallyRoom: rallyRoom, THINGS: THINGS, SPEC_RALLY: SPEC_RALLY, RALLY_KIT: RALLY_KIT, rallyCar: rallyCar, SPEC_GT3: SPEC_GT3, SPEC_DRIFT: SPEC_DRIFT, SPEC_ROAD: SPEC_ROAD, LIVE_GT3: DCAR_GT3R7, TIRES: TIRES, GROUND: GROUND, PROG: PROG_GROUND, SHAPE: SHAPE, STUDY: STUDY, TRY: TRY, groundGravel: groundGravel, roadAt: roadAt, ROADS: ROADS, tireForce: tireForce, VEH: { step: vehDrive, car: vehStep, driver: vehDriver, init: driftInit, DRIVER: DRIVER }, makeRally: makeRally, rallyRelief: rallyRelief, surfPlan: surfPlan, surfAt: surfAt, KERB: KERB, RUNOFF: RUNOFF, gt3Par: gt3Par, gt3Plan: gt3Plan, gt3Pilot: gt3Pilot, DRIFT: { CAR: DCAR, step: driftDyn, init: driftInit }, GROUND2: GROUND2, HB2: HB2, ROLL3: ROLL3, dayPlanFor: dayPlanFor, SHORT: SHORT, KINDS: KINDS, civDays: civDays, civStr: civStr, tierOf: tierOf, DIFF: DIFF, GENV: GENV, hillStyleOf: hillStyleOf, HILLS: HILLS, ROLL2: ROLL2, ROLLFIX: ROLLFIX, strongPilot: strongPilot, JUMP: JUMP, reroll: REROLL, CUTP: CUTP, planCuts: planCuts, cutGain: cutGain, cutPilot: cutPilot, jumpGain: jumpGain, landingPilot: landingPilot, speedProfile: speedProfile, endToEnd: endToEnd, jumpPilot: jumpPilot, autoSteer: autoSteer, candidate: candidate, validate: validate, prepTrack: prepTrack, findShortcutCandidates: findShortcutCandidates, buildFeatures: buildFeatures, designRamp: designRamp, launchTest: launchTest, buildTerrain: buildTerrain },
    Sim: Sim, replay: replay, chicagoDate: chicagoDate, msUntilChicagoMidnight: msUntilChicagoMidnight, fmtTime: fmtTime,
    BIOMES: BIOMES, planC: PLANC, t2Enable: t2Enable, t2Profile: t2Profile, t2D: t2D, terrainH0: terrainH0, t2Pilot: t2Pilot, t2Air: t2Air, rdEnable: rdEnable, rdDHAt: rdDHAt
  };
})();
if (typeof module !== 'undefined') module.exports = TGKCore;
