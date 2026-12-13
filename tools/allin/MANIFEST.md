# All-in experimental staff build (staff-allin.html)
Sources: road polish `claude/road-realism-pilot` fec7663 (production main ab422ef base); Terrain2/AIR2/RD2/recovery pilot from `claude/terrain2-pilot` (t2core.js, t2patch.py, t2world.js, build_t2.py steps 2-6, 9, 11; steps 7, 8, 8b, 10, 12 skipped because production already has them or the road polish replaces them); CRASH4 staff preview as in build_staff_road.py. Build: `python3 build_staff_road.py <sha>` then `python3 build_allin.py <sha>` (paths inside the scripts are /tmp/work/...; the t2 files are copied here).
Physics label (not an approved ID, no server hash registered): gt3-8e944eb7+terrain2+rd2+air2. `?t2off` = production physics. Default course: Cedar Touge 12 Dec; `?t2all` applies the experiments to every Real course, `?d=YYYY-MM-DD` picks the day.
Published (new file only) on main a079dcb as staff-allin.html.
Interaction fixes: road2Edge skipped on terrain2 courses (flag `__allinConflicts.edgeFringe`); ROAD2 markings get the RD2 crown offset.
Results: results/ (parity logs A/B/C, coverage rows and sheet).
