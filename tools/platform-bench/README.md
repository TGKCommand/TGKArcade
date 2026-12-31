# The standard benchmark

Run it after every major update, before anything is merged. It changes nothing and cannot reach the live game.

    export BE=<copy of TGKArcade-backend> THREE=<three.min.js r128> PW=<playwright index.mjs>
    tools/platform-bench/run.sh                                  everything, about 50 minutes
    SUITES=safe,race,switch tools/platform-bench/run.sh          the short one, about 12 minutes
    PAGES=<other copy of the game> OUT=<folder> tools/platform-bench/run.sh

`OUT/report.md` is the answer: PASS or FAIL, why, the numbers next to the last approved release, and the distance to the goals. The exit code is 0 for PASS and 1 for FAIL.

| Suite | What |
|---|---|
| safe | proof that the live server cannot be reached and would refuse the benchmark's runs |
| race | each game: full race, race again, five restarts, menu, start again. The real server code judges every run |
| quality | the same race on Medium and Low; the race time must be the same as on High |
| switch | nine changes between Arcade, Realistic and Drift in one visit, a full race after it, to Rally and back |
| fail | missing files, server refusing, answering with errors, slow, posting that fails, page closed before posting |
| long | eight full races in one visit |
| rate | the same race at 60 and 120 pictures a second, and at 4 |
| cars | ten cars, four Rally roads, more Arcade and Realistic roads |
| look | pictures at a fixed moment, compared dot by dot with the approved ones |

- **Same race every time.** A test driver presses real keys. Every picture is exactly 1/30 s of race, however slow this machine is, and the day and roads are fixed (`budgets.json`). When a release has a rule that starts on a later day, set `DAY` to that day.
- **What fails:** any failed check, or a count (triangles, draw calls, shaders, models, memory, download) that is worse than the last approved release by more than its margin. Times only warn, because they depend on the machine.
- **Drawing is counted, not done,** except in `look`. Real speed needs a real device: open the game with `?perf=1`, race once, save the text and run `node device.mjs reading.txt`.
- **New baseline:** `node report.mjs OUT --baseline`, only after Jon has approved the release it measures.
- **Known problems** are listed in `budgets.json`. They are shown in every report and do not fail it. Take one out of the list when it is fixed.
- `BREAK=heavy|physics|error` puts a fault in the page on purpose. The report must say FAIL.
