# Rally into the main game: S1 report

January 1, 2027. **S1 only.** No game or server file was changed. Nothing was merged or deployed. S2 to S5 and W7 were not started.

**Code checked:** game c069b4f, server 2870bec. Two picture-only updates went live during S1 (10:09 glowing brakes, 11:41 car body), so the key tests were repeated on the new live version, 127f63f. Each section says which version it used.

**How to read the numbers**
- **Measured** means on a test computer without a graphics chip, with a 393x800 screen, and after the browser cleaned up.
- **Estimate** is marked as such.
- **No number here comes from a phone.** "Total" is page objects, page arrays and graphics memory added together.

## The short version

1. **The project is possible, but not yet safe.** Rally frees its memory today only because its page closes. On one page, the code must do that, and today it does not.
2. **Results are solid.** All four games were played ten rounds in turn: 40 full races, every time and score the same each round.
3. **The main page's memory growth is not an endless leak.** It levels off after the first round. Most of it is kept on purpose. About 110 MB is incomplete cleanup, and I found the two exact causes.
4. **Rally's files cannot be loaded into the main page as they are.** I tried it in a test browser. Realistic immediately got Rally's physics, and the main page then failed to open Realistic or Drift.
5. **Rally is the heaviest game:** 927 MB at its peak on High, against 816 for Realistic.
6. **Three live link faults were found.** Two forms of shared Rally replay link do not open the replay, and "Rally leaderboard" can land on the main menu.
7. **Recommendation:** approve S2, with the memory cleanup first. Do not approve S3 until the memory test in section E passes.

**Corrections to this morning's report**
- It said the 41 older Rally recordings were "still good". They give the same result on the page and the server, but with the R7 car most of the whole-stage runs never finish. I recorded new ones for R7.
- It said the main page's memory grows from 261 to 502 MB between two Realistic visits. That came from one run with a coarser counter. Over six rounds it levels off.

---

# A. Complete dependency audit

All 25 dependencies from this morning's report still exist. None was struck off. Line numbers are for c069b4f. In the new live version most moved by one to three lines. Rally's engine and stage files are byte for byte the same.

## Must be separated before Rally loads in the main page

| # | Where | What it does | Checked how | What is needed |
|---|---|---|---|---|
| 1 | `assets/rally/engine.js:6` `TGKCore` | Replaces the main engine | **Loaded and confirmed** | Own name, engine text unchanged |
| 2 | `assets/rally/setup.js:7-8` `TGKModes` | Answers for Realistic | **Loaded and confirmed.** Realistic reported `rally-r7` | Register Rally as its own game |
| 3 | `rally.html:34-44` `fetch` | Turns Realistic requests into Rally requests | Code read, and measured as replaced on the Rally page only | Rally's own request code |
| 4 | `rally.html:24-30` `Storage` | Changes reading, saving and deleting for the whole page | Same | Use the `rally.` names directly. Keep the names |
| 4b | `assets/rally/light.js:2` `TGKLook` | Replaces the main light code | **Loaded and confirmed** | Own name |

## Page-wide state

| # | Where | What it does | What is needed |
|---|---|---|---|
| 5 | `setup.js:4-5` `__rlStage`, `__rlKey` and others | Sets the stage once, at load | Set on entering, clear on leaving |
| 6 | `setup.js:4-5` `__wx` | Weather. The main page reads it too (`index.html:13786`, `16107`) | Same |
| 7 | `rally.html:22` `__mood`, `__reviewDay` | Forces daytime. The main page reads `__mood` (`23217`) | Same |
| 8 | `setup.js:2` `__v11` | Gearbox sound and launch effects | Tie to the current track |
| 9 | `stages.js:36` `t.mode = 'real'` | Marks the stage as Realistic. Shared text with the server | Do not edit. Translate outside the file |
| 10 | `rally.html:16496`, `22197`, `22445` | Ride, gearbox and sound chosen once, at load | Choose at each start |
| 11 | 28 uses of `TGKGame` in `rally.html` | Rally's road, dust, tracks and loading screen. The main page has none | Add the same points, doing nothing for the other games |

## Styles, navigation and timers

