import { describe, it, expect } from 'vitest';
import { LightSystem, BASE_DRAIN, BOOST_DRAIN, BOOST_DURATION, BOOST_MIN_ENERGY, REGEN_RATE, TURN_SPEED } from '../src/core/light';
import { createInitialState } from '../src/core/types';
import type { WeatherState, GameInput } from '../src/core/types';

const clearWeather: WeatherState = { kind: 'clear', intensity: 0, wind: 0, duration: 5, frontsPassed: 0 };
const stormWeather: WeatherState = { kind: 'storm', intensity: 0.8, wind: 8, duration: 4, frontsPassed: 1 };
const noInput: GameInput = { turn: 0, boost: false };

describe('LightSystem', () => {
  it('drains energy over time', () => {
    const s = createInitialState(1);
    s.light.energy = 50;
    const before = s.light.energy;
    new LightSystem().update(s.light, clearWeather, noInput, 1);
    expect(s.light.energy).not.toBe(before);
  });

  it('drains faster in storms', () => {
    const s = createInitialState(1);
    new LightSystem().update(s.light, stormWeather, noInput, 1);
    expect(s.light.energy).toBeLessThan(100 - BASE_DRAIN);
  });

  it('turns beam with input and wind push', () => {
    const s = createInitialState(1);
    const a0 = s.light.angle;
    new LightSystem().update(s.light, stormWeather, { turn: 1, boost: false }, 1);
    expect(s.light.angle).toBeGreaterThan(a0 + TURN_SPEED - 0.001);
  });

  it('activates boost when held and energy sufficient', () => {
    const s = createInitialState(1);
    const { events } = new LightSystem().update(s.light, clearWeather, { turn: 0, boost: true }, 0.1);
    expect(s.light.boosting).toBe(true);
    expect(events.some(e => e.type === 'boost-start')).toBe(true);
    expect(s.light.boostTime).toBeGreaterThan(0);
  });

  it('does not boost below minimum energy', () => {
    const s = createInitialState(1);
    s.light.energy = BOOST_MIN_ENERGY - 1;
    new LightSystem().update(s.light, clearWeather, { turn: 0, boost: true }, 0.1);
    expect(s.light.boosting).toBe(false);
  });

  it('boost drains extra energy and ends after duration', () => {
    const s = createInitialState(1);
    const sys = new LightSystem();
    sys.update(s.light, clearWeather, { turn: 0, boost: true }, 0.1);
    const e0 = s.light.energy;
    sys.update(s.light, clearWeather, { turn: 0, boost: true }, 0.5);
    expect(s.light.energy).toBeLessThan(e0);
    // release boost and run past duration
    for (let i = 0; i < 40; i++) sys.update(s.light, clearWeather, { turn: 0, boost: false }, 0.2);
    expect(s.light.boosting).toBe(false);
  });

  it('clamps energy at 0 and emits energy-empty', () => {
    const s = createInitialState(1);
    s.light.energy = 0.5;
    const { events } = new LightSystem().update(s.light, stormWeather, noInput, 5);
    expect(s.light.energy).toBe(0);
    expect(events.some(e => e.type === 'energy-empty')).toBe(true);
  });

  it('beamPower doubles while boosting', () => {
    const s = createInitialState(1);
    expect(LightSystem.beamPower(s.light)).toBe(1);
    s.light.boosting = true;
    expect(LightSystem.beamPower(s.light)).toBe(2.5);
  });

  it('weatherDrain increases with storm intensity', () => {
    expect(LightSystem.weatherDrain(stormWeather)).toBeGreaterThan(0);
    expect(LightSystem.weatherDrain(clearWeather)).toBe(0);
  });

  it('regen applies in clear weather when not boosting', () => {
    const s = createInitialState(1);
    s.light.energy = 50;
    new LightSystem().update(s.light, clearWeather, noInput, 1);
    // net: -1.1 + 1.4 = +0.3
    expect(s.light.energy).toBeCloseTo(50 + (REGEN_RATE - BASE_DRAIN), 5);
  });
});
