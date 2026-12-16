// Economy.js — daromad va quduqlarni egallash (yadro; qonun 01-iqtisod, 10–11-band, Q1 qiymatlari).
// Q1: shtab +4/s, egallangan quduq +2/s (CONTRACTS §3.2, §8.2). Q2 da shtab daromadi 0 bo'ladi va
// quduq bir martalik + har 12 s to'lov beradi (qonun 01, 10–11-band) — o'shanda shu fayl o'zgaradi.
import { EVENTS } from '../core/Events.js';
import {
  TILE_SIZE, TICKS_PER_SECOND, HQ_INCOME_PER_SEC, WELL_INCOME_PER_SEC, WELL_CAPTURE_RADIUS, WELL_CAPTURE_SECONDS,
} from '../core/constants.js';
import { secondsToTicks } from '../core/World.js';

/**
 * Har tik: shtab va quduqlardan daromad, quduq egallash jarayoni
 * (well.captureOwner, well.captureProgress → well.owner, 'wellCaptured' hodisasi).
 * country.wells sonini Yadro o'zi hisoblaydi — bu yerda faqat well.owner o'zgartiriladi.
 */
export function updateEconomy(world) {
  updateWellCapture(world);
  // Pul har soniyada bir marta butun son bilan qo'shiladi (kasr to'planib qolmasin)
  if (world.tick % TICKS_PER_SECOND === 0) payIncome(world);
}

/** Har soniya: shtabi (qurib bo'lingan) bor davlatga HQ_INCOME_PER_SEC, har egallangan quduq uchun WELL_INCOME_PER_SEC. */
function payIncome(world) {
  const hasHq = new Set();
  for (const e of world.entities.values()) {
    if (e.kind === 'building' && e.type === 'hq' && e.completed && e.hp > 0) hasHq.add(e.owner);
  }
  for (const [id, c] of Object.entries(world.countries)) {
    if (!c.alive) continue;
    if (hasHq.has(id)) c.money += HQ_INCOME_PER_SEC;
  }
  for (const w of world.wells) {
    const c = w.owner ? world.countries[w.owner] : null;
    if (c && c.alive) c.money += WELL_INCOME_PER_SEC;
  }
}

/**
 * Quduq egallash: o'z PIYODAng quduqdan WELL_CAPTURE_RADIUS ichida WELL_CAPTURE_SECONDS tursa va o'sha doirada
 * boshqa davlatning birligi bo'lmasa — quduq sizniki. Doira bo'shasa yoki talash bo'lsa — jarayon noldan.
 */
function updateWellCapture(world) {
  const radiusPx = WELL_CAPTURE_RADIUS * TILE_SIZE;
  const need = secondsToTicks(WELL_CAPTURE_SECONDS);
  for (const w of world.wells) {
    const wx = (w.tx + 0.5) * TILE_SIZE;
    const wy = (w.ty + 0.5) * TILE_SIZE;
    const infantryOwners = new Set(); // piyodasi bor davlatlar
    const anyOwners = new Set(); // har qanday birligi bor davlatlar
    for (const e of world.entities.values()) {
      if (e.kind !== 'unit' || e.hp <= 0) continue;
      if (Math.hypot(e.x - wx, e.y - wy) > radiusPx) continue;
      anyOwners.add(e.owner);
      if (e.archetype === 'infantry') infantryOwners.add(e.owner);
    }
    const candidate = infantryOwners.size === 1 ? [...infantryOwners][0] : null;
    const contested = anyOwners.size > 1;
    if (!candidate || contested || candidate === w.owner) {
      w.captureOwner = null;
      w.captureProgress = 0;
      continue;
    }
    if (w.captureOwner !== candidate) {
      w.captureOwner = candidate;
      w.captureProgress = 0;
    }
    w.captureProgress += 1;
    if (w.captureProgress >= need) {
      const prevOwner = w.owner;
      w.owner = candidate;
      w.captureOwner = null;
      w.captureProgress = 0;
      world.emit(EVENTS.WELL_CAPTURED, { wellId: w.id, owner: candidate, prevOwner });
    }
  }
}
