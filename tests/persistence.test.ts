import { describe, it, expect, beforeEach } from 'vitest';
import { Persistence, defaultSave, SAVE_KEY, SAVE_VERSION } from '../src/core/persistence';
import type { StorageLike } from '../src/core/persistence';
import { createInitialState } from '../src/core/types';

class MemoryStorage implements StorageLike {
  private map = new Map<string, string>();
  getItem(k: string) { return this.map.has(k) ? this.map.get(k)! : null; }
  setItem(k: string, v: string) { this.map.set(k, v); }
  removeItem(k: string) { this.map.delete(k); }
}

describe('persistence', () => {
  let storage: MemoryStorage;
  let p: Persistence;

  beforeEach(() => {
    storage = new MemoryStorage();
    p = new Persistence(storage);
  });

  it('returns defaults when empty', () => {
    const s = p.load();
    expect(s).toEqual(defaultSave());
    expect(s.version).toBe(SAVE_VERSION);
  });

  it('round-trips save/load', () => {
    p.save({ version: SAVE_VERSION, bestScore: 123, bestStreak: 7, bestSurvivalTime: 45.5, settings: { muted: true, reducedMotion: false, highContrast: true } });
    const s = p.load();
    expect(s.bestScore).toBe(123);
    expect(s.bestStreak).toBe(7);
    expect(s.bestSurvivalTime).toBe(45.5);
    expect(s.settings.muted).toBe(true);
    expect(s.settings.highContrast).toBe(true);
  });

  it('handles corrupted JSON gracefully', () => {
    storage.setItem(SAVE_KEY, '{not json');
    expect(p.load()).toEqual(defaultSave());
  });

  it('sanitizes invalid values', () => {
    storage.setItem(SAVE_KEY, JSON.stringify({ version: 1, bestScore: -5, bestStreak: 'x', bestSurvivalTime: NaN, settings: { muted: 'yes' } }));
    const s = p.load();
    expect(s.bestScore).toBe(0);
    expect(s.bestStreak).toBe(0);
    expect(s.bestSurvivalTime).toBe(0);
    expect(s.settings.muted).toBe(false);
  });

  it('recordRun keeps bests and persists settings', () => {
    p.save({ version: SAVE_VERSION, bestScore: 100, bestStreak: 5, bestSurvivalTime: 30, settings: { muted: false, reducedMotion: false, highContrast: false } });
    const state = createInitialState(1);
    state.score.score = 250;
    state.streak.best = 9;
    state.score.survivalTime = 20;
    state.settings.muted = true;
    const s = p.recordRun(state);
    expect(s.bestScore).toBe(250);
    expect(s.bestStreak).toBe(9);
    expect(s.bestSurvivalTime).toBe(30);
    expect(s.settings.muted).toBe(true);
    expect(p.load().bestScore).toBe(250);
  });

  it('updateSettings merges and persists', () => {
    p.save({ version: SAVE_VERSION, bestScore: 10, bestStreak: 2, bestSurvivalTime: 5, settings: { muted: false, reducedMotion: false, highContrast: false } });
    const s = p.updateSettings({ muted: true, reducedMotion: true, highContrast: false });
    expect(s.settings.reducedMotion).toBe(true);
    expect(s.bestScore).toBe(10);
    expect(p.load().settings.muted).toBe(true);
  });

  it('clear removes the save', () => {
    p.save(defaultSave());
    p.clear();
    expect(p.load()).toEqual(defaultSave());
  });

  it('survives storage throwing', () => {
    const throwing: StorageLike = {
      getItem() { throw new Error('denied'); },
      setItem() { throw new Error('denied'); },
      removeItem() { throw new Error('denied'); },
    };
    const tp = new Persistence(throwing);
    expect(tp.load()).toEqual(defaultSave());
    expect(() => tp.save(defaultSave())).not.toThrow();
    expect(() => tp.clear()).not.toThrow();
  });
});