| # | Where | What it does | What is needed |
|---|---|---|---|
| 12 | `rally.html:19` style `rallyFrame` | Hides parts of the menu and results | Only while Rally is open |
| 13 | `rally.html:1740` `rlCov` | Rally's own cover | Use the main loading screen |
| 14 | `menu.js:8-12` | Catches every click on the page | Switch games in place |
| 15 | `rally.html:13-16`, `43` | Opens the page again for another stage | Load the stage in place |
| 16 | `rally.html:3190` `__rlMiss` | Reloads when a file is missing | Fall back to `rally.html` |
| 17 | `codriver.js:28` | 60 ms timer, never stops | Start and stop with Rally |
| 18 | `screens.js:23`, `24` | 300 and 100 ms timers, never stop | Same |
| 19 | `screens.js:22` | Runs every picture, never stops | Remove for players |
| 20 | `menu.js:13` | 120 ms timer, never stops in normal use | Same as 17 |

## Memory

| # | Where | What stays | What is needed |
|---|---|---|---|
| 21 | `world.js:53` `IM` | Every forest picture that was loaded | Empty on leaving |
| 22 | `world.js:121` `__rwGt` | Ground array: 32 MB in the page, 43 MB graphics | Free on leaving |
| 23 | `world-shared/rally-ground.js:40` `S` | Tire marks (32 MB graphics) and near road | Free on leaving |
| 24 | `world.js:364` `TGKRallyTire.c` | Tire parts | Free, or keep on purpose |

## New in S1

| # | Where | What it does | What is needed |
|---|---|---|---|
| 25 | `index.html:11043` `__FARS.last` | Keeps a whole old road and its car alive | Clear when a road is removed |
| 26 | `index.html:12568` `__d2H` | Keeps another old road alive through a helper function | Same |
| 27 | `TGKRallyTracks` in both `world.js` and `rally-ground.js` | The later file wins. Load order matters inside Rally | Keep the order, or name it once |
| 28 | Saved name `tgk.ground` | Written by Rally without the `rally.` prefix. No clash today | Leave it, and do not reuse the name |

---

# B. Global collision report

Measured by opening both pages and comparing every name, including the code inside. Repeated on the new live version: the same 17 clashes.

| | Main page | Rally page |
|---|---|---|
| Own global names | 176 | 190 |
| In both | 133 | 133 |
| In both and the same | 116 | 116 |
| **In both but different** | **17** | **17** |
| Only here | 43 | 57 |

## The 17 that differ

| Name | Why it differs | Danger |
|---|---|---|
| `TGKCore` | Two different engines | **Highest** |
| `TGKModes` | Rally answers for Realistic | **Highest** |
| `TGKLook` | Two light systems | **High** |
| `TGKCores`, `TGKWorld`, `TGKCarLook` | Rally's points are built into the shared code | High. Needs item 11 |
| `TGKAudio`, `TGKDSP`, `TGKExhaust` | Rally's gearbox is built into the sound code | Medium |
| `__tgk` | The page's own control object | Medium |
| `__dustAll`, `__FARS`, `__same9` | Effects and shared shapes | Medium |
| `__axv`, `__seat`, `__reflN`, `__dmgCar` | Values for the current car and picture | Low |

When Rally's own files load, they replace only the first three. The other 14 differ inside the two big pages.

## Everything else that could interfere

| Kind | Result |
|---|---|
| Names only Rally makes | 57. No clash, but they stay after leaving. They include `TGKGame`, `TGKRally*`, `TGKTires`, `TGKGround`, `TGKMarks`, `TGKNearRoad`, `__rl*`, `__rw*`, `__cd*`, `__mood`, `__v11` |
| Shaders | 62 shared names, **none with different code**. 42 only in Rally |
| The 3D library | 134 shader parts and 1,192 functions compared. **No difference** |
| Network | `fetch` replaced on the Rally page only |
| Storage | Read, save and delete replaced on the Rally page only. No saved name is written by both |
| Timers | Main 28, Rally 32. Rally's extra: 60, 100, 120 and 300 ms, plus one that runs every picture |
| Listeners on the page and window | 91 on both. Rally adds one that catches every click. The main page has two more for hiding and returning |
| Styles | Rally adds `rallyFrame` and differs in three blocks. The main page has two of its own |
| Page elements only in Rally | 14, including `rallyFrame`, `lsRally`, `rlB`, `rlX` and `coDriver` |
| Offline cache | One shared cache, `tgk-race-v2`. No clash found |

