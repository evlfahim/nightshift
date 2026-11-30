import { describe, it, expect } from 'vitest';
import { Rng, createRng } from '../src/core/rng';

describe('Rng', () => {
  it('is deterministic for the same seed', () => {
    const a = createRng(42);
    const b = createRng(42);
    for (let i = 0; i < 100; i++) expect(a.next()).toBe(b.next());
  });

  it('differs across seeds', () => {
    const a = createRng(1);
    const b = createRng(2);
    const seqA = Array.from({ length: 10 }, () => a.next());
    const seqB = Array.from({ length: 10 }, () => b.next());
    expect(seqA).not.toEqual(seqB);
  });

  it('produces values in [0,1)', () => {
    const r = createRng(7);
    for (let i = 0; i < 1000; i++) {
      const v = r.next();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it('int stays within inclusive bounds', () => {
    const r = createRng(99);
    for (let i = 0; i < 500; i++) {
      const v = r.int(3, 7);
      expect(v).toBeGreaterThanOrEqual(3);
      expect(v).toBeLessThanOrEqual(7);
      expect(Number.isInteger(v)).toBe(true);
    }
  });

  it('weighted pick respects zero weights', () => {
    const r = createRng(5);
    for (let i = 0; i < 200; i++) {
      const v = r.weighted(['a', 'b', 'c'], [0, 1, 0]);
      expect(v).toBe('b');
    }
  });

  it('fork derives a distinct deterministic child', () => {
    const parent = createRng(123);
    const f1 = parent.fork('weather');
    const f2 = parent.fork('weather');
    expect(f1.next()).toBe(f2.next());
    const f3 = parent.fork('light');
    expect(f3.next()).not.toBe(f1.next());
  });
});
