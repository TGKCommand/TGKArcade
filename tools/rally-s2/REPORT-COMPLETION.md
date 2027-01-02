# Rally S2.1 to S2.3: completion report

January 1, 2027, 6:15 PM. Tested against live version e34dd34 (3:32 PM), server 341c620.
**Nothing merged. Nothing deployed. S2.4 not started.** Replaces the three reports from 2:40 PM.

Jon asked for the results as they stood, so some checks stopped early. Those are marked **NOT FINISHED**.

## Result

- **Memory comes back after Rally.** All seven stages end 18 to 26 MB above the start. The limit is 40.
- **The 950 MB budget is not met.** Desert reaches 991 MB and Pine 950.5 MB.
- **Driving is unchanged** in every saved drive that was compared.
- **Picture checks are only partly finished.**

## S2.1: main game

| Check | Result | Evidence |
|---|---|---|
| Memory cleanup | **PASS** | Drift menu 542 to 552 MB over ten rounds (target 700). Live: 774 and 785 |
| Graphics allocation cleanup | **PASS** | The leak is in Realistic only. Live goes 4,893 to 4,904 blocks from round 2 to 3, the branch stays at 4,893. Arcade and Drift are level in both |
| Reference runs | **PASS** | 44 of 44 saved drives identical (race day Jan 12, all four games). Older race days: 73 of 73 compared are identical, 15 more NOT FINISHED |
| Visual comparison | **NOT FINISHED** | See "Pictures" |
| Ten-round test | **PASS** | Arcade 70.915 s, Realistic 110.939 s and Drift 88.443 s, the same in all ten rounds, accepted by the server code |

- **Swapped ghost car:** live leaves about 20 MB behind per swap. With the fix, memory stays level.
- **Old road's ground index:** about 15 MB, now cleared.

## S2.2: timers and listeners

| Check | Result | Evidence |
|---|---|---|
| Timer lifecycle | **PASS** | 4 repeating timers and 1 picture loop when open, 0 after leaving, each started once on return |
| Listener lifecycle | **PASS** | No duplicates, list empty after leaving |
| Co-driver timing | **PASS** | All 141 calls on seven stages at exactly the same moment of the race as live |
| All-stage operation | **PASS** | Ten exits and returns on each of the seven stages. Full races run on all seven |
| Missing-file recovery | **PASS** | The player gets a message and "Try again" |

- **Real page closing** by Home, by the Realistic tab and by the garage: 0 left running.
- **Graphics reset after coming back:** PASS.
- **Saved Rally drives:** 21 of 21 identical.
- **One co-driver run differed** (S2.3, Farm) while this computer ran out of memory. Two reruns matched exactly, so I treat it as a test fault.

## S2.3: Rally memory

| Check | Result | Evidence |
|---|---|---|
| Ten-round memory test | **PASS** | Pine, ten full races, 18 to 21 MB above the start each time |
| All seven stages | **PASS** | Table below. Every race accepted by the server code |
| Graphics memory | **PASS** | 6 to 8 MB above the start |
| Page memory | **PASS** | 11 to 18 MB above the start |
| Return times | **Measured** | First entry 8 to 17 s, later 4 to 10 s, on a slow test computer with no graphics chip |
| Other-game switching | **NOT FINISHED** | No slowdown seen in Arcade, Realistic or Drift over ten rounds. Not timed directly after a Rally cleanup |
| **950 MB during a race** | **FAIL** | Desert 991 MB, Pine 950.5 MB |

| Stage | Races | Highest total after a race | Above the start after leaving |
|---|---|---|---|
| Pine | 10 | **950.5 MB** | 18 to 21 MB |
| Rain | 2 | 900 MB | 21 to 23 MB |
| Alps | 2 | 856 MB | 22 to 24 MB |
| Desert | 2 | **991 MB** | 23 to 26 MB |
| Coast | 3 | 919 MB | 22 to 25 MB |
| Farm | 2 | 893 MB | 22 to 23 MB |
| Climb | 2 | 851 MB | 22 to 24 MB |

- **Fault found and fixed today:** Rain, Alps and Desert first failed with 45 to 49 MB left. Two 12 MB pictures of the water and dirt on the glass stayed behind. Leaving now frees them. The 44 saved drives ran before this fix. After it, full races on all seven stages gave the same times and the server accepted them.
- **Coast:** one round read 69 MB because my tests overloaded this computer. The rerun of three races passed.
- **Small creep:** racing memory on Pine grew about 0.4 MB a race, and memory after leaving about 0.3 MB a race. It is small, but the cause is not found.

## Why 950 MB is not met

- **Live is already close.** Live Pine reads 929 to 932 MB at the same point. The branch is 9 to 20 MB higher. It stays open between races, which probably explains most of that, but I did not prove it. Live Desert was not measured.
- **Nothing was turned down** to hide this.
- **Proposed correction:** the page keeps its own copy of land and trees that the graphics chip already holds. Releasing copies that never change should lower the peak with the same picture. How much it saves is not measured. It needs Jon's approval as its own step.

## Pictures

| What | Result |
|---|---|
| Arcade and Realistic, first race | **Match live.** At most 3 dots differ, by one shade |
| Rally Pine, first visit | **Match live.** At most 31 of 93,432 dots differ |
| Drift, and a second Arcade or Realistic race | **Not settled.** 0.5 to 4.7% of dots differ, nearly all very slightly. Live compared with itself differed more, so this test cannot tell |
| Rally after leaving and returning | **Not compared dot by dot.** It looks the same by eye, but the picture sizes differed |
| Lighting, tire marks, damage, replays and the other six stages | **Not compared separately** |

## Outstanding issues

1. **950 MB budget fails** on Desert and Pine.
2. **Picture checks** are not finished, as listed above.
3. **Newer live version:** four releases (pull requests 515 to 518) went live during testing. They change Drift's clutch for races from January 2, among other things. Test copies with them included pass the memory check on Pine, Rain, Alps, Desert and Coast. Saved drives were **not** repeated there, and the branches themselves do not include them yet.
4. **Live Drift gave a different time once:** 88.577 s instead of 88.443 s in a second round, with no server answer. That was the live version, not my branch. The cause is not known.
5. **Older race days:** 15 saved drives not compared.
6. **Small memory creep** in Rally, as above.
7. **No phone was measured.** All numbers come from one desktop test computer, on High.
8. **Players do not get the S2.3 cleanup yet.** Leaving Rally still closes its page today. This is for the one-page version.

**Before any merge:** take in the newest live version, repeat the saved drives on it, and finish the pictures.

## Files changed (against e34dd34)

**S2.1, `claude/rally-s2-1`:** `index.html` only, 11 lines added and 5 removed.

**S2.2, `claude/rally-s2-2`:**
- New: `assets/rally/life.js`
- Changed: `codriver.js`, `menu.js`, `screens.js` and `world.js` in `assets/rally`, `assets/world-shared/rally-ground.js`, `rally.html`
- Staff pages, to load the new files: `staff-rally-ground`, `-jumps`, `-load`, `-r1r2`, `-r3`, `-r4`, `-textures`

**S2.3, `claude/rally-s2-3`:** all of the above, plus more changes in `life.js`, `world.js`, `codriver.js`, `rally-ground.js` and `rally.html`, and `assets/rally/light.js`.

**Tests:** in `tools/rally-s2`. **Not touched:** driving physics, scoring, Rally's engine and stages files, and the server.

## Stopped here

Waiting for Jon's approval.
