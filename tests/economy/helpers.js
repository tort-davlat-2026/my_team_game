// Iqtisod va AI testlari uchun yordamchilar.
import { Simulation } from '../../src/sim/core/Simulation.js';
import { BUILDING_STATS } from '../../src/sim/core/constants.js';

/** Faqat shtab bilan boshlanadigan simulyatsiya (xarita START_WITH = 'shtab'). */
export function makeSim(seed = 1) {
  return new Simulation({ seed });
}

/** Davlat shtabi. */
export function hqOf(world, owner) {
  return world.buildingsOf(owner).find((b) => b.type === 'hq');
}

/** Shtab atrofida (halqalab) shu turdagi bino uchun bo'sh joy, atrofida 1 plitka bo'shliq bilan. */
export function freeSpotNear(world, owner, type) {
  const hq = hqOf(world, owner);
  const { w, h } = BUILDING_STATS[type];
  for (let r = 1; r < 12; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const tx = hq.tx + dx;
        const ty = hq.ty + dy;
        if (!world.grid.inBounds(tx - 1, ty - 1) || !world.grid.inBounds(tx + w, ty + h)) continue;
        if (world.grid.isAreaFree(tx - 1, ty - 1, w + 2, h + 2)) return { tx, ty };
      }
    }
  }
  throw new Error('joy topilmadi');
}

/** Hodisalarni yig'ib boradi. */
export function collect(sim, name) {
  const out = [];
  sim.events.on(name, (e) => out.push(e));
  return out;
}

/** n marta step. */
export function run(sim, n) {
  for (let i = 0; i < n; i++) sim.step();
}
