// tools/xarita.js — o'qituvchining xarita rejasini ko'rish va tekshirish (egasi: o'qituvchi).
//   npm run xarita          — urug' 1 bilan
//   npm run xarita -- 7     — urug' 7 bilan
// Xaritani terminalda chizadi va har davlat bazasi o'z zonasiga sig'ishini tekshiradi.
// Xato bo'lsa chiqish kodi 1.
import { MAP_CONFIG, MAP_TILES, BASE_SIZE, TERRAIN, WELL_COUNT, BUILDING_STATS, COUNTRY_IDS, START_WITH } from '../src/sim/core/constants.js';
import { generateMap } from '../src/sim/core/MapGen.js';
import { Grid } from '../src/sim/core/Grid.js';
import { COUNTRIES } from '../src/countries/index.js';

// Xaritadagi harflar
const CHAR = { [TERRAIN.GRASS]: '.', [TERRAIN.WATER]: '~', [TERRAIN.FOREST]: 'T', [TERRAIN.CLIFF]: '#', [TERRAIN.RUIN]: 'X', [TERRAIN.BRIDGE]: '=' };
const COUNTRY_CHAR = { usa: 'A', russia: 'R', britain: 'B', uzbekistan: 'O' };
const ZONE_CHAR = ':';
const WELL_CHAR = 'Q';
const HOME_WELL_CHAR = 'q';

const seed = Number(process.argv[2] ?? 1);
const problems = [];

let map;
try {
  map = generateMap(seed);
} catch (err) {
  console.log(`✘ ${err.message}`);
  process.exit(1);
}
const grid = new Grid(map.terrain);

// 1) Har plitka uchun belgi
const rows = [];
for (let y = 0; y < MAP_TILES; y++) {
  const row = [];
  for (let x = 0; x < MAP_TILES; x++) row.push(CHAR[map.terrain[y * MAP_TILES + x]]);
  rows.push(row);
}
// Zonalar
for (const id of COUNTRY_IDS) {
  const o = grid.baseOrigin(id);
  for (let y = 0; y < BASE_SIZE; y++) {
    for (let x = 0; x < BASE_SIZE; x++) rows[o.ty + y][o.tx + x] = ZONE_CHAR;
  }
}
// Bazalardagi binolar va devorlar (davlat harfi bilan)
for (const id of COUNTRY_IDS) {
  const base = COUNTRIES[id].base;
  const items = [
    ...base.buildings.map((b) => ({ type: b.type, lx: b.tx, ly: b.ty })),
    ...(base.walls ?? []).map(([lx, ly]) => ({ type: 'wall', lx, ly })),
  ];
  for (const it of items) {
    const s = BUILDING_STATS[it.type];
    const shown = START_WITH !== 'shtab' || it.type === 'hq'; // 'shtab' rejimida faqat shtab qo'yiladi
    if (!s) {
      problems.push(`${id}: noma'lum bino turi '${it.type}'`);
      continue;
    }
    if (it.lx < 0 || it.ly < 0 || it.lx + s.w > BASE_SIZE || it.ly + s.h > BASE_SIZE) {
      problems.push(`${id}: ${it.type} (${it.lx},${it.ly}) zonadan chiqib ketdi (zona 0..${BASE_SIZE - 1})`);
    }
    const { tx, ty } = grid.localToMap(id, it.lx, it.ly, s.w, s.h);
    for (let y = ty; y < ty + s.h; y++) {
      for (let x = tx; x < tx + s.w; x++) {
        if (shown && grid.inBounds(x, y)) rows[y][x] = COUNTRY_CHAR[id];
      }
    }
  }
}
for (const w of map.wells) rows[w.ty][w.tx] = w.home ? HOME_WELL_CHAR : WELL_CHAR;

// 2) Chiqarish
console.log(`Xarita rejasi (src/xarita/xarita.js), urug' ${seed}:`);
console.log(`  ${MAP_TILES}×${MAP_TILES} plitka, zona ${BASE_SIZE}×${BASE_SIZE}, zona burchakdan ${MAP_CONFIG.zoneOffset} ichkarida, ` +
  `ko'l radiusi ${MAP_CONFIG.lakeRadius}, mayda ko'llar ${MAP_CONFIG.ponds}/chorak, ` +
  `o'rmon bo'laklari ${MAP_CONFIG.forestClusters}/chorak, daraxtlar ${MAP_CONFIG.trees}/chorak, quduqlar ${WELL_COUNT}, ` +
  `bulutlar ${MAP_CONFIG.clouds}, tuman ${MAP_CONFIG.fogOfWar ? (MAP_CONFIG.startExplored ? 'yoqilgan, xarita boshidan ochiq' : 'yoqilgan') : "o'chiq"}, ` +
  `boshlanish: ${START_WITH === 'shtab' ? 'faqat shtab' : 'tayyor baza'}, ` +
  `tepalik ${MAP_CONFIG.plateau ? `bor (${MAP_CONFIG.ramps} kirish)` : "yo'q"}, ` +
  `uy qudug'i ${MAP_CONFIG.homeWell ? 'bor' : "yo'q"}, xarobalar ${MAP_CONFIG.ruins}/chorak`);
console.log(`  Belgilar: . o't   ~ ko'l   T o'rmon   # qoya   X xaroba   Q quduq   q uy qudug'i   ${ZONE_CHAR} zona   ` +
  `A AQSh  R Rossiya  B Britaniya  O O'zbekiston (binolar)\n`);
console.log(rows.map((r) => r.join('')).join('\n'));

let water = 0;
let forest = 0;
for (const t of map.terrain) {
  if (t === TERRAIN.WATER) water += 1;
  if (t === TERRAIN.FOREST) forest += 1;
}
const total = MAP_TILES * MAP_TILES;
console.log(`\nKo'l: ${((water / total) * 100).toFixed(1)}%, o'rmon: ${((forest / total) * 100).toFixed(1)}%`);

if (problems.length) {
  console.log(`\n✘ Muammolar (${problems.length}):`);
  for (const p of problems) console.log(`  - ${p}`);
  console.log("\nZonani kichraytirgan bo'lsangiz, o'quvchilarga base.js ni moslashtirishni ayting yoki zoneSize ni qaytaring.");
  process.exit(1);
}
console.log('\n✔ Xarita yasaldi, hamma baza o\'z zonasiga sig\'adi.');
