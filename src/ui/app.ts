/** NightShift app wiring: canvas, game loop, input, settings, accessibility. */
import { Game } from '../core/game';
import { Persistence, SAVE_KEY, type StorageLike } from '../core/persistence';
import type { Settings } from '../core/types';
import { Renderer } from './render';
import { InputHandler, type InputAction } from './input';

export interface AppHandle {
  destroy(): void;
  game: Game;
}

export interface AppOptions {
  seed?: number;
  storage?: StorageLike | null;
  /** injectable rAF for tests */
  requestFrame?: (cb: (t: number) => void) => number;
  cancelFrame?: (id: number) => void;
}

function defaultStorage(): StorageLike | null {
  try {
    if (typeof localStorage !== 'undefined') return localStorage;
  } catch { /* ignore */ }
  return null;
}

export function mountNightShift(root: HTMLElement, options: AppOptions = {}): AppHandle {
  const storage = options.storage === undefined ? defaultStorage() : options.storage;
  const persistence = storage ? new Persistence(storage, SAVE_KEY) : null;
  const saved = persistence ? persistence.load() : null;

  const seed = options.seed ?? Math.floor(Math.random() * 1_000_000);
  const game = new Game(seed);
  if (saved) {
    game.setSettings(saved.settings);
  } else if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    game.setSettings({ reducedMotion: true });
  }

  // --- DOM ---
  root.innerHTML = '';
  root.classList.add('nightshift-app');

  const header = document.createElement('header');
  header.className = 'ns-header';
  const title = document.createElement('h1');
  title.textContent = 'NightShift';
  title.className = 'ns-title';
  const status = document.createElement('p');
  status.className = 'ns-status';
  status.setAttribute('aria-live', 'polite');
  status.textContent = 'Keep the beam alive.';
  header.append(title, status);

  const canvas = document.createElement('canvas');
  canvas.className = 'ns-canvas';
  canvas.setAttribute('role', 'application');
  canvas.setAttribute('tabindex', '0');
  canvas.setAttribute('aria-label', 'NightShift lighthouse scene. Use arrow keys or A/D to turn the beam, hold Space to boost.');

  const controls = document.createElement('div');
  controls.className = 'ns-controls';
  controls.setAttribute('role', 'group');
  controls.setAttribute('aria-label', 'Game controls');

  const btnPause = makeButton('Pause', 'Pause the game (P)');
  const btnMute = makeButton('Sound: on', 'Toggle mute (M)');
  const btnMotion = makeButton('Motion: on', 'Toggle reduced motion');
  const btnContrast = makeButton('Contrast: off', 'Toggle high contrast');
  const btnReset = makeButton('Restart', 'Restart the run (R)');
  controls.append(btnPause, btnMute, btnMotion, btnContrast, btnReset);

  const hint = document.createElement('p');
  hint.className = 'ns-hint';
  hint.textContent = '←/→ or A/D turn · hold Space boost · P pause · M mute · R restart';

  const bests = document.createElement('p');
  bests.className = 'ns-bests';
  bests.setAttribute('aria-label', 'Best scores');

  root.append(header, canvas, controls, hint, bests);

  const ctx = canvas.getContext('2d');
  const renderer = new Renderer();

  // --- Input ---
  const input = new InputHandler(canvas, typeof window !== 'undefined' ? window : canvas);
  input.setActionHandler((action: InputAction) => {
    if (action === 'pause') togglePause();
    else if (action === 'mute') toggleMute();
    else if (action === 'reset') resetRun();
  });
  input.attach();

  // --- Settings helpers ---
  function persistSettings(): void {
    if (!persistence) return;
    persistence.updateSettings({ ...game.state.settings });
  }

  function applySettingsToDom(): void {
    const s = game.state.settings;
    btnMute.textContent = s.muted ? 'Sound: off' : 'Sound: on';
    btnMotion.textContent = s.reducedMotion ? 'Motion: reduced' : 'Motion: on';
    btnContrast.textContent = s.highContrast ? 'Contrast: on' : 'Contrast: off';
    btnPause.textContent = game.state.paused ? 'Resume' : 'Pause';
    btnPause.setAttribute('aria-pressed', String(game.state.paused));
    canvas.classList.toggle('ns-contrast', s.highContrast);
    document.documentElement.classList.toggle('ns-reduced-motion', s.reducedMotion);
  }

  function setSetting(partial: Partial<Settings>): void {
    game.setSettings(partial);
    persistSettings();
    applySettingsToDom();
  }

  function togglePause(): void {
    if (game.state.gameOver) return;
    game.togglePause();
    applySettingsToDom();
    announce(game.state.paused ? 'Paused' : 'Resumed');
  }

  function toggleMute(): void {
    setSetting({ muted: !game.state.settings.muted });
    announce(game.state.settings.muted ? 'Sound muted' : 'Sound on');
  }

  function toggleMotion(): void {
    setSetting({ reducedMotion: !game.state.settings.reducedMotion });
    announce(game.state.settings.reducedMotion ? 'Reduced motion on' : 'Reduced motion off');
  }

  function toggleContrast(): void {
    setSetting({ highContrast: !game.state.settings.highContrast });
    announce(game.state.settings.highContrast ? 'High contrast on' : 'High contrast off');
  }

  function resetRun(): void {
    if (game.state.score.score > 0 || game.state.time > 0) {
      persistence?.recordRun(game.state);
    }
    game.reset();
    applySettingsToDom();
    announce('New run started');
    refreshBests();
  }

  function announce(msg: string): void {
    status.textContent = msg;
  }

  function refreshBests(): void {
    const data = persistence ? persistence.load() : null;
    if (!data) { bests.textContent = ''; return; }
    bests.textContent = `Best score ${data.bestScore} · Best streak ${data.bestStreak} · Best survival ${Math.floor(data.bestSurvivalTime)}s`;
  }

  btnPause.addEventListener('click', togglePause);
  btnMute.addEventListener('click', toggleMute);
  btnMotion.addEventListener('click', toggleMotion);
  btnContrast.addEventListener('click', toggleContrast);
  btnReset.addEventListener('click', resetRun);

  // --- Loop ---
  const raf = options.requestFrame ?? ((cb: (t: number) => void) => requestAnimationFrame(cb));
  const cancel = options.cancelFrame ?? ((id: number) => cancelAnimationFrame(id));
  let rafId = 0;
  let last = 0;
  let destroyed = false;
  let lastGameOver = false;
  let lastNight = game.state.score.night;

  function frame(t: number): void {
    if (destroyed) return;
    const dt = last ? Math.min(0.1, (t - last) / 1000) : 0;
    last = t;
    if (dt > 0) {
      const events = game.update(input.getInput(), dt);
      for (const e of events) {
        if (e.source === 'game' && e.type === 'game-over') {
          persistence?.recordRun(game.state);
          announce('Light lost. Press R to restart.');
          refreshBests();
        }
        if (e.source === 'score' && e.type === 'night-advance') {
          announce(`Night ${game.state.score.night} begins`);
        }
      }
      if (game.state.score.night !== lastNight) lastNight = game.state.score.night;
      if (game.state.gameOver && !lastGameOver) lastGameOver = true;
      if (!game.state.gameOver) lastGameOver = false;
    }
    draw();
    rafId = raf(frame);
  }

  function draw(): void {
    if (!ctx) return;
    const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    const size = Renderer.fitCanvas(canvas, dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    renderer.draw(ctx as never, game.state, size, last / 1000);
    canvas.setAttribute('aria-label',
      `NightShift scene. Score ${Math.floor(game.state.score.score)}, energy ${Math.round(game.state.light.energy)}%, weather ${game.state.weather.kind}, streak ${game.state.streak.count}.`);
  }

  function onResize(): void { draw(); }
  if (typeof window !== 'undefined') window.addEventListener('resize', onResize);

  applySettingsToDom();
  refreshBests();
  rafId = raf(frame);

  return {
    game,
    destroy(): void {
      destroyed = true;
      cancel(rafId);
      input.detach();
      if (typeof window !== 'undefined') window.removeEventListener('resize', onResize);
      root.innerHTML = '';
    },
  };
}

function makeButton(label: string, ariaLabel: string): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'ns-btn';
  b.textContent = label;
  b.setAttribute('aria-label', ariaLabel);
  return b;
}
