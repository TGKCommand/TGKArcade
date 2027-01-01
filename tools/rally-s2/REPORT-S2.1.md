# S2.1: main game memory cleanup

January 1, 2027. Branch `claude/rally-s2-1`, built on the live version 1606052 (14:10). **Not merged, not deployed.**
Jon asked for the reports before the last tests were done. What was not finished is marked **NOT FINISHED**, not PASS.

## File changed

`index.html` only: 7 lines added, 3 removed. No physics, scoring, server or saved-data code.

## The two confirmed references

| Reference | What reads it | When it can be cleared |
|---|---|---|
| `__FARS.last` | Nothing in the game. Only a test tool | When a road is removed |
| `__d2H` | Nothing in the game | When a road is removed |

Both are now cleared in `disposeWorld`, the one place that removes a road. The next road sets them again.

## Three more I found the same way

A full race showed that the same old roads were also held by:

- **the reflections**, which remembered the road they were taken on
- **the pool of crash pieces**, which hung on the old road
- **a parked car**, which still pointed at the road it had stood on

All three are let go at the same moment. The shadow picture of the whole course (16 MB of graphics memory) is now freed there too. It was already thrown away and made new for each road.

**Kept on purpose:** the car, shaders, ground pictures of the current road, and the cracked-glass pictures.

A memory snapshot after Arcade, Realistic and Drift then showed **no old road left**.

## The unexplained 0.5 MB per round: cause found

- **Cause:** just before each race the car gets its own copy of its shading, for damage. The old shading was taken off the model, and the 3D library only frees what is still on a model. So 8 blocks, about 0.5 MB, stayed on the graphics chip for good.
- **Second, tiny part:** a bent part of the ghost car has two models. Only the one it was wearing was freed. That was 3 blocks.
- **Fix:** the old shading is kept with the model and freed together with it. Both models of a bent part are freed.

| Graphics blocks after each Realistic race | Race 2 | Race 3 | Race 4 |
|---|---|---|---|
| Before | 4,874 | 4,885 | 4,896 |
| After | 4,874 | 4,873 | 4,874 |

Measured in Realistic over four full races. Arcade and Drift use the same code, but I did not measure them separately.

## Memory, High

One visit, a full race in each game, same day and roads. "Before" is the 12:29 live version, "after" is this branch on the 14:10 live version.

| Total in MB | Before | After | Change |
|---|---|---|---|
| First menu | 261 | 260 | -1 |
| Arcade menu | 568 | 546 | -22 |
| Arcade after a race | 708 | 701 | -7 |
| Realistic menu | 691 | 553 | **-138** |
| Realistic after a race | 804 | 685 | **-119** |
| **Drift menu** | **782** | **541** | **-241** |

Drift menu in detail: page memory 484 to 259 MB, graphics memory 298 to 282 MB.

One round only. Opening times from this run are not usable, because another test was running beside it.

## Requirements

| Requirement | Result |
|---|---|
| Safe moment to clear the references found | **PASS** |
| Drift menu at most 700 MB | **PASS: 541 MB** |
| Cause of the 0.5 MB identified and verified | **PASS** in Realistic |
| Memory really falls | **PASS** |
| No change to physics, scoring or stored results | **PASS by code:** none of it was touched. Arcade 70.915 s and Realistic 110.939 s came out the same as before, with the same server answers |
| All reference runs repeated | **NOT FINISHED** |
| No visual change | **NOT FINISHED.** No picture comparison was made |
| Ten rounds in one visit | **NOT FINISHED** |

## Left over

- The index of the last road's ground stays until the next race, about 15 MB. I did not change it on the main page.
- A ghost car that is swapped for another car model is taken away without being freed. Seen in the code, not measured, not changed.
