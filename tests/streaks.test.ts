import { describe, it, expect } from 'vitest';
import { StreakSystem, weatherTickModifier, weatherDecayModifier, STREAK_INTERVAL, BOOST_STREAK_INTERVAL, LOW_ENERGY_THRESHOLD } from '../src/core/streaks';
import { createInitialState } from '../src/core/types';
import type { WeatherState, LightState } from '../src/core/types';

const clear: WeatherState = { kind: 'clear', intensity: 0, wind: 0, duration: 5, frontsPassed: 0 };
const storm: WeatherState = { kind: 'storm', intensity: 0.8, wind: 8, duration: 4, frontsPassed: 1 };

function light(overrides: Partial<LightState> = {}): LightState {
  return { energy: 80, angle: 0, boosting: false, boostTime: 0, ...overrides };
}

describe('StreakSystem', () => {
  it('grows streak after interval', () => {
    const s = createInitialState(1);
    s.streak.decayIn = STREAK_INTERVAL * weatherTickModifier(clear);
    const { events } = new StreakSystem().update(s.streak, clear, light(), STREAK_INTERVAL * weatherTickModifier(clear) + 0.01);
    expect(s.streak.count).toBe(1);
    expect(events.some(e => e.type === 'streak-up')).toBe(true);
  });

  it('boosts tick faster', () => {
    const sys = new StreakSystem();
    const normal = sys.interval(clear, light({ boosting: false }));
    const boosted = sys.interval(clear, light({ boosting: true }));
    expect(boosted).toBeLessThan(normal);
    expect(boosted).toBeCloseTo(BOOST_STREAK_INTERVAL * weatherTickModifier(clear));
  });

  it('storm weather slows streak build', () => {
    const sys = new StreakSystem();
    expect(sys.interval(storm, light())).toBeGreaterThan(sys.interval(clear, light()));
  });

  it('decays streak at low energy', () => {
    const s = createInitialState(1);
    s.streak.count = 5;
    s.streak.decayIn = 0.01;
    const { events } = new StreakSystem().update(s.streak, clear, light({ energy: LOW_ENERGY_THRESHOLD - 1 }), 0.02);
    expect(s.streak.count).toBe(4);
    expect(events.some(e => e.type === 'streak-decay')).toBe(true);
  });

  it('resets streak when energy hits zero', () => {
    const s = createInitialState(1);
    s.streak.count = 7;
    const { events } = new StreakSystem().update(s.streak, clear, light({ energy: 0 }), 0.1);
    expect(s.streak.count).toBe(0);
    expect(events.some(e => e.type === 'streak-reset')).toBe(true);
  });

  it('tracks best streak', () => {
    const s = createInitialState(1);
    s.streak.decayIn = 0.01;
    const sys = new StreakSystem();
    sys.update(s.streak, clear, light(), 0.02);
    sys.update(s.streak, clear, light(), 0.02);
    expect(s.streak.best).toBeGreaterThanOrEqual(s.streak.count);
  });

  it('decay window is harsher in storms', () => {
    const sys = new StreakSystem();
    expect(sys.decayWindow(storm, false)).toBeLessThan(sys.decayWindow(clear, false));
  });

  it('boost extends decay window', () => {
    const sys = new StreakSystem();
    expect(sys.decayWindow(clear, true)).toBeGreaterThan(sys.decayWindow(clear, false));
  });

  it('weather modifiers are ordered', () => {
    expect(weatherTickModifier(clear)).toBeLessThan(weatherTickModifier(storm));
    expect(weatherDecayModifier(clear)).toBeGreaterThan(weatherDecayModifier(storm));
  });
});
