// Yopiq tugma sababi: Germaniya panelida "Hozir yopiq" o'rniga nima kerakligi yoziladi (o'qituvchi, 2026-12-18)
import { describe, it, expect } from 'vitest';
import { Simulation } from '../../src/sim/core/Simulation.js';
import { createBuilding } from '../../src/sim/economy/Building.js';
import { unitLockReason } from '../../src/view/ui/lockReason.js';

const names = { techCenter: 'Tex. markaz', factory: 'Zavod', port: 'Port' };
const reason = (world, type, opts = {}) => unitLockReason(world, 'germany', type, { names, aviation: true, ...opts });

describe('unitLockReason', () => {
  it("chiqaruvchi bino yo'q — uni qurishni aytadi", () => {
    const { world } = new Simulation({ seed: 1 });
    expect(reason(world, 'ch53', { plant: 'Aviazavod' })).toBe('Aviazavod quring');
    expect(reason(world, 'ch53')).toBe('Aviazavod quring'); // plant berilmasa — bino nomidan (Tex. markaz → Aviazavod)
    expect(reason(world, 'gepard')).toBe('Zavod quring');
  });

  it("bino qurilayotgan bo'lsa — \"qurilmoqda\"", () => {
    const { world } = new Simulation({ seed: 1 });
    const home = world.grid.baseOrigin('germany');
    expect(createBuilding(world, 'germany', 'techCenter', home.tx + 4, home.ty + 10, false)).toBeTruthy();
    expect(reason(world, 'ch53', { plant: 'Aviazavod' })).toBe('Aviazavod qurilmoqda');
  });

  it('talab yetishmasa — "Kerak: ..."', () => {
    const { world } = new Simulation({ seed: 1 });
    expect(reason(world, 'ford', { plant: 'Port', missing: 'techCenter' })).toBe('Kerak: Aviazavod');
  });
});

describe('Yopiq birlik tugmasi bosilsa (unitUnlockAction)', () => {
  it('chiqaruvchi bino yo\'q — o\'sha binoni joylash; bor bo\'lsa — hech narsa', async () => {
    const { unitUnlockAction } = await import('../../src/view/ui/lockReason.js');
    const { Simulation } = await import('../../src/sim/core/Simulation.js');
    const { createBuilding } = await import('../../src/sim/economy/Building.js');
    const { world } = new Simulation({ seed: 4 });
    const act = unitUnlockAction(world, 'germany', 'typhoon', null);
    expect(act?.build).toBeTruthy();
    const home = world.grid.baseOrigin('germany');
    createBuilding(world, 'germany', act.build, home.tx + 4, home.ty + 10, false); // qurilmoqda
    expect(unitUnlockAction(world, 'germany', 'typhoon', null)).toBe(null);
    expect(unitUnlockAction(world, 'germany', 'tank', 'factory')).toEqual({ build: 'factory' });
  });
});
