#!/bin/bash
# The standard benchmark: tools/platform-bench/run.sh            everything (about half an hour)
#                         SUITES=safe,race tools/platform-bench/run.sh   the short one
# needs BE (a copy of TGKArcade-backend), THREE (three.min.js r128), PW (playwright). Result: OUT/report.md and OUT/result.json; the exit code is 0 for PASS and 1 for FAIL
D="$(cd "$(dirname "$0")" && pwd)"; exec "$D/sealed.sh" node --no-warnings --experimental-strip-types "$D/run.mjs" "$@"