The full list with fingerprints is in `tools/rally-s1/collisions.txt` on the S1 branch.

## The loading test

I loaded Rally's 11 files into the main page one by one:

- After `engine.js`, the main engine was gone.
- After `setup.js`, Realistic answered with `rally-r7`.
- After `light.js`, the main light code was gone.
- `screens.js` stopped with an error, because the main page lacks Rally's elements.
- Arcade still opened. **Realistic and Drift did not open within three minutes.**

---

# C. Memory ownership and cleanup report

| What | Made by | Size on High | Freed on a game switch? | Could games share it? |
|---|---|---|---|---|
| Ground pictures, main games | `world-light.js:98` | 20 MB per road | Graphics yes. **Page copy late** | Yes, same road type only |
| Tire mark strips | `index.html:18771` | 8 MB per road | Graphics yes. **Page copy late** | The storage could be reused |
| Car bodies | `buildCarG` | 16 to 17 MB per car | **Late** | **Yes, same car in every game** |
| Curbs | Road builder | 4 to 5 MB per road | **Late** | No |
| Road, trees, rocks | Road builder | In the totals below | Graphics yes | No |
| Shaders | 3D library | 52 at start, about 200 after all three games | Kept on purpose | **Yes.** 62 are the same in Rally |
| Rally ground array | `world.js` | 32 MB page, 43 MB graphics | **No.** Only when the page closes | No |
| Rally tire marks | `rally-ground.js` | 32 MB graphics | **No** | No |
| Rally forest pictures | `world.js` `IM` | Up to 21 MB each | **No** | Partly. The main page loads some of the same files |
| Rally shade and sun shadow | `world.js` and the page | 24 and 16 MB | **No** | The sun shadow could be shared |

**After a switch today**
- **Between Arcade, Realistic and Drift:** parts of up to two earlier roads stay until the next race starts.
- **Rally back to the main menu:** everything is freed. The total was 258 to 282 MB in ten rounds, against 266 at first opening.
- **Rally back to Rally's own menu:** nothing is freed. It stays at about 925 MB between races.

---

# D. Main-page memory growth

**Question:** a real leak, intentional caching, or incomplete cleanup?
**Answer:** mostly caching, about 110 MB of incomplete cleanup, and one very small leak.

## Six rounds of Arcade, Realistic and Drift in one visit, a full race each

| Total in MB | Round 1 | Round 2 | Round 3 | Round 4 | Round 5 | Round 6 |
|---|---|---|---|---|---|---|
| Arcade menu | 572 | 730 | 740 | 744 | 712 | 743 |
| Arcade raced | 706 | 723 | 725 | 728 | 726 | 727 |
| Realistic menu | 717 | 734 | 711 | 709 | 708 | 708 |
| Realistic raced | 802 | 821 | 824 | 826 | 823 | not run |
| Drift menu | 770 | 780 | 783 | 785 | 784 | not run |
| Drift raced | 722 | 759 | 762 | 763 | 762 | not run |

The jump is in round 1 to 2. After that it is level.

## Incomplete cleanup: about 110 MB, cause proven

At a menu, two leftover references keep old roads and cars alive: `__FARS.last` and `__d2H` (items 25 and 26).

| Drift menu, after Arcade and Realistic | Objects | Arrays |
|---|---|---|
| After six cleanups by the browser | 101 MB | 358 MB |
| **After clearing both references** | **82 MB** | **265 MB** |

- **112 MB came back at once.** The browser could not do it alone, even with its strongest cleanup.
- I did this by hand in a test browser. **It is not fixed in the game.**
- This should be fixed even if Rally never moves. I expect no change to looks or driving, but that needs its own test.

## The small leak

