import { describe, it, expect } from 'vitest';
import { ScoreSystem, BASE_SCORE_RATE, STREAK_SCORE_BONUS, NIGHT_SCORE_MULT } from '../src/core/score';
import type { ScoreState, StreakState, LightState, WeatherState } from '../src/core/types';
import { NIGHT_LENGTH } from '../src/core/types';

function score(overrides: Partial<ScoreState> = {}): ScoreState {
  return { score: 0, survivalTime: 0, night: 1, nightTime: 0, ...overrides };
}
function streak(overrides: Partial<StreakState> = {}): StreakState {
  return { count: 0, best: 0, decayIn: 0, ...overrides };
}
function light(overrides: Partial<LightState> = {}): LightState {
  return { energy: 100, angle: 0, boosting: false, boostTime: 0, ...overrides };
}
function weather(overrides: Partial<WeatherState> = {}): WeatherState {
  return { kind: 'clear', intensity: 0, wind: 0, duration: 5, frontsPassed: 0, ...overrides };
}

describe('ScoreSystem.rate', () => {
  it('base rate at night 1, no streak, clear weather', () => {
    expect(ScoreSystem.rate(score(), streak(), light(), weather())).toBeCloseTo(BASE_SCORE_RATE);
  });

  it('adds streak bonus per count', () => {
    const r = ScoreSystem.rate(score(), streak({ count: 5 }), light(), weather());
    expect(r).toBeCloseTo(BASE_SCORE_RATE + 5 * STREAK_SCORE_BONUS);
  });

  it('scales with night', () => {
    const r = ScoreSystem.rate(score({ night: 3 }), streak(), light(), weather());
    expect(r).toBeCloseTo(BASE_SCORE_RATE * (1 + 2 * NIGHT_SCORE_MULT));
  });

  it('multiplies by beam power while boosting', () => {
    const r = ScoreSystem.rate(score(), streak(), light({ boosting: true }), weather());
    expect(r).toBeCloseTo(BASE_SCORE_RATE * 2.5);
  });

  it('applies weather modifier', () => {
    const r = ScoreSystem.rate(score(), streak(), light(), weather({ kind: 'storm', intensity: 1 }));
    expect(r).toBeCloseTo(BASE_SCORE_RATE * 1.4);
  });
});

describe('ScoreSystem.update', () => {
  it('accumulates score and survival time', () => {
    const s = score();
    ScoreSystem.update(s, streak(), light(), weather(), 1);
    expect(s.score).toBeCloseTo(BASE_SCORE_RATE);
    expect(s.survivalTime).toBeCloseTo(1);
    expect(s.nightTime).toBeCloseTo(1);
  });

  it('advances night when nightTime reaches NIGHT_LENGTH', () => {
    const s = score({ nightTime: NIGHT_LENGTH - 0.5 });
    const { events } = ScoreSystem.update(s, streak(), light(), weather(), 1);
    expect(s.night).toBe(2);
    expect(s.nightTime).toBeCloseTo(0.5);
    expect(events).toHaveLength(1);
    expect(events[0]).toEqual({ type: 'night-advance', night: 2 });
  });

  it('does not advance night before length', () => {
    const s = score({ nightTime: NIGHT_LENGTH - 2 });
    const { events } = ScoreSystem.update(s, streak(), light(), weather(), 1);
    expect(s.night).toBe(1);
    expect(events).toHaveLength(0);
  });
});
