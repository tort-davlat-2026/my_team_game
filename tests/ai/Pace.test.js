// Pace.test.js — AI sur'ati puldan (qonun 06, 2-band; manba-kod A-8)
import { it, expect } from 'vitest';
import { AIController } from '../../src/sim/ai/AIController.js';
import { AI } from '../../src/sim/core/constants.js';

it('paceFactor: kambag\'al ×0.5, oraliq ×1, boy ×2', () => {
  const ai = new AIController('usa', { aggression: 0.5, expandPriority: 0.5, preferredUnits: ['tank'], attackWhenArmyValue: 1500 }, 'normal');
  expect(ai.paceFactor(AI.PACE.POOR_MONEY - 1)).toBe(AI.PACE.POOR_FACTOR);
  expect(ai.paceFactor(AI.PACE.POOR_MONEY)).toBe(1);
  expect(ai.paceFactor(AI.PACE.WEALTHY_MONEY)).toBe(1);
  expect(ai.paceFactor(AI.PACE.WEALTHY_MONEY + 1)).toBe(AI.PACE.WEALTHY_FACTOR);
});
