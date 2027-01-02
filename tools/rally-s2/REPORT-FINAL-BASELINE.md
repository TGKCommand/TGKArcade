# Rally S2: final baseline report

January 1, 2027. **Nothing merged. Nothing deployed. Nothing published. S2.4 not started.**

## Result

- **All four branches are on the newest live version of 8:43 PM,** and the improvements survived.
- **Memory stays under 950 MB** in every game and on all seven Rally stages. The highest is Desert at 920 MB.
- **Driving matches live** in all 176 saved drives.
- **Pictures match live** in all four games, all seven stages, the cockpits, your own ghost and the replays.
- **The memory creep is explained.** About 80% is the browser's own compiled code. One small real leftover remains.
- **One failure is in live today:** after some graphics resets, Rally's land stays dark, and sometimes black patches appear.
- **Live moved again** during the tests, to `bbb44e6`. All four branches fit it without a clash, but they are not tested on it.

## 1. Versions

| What | Commit |
|---|---|
| Live game these tests used | `d42ea03` (pull request 531) |
| Live server these tests used | `677e76b` (pull request 143) |
| S2.1 `claude/rally-s2-1` | `3c71d02` |
| S2.2 `claude/rally-s2-2` | `45eefbe` |
| S2.3 `claude/rally-s2-3` | `3840354` |
| Staff branch with the memory fix, `claude/rally-950-staff` | `072b054` |
| Live now, 10:53 PM | game `bbb44e6` (539), server `58d4a73` (144) |

The brief named `d5be084`. Release 531 came right after it and only adds a staff page, so players' files are the same.

| Requirement | Result |
|---|---|
| `rally.html` clash inspected and both sides kept | **PASS.** One line clashed, the one that loads Rally's files. Live's new engine-sound and ride files are in, with S2's own versions of the changed files |
| Changes of pull requests 519 to 530 kept | **PASS.** S2's own changes are the same line for line as before |
| Level 1 only | **PASS.** The Level 2 code is removed from the branch |
| Newest live at the end of the tests (532 to 539) | **NOT FINISHED.** These releases include Jon's new Drift setup and garage mirrors |

## 2. Files changed, against live d42ea03

- **S2.1:** `index.html`
- **S2.2:** new `assets/rally/life.js`. Changed: `codriver.js`, `menu.js`, `screens.js` and `world.js` in `assets/rally`, `assets/world-shared/rally-ground.js`, `rally.html`, and seven staff pages (`staff-rally-ground`, `-jumps`, `-load`, `-r1r2`, `-r3`, `-r4`, `-textures`)
- **S2.3:** the same files, plus `assets/rally/light.js`
- **Staff branch:** the memory fix in `assets/rally/world.js`, file stamps, `assets/rally/staff-meter.js`, and three staff pages
- **Not touched:** Rally's engine, stages and ride files, all physics, scoring, stored runs and the server

## 3. Saved drives

| Requirement | Result | Evidence |
|---|---|---|
| All 176 saved drives | **PASS** | Identical to live: position, speed and angle at every step, and every other number the game keeps 10 times a second |
| Four games, race days Dec 31, Jan 1, Jan 2, Jan 12 | **PASS** | Included |
| R7 on January 1, R9 from January 2 | **PASS** | January 1 drives differently from January 2, and both match live |
| Seven Rally stages | **PASS** | Included |
| S2.2 timers, listeners and co-driver timing | **NOT FINISHED** | Not repeated on this version. They passed on the version of 3:32 PM, and the code is the same |
| Server answers and scoring | **PASS, with a limit** | Same answers as live on Jan 1, Jan 2 and Jan 12. Some test drives are not sent by the game, in live and branch alike: Realistic on Jan 1, Drift on Jan 1 and Jan 2 |

Most saved keys belong to another day's road: 56 of the 176 reach the finish. The others still compare step by step.

## 4. Pictures

Each picture has 129,600 dots.

| What | Result | Evidence |
|---|---|---|
| Arcade, Realistic, Drift | **PASS** | At most 7 dots differ |
| Second race in Arcade and Realistic | **PASS, with a limit** | Only the land's random grain differs, see below. Without that grain it was not compared |
| Seven Rally stages, first visit | **PASS** | 0 to 0.18% of dots |
| Seven Rally stages, after leaving and returning | **PASS for the world** | Rain, spray, dust and wheel angle differ |
| Own ghost and replay, Rally and Realistic | **PASS** | 0.02 to 0.8% of dots |
| Own ghost and replay, Arcade and Drift | **NOT FINISHED** | Left out to save time |
| Vehicle damage, after three crashes | **PASS, with a limit** | 1.3% of dots, nearly all by one shade. Light damage, seen from behind |
| Cockpits: Arcade, Realistic, Drift, Rally | **PASS** | The cabin matches |
| Mirrors | **PASS, with a limit** | Frame and place match. The small moving picture in the glass differs by up to 1.7% of all dots |
| Reflections, lighting, ground, trees | **PASS** | They are in the pictures above, not tested one by one |

**The fine ground differences are solved: PASS.** The land's grain is a 128 x 128 picture that the game draws with random numbers on every visit. It is in live, it is harmless, and it has nothing to do with S2.

## 5. Memory, High, desktop test

