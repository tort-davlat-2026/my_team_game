import { describe, it, expect, vi } from 'vitest';

// validateCountry ni "xato" qaytaradigan qilib almashtiramiz
vi.mock('../../src/sim/balance/validateCountry.js', () => ({
  validateCountry: (config) => (config.id === 'russia'
    ? { ok: false, errors: ['ball byudjeti oshib ketdi: 9 > 8'] }
    : { ok: true, errors: [] }),
}));

const { Simulation } = await import('../../src/sim/core/Simulation.js');

describe('Simulation: validator', () => {
  it("qoidaga mos kelmaydigan davlat bilan o'yin boshlanmaydi va sabab yoziladi", () => {
    expect(() => new Simulation({ seed: 1 })).toThrow(/russia.*\n.*ball byudjeti/);
  });
});
