import { expect, it, vi } from 'vitest';
import { drawDamage } from '../../src/view/damageFx.js';

function render(props, tick = 10) {
  const g = { fillCircle: vi.fn(), fillStyle: vi.fn(), fillTriangle: vi.fn() };
  drawDamage(g, { kind: 'unit', archetype: 'vehicle', id: 2, maxHp: 100, hp: 20, ...props }, 50, 60, 1, tick);
  return g;
}

it.each([{ hp: 0 }, { hp: 71 }, { archetype: 'infantry' },
  { kind: 'building', completed: false }, { kind: 'building', completed: true, type: 'wall' },
])('effekt chizilmaydi: %o', props => {
  expect(render(props).fillStyle).not.toHaveBeenCalled();
});

it.each([{ kind: 'building', completed: true }, { kind: 'unit' }])('shikast va tiklanish: %o', props => {
  const critical = render(props);
  expect(critical.fillTriangle).toHaveBeenCalled();
  expect(critical.fillCircle.mock.calls).not.toEqual(render(props, 11).fillCircle.mock.calls);
  for (const hp of [35, 70]) {
    const damaged = render({ ...props, hp });
    expect(damaged.fillTriangle).not.toHaveBeenCalled();
    expect(damaged.fillCircle.mock.calls.length).toBeGreaterThan(0);
    expect(damaged.fillCircle.mock.calls.length).toBeLessThan(critical.fillCircle.mock.calls.length);
  }
});
