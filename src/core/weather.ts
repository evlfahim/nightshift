/** Weather engine: wind, rain, fog, lightning, storm fronts. Pure, deterministic. */
import { Rng } from './rng';
import type { WeatherKind, WeatherState } from './types';

export interface WeatherEvent {
  type: 'change' | 'front' | 'lightning';
  kind: WeatherKind;
  intensity: number;
}

const FRONT_INTERVAL = 40; // seconds between storm fronts
const FRONT_DURATION = 6;

export class WeatherSystem {
  private rng: Rng;
  private timeSinceFront = 0;
  private frontActive = 0;

  constructor(seed: number) {
    this.rng = new Rng(seed).fork('weather');
  }

  /** Weather intensity modifier for streaks/scoring (1 = neutral). */
  static modifier(kind: WeatherKind, intensity: number): number {
    switch (kind) {
      case 'clear': return 1;
      case 'wind': return 1 + intensity * 0.1;
      case 'rain': return 1 + intensity * 0.15;
      case 'fog': return 1 - intensity * 0.2;
      case 'lightning': return 1 + intensity * 0.25;
      case 'storm': return 1 + intensity * 0.4;
    }
  }

  /** Advance weather by dt seconds. Mutates and returns the weather state. */
  update(weather: WeatherState, dt: number, night: number): { weather: WeatherState; events: WeatherEvent[] } {
    const events: WeatherEvent[] = [];
    const escalation = Math.min(1, (night - 1) * 0.15); // 0 at night 1, grows

    // Storm fronts
    this.timeSinceFront += dt;
    if (this.frontActive > 0) {
      this.frontActive -= dt;
      if (this.frontActive <= 0) {
        this.frontActive = 0;
      }
    } else if (this.timeSinceFront >= FRONT_INTERVAL) {
      this.timeSinceFront = 0;
      this.frontActive = FRONT_DURATION;
      weather.frontsPassed += 1;
      weather.kind = 'storm';
      weather.intensity = Math.min(1, 0.6 + escalation * 0.4);
      weather.duration = FRONT_DURATION;
      weather.wind = this.rng.range(6, 10) + escalation * 4;
      events.push({ type: 'front', kind: 'storm', intensity: weather.intensity });
      return { weather, events };
    }

    if (this.frontActive > 0) {
      weather.kind = 'storm';
      weather.intensity = Math.max(0.3, weather.intensity - dt * 0.05);
      weather.wind = Math.max(4, weather.wind - dt * 0.4);
      weather.duration = this.frontActive;
      return { weather, events };
    }

    // Lightning flash decay
    if (weather.kind === 'lightning') {
      weather.intensity = Math.max(0, weather.intensity - dt * 2.5);
      if (weather.intensity <= 0) {
        weather.kind = 'clear';
        weather.duration = this.rng.range(4, 9);
        events.push({ type: 'change', kind: 'clear', intensity: 0 });
      }
      return { weather, events };
    }

    // Wind drift
    weather.wind = Math.max(0, weather.wind + this.rng.range(-1, 1) * dt * 2);

    weather.duration -= dt;
    if (weather.duration <= 0) {
      const kinds: WeatherKind[] = ['clear', 'wind', 'rain', 'fog', 'lightning'];
      const weights = [
        Math.max(0.1, 1 - escalation),
        0.5 + escalation * 0.5,
        0.4 + escalation * 0.6,
        0.3 + escalation * 0.4,
        0.3 + escalation * 0.5,
      ];
      const kind = this.rng.weighted(kinds, weights);
      weather.kind = kind;
      weather.intensity = kind === 'clear' ? 0 : this.rng.range(0.3, 0.7 + escalation * 0.3);
      weather.duration = kind === 'lightning' ? this.rng.range(0.4, 1.2) : this.rng.range(5, 12);
      if (kind === 'wind') weather.wind = this.rng.range(3, 6 + escalation * 5);
      if (kind === 'lightning') events.push({ type: 'lightning', kind: 'lightning', intensity: weather.intensity });
      events.push({ type: 'change', kind, intensity: weather.intensity });
    }

    return { weather, events };
  }
}
