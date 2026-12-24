import { describe, it, expect, vi } from 'vitest';
import { EventBus, EVENTS } from '../../src/sim/core/Events.js';

describe('EventBus', () => {
  it('on/emit/off ishlaydi', () => {
    const bus = new EventBus();
    const fn = vi.fn();
    const unsubscribe = bus.on(EVENTS.UNIT_KILLED, fn);
    bus.emit(EVENTS.UNIT_KILLED, { unitId: 1 });
    expect(fn).toHaveBeenCalledWith({ unitId: 1 });
    unsubscribe();
    bus.emit(EVENTS.UNIT_KILLED, { unitId: 2 });
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("noma'lum hodisa nomi xato beradi", () => {
    const bus = new EventBus();
    expect(() => bus.on('unitDied', () => {})).toThrow();
    expect(() => bus.emit('unitDied', {})).toThrow();
  });

  it('kontraktdagi 24 ta hodisa bor', () => {
    expect(Object.values(EVENTS).sort()).toEqual([
      'abilityUsed', 'baseHit', 'buildingCaptured', 'buildingCompleted', 'buildingDestroyed', 'buildingPlaced', 'buildingSold', 'checksum', 'commandRejected',
      'countryEliminated', 'countryPromoted', 'gameOver', 'garrisonEntered', 'garrisonLeft', 'powerBought', 'powerChanged', 'powerUsed', 'superweaponBuilt', 'superweaponFired', 'superweaponReady', 'unitCreated', 'unitKilled', 'unitPromoted', 'wellCaptured',
    ]);
  });
});
