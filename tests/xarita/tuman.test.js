// tuman.test.js — tuman (fog of war): hamma davlat uchun bir xil qoida.
import { describe, it, expect, vi, afterEach } from 'vitest';
import plan from '../../src/xarita/xarita.js';
import { Simulation } from '../../src/sim/core/Simulation.js';
import { EVENTS } from '../../src/sim/core/Events.js';
import { COMMANDS, REJECT } from '../../src/sim/core/Commands.js';
import { createUnit } from '../../src/sim/units/Unit.js';
import { FOG, TILE_SIZE, COUNTRY_IDS, BASE_SIZE, TICKS_PER_SECOND } from '../../src/sim/core/constants.js';
import { updateVision, isVisibleTo, tileExploredBy, tileVisibleTo, sightOf } from '../../src/sim/core/Vision.js';

const hqOf = (sim, id) => [...sim.world.entities.values()].find((e) => e.type === 'hq' && e.owner === id);
const describeFog = FOG.ENABLED ? describe : describe.skip;

describeFog('Tuman (xarita.js: fogOfWar: true)', () => {
  it('piyoda 9 katakni ochadi, ko‘rish va qurol masofasi o‘zgarmaydi', () => {
    const { world } = new Simulation({ seed: 2 });
    const tx = Math.floor(world.grid.width / 2);
    const ty = Math.floor(world.grid.height / 2);
    const u = createUnit(world, 'usa', 'infantry', (tx + 0.5) * TILE_SIZE, (ty + 0.5) * TILE_SIZE);
    const range = u.range;
    updateVision(world);
    expect(sightOf(u)).toBe(6);
    expect(u.range).toBe(range);
    expect(tileVisibleTo(world, 'usa', tx + 9, ty)).toBe(true);
    expect(tileVisibleTo(world, 'usa', tx + 10, ty)).toBe(false);
    expect(tileVisibleTo(world, 'usa', tx + 9, ty + 1)).toBe(false);
  });
  it("boshida har davlat o'z shtabini ko'radi, dushmanlarnikini — yo'q", () => {
    const sim = new Simulation({ seed: 2 });
    for (const me of COUNTRY_IDS) {
      for (const other of COUNTRY_IDS) {
        expect(isVisibleTo(sim.world, me, hqOf(sim, other))).toBe(me === other);
      }
    }
  });

  it("boshida: o'z hududi doim ma'lum, dushman hududi — faqat startExplored bo'lsa; o'z qudug'i atrofi ko'rinadi", () => {
    const sim = new Simulation({ seed: 2 });
    const g = sim.world.grid;
    for (const me of COUNTRY_IDS) {
      for (const other of COUNTRY_IDS) {
        const o = g.baseOrigin(other);
        // Zonaning ikki qarama-qarshi burchagi
        for (const [x, y] of [[o.tx, o.ty], [o.tx + BASE_SIZE - 1, o.ty + BASE_SIZE - 1]]) {
          expect(tileExploredBy(sim.world, me, x, y)).toBe(me === other || FOG.START_EXPLORED);
        }
      }
    }
    sim.world.wells[0].owner = 'britain';
    sim.step();
    const w = sim.world.wells[0];
    expect(tileVisibleTo(sim.world, 'britain', w.tx, w.ty)).toBe(true);
  });

  it("getView dushmanning tumandagi birlik va binolarini ko'rsatmaydi", () => {
    const sim = new Simulation({ seed: 2 });
    const view = sim.getView('usa');
    expect(view.entities.every((e) => e.owner === 'usa')).toBe(true);
    expect(view.fog).toBeInstanceOf(Uint8Array);
    expect(view.fog).toHaveLength(sim.world.grid.width * sim.world.grid.height);
  });

  it("razvedkachi yetib borsa dushman ko'rinadi, ketgach joy 5 s ochiq turadi, keyin 'ilgari ko'rilgan' bo'ladi", () => {
    const sim = new Simulation({ seed: 2 });
    const enemy = hqOf(sim, 'russia');
    const scout = createUnit(sim.world, 'usa', 'infantry', enemy.x - 3 * TILE_SIZE, enemy.y + 4 * TILE_SIZE);
    updateVision(sim.world);
    expect(isVisibleTo(sim.world, 'usa', enemy)).toBe(true);
    expect(sim.getView('usa').entities.some((e) => e.id === enemy.id)).toBe(true);
    // Rossiya ham razvedkachini ko'radi (qoida hamma uchun bir xil)
    expect(isVisibleTo(sim.world, 'russia', scout)).toBe(true);

    sim.world.removeEntity(scout.id);
    updateVision(sim.world);
    expect(isVisibleTo(sim.world, 'usa', enemy)).toBe(true); // qonun 02, 12-band: 5 s kechikish
    sim.world.tick += FOG.LINGER_SECONDS * TICKS_PER_SECOND;
    updateVision(sim.world);
    expect(isVisibleTo(sim.world, 'usa', enemy)).toBe(false);
    expect(tileExploredBy(sim.world, 'usa', enemy.tx, enemy.ty)).toBe(true);
    expect(sim.world.vision.usa[enemy.ty * sim.world.grid.width + enemy.tx]).toBe(FOG.EXPLORED);
  });

  it("tumandagi dushmanga ATTACK — badTarget", () => {
    const sim = new Simulation({ seed: 2 });
    const rejected = [];
    sim.events.on(EVENTS.COMMAND_REJECTED, (e) => rejected.push(e));
    const u = createUnit(sim.world, 'usa', 'tank', 300, 900);
    sim.issueCommand('usa', { type: COMMANDS.ATTACK, unitIds: [u.id], targetId: hqOf(sim, 'russia').id });
    sim.step();
    expect(rejected.map((r) => r.reason)).toContain(REJECT.BAD_TARGET);
    expect(u.order).toBeNull();
  });

  it("ko'rish radiusi: birlik — range + bonus (kamida minimum), bino — jadvaldan", () => {
    expect(sightOf({ kind: 'unit', range: 9 })).toBe(9 + FOG.UNIT_SIGHT_BONUS);
    expect(sightOf({ kind: 'unit', range: 1 })).toBe(FOG.UNIT_SIGHT_MIN);
    expect(sightOf({ kind: 'building', type: 'hq' })).toBe(FOG.BUILDING_SIGHT.hq);
  });

  it("tuman determinizmni buzmaydi", () => {
    const run = () => {
      const sim = new Simulation({ seed: 9 });
      createUnit(sim.world, 'usa', 'tank', 1500, 1500);
      for (let i = 0; i < 50; i++) sim.step();
      return Array.from(sim.world.vision.usa).join('');
    };
    expect(run()).toBe(run());
  });
});

