# Four games on one page: release candidate

January 2, 2027. Not merged, not deployed. Waiting for Jon.

## Commits
| What | Commit |
|---|---|
| Live game it is built on | `064f0b8` (pull request 551) |
| Live server tested against | `fa4c46c` (not changed) |
| Release branch `claude/unified-release` | `deede65` |
| Staff test branch `claude/unified-staff` | `659b987` |

## Files changed against live
- **Release branch:** `index.html`, `assets/rally-one/one.js`, `staff-four-games.html`, and tools.
- **Staff test branch:** only `staff-four-games.html` and `assets/rally-one/one.js`. Players load neither.
- `rally.html` and `assets/rally/` stay exactly as live, so the old Rally page is the way back.

## Live changes kept
Live moved twice during the work. Everything up to pull request 551 is in:
- Drift setup of January 2 (driving, body movement, steering feel)
- Garage mirrors
- Chassis floors: Rally shows its own, Drift its own, Arcade and Realistic the GT3 one
- New cockpits, driver and dashes: each game gets its own after switching
- Arcade's tip fix

Every live line of `index.html` since `d42ea03` is there word for word, except one, where Rally's chassis was added. Rally's engine, stages, ride and sound files are byte for byte the live ones.

## Conflicts solved
1. `rally.html`, one line with two script tags: both kept.
2. The line for a car in the air: Arcade's new tip and Rally's own hook now stand one after the other.
3. Chassis: the main page knew only Drift and GT3. Rally added.

## Fixed on the way
- A Rally run still waiting to be sent when the page closed would have gone out as a Realistic run and been lost. It now goes out as Rally on the next visit. Tested.
- A guest's Rally run is sent after login without opening Rally first. From the code, not tested.
- Dirt and damage from Rally stay on the shared car, as Jon decided.

## Results (test computer, no graphics chip)
| Check | Result |
|---|---|
| Arcade, whole race | 70.915 s, same as live, accepted |
| Realistic, whole race | 119.539 s with penalty, same as live, accepted |
| Rally, whole race | 121.845 s, same as live, accepted |
| Drift | Driving code identical to live and to the server. **No scored run:** the test driver cannot link the corners with the new setup, on live either |
| Switching, no reload, nothing left running | PASS |
| Seven Rally stages open and drive | PASS (before the last two live updates) |
| Garage, ranks, quick Race, replay, Cancel, missing file | PASS (before the last two live updates) |
| Graphics reset in Rally | PASS. Hidden case repeated on the final version, the other two before |
| Cockpit and chassis per game | PASS |

The 176 saved drives were not repeated: no driving code changed.

## Performance
| | One page | Live |
|---|---|---|
| Work per picture, Rally | 6.9 ms | 6.5 ms |
| Work per picture, Realistic | 6.3 ms | 6.3 ms |
| Memory after a Rally race, Pine | 390 to 478 MB | 469 MB |

Measured on `22008ad`, before the new cockpits. On the final version, first Rally visit: 403 MB. Building a course still freezes the page for a few seconds behind the loading screen, as on live.

## Left before release
1. Jon drives the release candidate, one scored Drift run on the phone included.
2. Live must hold still on release evening: each new update to `index.html` has to be taken in first.
3. Not tested: real phone, Safari, wheel, sound by ear, the real server.
4. Rally races count in the player's race totals. For logged-in players today's Rally page does that too.
