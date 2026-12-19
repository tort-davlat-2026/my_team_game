import { TILE_SIZE, SUPERWEAPONS, TICKS_PER_SECOND } from '../../sim/core/constants.js';

// Bir xil multfilm effekti: balandlik 3D da y, 2D da ekran bo'ylab yuqoriga.
export function strategicEffect(fx, shot, is3D) {
  const { x, y, weapon } = shot;
  const later = (ms, fn) => is3D ? fx.later(ms, fn) : fx.scene.time.delayedCall(ms, fn);
  if (weapon === 'zalp') {
    shot.impacts.forEach((p, i) => later(i * 55, () => fx.play('splash', p.x, p.y, { scale: 1.8, sound: i === 0 })));
    return;
  }
  if (weapon === 'nur') {
    fx.play('splash', x, y);
    return;
  }
  fx.play('airstrike', x, y, { scale: 3 });
  const puff = (dx, h, scale) => fx.play('smoke', x + dx * TILE_SIZE, y - (is3D ? 0 : h * TILE_SIZE),
    { lift: h, rise: 0.55, scale, sound: false });
  for (let i = 0; i < 8; i++) later(45 * i, () => puff(0, 0.5 + i * 0.52, 1.6));
  for (let i = -3; i <= 3; i++) later(340 + Math.abs(i) * 45, () => puff(i * 0.8, 5 - i * i * 0.11, 3.4));
}

export function beamEffect(fx, is3D) {
  const world = fx.ctx.sim.world;
  if (fx.lastBeamTick === world.tick || !world.beams?.length) return;
  fx.lastBeamTick = world.tick;
  for (const beam of world.beams) {
    for (let i = 0; i < 8; i++) {
      const h = i * 0.7;
      fx.play('muzzle', beam.x, beam.y - (is3D ? 0 : h * TILE_SIZE), { lift: h, scale: 1.4, sound: false });
    }
  }
}

/**
 * Bomba tushgan joyda yonib turgan zona (#84): har ~0,4 s da zona ichida olov (muzzle) va tutun — multfilmdek,
 * "zahar" yoki "yadro" tasviri yo'q. Ko'rinmaydigan joyda (tuman) chizilmaydi.
 */
export function fireZoneEffect(fx, is3D) {
  const world = fx.ctx.sim.world;
  if (!world.fires?.length) return;
  const step = Math.max(1, Math.round(TICKS_PER_SECOND * 0.4));
  if (fx.lastFireTick === world.tick || world.tick % step) return;
  fx.lastFireTick = world.tick;
  const r = SUPERWEAPONS.bomba.fire.radius * TILE_SIZE;
  for (const f of world.fires) {
    if (fx.pointVisible && !fx.pointVisible(f.x, f.y)) continue;
    for (let i = 0; i < 5; i++) {
      const a = (world.tick * 0.37 + i * 1.256) % (Math.PI * 2);
      const d = r * (0.25 + ((i * 0.31 + world.tick * 0.07) % 0.7));
      const x = f.x + Math.cos(a) * d;
      const y = f.y + Math.sin(a) * d;
      fx.play('muzzle', x, y, { lift: 0.2, scale: 1.3, sound: false });
      if (i % 2 === 0) fx.play('smoke', x, y - (is3D ? 0 : TILE_SIZE * 0.6), { lift: 0.6, rise: 0.5, scale: 1.4, sound: false });
    }
  }
}
