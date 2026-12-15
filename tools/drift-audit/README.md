# Drift physics audit, phase 0 (15 Dec 2026). AUDIT ONLY, no physics changed.
Headless scripts that drive the server's Drift core (core_planc.js, md5 f7a04bf4) on a flattened drift course. They change nothing.
Run: `node t12.js` (car numbers), `node t5.js` (handbrake and mirror tests), `node t4.js`/`t9.js`/`t10.js` (direct driftDyn tests), `node tests.js`/`t3.js` (scripted-controller runs).
lib.js expects the backend repo at /tmp/work/be/tgkarcade-backend (edit BE). The controllers are simple scripted ones, NOT a human model: read results as limits of the rig as well as of the car.
