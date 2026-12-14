import { describe, it, expect } from 'vitest';
import { Rng } from '../../src/sim/core/Rng.js';

describe('Rng', () => {
  it("bir xil urug' → bir xil ketma-ketlik", () => {
    const a = new Rng(123);
    const b = new Rng(123);
    for (let i = 0; i < 1000; i++) expect(a.next()).toBe(b.next());
  });

  it("har xil urug' → har xil ketma-ketlik", () => {
    const a = new Rng(1);
    const b = new Rng(2);
    const sa = Array.from({ length: 10 }, () => a.next());
    const sb = Array.from({ length: 10 }, () => b.next());
    expect(sa).not.toEqual(sb);
  });

  it('next() doim [0, 1) oralig\'ida', () => {
    const r = new Rng(7);
    for (let i = 0; i < 10000; i++) {
      const v = r.next();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it('int(a,b) chegaralarni o\'z ichiga oladi', () => {
    const r = new Rng(99);
    const seen = new Set();
    for (let i = 0; i < 2000; i++) {
      const v = r.int(3, 6);
      expect(Number.isInteger(v)).toBe(true);
      expect(v).toBeGreaterThanOrEqual(3);
      expect(v).toBeLessThanOrEqual(6);
      seen.add(v);
    }
    expect([...seen].sort()).toEqual([3, 4, 5, 6]);
  });

  it('pick() massivdan element qaytaradi, bo\'sh massivda undefined', () => {
    const r = new Rng(5);
    const arr = ['a', 'b', 'c'];
    for (let i = 0; i < 100; i++) expect(arr).toContain(r.pick(arr));
    expect(r.pick([])).toBeUndefined();
  });
});
