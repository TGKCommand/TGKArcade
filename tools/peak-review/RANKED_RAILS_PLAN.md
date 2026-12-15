# Solid guardrails in ranked (Touge only, from race day 2026-12-16)

Status: PLAN ONLY. No code changed. Nothing merged or deployed.

## What Jon asked for
Cars collide with the Pikes Peak guardrails in real (ranked) races on Touge days, effective 2026-12-16.
The first Touge day on or after that date in the current rotation is 2026-12-25.

## Why this is a core change
Ranked results are re-driven on the server. A collision that exists only in the browser would
make client and server runs disagree, so the rail must exist in every core that simulates a run.

## Places that must change, byte-identical rail logic
1. index.html: the three in-page Sim cores (TGKCore, TGKCoreV26, TGKCoreV27), next to the WALL1 block.
2. Backend submit-mode/core_arcade.js and core_real.js.
3. Backend submit-run/index.ts (protected Drift core). Its hash PROTECTED_SERVER_SHA256 must change.
4. Backend preview-core/files.ts (staging copies).
5. modes.js physicsFor plus the page TGKMODES copy: new physics ids that apply from the gate date only,
   so older days keep their original ids and hashes.

## Design
- Gate: RAIL1 = { from: '2026-12-16' }, active only when track.look === 'touge'.
- Rail placement is a deterministic function of the track (drop detection from groundAt, hashed style per 70 m chunk),
  so client, server and replays all agree. The visual rails must be drawn from the same function.
- Post-step push like WALL1: cancel inward velocity, small bounce, crash and damage on hard hits.
- Render: the Pikes Peak look turns on for Touge days from the same gate.

## Validation before anything goes live
- tools/env-physics/check_ranked_core.py parity across all cores.
- Replay regression on a DB export (runs.json) to prove days before the gate are unchanged. Needs an export from Jon's side.
- Staging Supabase test of a Touge day run end to end.

## Approvals needed from Jon
- Written approval to change the protected submit-run hash.
- Approval for each merge and deploy.
- A DB export of past runs for the replay check.

## Risk note
Rails that block cars can trap or flip a car on a hairpin and change lap times for a whole day.
Touge-only keeps that to one look. Rule: no leaderboard rows are modified.
