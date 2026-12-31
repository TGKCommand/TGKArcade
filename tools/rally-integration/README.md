# Rally integration, R0: sort and freeze (2026-12-30)

**Status: R0 done. Read-only: no game file, server file or live page was changed. R1 not started.** Baseline: live game a894c54, server 4b1565c.

## 1. The short version
- **The separate Rally engine already exists.** The server drives every Rally run with its own file, `core_rally.js`. The engine inside `rally.html` is the same text, line for line. It can become a file the main page loads. It does not have to be pulled out of anything.
- **The main page already works this way for Arcade:** that engine loads only when Arcade is opened and is then switched in. Rally can use the same path.
- **All 138 blocks of difference have an owner. None is unclassified.** 94% of the Rally page is shared code.
- **41 Rally reference runs are saved.** Page engine and server engine give the same result at every tick, and the server code accepts all 29 finished runs.
- **The hard part is not the driving.** Rally's page poses as Realistic and replaces the browser's storage and network functions for the whole page. That must go before Rally can live beside the real Realistic.

## 2. What differs
| Class | Blocks | Lines in rally.html | Owner |
|---|---|---|---|
| A. Driving and physics | 29 | 783 | Rally engine file (27) and the main page's race-day table (2) |
| B. Rally visuals and sound | 35 | 725 | Rally looks package |
| C. Rally screens and gameplay | 24 | 240 | Rally screens package, or the main page's four-game menu |
| D. Shared, only on one page | 43 | 101 | Shared code |
| Mixed (B and D 6, C and D 1) | 7 | 169 | Split listed below |

The full list with line numbers and reasons is `classification.csv`.

### A. Driving
Roads and stages, tires and grounds, all-wheel drive, gearbox, springs, launches, landings, crashes, roadside objects. **Stays one sealed file.** Where the main page's core differs from it, those are Arcade, Realistic or Drift rules, and they stay there. The race-day table on the Rally page is an old copy (modes.28, main has modes.33) that Rally does not use. It must never overwrite the main one.

### B. Visuals and sound
Countries, forests, ground, stones, dust, tire tracks, Rally tires, puddles, stage weather, gearbox and stone sounds, launch flames, head movement. Mostly one block of 616 lines plus small hooks: 47 lines in shared code name Rally.
The main page already loads the same forest and country files for its own scenery.

### C. Screens and gameplay
Stage and tire lines on the loading screen, pace notes, co-driver, the page frame and exits, no track limits, posting a run in parts, ghosts up to 240 seconds. The main page already has the four-game menu, Rally board and links, and that version is the one to keep.

### D. Shared fixes on only one page
| Item | Has it | Matters for Rally? |
|---|---|---|
| Clear view: time, gap and gate split in one line | Main | Yes, visible. Rally's pace notes use that space |
| Loading waits for a slow sky before the reflection is taken (Stage 2) | Main | Only on a slow connection. Rally does take its reflection again when the sky arrives, and Stage 2 tested that on Rally Rain. But its sky code never reports that it is still loading, so the extra wait does not work there. Found by reading |
| Ghost marker without PAR and BEST | Main | Yes, visible |
| Less tire smoke, fewer smoking cars in Watch all | Main | Slightly visible |
| Night and dusk: darker rain and snow, badges | Main | No, Rally is always day |
| Kerb gaps, cliff ends, no ground holes, smooth banks | Main | No kerbs in Rally, and it draws its own land |
| Drift course asked for first, current Arcade feel | Main | No |
| Smoke puffs with soft edges | Rally | Would change smoke in the other three |
| Login return address, cockpit view numbers written as a list | Rally | No visible effect |

### Mixed blocks: two versions that must both live on
- **Ride of the car (3 blocks).** Rally moves the body straight from its springs. The main page has a later ride for the other three. Both are approved, both use the same names in the code. They need separate names, chosen per game.
- **World building (2), smoke and marks (1), share link (1).** Rally's part and the main part can sit side by side.

