# NightShift

> A browser lighthouse survival game where the player keeps the beam alive through shifting weather, storms, and streak pressure instead of chasing a single score.

Task: NightShift: browser lighthouse survival game where you manage light, storms and streaks; better than generic arcade by adding weather pressure. #game #web _(idea from Jarvis)_

## Why it is better than what exists
- generic arcade games with static difficulty
- simple lighthouse/light demos with no survival loop
- web games with game logic tangled into the UI
- single-session scores with no weather or streak strategy

## Features
- Core light-energy meter, beam angle, and storm survival loop
- Dynamic weather system: wind, rain, fog, lightning, and storm fronts
- Streak/combo system with decay, weather modifiers, and risk/reward beam boosts
- Deterministic seeded RNG for reproducible runs and tests
- Waves/night cycle with escalating weather and beacon demands
- Score, best-streak, and survival-time tracking with local save
- Accessible controls, pause, mute, reduced-motion mode, and keyboard support
- Pure TypeScript core separated from rendering for plugin reuse
- Canvas/DOM UI with responsive layout and no paid services
- Unit tests for weather, streaks, scoring, and save/load

## Stack
TypeScript + Vite + Vitest + plain Canvas/DOM; no paid services; core logic in src/core, UI in src/ui, tests in tests

## Becoming a plugin
Keep src/core pure and dependency-free; expose it as an npm-style package or Web Component wrapper (e.g. NightShiftCore + <nightshift-game>) so it can be embedded in other sites or wrapped as a browser plugin without changing game rules

## Steps
- [x] 1. Initialize Vite TypeScript project and add Vitest: npm create vite@latest nightshift -- --template vanilla-ts && cd nightshift && npm install && npm install -D vitest && npm test -- --run
- [x] 2. Add src/core/types.ts and src/core/rng.ts with seeded RNG and core state types; add tests/rng.test.ts and run npm test -- --run
- [x] 3. Implement weather engine in src/core/weather.ts (wind, rain, fog, lightning, storm fronts); add tests/weather.test.ts and run npm test -- --run
- [x] 4. Implement light/beam survival rules in src/core/light.ts (energy, beam angle, storm drain, boost cost); add tests/light.test.ts and run npm test -- --run
- [x] 5. Implement streak/combo rules in src/core/streaks.ts with decay and weather modifiers; add tests/streaks.test.ts and run npm test -- --run
- [x] 6. Implement scoring and night-cycle progression in src/core/score.ts; add tests/score.test.ts and run npm test -- --run
- [x] 7. Add save/load and settings in src/core/persistence.ts using localStorage behind an injected storage interface; add tests/persistence.test.ts and run npm test -- --run
- [x] 8. Build a headless game loop in src/core/game.ts that advances state from input/events; add tests/game.test.ts and run npm test -- --run
- [x] 9. Create responsive Canvas UI in src/ui/render.ts and input handling in src/ui/input.ts; add a smoke test for render/input wiring and run npm test -- --run
- [x] 10. Add pause, mute, reduced-motion, keyboard controls, and accessibility labels in src/ui/app.ts; run npm run build
- [x] 11. Add plugin wrapper: export core from src/core/index.ts and add src/plugin/nightshift-web-component.ts; run npm run build and a wrapper smoke test
- [x] 12. Write README.md with how to run locally, how to test, how to play, and how to turn NightShift into a plugin/embed; verify commands from README and run npm test -- --run
- [x] 13. Make the canvas focusable (tabindex/role) and/or attach key handlers to window so arrow/space/P/M/R work without clicking first
- [x] 14. Remove unused Vite scaffold files (src/counter.ts, src/assets/*, trivial smoke test) and wire or delete them
- [x] 15. Fix README plugin examples to use built/dist imports and document the dev-vs-build script path
- [ ] 16. Stop overwriting the canvas aria-label every frame; keep static label and rely on aria-live status announcements