Each round leaves about 11 graphics blocks, close to 0.5 MB. Over 100 rounds that would be about 50 MB (estimate). I did not find the source.

---

# E. Proposed memory budget

## Measured: ten rounds of all four games, as players switch today

| Total in MB, High | First round | Highest | Last round |
|---|---|---|---|
| First menu | 266 | 266 | - |
| Arcade menu / raced | 553 / 706 | 569 / 714 | 554 / 703 |
| Realistic menu / raced | 713 / 802 | 731 / 816 | 691 / 805 |
| Drift menu / raced | 777 / 722 | 783 / 758 | 767 / 745 |
| **Rally menu / raced** | 742 / 925 | 776 / **927** | 776 / 924 |
| Back from Rally | 258 | 282 | 269 |

**Ten Rally races in one visit:** 926 after the first, 928 after the last. Flat.

| Total in MB, Low, two rounds | Highest |
|---|---|
| First menu | 232 |
| Arcade / Realistic / Drift raced | 436 / 478 / 492 |
| **Rally raced** | **580** |

## What it must fit

- **iPhone:** a WebKit engineer gives a soft limit of around 1.5 GB for a web page, lower on iPhones with less memory ([WebKit 277848](https://bugs.webkit.org/show_bug.cgi?id=277848)). WebKit also charges graphics memory to the tab ([WebKit 256703](https://bugs.webkit.org/show_bug.cgi?id=256703)).
- **Android Chrome:** I found no official fixed limit. It depends on the phone and what else is open.
- **Not in my totals:** the browser itself, the game's code, sound, decoded pictures, and larger screen buffers on sharp phone screens.

## What happens on one page (estimates)

| Case | Rally racing, High |
|---|---|
| Everything from the other games is freed first | About 930 MB |
| Only the two leftovers are fixed | About 1,330 MB |
| Nothing is freed | About 1,440 MB |

The last two are too close to the iPhone limit once the uncounted parts are added.

## The budget I propose

| Rule, same test and screen | High | Low |
|---|---|---|
| Any game while racing | At most 950 MB | At most 600 MB |
| First menu, before Rally is opened | At most 275 MB | At most 240 MB |
| Menus of Arcade, Realistic and Drift | At most 700 MB | At most 480 MB |
| After leaving Rally | Within 40 MB of the same menu before Rally | Same |
| Growth from round 2 to round 10 | At most 10 MB | At most 10 MB |

- **950 and 600** are today's highest values plus about 3%. Rally on one page may not cost more than Rally does today.
- **700** needs the 112 MB cleanup. Today's highest menu is 783.
- The Low figures rest on two rounds only. 480 is today's highest Low menu, because I did not measure the cleanup on Low.

**This budget does not ask for lower picture quality or any change to driving.** The price is time: what is freed must be built again on return. I recommend freeing roads and ground, and keeping the car and shaders. How much slower a return becomes is **not measured**, and S2 must measure it.

**If a phone cannot hold it:** keep `rally.html` as the way in for weaker devices.

---

# F. Reference run results

## All four games, driven in the real page

Each run was driven, sent to the real server code, then driven again from the saved inputs and compared step by step.

| Game | Roads | Clean run, twice each | Fast run |
|---|---|---|---|
| Arcade, `arcade-x-proto.18` | 3 | 70.915, 71.033, 87.425 s | 58.084, 58.414, 71.312 s |
| Realistic, `gt3-r8.1` | 3 | 110.939, 88.785, 71.976 s | One with no valid result, 74.235, 93.535 s |
| Drift, `gt3-r8.1` car, `drift-j1.1` judge | 1 | 88.443 s, same score each time | No result sent |
| Rally, `rally-r7` | 7 stages | 121.845 to 153.729 s | 109.347 to 150.914 s, two with crashes |

- **44 runs with saved inputs. All 44 repeat exactly** on c069b4f and on the new live version 127f63f.
- Every clean pair was identical, and the server accepted every run that was sent.
- Realistic road 1 is 110.939 s on the page and 119.539 s on the server, because the server adds the track limit penalty.

## Rally in depth: 42 new recordings with R7

- All seven stages, two roads each. Jumps, crashes, recoveries, handbrake, launches, reversing, driving off the road, and wheel with pedals.
- One older road each for R3, R4 and R6, so old race days stay protected.
- **42 of 42 identical** between the page's engine and the server's engine, checked twice.
- **31 of 31 finished runs accepted** by the real server code. Two fake claims, 0.05 s faster and for another road, were refused.

## The ten-round switch test

Arcade, Realistic, Drift, Rally, ten times, a full race each.

| Check | Result |
|---|---|
| Times and scores | **Same in all ten rounds**, with the same server answers |
| Memory after Rally | Back to 258 to 282 MB every time |
| Page errors | None |
| Low graphics, two rounds | Same times and scores as High |
| New live version, one round | Same times and scores |

Today this test crosses between two pages. The same test can run on one page after S3, and then it is the pass or fail test.

## Gaps

- Drift has **one** road. Its course did not change with the daily setting, so my three Drift sets are the same course.
- No saved Drift run with a crash or a missed zone, and none for Realistic's road 1 fast run.
- Arcade's fast runs had no crash or recovery. Medium graphics was not tested.

---

# G. Entry points and navigation

Tested in a real browser on c069b4f.

| Way in | Result |
|---|---|
| Main menu: Rally card, quick race, Rally tab in another game | Works |
| Leaderboard: watch a run, race a ghost | Works |
| Dare link (`?c=7&g=rally`) | Works |
| Rally address: watch, ghost, Watch All, best | Works |
| Rally address with no stage or another stage | Works. Opens today's stage |
| **Shared replay link (`?run=7&g=rally`)** | **Fails.** Main menu, "That replay is no longer available" |
| **The link Rally's own Share button makes** | **Fails.** Opens Rally's menu, no replay |
| **"Rally leaderboard", back to the main page** | **Fails in my tests.** The board did not open |

| Way out | Result |
|---|---|
| Home, Realistic tab, garage, phone Back button | Works |

**Why the three fail**
- **Shared link:** the main page accepts only Realistic and Drift in this link (`index.html:29488`).
- **Share button:** Rally writes `g=real` into the link (`rally.html:25537`), and the game is lost on opening.
- **Leaderboard:** the main page gives up if the server has not yet said that Rally is open (`index.html:31744`). It depends on timing, so it may work for some players.

These are live now and have nothing to do with S1. They can be fixed separately.

**Speed:** each way into Rally opens 2 to 5 pages. On the test computer that took 14 to 26 seconds, which is not a phone time.

---

# H. Rally lifecycle design

One file owns Rally, with `enter` and `leave`. Nothing else may start or stop Rally. **Design only. Nothing was built.**

## Entering

| Step | What happens |
|---|---|
| 1. Cover | The main loading screen goes up |
| 2. Free | The old game's road, ground and leftovers go. The car and shaders stay |
| 3. Load | Rally's files load, the first time only. Never at first opening of the game |
| 4. Check | A missing file or not enough memory opens `rally.html` as today |
| 5. Save state | The old values of weather, daytime, style and sound are written down |
| 6. Apply | Stage, weather, sound, ride and style are set for Rally |
| 7. Build | The road is built with Rally's own engine, under its own name |
| 8. Start | Timers and listeners start, each written in one list |
| 9. Show | The cover goes away after the first complete picture |

## Leaving

| Step | What happens |
|---|---|
| 1. Cover | Loading screen up. A run still being sent is finished or saved first |
| 2. Stop | Every timer and listener in the list is stopped. The list must be empty |
| 3. Free | Ground array, tire marks, forest pictures, shade and the road. Page copy and graphics copy |
| 4. Restore | Every saved value is put back and compared |
| 5. Keep | The car, shared shaders, and Rally's small code files |
| 6. Next | The next game builds its road |

## Rules

- **No replaced browser functions.** Rally's requests and saves get their own code.
- **Same saved names,** so no player loses a best time, ghost or setting.
- **If leaving fails at any step,** the page reloads to the menu. That is as safe as today.
- **If the graphics chip resets,** the current game is rebuilt. Rally's known darker picture after a reset must be fixed first.
- **The engine file is not edited.** It is wrapped under its own name, and a fingerprint check proves the text is the same as on the server.

---

# I. Performance and stability risks

Kept apart, as you asked. The driving lag is its own job.

## Integration risks

| Risk | Level | What limits it |
|---|---|---|
| Phones close the game because memory is not freed | **High** | Cleanup first, and the budget as a gate |
| Realistic gets Rally physics, or runs are saved under the wrong game | **Certain if loaded as it is** | Own names, and the reference runs |
| Something of Rally stays on in another game | High | One list for entering and leaving |
| A fault in Rally breaks all four games | **New risk.** Today it cannot | Fall back to `rally.html` |
| Returning to a game gets slower because more is rebuilt | Medium | Measure before choosing what to free |
| The menu opens slower | Low | Load nothing of Rally until it is opened |
| Other chats change the live game during the work | **Happened twice today** | Pause Rally and car changes during S2 and S3 |

## Performance, separate from integration

- **Integration will not fix Rally's driving lag.** It draws the same picture.
- **The freeze just after GO** (wheel effect, 107 to 125 ms on the test computer) was not fixed in S1, and I did not measure it on the new version.
- **Shaders still get made after GO:** usually 2, up to 5 in Rally. In the one test round of the new version, Arcade made 3 in place of 2. The glowing brakes may be the cause. Not confirmed.
- **A reading from your phone is still needed** to know what limits Rally there.

## The honest case against doing this

Players gain a faster way into Rally and one place for everything. The cost is more memory pressure and a shared point of failure. If S2 cannot bring memory back down, the right answer is to keep two pages and make opening Rally faster.

---

# J. Recommended S2 plan

S2 prepares. Rally stays on its own page, and players should see no difference. Each step has its own branch, report and approval.

| Step | Work | Passes when |
|---|---|---|
| **S2.1** | Main page: clear the two leftovers, find the small leak | Drift menu at most 700 MB, all reference runs identical |
| **S2.2** | Rally: one list for timers and listeners, with stop | The list is empty after stop |
| **S2.3** | Rally: free everything on leaving, tested on its own page | Memory falls to within 40 MB of before, ten times |
| **S2.4** | Own names for engine, light and the Rally game | Rally's files load beside the main ones, and Realistic still reports `gt3-r8.1` |
| **S2.5** | Own request and save code, no replaced browser functions | Saved data identical before and after, no run under the wrong game |
| **S2.6** | The 28 connection points in the main page, doing nothing | Main page identical in results, memory and opening time |

- **Order matters.** S2.1 to S2.3 decide whether the project should continue. If S2.3 fails, stop there.
- **Not in S2:** no physics, stage, server, scoring or leaderboard change, and no Rally inside the main page.
- **Before S3:** S2.3 and the budget must pass, and you test on your phone.

## Fixes that can go separately

1. The three Rally link faults.
2. The freeze just after GO.

## Decisions for Jon

1. Approve S2, or only S2.1 to S2.3 first. **I recommend S2.1 to S2.3 first.**
2. Accept the memory budget in section E.
3. Pause other changes to Rally and the cars while S2 runs.
4. Whether to fix the link faults now.

---

# Not verified

- Anything on a real phone or iPhone: memory, speed, heat, or when the browser closes the page.
- One-page memory. Only estimated.
- How much slower a return becomes after freeing more.
- Memory on Medium. Low was two rounds only.
- The main page alone for ten rounds. It ran six before the test computer ran short of memory. It was level from round two.
- Every entry point on the new live version. They were tested on c069b4f.
- Memory with other Rally stages. The switch test used Pine.

# Tools

Branch `claude/rally-s1`, folder `tools/rally-s1`. Test tools and saved runs only, no game files.

- `rounds.mjs`: the ten-round test
- `refs.mjs`, `rally-run.mjs`, `rally-accept.mjs`: reference runs
- `names.mjs`, `collide.py`, `replace.mjs`: name clashes
- `owners.mjs`, `holders.mjs`, `late.mjs`: memory
- `entries.mjs`: ways in and out

**S1 is complete. Stopped here. Waiting for Jon's approval.**
