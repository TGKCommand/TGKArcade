  /* (RALLY HILL CLIMB) the switchbacks: a road laid back and forth up one mountainside, hairpin over hairpin. Only a rally day that asks for it (hint.hill) gets here; no other course does. Same road samples, terrain, props and checks as every course. */
  function hillCandidate(seedStr) {
    var rng = mulberry32(hashSeed(seedStr)), DEG = Math.PI / 180, W = 9.4, seg = [], dir = rng() < 0.5 ? -1 : 1, legs = 6 + Math.floor(rng() * 2), i, k, s;
    function bend(deg, R, d, hp) { seg.push([deg * DEG * R / 0.75, d / R, hp ? 1 : 0]); }       // the curve eases in and out over a quarter of its length each way
    seg.push([105 + rng() * 30, 0, 0]); bend(35 + rng() * 25, 62 + rng() * 40, -dir); seg.push([40 + rng() * 40, 0, 0]); bend(30 + rng() * 20, 60 + rng() * 40, dir);
    for (i = 0; i < legs; i++) {
      var L = 105 + rng() * 95, a = 14 + rng() * 14, kd = rng() < 0.5 ? 1 : -1; seg.push([L * 0.35, 0, 0]);
      if (rng() < 0.75) { bend(a, 85 + rng() * 60, kd); seg.push([L * 0.2, 0, 0]); bend(a, 85 + rng() * 60, -kd); seg.push([L * 0.2, 0, 0]); } else seg.push([L * 0.65, 0, 0]);
      bend(168 + rng() * 14, 17.5 + rng() * 3.5, dir, true); dir = -dir;
    }
    seg.push([70 + rng() * 50, 0, 0]); bend(40 + rng() * 25, 60 + rng() * 40, dir); seg.push([110 + rng() * 30, 0, 0]); seg.push([125, 0, 0]);
    var X = [0], Z = [0], K = [0], HP = [0], x = 0, z = 0, head = rng() * 6.283, cks = [];
    for (i = 0; i < seg.length; i++) { var n = Math.max(2, Math.round(seg[i][0] / DS)); if (seg[i][2]) cks.push(X.length + Math.round(n / 2)); for (s = 0; s < n; s++) { var t = (s + 0.5) / n, p = t < 0.25 ? t / 0.25 : t > 0.75 ? (1 - t) / 0.25 : 1; p = p * p * (3 - 2 * p); k = seg[i][1] * p; head += k * DS; x += DM.sin(head) * DS; z += DM.cos(head) * DS; X.push(x); Z.push(z); K.push(k); HP.push(seg[i][2]); } }
    var N = X.length, TX = [], TZ = [], S = [], Y = [0], j, dx, dz, l, mx = 0, fin = N - 1 - Math.round(120 / DS), g = 0, want;
    for (i = 0; i < N; i++) { var i0 = Math.max(0, i - 1), i1 = Math.min(N - 1, i + 1); dx = X[i1] - X[i0]; dz = Z[i1] - Z[i0]; l = DM.hypot(dx, dz); TX.push(dx / l); TZ.push(dz / l); S.push(i * DS); }
    var sep = W * 1.9 + 10, gap = Math.ceil(110 / DS); for (i = 0; i < N; i += 2) for (j = i + gap; j < N; j += 2) { dx = X[i] - X[j]; dz = Z[i] - Z[j]; if (dx * dx + dz * dz < sep * sep) return null; }       // the road never comes too close to itself
    var gl = 0.068 + rng() * 0.012, w1 = 260 + rng() * 120, ph = rng() * 6.283;       // about 7% on the straights, easing in the hairpins, flat at the start line and over the summit
    for (i = 1; i < N; i++) { want = i < 22 || i > fin - 8 ? 0 : HP[i] ? 0.042 : gl + 0.014 * DM.sin(S[i] / w1 * 6.283 + ph); g += (want - g) * 0.12; Y.push(Y[i - 1] + g * DS); mx = Math.max(mx, Math.abs(g)); }
    cks = cks.filter(function (c) { return c > 30 && c < fin - 30; }); cks.push(fin);
    return { seedStr: seedStr, biome: 'mountain', theme: '', look: 'mountain', name: 'Summit Pass', width: W, N: N, ds: DS, X: X, Z: Z, Y: Y, TX: TX, TZ: TZ, S: S, K: K, length: S[fin], totalLength: S[N - 1], finishIdx: fin, checkpoints: cks, maxSlope: mx, hills: 3, tier: 0, segments: [], startIdx: 5, rngState: rng(), hillClimb: true };
  }
  function hillTrack(raceDate, hint) {
    var base = 'TGK-DAILY-' + raceDate + '~' + hint.salt, a, t; for (a = hint.attempt > 0 ? hint.attempt : 1; a < 200; a++) { t = hillCandidate(base + '#h' + a); if (t) break; } if (!t) return null;
    t.attempt = a; t.raceDate = raceDate; t.validation = { ok: true, errors: [], minRadius: 17.5 }; prepTrack(t); t.ramps = []; t.water = []; t.cuts = []; t.cliffs = []; buildTerrain(t); buildProps(t, mulberry32(hashSeed(t.seedStr + ':feat'))); t.shortcutCount = 1; return t;       // (the count only tells the builder's loop that it is done; there are no shortcuts)
  }
  /** the mountainside under the switchbacks: every piece of road pulls the ground to its own height, the nearer the harder, so the land between two levels is one even slope */
  function hillLand(t, x, z) { var a = 0, b = 0, i, dx, dz, d, w; for (i = 0; i < t.N; i += 3) { dx = x - t.X[i]; dz = z - t.Z[i]; d = dx * dx + dz * dz + 9; w = 1 / (d * d); a += w * t.Y[i]; b += w; } return a / b; }
  /** a rally road by its number: the course of that number and nothing hidden beside it. Rally has no shortcuts, so none are planned, built or test-driven, which is most of the work of building a course */
  function rallyRoad(raceDate, hint) {
    var seed = 'TGK-DAILY-' + raceDate + '~' + hint.salt, h = candidate(seed + '#' + hint.attempt); if (!h) return null; var v = validate(h); if (!v.ok) return null;
    h.attempt = hint.attempt; h.raceDate = raceDate; h.validation = v; prepTrack(h); attachPlan(h, dayPlanFor(raceDate, raceDate + '~' + hint.salt), hint.attempt); h.items = null; h.noTrails = true; buildFeatures(h, []); h.shortcutCount = 1; return h;
  }
