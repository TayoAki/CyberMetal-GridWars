# Hollowmarch: City of Chance

The `/grid` route now opens a touch-first slot autobattler built on the Classic GridWars Battle, PlayerController, chip behaviors, enemy AI, spells, and field rules. `/grid-legacy`, Daily and World remain available. The core engine is unchanged.

Choose one of twelve heroes. They automatically navigate across legal panels, use role-specific basic attacks, and execute the three abilities rolled by the player. Each hero owns four permanent symbols; there is no folder or Custom selection screen. A roll animates for 72 simulation frames, queues three real engine abilities and recharges for 180 frames. Two matching symbols boost the roll by 35%; three double it. Spins have no currency cost, purchases, or rewards with monetary value.

Three districts each contain three encounters and a boss, adapted from Classic's boot, coolant and rival areas. Enemy health is tuned for repeated rolls. Each district has its own three villain designs, with distinct enemy behaviors retained underneath. Reaching Metro/Skyline changes the selected hero to Streetwise/Awakened art and raises maximum health. Progress is saved locally under `hollowmarch-slots-v1`.

## Development

Run `npm ci`, `npm test`, and `npm run build`. `npm run serve` provides the source version at `/hollowmarch/`; production `npm start` serves it at `/grid`. A static host can use `dist/hollowmarch.html` as index.html alongside `dist/assets/hollowmarch/`.

## Validation

311 Node tests pass, including slot timing, overlap/pause guards, valid hero loadouts, real chip damage multipliers, deterministic replay, and autonomous completion (victory or defeat) for all 144 hero/encounter combinations. Build succeeds. A mocked DOM/canvas smoke run exercised initialization, combat, roll, result, hero picker, and map handlers. Managed browser preview was unavailable; this is not visual or iPhone validation. Later encounters can defeat some heroes and need human balance testing.

## Art provenance

The WebP assets were generated for the user's earlier Hollowmarch project in this conversation, then copied from its versioned `dist/tactics/` exports. They are original fantasy/modern-world characters, villains, and district backgrounds. The user's references guided proportions and rendering style; no reference-game sprites were copied. Existing prompts and manifests are included under `asset-prompts/`. Hero bodies use high-resolution animated strips. Hero weapons, signatures, enemy spells, impacts, damage labels, and reel icons use matching outlined vector graphics; the combat view no longer draws Classic pixel effects or the visible grid overlay.


## Role actions and terrain

Melee heroes use BFS navigation to close to adjacent panels across the center line; ranged heroes preserve attack distance and step out of firing lanes between attacks. Occupancy, bounds and holes are still enforced. The shared engine is unchanged; this behavior is confined to SlotBattle. No hero triggers the old buster input.

Signature moves: Torren's Earthbreaker stuns a cluster; Vey fires a timed three-arrow volley; Sable detonates an area rune; Brann shield-bashes and gains a barrier; Nyx executes enemies below 35% health; Ember burns an area in three pulses; Volt chains lightning through three enemies; Iris freezes a group; Rook deploys an independent sentry; Mira spins and knocks enemies away; Thorn roots a cluster; Lumen heals and protects while striking nearby enemies.

The internal 6×3 field is invisible. District-specific procedural terrain overlays add vegetation, rubble, puddles, rails, rooftop equipment, ambient particles and recognizable irregular hazard patches over the original illustrated maps. Decorative edge props do not create invisible blockers.

Added regression checks prove every hero visits multiple actual panels without any buster effects, melee heroes cross into enemy territory, movement respects obstacles, and signature protection, execution, crowd control, sentry and healing effects differ mechanically. Real browser/iPhone visual QA remains unverified because the managed preview relay is unavailable.
