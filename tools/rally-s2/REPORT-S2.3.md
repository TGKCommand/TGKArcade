# S2.3: Rally memory cleanup

January 1, 2027. Branch `claude/rally-s2-3`, which includes S2.1 and S2.2, on the live version 1606052 (14:10). **Not merged, not deployed.**
Jon asked for the reports before the last tests were done. What was not finished is marked **NOT FINISHED**.

## How it was tested

Rally was left and entered again **without closing its page**. The starting point is the same page before any Rally stage was made. Each round is a full race, sent to the real server code.

**Players do not get this yet.** Today leaving Rally closes the page, which frees everything anyway. This cleanup is for the one-page version.

## What leaving now frees

| What | Page memory | Graphics memory |
|---|---|---|
| Ground array | Yes | Yes |
| Tire marks and near road | Yes | Yes |
| Forest pictures | Yes | Yes |
| Shade of the forest, and light on the land | - | Yes |
| Sun shadow of the course | - | Yes |
| Rally tires and their wheel effects | Yes | Yes |
| Co-driver recordings | Yes | - |
| Index of the last road's ground | Yes | - |
| Old stage held by reflections, crash pieces, parked car | Yes | Yes |

**Order:** everything stops, the menu replaces the stage, and only then is memory freed. Freeing too early sent pictures back to the chip, which my first version did.

**Kept:** the car, shaders, and Rally's code.

## Memory, High, Pine, full races

| | Racing | After leaving: page | Graphics | Total | Above the start |
|---|---|---|---|---|---|
| Before Rally | | 155 | 108 | 263 | |
| Race 1 | 937 | 166 | 115 | 281 | **18 MB** |
| Race 2 | 937 | 167 | 116 | 282 | **20 MB** |
| Race 3 | 946 | 167 | 116 | 283 | **20 MB** |
| Race 4 | 944 | 167 | 116 | 282 | **20 MB** |
| Race 5 | 886 | 167 | 116 | 283 | **20 MB** |

Before the last fixes, one race left **282 MB** behind. The short tests without a race had not shown it.

On Low, the last three rounds of an earlier build of this code ended 26, 30 and 31 MB above the start.

## Requirements

| # | Requirement | Result |
|---|---|---|
| 1 | Within 40 MB of the start | **PASS** in all 5 rounds done: 18 to 20 MB |
| 2 | Ten rounds in a row | **NOT FINISHED.** 5 of 10, all within the limit |
| 3 | Same driving results | **PASS** for Pine: 121.845 s every time, accepted by the server |
| 4 | All seven stage types | **NOT FINISHED.** Only Pine |
| 5 | R7 unchanged | **PASS:** engine and stage files are identical to live |
| 6 | No visual quality reduction | **NOT FINISHED.** Nothing was turned down, but no picture comparison was made |
| 7 | No extra loading at the first menu | **PASS by code:** the main page loads no Rally file. Opening time not measured |
| 8 | Time to return to Rally | **Measured:** 5.1 to 5.5 s, first entry 8.1 s, on a busy test computer |
| 9 | Are Arcade, Realistic and Drift slower to open? | **NOT FINISHED** |
| 10 | Saved reference runs repeated | **NOT FINISHED** |

Leaving took about 0.9 s, including the menu coming back.

## Left over

- About 11 to 12 MB of page memory and 7 to 8 MB of graphics memory above the start. It is level from round two. Part of it is shaders and compiled code kept on purpose. I did not sort all of it.
- One Rally race peaks at 946 MB, close to the 950 MB budget.

## Live changes during the work

Live went from 127f63f to 1606052 today. From race day 2027-01-02, Rally runs use `rally-r8`: the R7 car plus the handbrake hold and downshift change Jon approved. Race day 2027-01-01 stays R7. My branches change neither.

The saved reference runs from S1 are for the older versions and have to be recorded again. That was running when the reports were asked for.
