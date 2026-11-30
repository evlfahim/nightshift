# NightShift

A browser lighthouse survival game. Keep the beam alive through shifting weather, storms, and streak pressure — not a single score.

## How to run locally

```bash
npm install
npm run dev
```

Then open the printed local URL (default `http://localhost:5173`).

Production build:

```bash
npm run build
npm run preview
```

## How to test

```bash
npm test
```

Runs the full Vitest suite (core logic, weather, streaks, scoring, persistence, game loop, UI smoke, plugin wrapper).

## How to play

- **Turn the beam** with `←` / `→` or `A` / `D` (or pointer drag / tap zones on the canvas).
- **Boost** with `Space` / `Shift` / `W` / `↑` (or the boost zone) — costs light energy but builds streaks.
- **Pause** with `P` or the pause button; **mute** with `M`; **reset** with the reset button.
- Survive the night: weather (wind, rain, fog, lightning, storm fronts) drains energy and modifies streaks. Keep the beam alive as long as you can and chase your best streak.
- Best score, best streak, and best survival time are saved locally (localStorage).

Accessibility: keyboard-first controls, pause/mute, reduced-motion mode, high-contrast mode, aria-live status announcements, and labeled canvas/buttons.

## Project layout

- `src/core/` — pure, dependency-free game logic (types, seeded RNG, weather, light, streaks, score, persistence, game loop). No DOM.
- `src/ui/` — Canvas renderer, input handling, and app wiring (`mountNightShift`).
- `src/plugin/` — `<nightshift-game>` Web Component wrapper.
- `tests/` — Vitest suites for all of the above.

## How to turn NightShift into a plugin / embed

The core is a pure TypeScript package — no DOM, no dependencies:

```ts
import { Game } from 'nightshift'; // exports map: ./src/core/index.ts

const game = new Game(42);
game.update({ turn: 1, boost: false }, 1 / 60);
```

Embed the full game as a Web Component:

```html
<script type="module" src="/src/plugin/nightshift-web-component.ts"></script>
<nightshift-game seed="42" muted reduced-motion></nightshift-game>
```

Attributes: `seed`, `muted`, `reduced-motion`, `high-contrast`. The element exposes `game`, `reset()`, and `destroy()`.

Or mount the UI directly:

```ts
import { mountNightShift } from './src/ui/app';
const handle = mountNightShift(document.getElementById('app')!, { seed: 42 });
// handle.destroy() to tear down
```

## Tech

TypeScript + Vite + Vitest + plain Canvas/DOM. No paid services.
