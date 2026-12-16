// AiRules.test.js — AI qoidalari raqamlari (O'yin qonuni 06-ai-taktika.md, CONTRACTS §8.4).
import { describe, it, expect } from 'vitest';
import { AI, AI_DIFFICULTIES, TICKS_PER_SECOND } from '../../src/sim/core/constants.js';

describe("AI qoidalari (qonun 06, Q1)", () => {
  it("vaqtlar musbat va kamida bitta tik", () => {
    for (const key of ['BUILD_PASS_SECONDS', 'REBUILD_DELAY_SECONDS', 'ENEMY_REASSESS_SECONDS']) {
      expect(AI[key] * TICKS_PER_SECOND).toBeGreaterThanOrEqual(1);
    }
  });

  it("qonundagi Generals qiymatlari: 2 s sikl, 30 s qayta qurish, 5 s dushman", () => {
    expect(AI.BUILD_PASS_SECONDS).toBe(2);
    expect(AI.REBUILD_DELAY_SECONDS).toBe(30);
    expect(AI.ENEMY_REASSESS_SECONDS).toBe(5);
  });

  it("har qiyinlikka nishon usuli bor va faqat ma'lum usullar", () => {
    expect(Object.keys(AI.TARGETING).sort()).toEqual([...AI_DIFFICULTIES].sort());
    for (const mode of Object.values(AI.TARGETING)) expect(['random', 'closest', 'focus']).toContain(mode);
  });

  it("kengayish qoidasi: o'zinikiga yaqin quduq olinadi, dushmanga ancha yaqini — yo'q", () => {
    const rejected = (dOwn, dEnemy) => AI.EXPAND_OWN_WEIGHT * dOwn ** 2 > AI.EXPAND_ENEMY_WEIGHT * dEnemy ** 2;
    expect(rejected(20, 40)).toBe(false); // o'zimizga yaqin
    expect(rejected(30, 30)).toBe(false); // teng masofa — olish mumkin
    expect(rejected(40, 20)).toBe(true); // dushmanga ancha yaqin
  });

  it("AI qoidalari o'zgarmaydi (freeze)", () => {
    expect(Object.isFrozen(AI)).toBe(true);
    expect(Object.isFrozen(AI.TARGETING)).toBe(true);
  });
});
