/** Light/beam survival rules: energy, beam angle, storm drain, boost cost. Pure. */
import type { LightState, WeatherState, GameInput } from './types';
import { MAX_ENERGY } from './types';

export const BASE_DRAIN = 1.1; // energy per second
export const BOOST_DRAIN = 6.0; // extra energy per second while boosting
export const BOOST_DURATION = 2.5; // seconds of boost per activation
export const BOOST_MIN_ENERGY = 8; // minimum energy to start a boost
export const REGEN_RATE = 1.4; // energy per second when not boosting in calm weather
export const TURN_SPEED = 2.6; // radians per second
export const WIND_PUSH = 0.06; // radians per second per wind unit

export interface LightEvent {
  type: 'boost-start' | 'boost-end' | 'energy-empty';
}

export class LightSystem {
  /** Extra drain per second from weather (storms hurt most). */
  static weatherDrain(weather: WeatherState): number {
    switch (weather.kind) {
      case 'storm': return 2.6 * weather.intensity;
      case 'lightning': return 0.9 * weather.intensity;
      case 'rain': return 0.55 * weather.intensity;
      case 'fog': return 0.35 * weather.intensity;
      case 'wind': return 0.3 * weather.intensity;
      case 'clear': return 0;
    }
  }

  /** Beam power multiplier (1 = normal, higher while boosting). */
  static beamPower(light: LightState): number {
    return light.boosting ? 2.5 : 1;
  }

  /** Advance light state by dt seconds. Mutates and returns light. */
  update(light: LightState, weather: WeatherState, input: GameInput, dt: number): { light: LightState; events: LightEvent[] } {
    const events: LightEvent[] = [];

    // Beam turning + wind push
    light.angle += input.turn * TURN_SPEED * dt;
    light.angle += weather.wind * WIND_PUSH * dt;

    // Boost activation
    if (input.boost && !light.boosting && light.energy >= BOOST_MIN_ENERGY) {
      light.boosting = true;
      light.boostTime = BOOST_DURATION;
      events.push({ type: 'boost-start' });
    }
    if (light.boosting) {
      light.boostTime -= dt;
      if (!input.boost || light.boostTime <= 0) {
        light.boosting = false;
        light.boostTime = 0;
        events.push({ type: 'boost-end' });
      }
    }

    // Energy drain
    let drain = BASE_DRAIN + LightSystem.weatherDrain(weather);
    if (light.boosting) drain += BOOST_DRAIN;
    light.energy -= drain * dt;

    // Regen in calm weather when not boosting
    if (!light.boosting && (weather.kind === 'clear' || weather.kind === 'wind')) {
      light.energy += REGEN_RATE * dt;
    }

    const wasEmpty = light.energy <= 0;
    light.energy = Math.max(0, Math.min(MAX_ENERGY, light.energy));
    if (light.energy <= 0 && light.boosting) {
      light.boosting = false;
      light.boostTime = 0;
      events.push({ type: 'boost-end' });
    }
    if (wasEmpty && light.energy <= 0) {
      events.push({ type: 'energy-empty' });
    }

    return { light, events };
  }
}