### Unclassified
**None at block level.** Not settled: how often the missing sky wait (table above) shows in Rally on a slow connection.

## 3. What ties Rally to its page
1. **It poses as Realistic.** Inside the page Rally is called `real`, and requests are renamed on the way to the server.
2. **It replaces storage and network functions page-wide.** Best times, ghosts and co-driver are kept under names starting with `rally.`. Other settings changed on the Rally page are forgotten when it closes.
3. **Page-wide switches:** weather, daytime, stage and car settings are set once at load and never cleared.
4. **Styles that apply to the whole page.**
5. **Timers that never stop:** pace notes, co-driver and the frame around the race.
6. **Three caches that are never emptied** (tires, ground pictures, forest pictures). Today closing the page does it.

## 4. Reference runs
| Asked for | Covered by | Result |
|---|---|---|
| Stage types | All 7, two roads each, whole stage | 14 finish cleanly |
| Gravel, dirt, sand, asphalt, wet, snow, ice, thaw | Same runs | All driven |
| Weather | Rain, snow, mist, dust, clear | Driven. In Rally weather is look and stage type; it does not change grip by itself |
| Tires | All 5 kits: gravel, soft wet, studded snow, hard, sand | Driven |
| Jumps and terrain | Fast runs on Pine, Desert, Climb; whole stages off the road | Up to 7.8 s in the air, rolls included |
| Gearbox and drivetrain | 2 to 210 gear changes per run, revs, gear and four wheel speeds recorded each tick | Recorded |
| Handbrake | Pine, Alps, Climb, Farm | Recorded |
| Starts | Gas held before green on 3 surfaces, gas 0.5 s late | Anti-lag start differs from the late one, as it should |
| Crashes and recovery | Blind crash and recover on all 7 | 6 of 7 still finish |
| Reverse, rolling to a stop, analog wheel and pedals | Farm, Climb, Rain, Coast | Recorded |
| Older Rally cars | rally-r3 and rally-r4 days | Recorded |
| Server | All 29 finished runs posted to the real server code | 29 accepted to the millisecond. Faster claims and wrong roads refused in every try |

**Two facts for the design**
- Driving Pine after a whole Alps stage gives the same result as driving it first. Leaving and coming back is safe.
- **Restarting the same car object does not give the same drive.** This is known fault P5. The page protects players with a clean reset, which the main page also has. Rally must use it.

**Not covered**
- Manual gears, clutch pedal and direct steering: Rally does not have them today.
- A real phone, a person driving, sound by ear, and the live server itself.
- Ghosts, dares and Watch all on the Rally page were not run again. They were tested at launch on 28 Dec.
- A first try at the analog runs was refused by the server for moving the wheel faster than a person can. The driver was slowed down and both now pass.

**Screens and pictures.** For all 7 stages: menu text, race display, loading screen, pace notes, co-driver calls and what is in the scene, no page errors. Pictures (chase and cockpit, half a second after the start, Medium) for Pine, Rain, Alps and Desert. **Coast, Farm and Climb have no pictures yet**; they are needed before R2.

**Seen on the way, not changed:** the stage line on Rally's menu lists the setting's usual surfaces, not the day's. Red Sands said asphalt on a road that had none, and Granite Peak Climb shows an empty space where the surfaces should be.

## 5. Keeping Arcade, Realistic and Drift unchanged
Minimum checks for each step:
1. **Driving code fingerprints.** The main page's three cores and race-day table must not change by one character. Saved in `fingerprints.json`.
2. **Race times** in the existing benchmark: Arcade 70.915, Realistic 110.939, Drift 88.443 s, first race and again, accepted by the server.
3. **Pictures** of those three, chase and cockpit, against the approved ones.
4. **Shader count** within the limit (Arcade 185, Realistic 183, Drift 181) and none built after green.
5. **New, from R3 on:** switch through all four games three times. Memory flat, and each game drives the same after Rally as before it.

Checks 1 and 2 on every step. Checks 3 to 5 only when shared drawing or loading changes. All but the Rally part of 5 exist already.

