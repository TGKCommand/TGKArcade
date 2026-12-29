# World look (looks only)
One light for every game: skies rendered from real light scattering and solid clouds (`sky.c`, `skies.py` -> `assets/sky/*.webp`, `skies.json` = the haze colors that go with each), shadows of trees and clouds on the land, and a film-like finish (`look.js`).
Used by `tools/modes-world` (Realistic, Drift) and `tools/rally-world` (Rally). It reads the course and writes nothing to it: car, course and physics are untouched. Days with their own weather, dusk and night keep the game's old sky.
