# Low graphics cockpit and short loading screens, 31 December 2026

Branch `claude/low-cockpit-landscape`, from main 57269a2 (PR 484). Not merged, not online. Separate from Rally R4. Looks only: no physics, scoring, server or saved data.
Jon, 11:28: "cockpit hands arent moving and there are shards" (his desktop is set to Low), "in horizontal mode the announcement bar gets cut off as well as the loading screen information". 11:36: "yes build".

## Cause and fix (same edits in index.html and rally.html)
| Problem | Cause | Fix |
|---|---|---|
| Hands frozen | On Low every car is the light copy for distant racers, with a driver in one piece | The player's own driver moves; other racers stay light |
| Shards at the dash end | The old Low dash stops short of the car's side | The player's own car gets the newer dash on Low |
| Gray wedge on the hood corner, every level | The shelf under the windshield came out through the body | Its two outermost pieces are left out |
| Loading screen cut off | About 370 px of content with no short layout | Tighter layout under 400 px of height; under 300 px the logo and tip are left out |

R3 and R4 behaved the same: not caused by Rally R4.

## Checked
- Ten cars, Low and High, before and after: hands on the wheel on Low in all ten, 0 errors, no new gaps seen.
- Realistic, Arcade and Rally run on Low with a moving driver, 0 errors. Drift uses the same car code; not run on its own.
- Cost, Rally cockpit: Low 366,818 to 381,542 triangles, 350 to 353 draws. High unchanged. Frame rate not measured on a real slow device.
- Loading screen fits at 844x390, 844x340, 844x300, 740x290 and 568x320; at 1280x660 it looks as before.
- Desktop browser only. No real phone.

## Not fixed
- Announcement bar: not reproduced; needs a screenshot from Jon.
- Bastion: a cage bar crosses the cockpit view when the driver leans in a corner. Older problem, same before the fix.

`tools/low-cockpit/patch.py` made the edits; `staff.py` builds `staff-low-cockpit.html` and `staff-low-cockpit-rally.html` (save nothing).
