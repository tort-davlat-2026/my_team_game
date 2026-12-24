import { it, expect } from 'vitest';
import { Replay, validReplay } from '../../src/sim/core/Replay.js';
import { Simulation } from '../../src/sim/core/Simulation.js';
import { createAI } from '../../src/countries/createAI.js';
import { COUNTRY_IDS } from '../../src/sim/core/constants.js';

it('odamlar buyruqlari bir marta yoziladi, AI takror hisoblanadi', () => {
  const meta = { humans: ['usa', 'russia'], seed: 131, difficulty: 'normal' };
  function game(tape) {
    const controllers = Object.fromEntries(COUNTRY_IDS.map(id => [id, meta.humans.includes(id) ? null : createAI(id)]));
    const sim = new Simulation({ seed: meta.seed, controllers });
    new Replay(meta, tape).attach(sim);
    return sim;
  }
  const first = game();
  const id = first.world.buildingsOf('usa')[0].id;
  first.issueCommand('usa', { type: 'PRODUCE', buildingId: id, unitType: 'builder' });
  first.step();
  first.issueCommand('russia', { type: 'STOP', unitIds: [first.world.unitsOf('russia')[0].id] });
  while (first.tick < 105) first.step();
  first.finish('usa', 'conquest');
  const data = JSON.parse(JSON.stringify(first.replay.data));
  expect(data.orders).toHaveLength(2);
  expect(validReplay(data)).toBe(true);
  expect(validReplay({ ...data, version: 0 })).toBe(false);
  const second = game(data);
  expect(second.issueCommand('usa', { type: 'STOP', unitIds: [2] })).toBe(false);
  while (second.tick < data.duration) second.step();
  second.finish('usa', 'conquest');
  expect(second.world.checksum()).toBe(first.world.checksum());
  expect(second.replay.errorTick).toBeNull();
  data.orders.shift();
  const broken = game(data);
  while (broken.tick < data.duration) broken.step();
  expect(broken.replay.errorTick).toBe(50);
});
