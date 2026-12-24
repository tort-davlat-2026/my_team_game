// Mines.js — minalar (yadro; qonun 02, 11-band; Salohiddin taklifi #80, o'qituvchi qarori 2026-12-19 — Q4).
// Generals'da: minalar binolar atrofiga yaxshilash bilan tashlanadi, quruvchi ularni tozalaydi.
// Bizda: kazarmada "Minalar" yaxshilashi (UPGRADES.mines) tugagach, davlatning har qurib bitkazilgan binosi
// (devordan tashqari) burchaklari oldiga MINES.PER_BUILDING ta mina qo'yiladi — keyin qurilgan binolarga ham.
// Mina dushmanga ko'rinmaydi (ko'rinish faqat egasida, kuzatuvchida). Dushmanning yer birligi yaqinlashsa — portlaydi,
// dushman quruvchisi esa minani portlatmasdan tozalaydi. Havodagi va suvdagi birlik minaga tegmaydi.
import { MINES, TILE_SIZE, hasTag } from '../core/constants.js';
import { applyDamage } from '../units/Combat.js';

/** Bino atrofidagi mina nuqtalari (burchaklar oldida, xarita ichida va o'tiladigan plitkada). */
function minePoints(world, b) {
  const off = MINES.OFFSET_TILES * TILE_SIZE;
  const halfW = (b.w * TILE_SIZE) / 2 + off;
  const halfH = (b.h * TILE_SIZE) / 2 + off;
  const points = [];
  for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]].slice(0, MINES.PER_BUILDING)) {
    const x = b.x + sx * halfW;
    const y = b.y + sy * halfH;
    const tx = Math.floor(x / TILE_SIZE);
    const ty = Math.floor(y / TILE_SIZE);
    if (!world.grid.inBounds(tx, ty) || !world.grid.passable(tx, ty)) continue;
    points.push({ x, y });
  }
  return points;
}

/** Yangi binolarga mina qo'yish (yaxshilashi bor davlatlarda). */
function layMines(world) {
  for (const b of world.entities.values()) {
    if (b.kind !== 'building' || b.mined || !b.completed || b.hp <= 0 || b.type === 'wall') continue;
    if (!world.countries[b.owner]?.upgrades?.has('mines')) continue;
    b.mined = true;
    for (const p of minePoints(world, b)) world.mines.push({ id: world.nextId++, owner: b.owner, x: p.x, y: p.y });
  }
}

/** Portlash: radius ichidagi dushman yer birliklariga zarar. */
function explode(world, mine) {
  const r = MINES.RADIUS_TILES * TILE_SIZE;
  for (const e of world.entities.values()) {
    if (e.kind !== 'unit' || e.hp <= 0 || e.owner === mine.owner || e.airborne || e.naval) continue;
    if (Math.hypot(e.x - mine.x, e.y - mine.y) <= r) applyDamage(world, e, MINES.DAMAGE, mine.id, mine.owner, 'mine');
  }
}

/** Har tik: mina qo'yish, quruvchi tozalashi va portlash. */
export function updateMines(world) {
  layMines(world);
  if (!world.mines.length) return;
  const ground = [];
  for (const e of world.entities.values()) {
    if (e.kind === 'unit' && e.hp > 0 && !(e.garrisonId > 0) && !e.airborne && !e.naval) ground.push(e);
  }
  const trigger = MINES.TRIGGER_TILES * TILE_SIZE;
  const gone = new Set();
  for (const mine of world.mines) {
    for (const u of ground) {
      if (u.owner === mine.owner || u.hp <= 0) continue;
      if (Math.abs(u.x - mine.x) > trigger || Math.abs(u.y - mine.y) > trigger) continue;
      if (Math.hypot(u.x - mine.x, u.y - mine.y) > trigger) continue;
      if (!hasTag(u, 'builder')) explode(world, mine); // quruvchi tozalaydi, boshqasi portlatadi
      gone.add(mine.id);
      break;
    }
  }
  if (gone.size) world.mines = world.mines.filter(m => !gone.has(m.id));
}
