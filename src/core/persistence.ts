/** Save/load and settings persistence. Pure logic, storage injected. */
import type { GameState, Settings } from './types';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface SaveData {
  version: number;
  bestScore: number;
  bestStreak: number;
  bestSurvivalTime: number;
  settings: Settings;
}

export const SAVE_VERSION = 1;
export const SAVE_KEY = 'nightshift.save.v1';

export const DEFAULT_SETTINGS: Settings = { muted: false, reducedMotion: false, highContrast: false };

export function defaultSave(): SaveData {
  return { version: SAVE_VERSION, bestScore: 0, bestStreak: 0, bestSurvivalTime: 0, settings: { ...DEFAULT_SETTINGS } };
}

function sanitizeSettings(raw: unknown): Settings {
  const s = (raw ?? {}) as Partial<Settings>;
  return {
    muted: typeof s.muted === 'boolean' ? s.muted : false,
    reducedMotion: typeof s.reducedMotion === 'boolean' ? s.reducedMotion : false,
    highContrast: typeof s.highContrast === 'boolean' ? s.highContrast : false,
  };
}

function sanitizeNumber(raw: unknown): number {
  return typeof raw === 'number' && Number.isFinite(raw) && raw >= 0 ? raw : 0;
}

export class Persistence {
  private storage: StorageLike;
  private key: string;

  constructor(storage: StorageLike, key: string = SAVE_KEY) {
    this.storage = storage;
    this.key = key;
  }

  load(): SaveData {
    try {
      const raw = this.storage.getItem(this.key);
      if (!raw) return defaultSave();
      const parsed = JSON.parse(raw) as Partial<SaveData>;
      return {
        version: typeof parsed.version === 'number' ? parsed.version : SAVE_VERSION,
        bestScore: sanitizeNumber(parsed.bestScore),
        bestStreak: sanitizeNumber(parsed.bestStreak),
        bestSurvivalTime: sanitizeNumber(parsed.bestSurvivalTime),
        settings: sanitizeSettings(parsed.settings),
      };
    } catch {
      return defaultSave();
    }
  }

  save(data: SaveData): void {
    try {
      const clean: SaveData = {
        version: SAVE_VERSION,
        bestScore: sanitizeNumber(data.bestScore),
        bestStreak: sanitizeNumber(data.bestStreak),
        bestSurvivalTime: sanitizeNumber(data.bestSurvivalTime),
        settings: sanitizeSettings(data.settings),
      };
      this.storage.setItem(this.key, JSON.stringify(clean));
    } catch {
      // storage unavailable — ignore
    }
  }

  /** Merge current run into bests and persist. Returns updated save. */
  recordRun(state: GameState): SaveData {
    const current = this.load();
    const updated: SaveData = {
      ...current,
      bestScore: Math.max(current.bestScore, Math.floor(state.score.score)),
      bestStreak: Math.max(current.bestStreak, state.streak.best),
      bestSurvivalTime: Math.max(current.bestSurvivalTime, state.score.survivalTime),
      settings: sanitizeSettings(state.settings),
    };
    this.save(updated);
    return updated;
  }

  updateSettings(settings: Settings): SaveData {
    const current = this.load();
    const updated: SaveData = { ...current, settings: sanitizeSettings(settings) };
    this.save(updated);
    return updated;
  }

  clear(): void {
    try { this.storage.removeItem(this.key); } catch { /* ignore */ }
  }
}
