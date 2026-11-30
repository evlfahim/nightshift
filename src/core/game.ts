/** Headless game loop: advances state from input/events. Pure, no DOM. */
import type { GameState, GameInput, Settings } from './types';
import { createInitialState } from './types';
import { WeatherSystem, type WeatherEvent } from './weather';
import { LightSystem, type LightEvent } from './light';
import { StreakSystem, type StreakEvent } from './streaks';
import { ScoreSystem, type ScoreEvent } from './score';

export type GameEvent =
  | ({ source: 'weather' } & WeatherEvent)
  | ({ source: 'light' } & LightEvent)
  | ({ source: 'streak' } & StreakEvent)
  | ({ source: 'score' } & ScoreEvent)
  | { source: 'game'; type: 'game-over' | 'paused' | 'resumed' | 'reset' };

export class Game {
  state: GameState;
  private weather: WeatherSystem;
  private light: LightSystem;
  private streak: StreakSystem;

  constructor(seed: number, state?: GameState) {
    this.state = state ?? createInitialState(seed);
    this.weather = new WeatherSystem(this.state.seed);
    this.light = new LightSystem();
    this.streak = new StreakSystem();
  }

  /** Advance the game by dt seconds. Returns events emitted this tick. */
  update(input: GameInput, dt: number): GameEvent[] {
    if (this.state.paused || this.state.gameOver || !this.state.running || dt <= 0) return [];
    const events: GameEvent[] = [];
    const s = this.state;

    const w = this.weather.update(s.weather, dt, s.score.night);
    s.weather = w.weather;
    for (const e of w.events) events.push({ source: 'weather', ...e });

    const l = this.light.update(s.light, s.weather, input, dt);
    s.light = l.light;
    for (const e of l.events) events.push({ source: 'light', ...e });

    const st = this.streak.update(s.streak, s.weather, s.light, dt);
    s.streak = st.streak;
    for (const e of st.events) events.push({ source: 'streak', ...e });

    const sc = ScoreSystem.update(s.score, s.streak, s.light, s.weather, dt);
    s.score = sc.score;
    for (const e of sc.events) events.push({ source: 'score', ...e });

    s.time += dt;

    if (s.light.energy <= 0 && !s.gameOver) {
      s.gameOver = true;
      s.running = false;
      events.push({ source: 'game', type: 'game-over' });
    }

    return events;
  }

  pause(): GameEvent[] {
    if (this.state.paused || this.state.gameOver) return [];
    this.state.paused = true;
    return [{ source: 'game', type: 'paused' }];
  }

  resume(): GameEvent[] {
    if (!this.state.paused) return [];
    this.state.paused = false;
    return [{ source: 'game', type: 'resumed' }];
  }

  togglePause(): GameEvent[] {
    return this.state.paused ? this.resume() : this.pause();
  }

  setSettings(partial: Partial<Settings>): void {
    this.state.settings = { ...this.state.settings, ...partial };
  }

  /** Reset to a fresh run (same seed unless provided). */
  reset(seed?: number): GameEvent[] {
    const newSeed = seed ?? this.state.seed;
    this.state = createInitialState(newSeed);
    this.weather = new WeatherSystem(newSeed);
    this.light = new LightSystem();
    this.streak = new StreakSystem();
    return [{ source: 'game', type: 'reset' }];
  }
}
