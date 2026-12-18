import { expect, it } from 'vitest';
import { TICK_MS, VIEW } from '../src/sim/core/constants.js';
import { advanceFrame } from '../src/view/advanceFrame.js';

it('keeps fractional time across frames at and above the step limit', () => {
  for (const extra of [0, 3]) {
    let ticks = 0;
    const sim = { step() { ticks++; } };
    const limit = VIEW.MAX_STEPS_PER_FRAME;
    const remainder = advanceFrame(sim, (limit + extra + 0.5) * TICK_MS);
    expect(ticks).toBe(limit);
    expect(remainder).toBe(TICK_MS / 2);
    expect(advanceFrame(sim, remainder + TICK_MS / 2)).toBe(0);
    expect(ticks).toBe(limit + 1);
  }
});

it('stops stepping as soon as the match ends', () => {
  let ticks = 0;
  const sim = { step() { ticks++; this.isOver = true; } };
  advanceFrame(sim, TICK_MS * 5);
  expect(ticks).toBe(1);
});
