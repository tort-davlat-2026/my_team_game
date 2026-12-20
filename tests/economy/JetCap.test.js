// JetCap.test.js — reaktiv samolyotlar soni aerodrom o'rinlari bilan chegaralangan (qonun 02, 15-band; manba-kod J-10)
import { it, expect } from 'vitest';
import { REJECT } from '../../src/sim/core/Commands.js';
import { JET } from '../../src/sim/core/constants.js';
import { createBuilding, queueUnit, jetCapOf, jetsWithQueued } from '../../src/sim/economy/Building.js';
import { createUnit } from '../../src/sim/units/Unit.js';
import { makeSim, freeSpotNear } from './helpers.js';

it('aerodrom × PAD_SLOTS dan ortiq reaktiv navbatga olinmaydi; ikkinchi qo\'nish joyi chegarani oshiradi', () => {
  const sim = makeSim();
  const w = sim.world;
  w.countries.usa.money = 100000;
  const t = freeSpotNear(w, 'usa', 'techCenter');
  const tech = createBuilding(w, 'usa', 'techCenter', t.tx, t.ty, true);
  const a = freeSpotNear(w, 'usa', 'airfield');
  const field = createBuilding(w, 'usa', 'airfield', a.tx, a.ty, true);
  expect(jetCapOf(w, 'usa')).toBe(2 * JET.PAD_SLOTS);
  for (let i = 0; i < JET.PAD_SLOTS; i++) createUnit(w, 'usa', 'fighter', 500, 500);
  for (let i = 0; i < JET.PAD_SLOTS; i++) expect(queueUnit(w, 'usa', field.id, 'fighter').ok).toBe(true);
  expect(jetsWithQueued(w, 'usa')).toBe(2 * JET.PAD_SLOTS);
  expect(queueUnit(w, 'usa', field.id, 'attackJet').reason).toBe(REJECT.LIMIT_REACHED);
  expect(queueUnit(w, 'usa', field.id, 'helicopter').ok).toBe(true); // vertolyot o'rin talab qilmaydi
  tech.hp = 0; // qo'nish joyi kamaydi — chegara pasayadi, mavjudlar o'lmaydi (qonun: aylanib kutadi)
  expect(jetCapOf(w, 'usa')).toBe(JET.PAD_SLOTS);
});
