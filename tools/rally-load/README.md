# Rally opens faster

1. **The stage first.** The page asked for the day's Rally stage only after it had built another course, which was then thrown away. Now it asks at once and builds that stage only. No answer in 2.5 s, or an error: it goes on as before.
2. **The forest and ground, same result, less work.** Finding the nearest piece of road runs on flat lists (`fast()` in world.js; the driving engine is not touched), and the eight ground pictures are put together in a worker (`assets/rally/groundwork.js`), with the old way as the fallback.

- `patch.py`: the changes. `staff.py`: writes `staff-rally-load.html` (with a switch and the times) and `assets/rally-r4-staff/world-load.js`. Live files are not changed.
- Test switch: `?way=today`.
- Checked: every shape and ground picture of the stage is identical on all seven kinds of stage (High) and on Low and Medium for pine; only the nearest trees are left out, as they follow the camera and differ between two runs of the same page too.
