# Packed pictures (KTX2) for the Rally forest: a staff test

- `pack.py` packs the webp pictures of the forest stage into `assets/rally-ktx/` (needs `basisu`, npm package `basis_universal`).
- `staff.py` builds `staff-rally-textures.html` and `assets/rally-r4-staff/world-ktx.js` from the live Rally page. The live files are not changed.
- `assets/rally-ktx/ktx.js` loads them, `worker.js` unpacks them away from the game's thread, `meter.js` counts graphics memory, `panel.js` is the switch and the box (both staff only).
- Transcoder: Basis Universal, Apache 2.0, from three.js 0.180 (`examples/jsm/libs/basis`).
- Trees, branches, plants, rocks use ETC1S (small download). Ground uses UASTC: ETC1S gave it colored speckles (27.6 dB against 35.9 dB).
- High's 1024 ground is a separate file, fetched after the stage stands, and faded in over two seconds.
- If a device reads none of BC7, ASTC or ETC2, or a file cannot be had, the webp pictures are used.

Test switches: `?pics=today`, `?fmt=BC7|ASTC|ETC2`, `?only=trees|ground`.

The test computer draws in software (SwiftShader) and is 3 to 5 times slower per picture with BC7. The same loader handing over the same pictures unpacked is as fast as today, so the cost is the format in that renderer. Speed has to be read on real devices.
