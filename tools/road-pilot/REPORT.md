# Cedar Touge road polish (`?road=2`), polish pass 2

Branch `claude/road-realism-pilot`, base production main `ab422ef` (`index.html` unchanged since `96823c0`). OFF by default, Cedar Touge only, looks only. Nothing merged, deployed or activated. First pilot report: `REPORT_v1.md`. All tests are desktop Chromium + SwiftShader or Node. **Nothing here was tested on a phone.**

## What changed vs the first pilot (all inside the ROAD2 block)
- **Asphalt tone**: base albedo raised (mean ~112 vs ~76 RGB at the chase spot); warm/cool macro drift and lighter binder-worn patches; crack darkness reduced.
- **Cracks and repairs**: rewritten. Fewer, thinner, lower contrast; clustered in zones, leaning toward road edges, tapering at the ends, forks from Medium up, old (pale) vs fresh (dark) age split, thin ragged sealed cracks, transverse sets, finer rarer alligator cracking, patches biased to edges with thinner rims.
- **Drainage** (follows the existing `roadsideWorks` gutters and grates; read-only mirror of the rule, no new geometry, no physics): damp edge band, inlet fan, silt rim, seeps, silt drift on the road; channel-silt strip with leaf specks and inlet accumulation in the gutter (same fringe draw call); silt lumps near grates (instanced).
- **Markings**: retro-reflective response under the existing night beam (`r2Retro`, no new lights, no emissive), paint fade, dirt and wear.
- Quality: Low 128 px, Medium 256 px (reference), High 512 px as before. Materials built once per world; nothing created per frame.

## Physics isolation: PASS
- `static_check.py` vs production: no writes to physics-owned data, no `Math.random` in the block, three `TGKCore` blocks byte-identical (md5 dfa3c150, 88f0d705, 8eee9074), 6 lines added and 1 removed outside the block, all allow-listed hooks.
- Tick-for-tick parity (every sim field hashed per tick, page rendering, pilot `?road=2` vs production): **10 of 10 identical, 0 page errors**. Real, Cedar Touge, 12 Dec: Sentinel, Ember (1200 ticks); Kestrel, Drover, Corvid, Bastion, Umbra, Vesper (600 ticks). Arcade, Touge, 12 Dec: Umbra, Vesper (600 ticks). Depth was cut to 600 ticks for 8 cases to save time; the earlier pilot ran 1500 ticks for 6 cases. Drift is not run because it is always the Circuit look, where `?road=2` is inactive.
- Wheel-to-ground contact gap: median 2 mm in both pages.

## Performance (desktop SwiftShader, relative only, not mobile; single run each, noise is large)
| Quality | Version | Draw calls | Triangles | Median frame | P95 |
|---|---|---|---|---|---|
| Low | production | 127 | 205,378 | 471.7 ms | 573.7 |
| Low | prev pilot | 129 | 220,284 | 481.5 | 578.5 |
| Low | polish | 129 | 221,248 | 517.7 | 622.5 |
| Medium | production | 161 | 443,867 | 615.0 | 706.4 |
| Medium | prev pilot | 165 | 459,553 | 580.9 | 646.6 |
| Medium | polish | 165 | 460,657 | 612.3 | 723.9 |
| High | production | 176 | 488,858 | 670.6 | 735.6 |
| High | prev pilot | 181 | 505,644 | 734.9 | 830.2 |
| High | polish | 181 | 506,828 | 743.6 | 858.5 |
Draw calls and triangles are effectively unchanged from the previous pilot (+0 calls, about +1,000 triangles). Frame times are software-rendered and noisy (Medium production vs previous pilot differ in the opposite direction from the load added), so they show no large regression but say nothing about phones. The polish adds shader work per road pixel (drainage, cracks), which is the unmeasured risk on mobile GPUs.

## Determinism
Same seed, two fresh page loads: Medium road close-ups byte-identical in the road region at two spots. Chase shots differ only where the animated car/sky is. The ROAD2 block has no `Math.random`.

## Eight-car visual check (Medium, Real Cedar Touge, desktop; cockpit, chase, roadside; day/dusk/night)
Sheets: `captures2/cars8_cockpit.jpg`, `cars8_chase.jpg`, `cars8_roadside.jpg`; full frames in `captures2/eight_cars/`. All eight (Sentinel, Ember, Kestrel, Drover, Corvid, Bastion, Umbra = `phantom`, Vesper = `starter`) render on the same road with the same readable asphalt, markings and shoulder at all three times of day; no car-specific road artifacts seen; night beam and markings read correctly. Limitations: the sim is frozen, so this is a static pose (the car is slightly yawed) and **not** markings and cracks at driving speed or tire contact in motion; tire contact was judged only from the 2 mm contact metric and the roadside shots.

## Before/after sets (`captures2/`)
`compare_medium_{day,dusk,night}_straight.jpg`, spot-257 sets, `compare_{low,high}_{day,dusk,night}_straight.jpg`, gutter/drainage close-ups. Columns: production, previous pilot, polish.

## Remaining defects and limitations
- Drainage staining (silt, leaf, damp) is real but subtle at normal camera distances; visible mainly in the gutter close-ups.
- Cracks are intentionally sparse; roughly 2 of 5 close views show one.
- Low and High were compared against the previous pilot at chase/macro/gutter views only, one straight spot and spot 257.
- Night road reads blue-purple under the night grade; not changed.
- No mobile device data; Medium frame times are within noise on software rendering.
- Moving-car review and speed-of-travel review not done (frozen sim).
