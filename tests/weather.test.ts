import { describe, it, expect } from 'vitest';
import { WeatherSystem } from '../src/core/weather';
import { createInitialState } from '../src/core/types';

describe('weather engine', () => {
  it('is deterministic for the same seed', () => {
    const run = () => {
      const w = new WeatherSystem(42);
      const s = createInitialState(42);
      for (let i = 0; i < 200; i++) w.update(s.weather, 0.5, 1);
      return s.weather;
    };
    expect(run()).toEqual(run());
  });

  it('changes weather over time', () => {
    const w = new WeatherSystem(7);
    const s = createInitialState(7);
    const seen = new Set<string>();
    for (let i = 0; i < 400; i++) {
      w.update(s.weather, 0.5, 1);
      seen.add(s.weather.kind);
    }
    expect(seen.size).toBeGreaterThan(1);
  });

  it('triggers storm fronts and increments frontsPassed', () => {
    const w = new WeatherSystem(3);
    const s = createInitialState(3);
    let fronts = 0;
    for (let i = 0; i < 200; i++) {
      const { events } = w.update(s.weather, 0.5, 1);
      for (const e of events) if (e.type === 'front') fronts++;
    }
    expect(fronts).toBeGreaterThan(0);
    expect(s.weather.frontsPassed).toBe(fronts);
  });

  it('storm fronts force storm kind', () => {
    const w = new WeatherSystem(11);
    const s = createInitialState(11);
    let sawStorm = false;
    for (let i = 0; i < 200 && !sawStorm; i++) {
      w.update(s.weather, 0.5, 1);
      if (s.weather.kind === 'storm') sawStorm = true;
    }
    expect(sawStorm).toBe(true);
  });

  it('lightning decays back to clear', () => {
    const w = new WeatherSystem(5);
    const s = createInitialState(5);
    s.weather.kind = 'lightning';
    s.weather.intensity = 0.8;
    for (let i = 0; i < 20; i++) w.update(s.weather, 0.5, 1);
    expect(s.weather.kind).not.toBe('lightning');
  });

  it('intensity stays within 0..1 and wind non-negative', () => {
    const w = new WeatherSystem(9);
    const s = createInitialState(9);
    for (let i = 0; i < 500; i++) {
      w.update(s.weather, 0.5, 2);
      expect(s.weather.intensity).toBeGreaterThanOrEqual(0);
      expect(s.weather.intensity).toBeLessThanOrEqual(1);
      expect(s.weather.wind).toBeGreaterThanOrEqual(0);
    }
  });

  it('modifier is neutral for clear and >1 for storm', () => {
    expect(WeatherSystem.modifier('clear', 0)).toBe(1);
    expect(WeatherSystem.modifier('storm', 1)).toBeGreaterThan(1);
    expect(WeatherSystem.modifier('fog', 1)).toBeLessThan(1);
  });
});
