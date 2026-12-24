import { it, expect, vi } from 'vitest';
import { EventBus, EVENTS } from '../../src/sim/core/Events.js';
import { SoundDirector } from '../../src/view/media/Sound.js';

function setup(countryId) {
  const events = new EventBus();
  const base = { id: 1, completed: true, hp: 100 };
  const scene = { time: { now: 50 }, input: {}, sound: {} };
  const ctx = { countryId, sim: { events }, world: { buildingsOf: () => [base] } };
  const audio = new SoundDirector(scene, ctx);
  audio.play = vi.fn(() => false);
  return { audio, events, base };
}

it('alerts observers and opponents to air strikes without warning the attacker', () => {
  for (const player of [null, 'usa', 'britain']) {
    const { audio, events } = setup(player);
    events.emit(EVENTS.ABILITY_USED, { owner: 'usa', ability: 'airStrike' });
    audio.update();
    if (player === 'usa') expect(audio.play).not.toHaveBeenCalled();
    else expect(audio.play).toHaveBeenCalledWith('ogoh-havo');
  }
});

it('warns once during sustained base damage and distinguishes building loss', () => {
  const { audio, events, base } = setup('usa');
  audio.update();
  for (let i = 0; i < 5; i++) {
    base.hp--;
    events.emit(EVENTS.BASE_HIT, { owner: 'usa', buildingId: base.id, x: 10, y: 20 });
    audio.update();
  }
  expect(audio.play.mock.calls).toEqual([['ogoh-baza-hujumda']]);
  events.emit(EVENTS.BUILDING_DESTROYED, { owner: 'usa', type: 'hq' });
  audio.update();
  expect(audio.play).toHaveBeenLastCalledWith('ogoh-bino-yoqotildi');
});

it('does not queue muted air alarms', () => {
  const { audio, events } = setup(null);
  audio.settings.muted = true;
  events.emit(EVENTS.ABILITY_USED, { owner: 'usa', ability: 'airStrike' });
  expect(audio.queue).toHaveLength(0);
});
