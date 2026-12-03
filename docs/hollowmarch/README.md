# Hollowmarch: City of Chance

The `/grid` route now opens a touch-first slot autobattler built on the Classic GridWars Battle, PlayerController, chip behaviors, enemy AI, spells, and field rules. `/grid-legacy`, Daily and World remain available. The core engine is unchanged.

Choose one of twelve heroes. They automatically move to a target's row, fire basic attacks, and execute the three abilities rolled by the player. Each hero owns four permanent symbols; there is no folder or Custom selection screen. A roll animates for 72 simulation frames, queues three real engine abilities and recharges for 180 frames. Two matching symbols boost the roll by 35%; three double it. Spins have no currency cost, purchases, or rewards with monetary value.

Three districts each contain three encounters and a boss, adapted from Classic's boot, coolant and rival areas. Enemy health is tuned for repeated rolls. Each district has its own three villain designs, with distinct enemy behaviors retained underneath. Reaching Metro/Skyline changes the selected hero to Streetwise/Awakened art and raises maximum health. Progress is saved locally under `hollowmarch-slots-v1`.

## Development

Run `npm ci`, `npm test`, and `npm run build`. `npm run serve` provides the source version at `/hollowmarch/`; production `npm start` serves it at `/grid`. A static host can use `dist/hollowmarch.html` as index.html alongside `dist/assets/hollowmarch/`.

## Validation

306 Node tests pass, including slot timing, overlap/pause guards, valid hero loadouts, real chip damage multipliers, deterministic replay, and autonomous completion (victory or defeat) for all 144 hero/encounter combinations. Build succeeds. A mocked DOM/canvas smoke run exercised initialization, combat, roll, result, hero picker, and map handlers. Managed browser preview was unavailable; this is not visual or iPhone validation. Later encounters can defeat some heroes and need human balance testing.

## Art provenance

The WebP assets were generated for the user's earlier Hollowmarch project in this conversation, then copied from its versioned `dist/tactics/` exports. They are original fantasy/modern-world characters, villains, and district backgrounds. The user's references guided proportions and rendering style; no reference-game sprites were copied. Existing prompts and manifests are included under `asset-prompts/`. Core GridWars effects remain procedural/pixel effects; hero bodies use high-resolution animated strips.