## 6. Proposed architecture
**One page, four Rally files, loaded when Rally is first opened:**

| File | Holds | Compressed |
|---|---|---|
| Rally engine | Driving core, stages, rules. Same text as the server's file | about 160 KB |
| Rally looks | World, tracks, dust, tires | about 60 KB |
| Rally screens | Pace notes, co-driver, frame, styles | about 10 KB |
| Pictures and voice | As today | as today |

Today opening Rally loads a page of about 2.5 MB compressed.

- **Own name.** Rally becomes a real fourth game called `rally`. No more posing as Realistic and no replaced browser functions.
- **Engine switch.** The same switch Arcade uses. Rally's engine keeps its own name and never touches the main one.
- **Same saved data.** The `rally.` names stay, so nobody loses best times or ghosts.
- **Named connection points** in place of the 47 lines: ground, ride, tires, tracks and dust, sound, loading screen, race display, rules.
- **Enter and leave.** Entering sets stage, weather and styles. Leaving stops the timers, clears those switches, frees the world and the three caches, and silences the co-driver. The engine file stays loaded.
- **Links.** The main page learns Rally's addresses (`stage`, `sky`, `go`, `rr`, `kind`, `d`).
- **rally.html stays complete and working through R4.** If a Rally file fails to load, the main page sends the player there.

## 7. R1 to R5
| Step | What | Checks | Jon sees |
|---|---|---|---|
| **R1. Line up** | Bring the section 2D fixes Rally needs to the Rally page. Give the two rides separate names. Nothing in A | 41 runs identical, pictures | Staff page: Rally with the clear view. A render first |
| **R2. Four files** | Rally page loads its engine, looks and screens as files. The server's file and the page's come from one source | 41 runs, 29 server runs, pictures of all 7 stages (3 still to record) | Nothing changes |
| **R3. Inside the main page, staff only** | Own name, engine switch, enter and leave | All of the above, section 5, four-way switching, old links | Staff page with all four games. He drives it |
| **R4. Live behind a switch** | Main page opens Rally itself. rally.html stays as the way back | Phone reading, one full race day | Faster opening |
| **R5. Doorway** | rally.html only forwards old links | Every old link type | Nothing |

R3 is the biggest step. R1 and R2 are small because the engine is already separate.

## 8. Decisions for Jon
1. **Clear view in Rally.** Move time and gap to the main game's one-line display, with the pace notes below? Render first. Suggested: yes.
2. **Ghost marker.** Drop PAR and BEST in Rally too? Suggested: yes, for consistency.
3. **Smoke.** Rally's soft puff edges: Rally only, or all games? Suggested: Rally only, no change to the others.
4. **Settings.** Today changes made inside Rally are forgotten. In one page they would be shared with the other games. Suggested: yes.
5. **Pause on other Rally work** while R2 and R3 run, or each change has to be made twice.
6. **Restart fault P5** sits inside the engine. Suggested: leave the engine alone and keep the clean reset.

## 9. Correction to the Stage 2 and Stage 3 reports
Those reports said Rally's before and after pictures were identical. **The Rally pictures were blank**, because the picture tool waited for a wind clock that Rally's page does not have. Arcade, Realistic and Drift pictures were real. Rally's driving, shader and server checks did not use pictures.

The tool is fixed and the Stage 3 comparison was done again on the Rain stage at Medium:
| | Stage 3 against the version before it | The old version against itself |
|---|---|---|
| Chase | 1,151 of 93,432 dots, at most 10 of 255 | 1 dot |
| Cockpit | 5,840 dots, at most 99 of 255 | 522 dots, at most 99 of 255 |

The large values are raindrops, which land differently in every run. What is left is a faint difference on the car's own surfaces. It cannot be seen by eye at normal size. The cause is not known. Stage 2's Rally pictures have not been redone.

## 10. Where it is saved
Branch `claude/rally-integration`, folder `tools/rally-integration`: the 41 runs, server answers, stage pages and pictures, fingerprints, classification and the scripts that check them. Not merged.
