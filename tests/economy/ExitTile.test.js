// ExitTile.test.js — eshik oldiga bino qurilmaydi (qonun 01, 3-band; manba-kod I-3)
import { it, expect } from 'vitest';
import { createBuilding, exitTile, placeBuilding } from '../../src/sim/economy/Building.js';
import { REJECT } from '../../src/sim/core/Commands.js';
import { BUILDING_STATS } from '../../src/sim/core/constants.js';
import { makeSim, freeSpotNear } from '../economy/helpers.js';

it('zavod eshigini bosadigan bino — blocked; eshigi band yangi kazarma — blocked', () => {
  const sim = makeSim();
  const w = sim.world;
  w.countries.usa.money = 100000;
  const { tx, ty } = freeSpotNear(w, 'usa', 'factory');
  const f = createBuilding(w, 'usa', 'factory', tx, ty, true);
  const door = exitTile(f);
  expect(w.grid.passable(door.tx, door.ty)).toBe(true);
  // Energiya stansiyasi (yoki boshqa bino) eshik ustiga — rad
  const s = BUILDING_STATS.powerPlant;
  const onDoor = placeBuilding(w, 'usa', 'powerPlant', door.tx, door.ty);
  expect(onDoor).toMatchObject({ ok: false, reason: REJECT.BLOCKED });
  // Eshikdan nariroq (eshik bo'sh qoladi) — bo'ladi, agar joy bo'sh bo'lsa
  const side = door.tx > f.tx ? { tx: door.tx + 1, ty: door.ty } : door.tx < f.tx ? { tx: door.tx - s.w, ty: door.ty }
    : door.ty > f.ty ? { tx: door.tx, ty: door.ty + 1 } : { tx: door.tx, ty: door.ty - s.h };
  const free = w.grid.isAreaFree(side.tx, side.ty, s.w, s.h);
  if (free) expect(placeBuilding(w, 'usa', 'powerPlant', side.tx, side.ty).ok).toBe(true);
  // Yangi kazarma: o'z eshigi band bo'lsa — rad
  const spot = freeSpotNear(w, 'usa', 'barracks');
  const b = BUILDING_STATS.barracks;
  const myDoor = exitTile({ tx: spot.tx, ty: spot.ty, w: b.w, h: b.h });
  w.grid.occupy(myDoor.tx, myDoor.ty, 1, 1, 99999); // sun'iy to'siq
  expect(placeBuilding(w, 'usa', 'barracks', spot.tx, spot.ty)).toMatchObject({ ok: false, reason: REJECT.BLOCKED });
  w.grid.release(myDoor.tx, myDoor.ty, 1, 1, 99999);
  expect(placeBuilding(w, 'usa', 'barracks', spot.tx, spot.ty).ok).toBe(true);
});
