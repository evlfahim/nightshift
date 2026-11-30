/** Streak/combo rules: decay, weather modifiers, boost risk/reward. Pure. */
import type { StreakState, WeatherState, LightState } from './types';

export const STREAK_INTERVAL = 2.0; // seconds per streak tick (normal)
export const BOOST_STREAK_INTERVAL = 1.0; // faster ticks while boosting
export const LOW_ENERGY_THRESHOLD = 20; // below this, streak decays instead of growing

/** Weather modifier on tick interval (>1 = slower streak build). */
export function weatherTickModifier(weather: WeatherState): number {
  switch (weather.kind) {
    case 'clear': return 0.8;
    case 'wind': return 1.0;
    case 'rain': return 1.1;
    case 'fog': return 1.15;
    case 'lightning': return 1.25;
    case 'storm': return 1.5;
  }
}

/** Weather modifier on decay window length (<1 = harsher). */
export function weatherDecayModifier(weather: WeatherState): number {
  switch (weather.kind) {
    case 'clear': return 1.5;
    case 'wind': return 1.2;
    case 'rain': return 1.0;
    case 'fog': return 0.9;
    case 'lightning': return 0.8;
    case 'storm': return 0.6;
  }
}

export interface StreakEvent {
  type: 'streak-up' | 'streak-decay' | 'streak-reset';
  count?: number;
}

export class StreakSystem {
  /** Tick interval for current weather/boost state. */
  interval(weather: WeatherState, light: LightState): number {
    const base = light.boosting ? BOOST_STREAK_INTERVAL : STREAK_INTERVAL;
    return base * weatherTickModifier(weather);
  }

  /** Decay window (seconds) for current weather; boost extends it. */
  decayWindow(weather: WeatherState, boosting: boolean): number {
    const base = 4.0 * weatherDecayModifier(weather);
    return boosting ? base + 1.5 : base;
  }

  /**
   * Advance streak state by dt seconds. Mutates and returns streak.
   * decayIn counts down to the next tick; on expiry the streak grows
   * (or decays at low energy) and the timer re-arms.
   */
  update(streak: StreakState, weather: WeatherState, light: LightState, dt: number): { streak: StreakState; events: StreakEvent[] } {
    const events: StreakEvent[] = [];

    if (light.energy <= 0) {
      if (streak.count > 0) {
        streak.count = 0;
        streak.decayIn = this.interval(weather, light);
        events.push({ type: 'streak-reset', count: 0 });
      }
      return { streak, events };
    }

    streak.decayIn -= dt;

    if (streak.decayIn <= 0) {
      if (light.energy < LOW_ENERGY_THRESHOLD) {
        if (streak.count > 0) {
          streak.count -= 1;
          events.push({ type: 'streak-decay', count: streak.count });
        }
      } else {
        streak.count += 1;
        events.push({ type: 'streak-up', count: streak.count });
      }
      if (streak.count > streak.best) streak.best = streak.count;
      streak.decayIn = this.interval(weather, light);
    }

    return { streak, events };
  }
}