describe("Tuman: xarita rejasining boshqa holatlari (startExplored, fogOfWar)", () => {
  afterEach(() => {
    vi.doUnmock('../../src/xarita/xarita.js');
    vi.resetModules();
  });

  /** Boshqa xarita rejasi bilan Simulation'ni qaytadan yuklaydi. */
  async function simWith(overrides) {
    vi.resetModules();
    vi.doMock('../../src/xarita/xarita.js', () => ({ default: { ...plan, fogOfWar: true, ...overrides } }));
    const { Simulation: Sim } = await import('../../src/sim/core/Simulation.js');
    const V = await import('../../src/sim/core/Vision.js');
    const C = await import('../../src/sim/core/constants.js');
    return { sim: new Sim({ seed: 2 }), V, C };
  }

  it("startExplored: true — butun xarita boshidan ma'lum (EXPLORED), lekin dushman ko'rinmaydi", async () => {
    const { sim, V, C } = await simWith({ startExplored: true });
    const { width, height } = sim.world.grid;
    for (const id of C.COUNTRY_IDS) {
      // Hech bir plitka "hali ko'rilmagan" emas
      expect(sim.world.vision[id].includes(C.FOG.HIDDEN)).toBe(false);
      expect(V.tileExploredBy(sim.world, id, 0, 0)).toBe(true);
      expect(V.tileExploredBy(sim.world, id, width - 1, height - 1)).toBe(true);
      // Dushman binolari va birliklari baribir ko'rinmaydi
      expect(sim.getView(id).entities.every((e) => e.owner === id)).toBe(true);
    }
  });

  it("startExplored: false — faqat o'z hududi ma'lum, xarita burchagi va dushman zonasi qora", async () => {
    const { sim, V, C } = await simWith({ startExplored: false });
    const g = sim.world.grid;
    for (const me of C.COUNTRY_IDS) {
      for (const other of C.COUNTRY_IDS) {
        const o = g.baseOrigin(other);
        expect(V.tileExploredBy(sim.world, me, o.tx, o.ty)).toBe(me === other);
      }
      // Xarita markazi hech kimga ma'lum emas
      expect(V.tileExploredBy(sim.world, me, g.width / 2, g.height / 2)).toBe(false);
    }
  });

  it('hamma hamma narsani ko\'radi', async () => {
    vi.resetModules();
    vi.doMock('../../src/xarita/xarita.js', () => ({ default: { ...plan, fogOfWar: false } }));
    const { Simulation: Sim } = await import('../../src/sim/core/Simulation.js');
    const sim = new Sim({ seed: 2 });
    expect(sim.world.vision).toBeNull();
    const view = sim.getView('usa');
    expect(view.fog).toBeNull();
    expect(view.entities.some((e) => e.owner === 'russia')).toBe(true);
  });
});
