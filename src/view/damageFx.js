import { HEALTH_STATES, TICKS_PER_SECOND } from '../sim/core/constants.js';

// Draw only after visibility checks. No persistent particles survive repairs or fog.
export function drawDamage(g, e, x, y, scale, tick) {
  if (e.kind === 'building' ? !e.completed || e.type === 'wall' : e.archetype !== 'vehicle') return;
  const hp = e.hp / e.maxHp;
  if (!(hp > 0 && hp <= HEALTH_STATES.damaged)) return;
  const burning = hp < HEALTH_STATES.reallyDamaged;
  const t = tick / TICKS_PER_SECOND + e.id * 0.37;
  const count = burning ? 6 : 3;
  for (let i = 0; i < count; i++) {
    const age = (t / 1.6 + i / count) % 1;
    const drift = age * (9 + 4 * Math.sin(t * 4 + i));
    g.fillStyle(burning ? 0x302c2a : 0x69727b, (1 - age) * (burning ? 0.8 : 0.55));
    g.fillCircle(x + scale * drift, y - scale * age * 24, scale * (2 + age * 5));
  }
  if (!burning) return;
  g.fillStyle(0xff5a12, 0.32);
  g.fillCircle(x, y, scale * 7);
  for (let i = -1; i <= 1; i++) {
    const base = x + i * scale * 2.5;
    const height = scale * (10 - 3 * Math.abs(i) + 2 * Math.sin(t * 16 + i * 4));
    const tip = base + scale * Math.sin(t * 11 + i) * 2;
    g.fillStyle(0xf45116, 0.95);
    g.fillTriangle(base - 2.5 * scale, y, base + 2.5 * scale, y, tip, y - height);
    g.fillStyle(0xffdb57, 1);
    g.fillTriangle(base - scale, y, base + scale, y, tip, y - height * 0.65);
  }
}
