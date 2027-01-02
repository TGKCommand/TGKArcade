# Rally in one game: staff preview (S3), 2 January 2027

**Result: Rally races inside the main game page.** Arcade, Realistic, Drift and Rally are picked from the same menu, on one page, without a page reload. Nothing is merged or deployed. Waiting for Jon to drive it.

- Branch: `claude/one-game` (everything: page, build script, tests, this report). Built on game `d42ea03` plus the finished S2 work. Server tested: `677e76b`.
- Staff preview only: `claude/one-game-staff`. It adds 11 new files and changes no existing one. The page is `staff-one.html`. It saves nothing and posts nothing.

## What was integrated
- Rally is a fourth game in the same menu, boards, replays, ghosts and garage.
- Rally's files load the first time somebody picks it. Leaving stops its timers and frees its memory.
- Rally keeps its own rules, times, ghosts, runs and camera. Controls, sound, picture quality, units and the garage are shared.
- The page no longer replaces the browser's storage or network functions, as Rally's own page does.
- Pace notes sit under the clock of the main game's race screen.
- The level 1 memory fix is in. Level 2 is not.

## Driving is unchanged
- 176 saved drives, 44 on each of four race days (Dec 31, Jan 1, Jan 2, Jan 12), 40 of them driven a second time after more switching, in all four games and all seven stages: **all 216 runs identical to live**, at every step. Live was driven on its own pages, the new one all in one page, games mixed. 70 reach the finish; most of the other saved keys belong to another day's road and are compared for 22,000 steps.
- January 1 drives R7, January 2 drives R9, as on live.
- Rally's engine, stages, ride and sound files are the same files. The engines of the other three games are the same text. Two lines were added around them: one shares a list of words, the other lets Rally skip track limits.
- One whole race on each of the seven Rally stages, and in Arcade, Realistic and Drift, all accepted by the real server code. Some were driven before the last memory fixes, which do not touch driving.

## Tests
| Test | Result |
|---|---|
| All four open, race and leave, no page reload | PASS |
| Rally left in the middle of a race, and entered again | PASS |
| 8 rounds through four games, 16 visits to Rally | PASS. After leaving: 380 MB in round 1, 386.5 MB in round 8 |
| Timers and listeners after leaving Rally | PASS. Back to the same number every time |
| Restart, own replay, #1 replay, race the #1 ghost, board, garage from Rally | PASS |
| A guest's run is kept for Rally | PASS |
| Staff page: all seven stages and the stage of the day | PASS |
| Graphics reset with the game on the screen | PASS. The page reloads itself and the next race is right |
| Graphics reset while another app is open | **FAIL, the same fault as live.** Rally's land stays dark |

## Speed and memory against live (test computer, High)
| | Live | One game |
|---|---|---|
| Open Rally, first time | 11.9 s (new page) | 6.4 s |
| Open Rally again | 11.9 s | 4.8 s |
| Rally race, work per picture, usual / slowest 1% | 5.1 / 10.1 ms | 5.2 / 10.5 ms |
| Rally race, Pine, memory | 927 MB | 854 MB first race, about 870 MB after many switches |
| Rally race, Desert, memory | not measured again | 928 MB at most (limit 950) |
| First menu, memory | 261 MB | 261 MB |
| Arcade / Realistic / Drift, triangles drawn | 792,290 / 763,282 / 528,463 | 792,290 / 763,588 / 528,418 |

The first menu is as light as before. Rally's large files are not loaded until they are needed.

## Found and fixed on the way
- Rally straight to Realistic went back to the menu: Realistic was checked with Rally's rules.
- The last Arcade road stayed in memory during Rally (about 70 MB). It is let go now.
- Rally's course outline was going to be saved as Realistic's. Going by its code, the live Rally page does this today. Here it does not.

## What does not work, or is not proven
1. Dark land after a graphics reset in the background. Live has it too. Not fixed here.
2. Not tested on a phone, and the sound was not listened to.
3. One test got stuck once going from Drift to Rally while the test computer was overloaded. Seven more tries went through. Cause not found.
4. Live has moved on since `d42ea03` (smooth garage mirrors, Drift setups for January 2). The preview does not have them. They fitted together without a clash in a trial, but that was not tested.

## For Jon to decide
- **Decided by Jon, January 2:** Rally adds to the car's dirt and damage like the other games. The preview already does: one Pine race left the shared car about 10% dirty and kept a test dent. On today's Rally page both are forgotten.
- Personal race totals also count Rally in the preview. Not confirmed by Jon.
- After approval: bring in the newest live version, run the saved drives again, then release.
