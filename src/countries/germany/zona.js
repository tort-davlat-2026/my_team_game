// Po'lat karkas, sariq belbog' va juft ventilyatsiya minoralari.
import { workshops, vehicleDetail3D } from './industry.js';
import { germanUnit } from './texnika3d.js';
import { germanBuilding } from './binolar3d.js';

export default {
  // To'liq o'z 3D modeli (CONTRACTS §9.4, Issue #99): umumiy model o'rniga Germaniya katalogi ishlaydi.
  unitModel3D: (type, { lod, loaded }, kit) => germanUnit(kit, type, lod, loaded),
  buildingModel3D: (type, { w, h, lod }, kit) => germanBuilding(kit, type, w, h, lod),
  // Tayyor GLB model katalogdan (§9.4): tank — EISENWOLF A3, ustida uchta razvedka droni muallaq turadi.
  unitGlb3D: { tank: 'eisenwolf_a3' },
  vehicleDetail3D,
  createAI: null,
  drawUnit: null,
  drawDecor: null,
  drawBuilding: null,
  detail3D: {
    ...workshops,
    hq(b, { W, H, G, team, out }) {
      const steel = 0x283441;
      // Kuzatuv minoralari va ikkita zirhli angar.
      for (const side of [-1, 1]) {
        const x = side * W * 0.4;
        const z = -H * 0.29;
        b.box(0.7, 0.08, 1.36, steel, x, 1.76, z);
        b.box(0.62, 0.22, 1.28, 0x81c3cd, x, 1.84, z);
        b.box(0.74, 0.08, 1.4, steel, x, 2.06, z);
        for (const dx of [-0.31, 0.31]) {
          for (const dz of [-0.63, 0, 0.63]) b.box(0.04, 0.22, 0.04, steel, x + dx, 1.84, z + dz);
        }
        b.cyl(0.025, 0.04, 0.44, steel, x, 2.14, z, 8);
        b.cyl(0.04, 0.04, 0.07, 0xff5034, x, 2.58, z, 8);
        const bay = side * 1.27;
        b.rbox(1.08, 0.77, 1.55, steel, bay, G, 0.93, { radius: 0.06 });
        b.box(1.1, 0.06, 1.56, team, bay, G + 0.68, 0.93);
        for (let i = 0; i < 6; i++) b.box(0.75, 0.08, 0.04, 0x788691, bay, G + i * 0.1, 1.71);
        for (let i = 0; i < 5; i++) b.box(0.74, 0.05, 0.09, 0x526374, bay, G + 0.77, 0.56 + i * 0.16);
      }
      out.height = Math.max(out.height, 2.65);
    },
  },
  architecture: {
    superweapon: [-0.42, 0.42].map(x => [x, 0, 0.11, 0.4, 1.18]),
    // Kazarma oldida ochiq saf maydoni, orqada uchta parallel korpus.
    barracks: [-0.34, 0, 0.34].map(x => [x, -0.16, 0.22, 0.62, 0.98]),
    // Omborning bir tomonida baland dispetcher minorasi, yonida yuk rampalari.
    supplyCenter: [[-0.36, -0.28, 0.22, 0.34, 1.54], [0.06, 0.35, 0.26, 0.24, 0.52], [0.35, 0.35, 0.24, 0.24, 0.52]],
    hq: [[-0.4, -0.29, 0.16, 0.36, 1.72], [0.4, -0.29, 0.16, 0.36, 1.72], [0, -0.4, 0.72, 0.13, 1.18]],
    factory: [-0.39, -0.21, 0.21, 0.39].map(x => [x, -0.4, 0.13, 0.15, 1.46]),
    powerPlant: [[-0.38, -0.36, 0.2, 0.19, 1.72], [0.38, -0.36, 0.2, 0.19, 1.32]],

    techCenter: [[-0.41, 0.1, 0.12, 0.44, 1.18], [0.41, 0.1, 0.12, 0.44, 1.18], [0, -0.4, 0.48, 0.1, 0.82]],
    incomeBuilding: [-0.34, 0, 0.34].map(x => [x, -0.41, 0.26, 0.12, 1.07]),
    port: [[-0.42, -0.26, 0.1, 0.32, 1.25], [0.42, -0.26, 0.1, 0.32, 1.25]],
    wall: [[0, 0, 0.26, 0.96, 0.6]],
    tower: [[-0.4, 0, 0.12, 0.82, 0.75], [0.4, 0, 0.12, 0.82, 0.75]],
    airfield: [[0.36, -0.3, 0.1, 0.1, 1.4]],
  },
};
