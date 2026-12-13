# Terrain2 staff pilot (Cedar Touge, 12 Dec 2026)

Staff-preview-only experiment. Nothing here is used by `index.html`, the backend or ranked validation.

- `t2core.js`: the analytic corridor profile (ditch, cut bank, embankment, swale) and `t2Enable()`. `t2patch.py` injects it into the FIRST `TGKCore` of a copy of `index.html`.
- `t2world.js`: the strip that draws the corridor exactly on `groundAt()` (v3: 15 chunks of 48 samples, near/far LOD, a lighter Low version; natural shoulder, ditch and bank colours).
- `t2Pilot` (in `t2core.js`): staff-preview recovery AI (strongPilot plus reversing when stalled off the road). Not used by the game.
- `build_t2.py <sha>`: builds the staff page (on top of `/tmp/work/prev/build_all.py`, the combined staff preview). It is active only with `?terrain2`, only on the Realistic course of 2026-12-12, and only with GT3 physics. `&t2off` shows the same page without the profile.
- Tests (desktop Node and scripted Chromium/SwiftShader; nothing driven by hand):
  - `slope2.cjs`: slopes;
  - `cs.cjs` and `cs.py`: cross-sections;
  - `drive2.cjs`: departures (brake and recover);
  - `escape.cjs`: getting out from a standstill;
  - `ranked.cjs`: the server's Real-mode `redrive` on the same input logs, existing vs terrain2;
  - `t2ray.cjs`: drawn vs physics ground;
  - `perf.cjs`: performance;
  - `t2shot.cjs`: screenshots.

To remove the pilot: drop `?terrain2`, or rebuild the staff page without `t2patch` / `t2world`.
