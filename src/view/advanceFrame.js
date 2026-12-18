import { TICK_MS, VIEW } from '../sim/core/constants.js';

// Sekin kadrda ortiqcha to'liq tiklarni tashlaymiz, kasr qismini keyingi kadrga saqlaymiz.
export function advanceFrame(sim, elapsedMs) {
  const steps = Math.min(Math.floor(elapsedMs / TICK_MS), VIEW.MAX_STEPS_PER_FRAME);
  for (let i = 0; i < steps && !sim.isOver; i++) sim.step();
  return elapsedMs % TICK_MS;
}
