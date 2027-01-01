# S2.2: Rally timers and listeners

January 1, 2027. Branch `claude/rally-s2-2`, built on the live version 1606052 (14:10). **Not merged, not deployed.**
Jon asked for the reports before the last tests were done. What was not finished is marked **NOT FINISHED**.

**Test version:** the ten-round test and the race below ran on this code over the 12:29 live version. The code was then moved onto 1606052. That test was not repeated.

## What was built

`assets/rally/life.js` is the one owner. Rally's own files no longer start a timer, loop or listener themselves. They ask the owner, which writes each one in a list.

- **Leaving** stops everything in the list, last one first.
- **Entering** starts each piece exactly once.
- **Today, leaving means the page closes,** so the owner runs when the page is left.

## Files changed

- New: `assets/rally/life.js`
- Rally: `menu.js`, `codriver.js`, `screens.js`, `world.js`, `world-shared/rally-ground.js`, `rally.html`
- Seven staff Rally pages, only to load the new file

Engine, stages, setup, sound and ride files are identical to live.

## Counts

| | Rally open | After leaving | Back in Rally |
|---|---|---|---|
| Timers that repeat | 4 | **0** | 4 |
| Picture loops | 1 | **0** | 1 |
| Listeners | 5 | **0** | 4 |
| In the owner's list | 15 | **0** | - |

- **Ten times in a row, the same result.** A second counter that does not trust the owner agreed each time.
- One listener waits for the page to finish loading. It is not needed again, so coming back has 4 and not 5.
- The list holds 15 because it also has its own page-close listener and the things to put back.

## Driving and co-driver

| | Live | S2.2 |
|---|---|---|
| Full Pine race, after ten exits and returns | 121.845 s | **121.845 s** |
| Co-driver calls | 10 | 10 |
| First six calls | R5, JUMP, L5, R5, L5, L5 | The same |

The moment of a call differed by up to 0.1 s between the two runs. The co-driver looks every 60 ms in both, and the race ran faster than real time in the test. I believe this is normal spread. **The second run of the live version that would prove it was not finished.**

## Requirements

| Requirement | Result |
|---|---|
| One owner for every Rally timer, loop and listener | **PASS** |
| No duplicates after coming back | **PASS**, ten rounds |
| No loops left running | **PASS** |
| List empty after leaving | **PASS** in the page |
| List empty when the page really closes | **NOT FINISHED** |
| Rally physics unchanged | **PASS:** engine files identical |
| Co-driver unchanged | **Same calls in the same order.** Exact timing **NOT FINISHED** |
| Rally page works as before | **PASS** for menu and a full race. Missing-file test and all seven stages **NOT FINISHED** |

## Not included

- The replaced network and storage functions stay as they are. Removing them is S2.5.
- Two requests to the server can still answer after leaving. On today's page that has no effect.
