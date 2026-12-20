// BoredBuilder.test.js — bekor quruvchi yaqinidagi shikastlangan binoni o'zi tuzatadi (qonun 01, 16-band; I-4)
import { it, expect } from 'vitest';
import { createUnit } from '../../src/sim/units/Unit.js';
import { TILE_SIZE, TICKS_PER_SECOND, BUILDER_BORED_SECONDS, BUILDER_BORED_TILES } from '../../src/sim/core/constants.js';
import { makeSim, hqOf, run } from '../economy/helpers.js';

it('bekor quruvchi BUILDER_BORED_SECONDS dan keyin yaqin shikastlangan binoga ta\'mir vazifasini oladi; uzoqdagisi olmaydi', () => {
  const sim = makeSim();
  const w = sim.world;
  const hq = hqOf(w, 'usa');
  for (const u of [...w.entities.values()]) if (u.kind === 'unit' && u.owner === 'usa') u.hp = 0; // boshlang'ich birliklar aralashmasin
  const near = createUnit(w, 'usa', 'builder', (hq.tx - 2 + 0.5) * TILE_SIZE, (hq.ty + 0.5) * TILE_SIZE);
  const far = createUnit(w, 'usa', 'builder', (hq.tx - BUILDER_BORED_TILES - 4 + 0.5) * TILE_SIZE, (hq.ty + 0.5) * TILE_SIZE);
  hq.hp = hq.maxHp * 0.5;
  run(sim, BUILDER_BORED_SECONDS * TICKS_PER_SECOND - 2);
  expect(near.task).toBeNull(); // hali "zerikmagan"
  run(sim, 3);
  expect(near.task).toMatchObject({ type: 'repair', buildingId: hq.id });
  expect(far.task).toBeNull();
  const hp0 = hq.hp;
  run(sim, 2 * TICKS_PER_SECOND);
  expect(hq.hp).toBeGreaterThan(hp0);
});
