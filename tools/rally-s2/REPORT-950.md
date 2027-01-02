# Rally S2: memory investigation and verification

January 1, 2027. **Nothing merged. Nothing deployed. S2.4 not started.**

## Result

- **The 950 MB budget is met on a staff branch.** The highest reading is 900 MB (Desert, was 991). Pine ends ten races at 848 MB (was 950.5).
- **No quality was lowered.** The saving comes from letting go of lists that nothing uses after the stage is built.
- **Driving matches live** in all 176 saved drives, over four race days.
- **First-visit pictures match live** in all four games and on all seven Rally stages.
- **Live has moved on.** Everything here was tested on live `11969a7`. Twelve more pull requests (519 to 530) went live during the tests, so live is now `d5be084`. The branches are **not** tested on that version.

## 1. Versions and branches

| What | Commit |
|---|---|
| Live game these tests used | `11969a7` (pull request 518) |
| Live server these tests used | `7a47375` (pull request 140) |
| Live now, 8:35 PM | game `d5be084` (530), server `677e76b` (143) |
| S2.1 `claude/rally-s2-1` | `8e6383e` |
| S2.2 `claude/rally-s2-2` | `6a361f0` |
| S2.3 `claude/rally-s2-3` (includes S2.1 and S2.2) | `c99e0a7` |
| Staff experiment `claude/rally-950-staff` (on top of S2.3) | `9ea427f` |

| Requirement | Result |
|---|---|
| S2 work on the newest live version | **PASS at 6:12 PM, out of date since.** S2.1 fits today's newest version as it is. The other three branches clash in `rally.html`, which I have not resolved |
| Later live changes kept | **PASS.** The one clash was a file-version stamp |
| January 1 on R7 | **PASS** |
| January 2 onward on R8 | **Kept on R9.** Live already runs R9 from January 2: R8 plus the 40% asphalt limit Jon approved today. Going back to R8 would undo that |

## 2. Saved drives

| Requirement | Result | Evidence |
|---|---|---|
| All saved Rally drives | **PASS** | 84 of 84 |
| Arcade, Realistic, Drift | **PASS** | 92 of 92 |
| The 15 older ones | **PASS** | Included above: race days Dec 31, Jan 1, Jan 2 and Jan 12 |
| Position, speed, angle, timing, penalties, scoring | **PASS** | Position, speed and angle at every step. All other numbers the game keeps, 10 times a second and at the end |
| Server answers | **PASS, with a limit** | Every race that was sent was accepted, with the same answer as live. Three test drives were not sent by the game, in live and branch alike: Realistic on Jan 1, and Drift on Jan 1 and Jan 2 |
| The odd Drift time | **Explained, not reproduced exactly** | See below |

Many saved keys belong to another day's road and never reach the finish there. They still compare step by step: 62 of the 176 finish.

**Drift, 88.577 s against 88.443 s.** The same saved keys always give 88.443 s. When the test driver starts 1, 2 or 3 steps late (1/120 s each), it drives another run: 88.853, 88.815 or 88.344 s. Those runs score 0, and the game does not send a run that scores 0. That explains both the time and the missing answer. I did not hit 88.577 s itself. No physics was changed.

## 3. Pictures

Live was compared with itself first, until two Rally runs matched to within 0.07% of dots. Each picture has 129,600 dots.

| What | Result | Evidence |
|---|---|---|
| Arcade, first and second race | **PASS** | At most 5 dots differ |
| Realistic, first and second race | **PASS** | At most 10 dots differ |
| Drift | **PASS** | At most 25 dots differ, by one shade |
| Seven Rally stages, first visit | **PASS** | 0.001 to 0.2% of dots, nearly all by one shade |
| Seven Rally stages, after leaving and coming back | **PASS for the world** | Land, trees, road and sky match. Rain, spray, dust and wheel angle differ, and there is a faint shimmer along the far tree line |
| Lighting, shadows, reflections, tire marks | **PASS** | They are in the pictures above, not tested one by one |
| Vehicle damage | **PASS, with a limit** | After three crashes the pictures are identical to the dot. The damage was light and seen from behind only |
| Ghost car | **PASS in Rally** | In the first-visit pictures |
| Own ghost and replays | **NOT FINISHED** | Same by eye in Rally and Realistic. Wind and camera sway differ, so the test cannot prove it |
| Graphics reset | **FAIL, in live `11969a7` too** | Branch and live match to 0.12%, but both come back with a black car and dark land. Live `d5be084` has a new fix: see part 10 |

**Also seen on live:** in some visits the fine ground picture beside the road looks different for the whole race, with the same version and the same drive. Cause not known.

## 4 and 5. Memory, land and trees

The trees and land were in memory **three times**:

| Copy | Where it is made | Needed after loading? |
|---|---|---|
| 1. Working lists | `assets/rally/world.js`, while the stage is built | **No.** Another function in the same place kept them alive |
| 2. The page's copy of the models | Same file, when the models are made | Partly. The road is read while driving |
| 3. The graphics chip's copy | Sent on first drawing | Yes |

| Question | Answer |
|---|---|
| Are copies 2 and 3 identical? | **Yes** for land, road and trees. I read them back from the chip and compared every byte. Some car parts differ, so I left the car alone |
| Level 1: let go of the working lists | **PASS.** Saves 91 to 98 MB on Desert and about 93 to 102 MB on Pine |
| Level 2: also let go of the page's copy | **FAIL, not recommended.** Saves 44 MB more, but after a graphics reset part of the land is missing |
| Does it change the picture? | Level 1: **PASS**, see part 3 |
| Is anything sent to the chip again? | Level 1: **no**, the models are not touched. Level 2: after a reset the game asks for all 1,165 lists again and cannot get them |
| Extra slow frames? | Level 1: nothing runs during a race. Level 2: 8 ms, once. **Not measured on a phone** |
| Graphics recovery | Level 1: same as live. Level 2: worse |

