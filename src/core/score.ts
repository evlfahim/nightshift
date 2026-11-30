/** Scoring and night-cycle progression. Pure. */
import type { ScoreState, StreakState, LightState, WeatherState } from './types';
import { NIGHT_LENGTH } from './types';
import { WeatherSystem } from './weather';
import { LightSystem } from './light';

export const BASE_SCORE_RATE = 10; // points per second at night 1, streak 0
export const STREAK_SCORE_BONUS = 2; // extra points per second per streak count
export const NIGHT_SCORE_MULT = 0.25; // +25% per night

export interface ScoreEvent {
  type: 'night-advance';
  night: number;
}

export class ScoreSystem {
  /** Points per second for current state. */
  static rate(score: ScoreState, streak: StreakState, light: LightState, weather: WeatherState): number {
    const nightMult = 1 + (score.night - 1) * NIGHT_SCORE_MULT;
    const streakBonus = streak.count * STREAK_SCORE_BONUS;
    const beam = LightSystem.beamPower(light);
    const weatherMult = WeatherSystem.modifier(weather.kind, weather.intensity);
    return (BASE_SCORE_RATE + streakBonus) * nightMult * beam  * weatherMult;
  }

  /** Advance scoring by dt seconds. Mutates and returns score. */
  static update(score: ScoreState, streak: StreakState, light: LightState, weather: WeatherState, dt: number): { score: ScoreState; events: ScoreEvent[] } {
    const events: ScoreEvent[] = [];
    score.score += ScoreSystem.rate(score, streak, light, weather) * dt;
    score.survivalTime += dt;
    score.nightTime += dt;

    if (score.nightTime >= NIGHT_LENGTH) {
      score.nightTime -= NIGHT_LENGTH;
      score.night += 1;
      events.push({ type: 'night-advance', night: score.night });
    }

    return { score, events };
  }
}