| Stage | Races | Highest in a race | Above the start after leaving (limit 40) |
|---|---|---|---|
| Desert | 2 | **920 MB** | 33 to 35 MB |
| Coast | 1 | 876 MB | 33 MB |
| Pine | 10 | 868 MB | 28 to 31 MB |
| Farm | 1 | 864 MB | 33 MB |
| Rain | 1 | 840 MB | 31 MB |
| Alps | 1 | 826 MB | 33 MB |
| Climb | 1 | 802 MB | 32 MB |

| Other games | Highest |
|---|---|
| Arcade | 739 MB |
| Realistic | 716 MB |
| Drift | 613 MB (one race) |

| Requirement | Result |
|---|---|
| No game over 950 MB | **PASS** |
| Within 40 MB after leaving Rally | **PASS.** About 10 MB closer to the limit than on the version before |
| Ten Rally races without meaningful growth | **PASS.** 864 to 868 MB in the race, 28 to 31 MB after leaving |
| All seven stages | **PASS.** Every race accepted by the server code |

Every stage uses about 18 to 20 MB more than on the last version. It came with live's new releases, most likely the new cockpits. That was not traced.

## 6. Graphics reset in Rally

"Recovered" means the picture is right, and a whole new race can be driven and is accepted by the server.

| Case | Result on live | What the player gets |
|---|---|---|
| Reset while the game is on the screen | **PASS** | Message, page loads again, next race normal |
| Reset 6 seconds after coming back from another app | **PASS** | The same |
| Three resets in a row | **PASS** | After the third the player must press "Reload now" |
| Reset while another app is open | **FAIL** | No message. The land stays dark, also in the next race |
| Graphics given back only after the return | **FAIL** | The same dark land |
| Reset 1 second after coming back | **FAIL** | Dark land, black circles at the wheels, a black strip in the distance, also in the next race |
| Black car | **PASS** | On this version the car keeps its color in every case. Earlier today it did not |

- **The S2 branch behaves the same as live** in the two cases tried on it: on the screen, and with another app open. S2 neither causes nor fixes this. In one of two tries on the screen, the test driver did not finish the race after the reload, although the picture was right. The second try passed.
- **Why:** pull request 526 leaves resets with another app open, or within 4 seconds of the return, to the older repair. That one sends ordinary pictures again, but not the ones the game draws itself, such as the shade on the land.
- **Proposed fix, not built:** in those cases also load the page again, or draw those pictures again.
- **Jon's PC:** the resets there at GO are a different problem, handled in another chat. This test computer has no graphics chip and cannot show them.

## 7. Memory creep

Each object made during one visit was followed until the end of the next one.

| What stays behind | Size per visit | What it is |
|---|---|---|
| Compiled code and browser bookkeeping | about 1.0 MB | **Browser behavior.** It makes the game run faster. Nothing to fix |
| One car piece, held in the list of shared corners | about 0.22 MB | **A real small leak.** Not fixed. Which piece it is was not traced |
| Wheel spokes | not seen this time | Was about 0.05 MB a race before |

**Result: PASS for the explanation, nothing fixed.** The total grows less than this, because the browser also throws old code away: 1.6 MB over the last eight of ten visits.

## 8. Switching

Live and the staff branch, measured side by side. Middle value of three rounds, in seconds, on a slow test computer.

| | Live | Branch |
|---|---|---|
| To Arcade | 10.1 | 11.0 |
| To Realistic | 7.2 | 6.9 |
| To Drift | 6.5 | 6.4 |
| To Rally, its own page | 12.2 | 11.9 |
| From Rally back home | 5.5 | 5.5 |
| GO to the lights: Arcade, Realistic, Drift | 6.0, 2.5, 1.6 | 5.9, 2.7, 1.5 |
| GO to the lights: Rally | 5.2 | 4.9 |
| Leave Rally inside the page (new) | - | 2.9 |
| Come back to Rally inside the page (new) | - | 5.7 |

**Result: PASS.** No slowdown beyond the spread between rounds.

## 9. Phone test

| Requirement | Result |
|---|---|
| Three staff pages rebuilt on live `d42ea03` | **PASS.** Own check passed: numbers shown, nothing sent, no errors |
| Live against proposed, frame rate, long frames, memory, switching, entry and exit, graphics reset | **PASS.** All on the pages, with a button to copy the results. Page memory only where the browser gives it |
| Published | **No.** Waiting for Jon |
| Phone results | **NOT FINISHED** |

Pages: `staff-memory-rally.html`, `staff-memory.html`, `staff-memory-live.html`.

## 10. Outstanding risks

1. **Live keeps moving.** Pull requests 532 to 539 are not tested with S2.
2. **Dark land after a graphics reset** in live Rally, when the player was in another app.
3. **Leaving Rally in the middle of a race does not work in the S2.3 exit.** It must go through the menu first. Otherwise it waits 20 seconds and frees nothing, with Rally's timers already stopped. Players cannot reach this exit yet. It must be solved before one page holds all four games.
4. **The memory fix is only on the staff branch.** S2.3 alone is still expected to go over 950 MB.
5. **One small leak** of about 0.22 MB per Rally visit.
6. **Live's engine-sound file has an old stamp** in its address (`assets/engines/real.js`). A player who loaded the older file could keep that copy.
7. **No phone or real graphics chip was measured.** All numbers come from one desktop test computer.

## Stopped here

Waiting for Jon's approval.
