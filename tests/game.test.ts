import { describe, it, expect } from 'vitest';
import { Game } from '../src/core/game';
import { createInitialState } from '../src/core/types';

const noInput = { turn: 0, boost: false };

describe('Game loop', () => {
  it('initializes a fresh state', () => {
    const g = new Game(42);
    expect(g.state.seed).toBe(42);
    expect(g.state.running).toBe(true);
    expect(g.state.gameOver).toBe(false);
    expect(g.state.light.energy).toBe(100);
  });

  it('advances time and score over ticks', () => {
    const g = new Game(1);
    for (let i = 0; i < 10; i++) g.update(noInput, 0.5);
    expect(g.state.time).toBeCloseTo(5);
    expect(g.state.score.score).toBeGreaterThan(0);
    expect(g.state.score.survivalTime).toBeCloseTo(5);
  });

  it('is deterministic for the same seed', () => {
    const a = new Game(7);
    const b = new Game(7);
    for (let i = 0; i < 30; i++) {
      a.update({ turn: 0.5, boost: i % 5 === 0 }, 0.5);
      b.update({ turn: 0.5, boost: i % 5 === 0 }, 0.5);
    }
    expect(a.state.score.score).toBeCloseTo(b.state.score.score);
    expect(a.state.weather.kind).toBe(b.state.weather.kind);
    expect(a.state.light.angle).toBeCloseTo(b.state.light.angle);
  });

  it('pauses and resumes', () => {
    const g = new Game(1);
    const p = g.pause();
    expect(p[0]).toEqual({ source: 'game', type: 'paused' });
    const before = g.state.time;
    const ev = g.update(noInput, 1);
    expect(ev).toEqual([]);
    expect(g.state.time).toBe(before);
    g.resume();
    g.update(noInput, 1);
    expect(g.state.time).toBeCloseTo(before + 1);
  });

  it('togglePause flips state', () => {
    const g = new Game(1);
    g.togglePause();
    expect(g.state.paused).toBe(true);
    g.togglePause();
    expect(g.state.paused).toBe(false);
  });

  it('ends the game when energy hits zero', () => {
    const g = new Game(1);
    g.state.light.energy = 5;
    let events: any[] = [];
    for (let i = 0; i < 200 && !g.state.gameOver; i++) {
      events = g.update(noInput, 0.5);
    }
    expect(g.state.gameOver).toBe(true);
    expect(g.state.running).toBe(false);
    expect(events.some(e => e.source === 'game' && e.type === 'game-over')).toBe(true);
  });

  it('does not update after game over', () => {
    const g = new Game(1);
    for (let i = 0; i < 300 && !g.state.gameOver; i++) g.update(noInput, 0.5);
    const t = g.state.time;
    expect(g.update(noInput, 1)).toEqual([]);
    expect(g.state.time).toBe(t);
  });

  it('reset restores a fresh run', () => {
    const g = new Game(1);
    for (let i = 0; i < 20; i++) g.update(noInput, 0.5);
    const ev = g.reset(99);
    expect(ev[0]).toEqual({ source: 'game', type: 'reset' });
    expect(g.state.seed).toBe(99);
    expect(g.state.time).toBe(0);
    expect(g.state.light.energy).toBe(100);
    expect(g.state.gameOver).toBe(false);
  });

  it('setSettings merges partial settings', () => {
    const g = new Game(1);
    g.setSettings({ muted: true });
    expect(g.state.settings.muted).toBe(true);
    expect(g.state.settings.reducedMotion).toBe(false);
  });

  it('emits boost events through the loop', () => {
    const g = new Game(1);
    const ev = g.update({ turn: 0, boost: true }, 0.1);
    expect(ev.some(e => e.source === 'light' && e.type === 'boost-start')).toBe(true);
  });

  it('createInitialState is the baseline', () => {
    const s = createInitialState(5);
    expect(s.settings.muted).toBe(false);
  });
});
