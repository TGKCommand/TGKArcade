# Rally S2: targeted finish

January 1, 2027. Game `d42ea03`, server `677e76b`. No player-facing merge or deployment. S2.4 and S3 not started.

| Task | Result | Commit on `claude/rally-s2-3` |
|---|---|---|
| 1. Leave Rally during a race | **PASS** | `e4acca3` |
| 2. Graphics reset, three failing cases | **PASS** | `5614559` |
| 3. Level 1 memory fix | **PASS** | `b635fc0` |
| 4. Small memory leak | **Not seen again, no change** | - |
| 5. Engine file stamp | **PASS, no change needed** | - |
| 6. Phone test pages | **NOT FINISHED:** ready, not online | `483dac9` on `claude/staff-memory-pages` |

## 1. Leaving Rally
- **Change:** `assets/rally/life.js` and `rally.html`. Leaving now uses the game's own Quit first, whatever the player is doing.
- **Test:** nine exits in one visit, entering again each time: running race (four times), paused, at the lights, just after GO was pressed, just finished, and from the menu. Each took 1 to 3 seconds. No Rally timer, picture loop or list entry was left.
- **Not tested:** leaving from a replay.

## 2. Graphics reset
- **Change:** `rally.html` only. Pull request 526's reload now also runs when the graphics are lost while another app is open, or within 4 seconds of coming back. Graphics quality and cockpit setting stay as they are.
- **Test:** in all three cases the land and the car are right afterwards, without black patches, and a complete race was accepted by the server.
- **What the player notices:** a short "Welcome back" message, then Rally loads again. The run in progress is lost. Before, it could be continued on dark land.
- **Limit:** it reloads by itself at most twice in three minutes, then shows a button. That limit was read in the code, not tested.
- **Not checked:** whether Arcade, Realistic and Drift have the same fault.

## 3. Memory fix
- **Change:** `assets/rally/world.js`, the same lines as on the staff branch.

| Stage, two races each | Highest after a race | Above the start after leaving (limit 40) |
|---|---|---|
| Desert | 919 MB | 33 to 35 MB |
| Pine | 864 MB | 29 MB |

- **Pictures:** first and second race match live on both stages (0.02 to 0.3% of dots, nearly all by a shade or two).

## 4. Small leak
Three visits with short drives left no extra car piece in the list. It was 0.22 MB in the earlier test with whole races. Dropped as low priority.

## 5. Engine file
Each version of `assets/engines/real.js` that went live had its own address. No player can be stuck with an old one.

## 6. Phone test pages
- **Built:** the three pages now include the fixes above. They use their own copies of the changed files in `assets/rally-s2-staff`, so no file of the players' game is touched. They run on top of today's live files, pass their own check, and send nothing.
- **Blocked:** GitHub refused to let Claude open the pull request (error 403, twice).
- **Phone and graphics chip numbers:** none yet.

## Saved drives
Not repeated. No physics, scoring or server file was changed.
