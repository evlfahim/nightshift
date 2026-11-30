/** Core state types for NightShift. Pure data, no DOM. */

export type WeatherKind = 'clear' | 'wind' | 'rain' | 'fog' | 'lightning' | 'storm';

export interface WeatherState {
  kind: WeatherKind;
  /** 0..1 intensity of current weather */
  intensity: number;
  /** wind speed in arbitrary units */
  wind: number;
  /** seconds until weather changes */
  duration: number;
  /** total storm fronts passed */
  frontsPassed: number;
}

export interface LightState {
  /** 0..100 energy */
  energy: number;
  /** beam angle in radians */
  angle: number;
  /** beam boost active */
  boosting: boolean;
  /** seconds of boost remaining */
  boostTime: number;
}

export interface StreakState {
  /** current streak count */
  count: number;
  /** best streak this run */
  best: number;
  /** seconds until streak decays */
  decayIn: number;
}

export interface ScoreState {
  score: number;
  survivalTime: number;
  night: number;
  /** seconds into current night */
  nightTime: number;
}

export interface Settings {
  muted: boolean;
  reducedMotion: boolean;
  highContrast: boolean;
}

export interface GameState {
  seed: number;
  time: number;
  running: boolean;
  paused: boolean;
  gameOver: boolean;
  weather: WeatherState;
  light: LightState;
  streak: StreakState;
  score: ScoreState;
  settings: Settings;
}

export interface GameInput {
  /** -1..1 beam turn direction */
  turn: number;
  /** beam boost held */
  boost: boolean;
}

export const MAX_ENERGY = 100;
export const NIGHT_LENGTH = 90; // seconds per night

export function createInitialState(seed: number): GameState {
  return {
    seed,
    time: 0,
    running: true,
    paused: false,
    gameOver: false,
    weather: { kind: 'clear', intensity: 0, wind: 0, duration: 8, frontsPassed: 0 },
    light: { energy: MAX_ENERGY, angle: -Math.PI / 2, boosting: false, boostTime: 0 },
    streak: { count: 0, best: 0, decayIn: 0 },
    score: { score: 0, survivalTime: 0, night: 1, nightTime: 0 },
    settings: { muted: false, reducedMotion: false, highContrast: false },
  };
}
