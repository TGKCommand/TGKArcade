# Mobile validation plan: production release 96823c0 (visual release)

Status: **BLOCKED pending physical devices.** Nothing here has been measured on a phone. Desktop Chromium/SwiftShader and emulation are not evidence of mobile performance and are not used in this plan.

## Devices (record exact model, Android version, Chrome version, battery saver off, plugged in or >50%, 10 min cool-down between runs)
| Tier | Example class | Needed |
|---|---|---|
| Low-end | 3 GB RAM or less, Mali-G52 / Adreno 610 class | yes |
| Mid-range | 6 GB RAM, Adreno 619 / Mali-G68 class | yes |
| Higher-end reference | recent flagship | optional |

## Tool
`collect.js` (reads requestAnimationFrame timing, long tasks and JS heap; touches nothing in the game) and `analyze.py` (average FPS, 1% and 0.1% low, frame-time percentiles, spikes, heap). Connect with USB debugging and `chrome://inspect`, paste `collect.js` into the page's DevTools console, then `TGKPerf.start('<name>')` / `TGKPerf.stop()` / `copy(TGKPerf.csv())`.
Not measurable with this tool (record by hand or with Android tools): GPU load (`adb shell dumpsys gfxinfo` or a vendor profiler), native/GPU memory (Chrome task manager, `adb shell dumpsys meminfo`), thermal state, battery.

## Run matrix (each cell: 60 s of driving, 3 repeats, new page load each time)
Quality Low / Medium / High (Settings) x mode (Arcade, Real, Drift) x look: **Touge, Circuit, Forest** (busy), plus one open look (Desert).
Scripts of play (same for every run): clean lap section; deliberate crash into trees and rocks; 3 rolls; leave the track onto the shoulder; repair/restart.
Extra cells: Garage idle 30 s and orbit 30 s (each of the 8 cars: sentinel, ember, kestrel, drover, corvid, starter (shown as Vesper), bastion, phantom (shown as Umbra)); damage with 6 detached parts (the cap); day, dusk and night on Touge.

## Record per cell
Average FPS, 1% low, 0.1% low, worst frame, frames over 50 ms within 2 s of a crash, JS heap start/end/peak, Chrome task-manager GPU memory, thermal throttling noted (FPS after 10 min), visual readability (road surface, lane lines, damage; day/dusk/night; one screenshot each).

## Pass criteria (proposal, for Jon to approve)
Medium on mid-range: average >= 45 FPS and 1% low >= 30. Low on low-end: average >= 30 FPS and no frame over 100 ms outside loading. No heap growth over a 10-repeat damage/repair loop beyond noise. If a criterion fails, the report says so; nothing is tuned until Jon approves a change.

## Reporting rules
Raw .csv files are kept next to the report. Every number in the report comes from a file here. A cell that was not run is marked NOT RUN. No emulator numbers appear.
