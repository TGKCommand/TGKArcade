# Four games on one page: staff preview

January 2, 2027. Built from `claude/rally-s2-3`, game `d42ea03`, server `677e76b`. Nothing live was changed. Waiting for Jon to drive it.

## Branches
| Branch | Commit | What |
|---|---|---|
| `claude/rally-one` | `d9334f1` | The work, its builder and tests |
| `claude/staff-four-games` | `ef25c1a` | Only the files to put online, on top of today's main |

## Files
- **Changed:** none. `index.html`, `rally.html` and all their files are as they were.
- **New page:** `staff-four-games.html`, made from `index.html` by `tools/rally-one/build.py` (129 changes, plus 3 for the staff page).
- **New folder:** `assets/rally-one/`, 19 files. New: `one.js` (opens and closes Rally) and `staff-meter.js`. Rewritten: `setup.js`, `menu.js`, `screens.js`, `screens.css`. `world.js` has the core's name changed. The other 12 are copies, the engine included.
- **Tools:** `tools/rally-one/`.
- The publishing branch also carries the three phone test pages, for the comparison with today's version.

## What switching does
1. Rally's files load the first time Rally is opened, not before.
2. Rally's driving core stands beside the main one. Each game uses its own.
3. Leaving ends the race, stops Rally's timers and loops, opens the other game, then frees Rally's memory.
4. Coming back builds the stage again.

## Results (test computer, no graphics chip)
| Check | Result |
|---|---|
| Switching, no page reload | PASS |
| Whole races against today's pages | PASS, same to the millisecond or point: Arcade 70.915, Realistic 119.539, Drift same score, Rally 121.845 |
| Server's own code accepts them | PASS, all four |
| Seven Rally stages open and drive | PASS. Whole races: forest, desert, mountain |
| Three rounds through all four games | PASS, nothing of Rally left running |
| Graphics reset in Rally (on screen, hidden, just back) | PASS, Rally opens again and the next race is accepted |
| Garage, ranks, quick Race, replay, Cancel, missing file | PASS |
| Pictures: Arcade, Realistic | Same |
| Pictures: Drift, Rally forest and desert | 0.1 to 0.9% of dots differ by more than a faint shade |

In the "just back" reset test the test driver twice did not finish the race it had been left standing in. Three fresh races after the same reset were all accepted.

## Performance
| | One page | Today |
|---|---|---|
| Page memory after a Rally race (desert) | 397 MB first, 494 to 497 MB after the other games | 473 to 477 MB |
| Main menu after each round | 271, 273, 278 MB | not measured |
| Processor work per picture in Rally | 4.4 to 5.3 ms | 4.1 ms |
| Opening Rally again | about 4.6 s | not measured |

- The work per picture varies by more than that difference from run to run, so it does not show whether the one page is slower. A phone must tell.
- The page stands still for 2.5 to 8 seconds behind the loading screen while a course is built. Arcade's first course is the slowest. Today's game builds courses the same way; this was not improved.

## Different from today
- Rally uses the main game's slimmer clock, with the pace notes under it.
- Garage, Past races and Ranks opened from Rally leave Rally first, as today.

## Not tested
Real phone, a person driving, Safari, wheel, sound by ear, real server.

## Blockers
1. Phone and PC test by Jon.
2. The preview is built on `d42ea03`. Newer live work must be taken in before it can replace anything.
