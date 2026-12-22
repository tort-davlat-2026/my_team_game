import { colorToNumber } from '../countries/index.js';
import { GARRISON, HEALTH_STATES, TILE_SIZE, hasTag } from '../sim/core/constants.js';
import { isVisibleTo } from '../sim/core/Vision.js';
import { drawStatusBar } from './statusBar.js';

const BG = 0x111827;

/** Garnizon o'rinlari. 3D da ekran, 2D da xarita koordinatalarida chiziladi. */
export function drawGarrisons(g, ctx, selected) {
  const { world, countryId, camera } = ctx;
  const infantry = [...selected].some(id => hasTag(world.entities.get(id), 'garrison'));
  const width = GARRISON.SLOTS * 8;
  for (const r of world.ruins ?? []) {
    if ((!infantry && !r.owner) || r.hp <= r.maxHp * GARRISON.EVICT_HP_RATIO || !isVisibleTo(world, countryId, r)) continue;
    const p = camera.toScreen
      ? camera.toScreen(r.x, r.y, r.style === 'relay' ? 2.8 : 1.65)
      : { x: r.x, y: r.ty * TILE_SIZE - 10 };
    if (!p || (camera.toScreen && (p.x < 0 || p.x > ctx.scene.scale.width || p.y < 0 || p.y > ctx.scene.scale.height))) continue;
    const color = r.owner ? colorToNumber(world.countries[r.owner].config.colors.primary) : 0xfbd380;
    const left = Math.round(p.x - width / 2);
    const y = Math.round(p.y);
    g.fillStyle(BG, 0.94);
    g.fillRect(left - 2, y - 2, width + 3, 10);
    for (let i = 0; i < GARRISON.SLOTS; i++) {
      const x = left + i * 8;
      g.fillStyle(color, 1);
      g.fillRect(x, y, 6, 6);
      if (i >= r.garrison.length) {
        g.fillStyle(BG, 1);
        g.fillRect(x + 1, y + 1, 4, 4);
      } else if (selected.has(r.garrison[i])) {
        g.fillStyle(0xf8fafc, 1);
        g.fillRect(x, y + 6, 6, 2);
      }
    }
    if (r.hp < r.maxHp) {
      const ratio = r.hp / r.maxHp;
      const hpColor = ratio > HEALTH_STATES.damaged ? 0x22c55e : ratio >= HEALTH_STATES.reallyDamaged ? 0xeab308 : 0xef4444;
      drawStatusBar(g, p.x, y - 6, width, 3, ratio, hpColor, BG);
    }
  }
}