**Level 1, highest reading during or after a race, High:**

| Stage | Before | After | Above the start after leaving |
|---|---|---|---|
| Pine, 10 races | 950.5 | **848** | 18 to 21 MB |
| Desert, 2 races | 991 | **900** | 23 to 24 MB |
| Coast | 919 | **858** | 23 MB |
| Farm | 893 | **846** | 22 MB |
| Rain | 900 | **821** | 21 MB |
| Alps | 856 | **808** | 22 MB |
| Climb | 851 | **784** | 22 MB |

The last five had one race each in this run. Every race gave the same time as before and was accepted by the server code. Rally's 21 saved drives also match.

## 6. Memory creep

| | Finding |
|---|---|
| During races, without leaving | **Levels off.** 152.0, 153.0, 153.3, then 153.1 MB from race 2 to 5 |
| After leaving and coming back | **Still grows**, about 0.5 MB a race: 61.6 to 63.2 MB from race 2 to 5 |
| Largest named source | The measured wheel spokes in `assets/tires/wheelfx.js`, about 0.05 MB a race. **A real small leak** |
| Other named sources | The player's own saved runs, which are kept on purpose, and the browser's own bookkeeping |

**Result: NOT FINISHED.** The sources I could name explain only about a third of the growth after leaving. Nothing was changed, and I do not claim a fix. At this rate it takes about 100 races in one visit to reach 50 MB. Players do not see it today, because leaving Rally closes the page.

## 7. Switching

Live and the staff branch were measured at the same moment, side by side. Middle value of three rounds, in seconds, on a slow test computer. The values of single rounds vary by several seconds.

| | Live | Branch |
|---|---|---|
| To Arcade | 14.4 | 16.8 |
| To Realistic | 11.1 | 9.0 |
| To Drift | 7.0 | 7.3 |
| To Rally (opens its own page, as today) | 14.9 | 14.9 |
| From Rally back home | 8.2 | 6.5 |
| GO to the lights: Arcade, Realistic, Drift | 8.3, 3.4, 7.0 | 8.5, 3.1, 7.6 |
| GO to the lights: Rally | 8.5 | 6.0 |
| Leave Rally inside the page (new) | - | 3.9 |
| Come back to Rally inside the page (new) | - | 6.4 |

**Result: PASS for repeated switching: no consistent slowdown.** Some values are better and some worse, all within the spread. Arcade varied most (live 12.0 to 36.2, branch 12.0 to 36.1). Coming back to Rally inside the page takes less than half the time of opening it. How it feels on a phone: **NOT FINISHED**.

## 8. Phone test

**NOT FINISHED. Waiting for Jon.** The staff pages are ready on the staff branch and pass their own check: numbers shown, nothing sent, no errors.

- `staff-memory-rally.html`: Rally, with a switch between the live way and the new way
- `staff-memory.html` and `staff-memory-live.html`: the other three games, new and live. "Live" here means version `11969a7`, so the pages should be rebuilt on the newest version first

They show frame rate, the slowest 1%, long frames, graphics memory, page memory where the browser gives it, loading and switching times. Buttons leave and re-enter Rally, reset the graphics chip, and copy the results. They must be put online before a phone can open them, and that needs Jon's approval. Players would not see them.

## 9. Files changed, against live 11969a7

- **S2.1:** `index.html`
- **S2.2:** new `assets/rally/life.js`. Changed: `codriver.js`, `menu.js`, `screens.js` and `world.js` in `assets/rally`, `assets/world-shared/rally-ground.js`, `rally.html`, and seven staff pages (`staff-rally-ground`, `-jumps`, `-load`, `-r1r2`, `-r3`, `-r4`, `-textures`)
- **S2.3:** the same files, plus `assets/rally/light.js`
- **Staff experiment:** two lines in `assets/rally/world.js`, the new version stamp in `rally.html` and the staff pages, new `staff-meter.js` and `staff-lighten.js` in `assets/rally`, and the three pages in part 8
- **Tests:** `tools/rally-s2`

**Protected parts (part 8 of the brief): PASS.** Rally's engine and stages files are identical to live. No physics, scoring, stored run or server file was changed.

## 10. Outstanding

1. **Newest live version:** the branches must take in pull requests 519 to 530, and the saved drives, pictures and memory must be checked again there. Those releases include new cockpits, mirrors and 10% less Drift power.
2. **Graphics reset in Rally:** pull request 526, now live, shows a message and loads the page again after a reset. In my one try on that version the picture was first wrong as before, and then the page stopped answering my test, which fits a reload. I did not confirm that it ends well. Its code does not act when the reset comes while another app is on the screen, or within 4 seconds of coming back. Then the old way is used, so a phone that switches apps can probably still come back to the black car. Read in the code, not tested.
3. **The 950 MB fix is only on the staff branch.** S2.3 itself still fails the budget until Jon approves adding it.
4. **Memory creep:** about two thirds of it not explained.
5. **Own ghost and replay pictures:** not proven dot by dot.
6. **Fine ground pictures on live** sometimes look different. Cause not known.
7. **Phone numbers:** none yet. Everything here comes from one desktop test computer without a graphics chip.

## Stopped here

Waiting for Jon's approval.
