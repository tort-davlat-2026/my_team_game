import { COUNTRY_IDS, AI_DIFFICULTIES, MAX_GAME_TICKS } from './constants.js';
import { EVENTS } from './Events.js';
import { COMMANDS } from './Commands.js';

const VERSION = 1;
const actions = new Set(Object.values(COMMANDS));
export function validReplay(r) {
  if (r?.version !== VERSION || !Number.isInteger(r.seed) || !AI_DIFFICULTIES.includes(r.difficulty)
    || !Array.isArray(r.humans) || !r.humans.every(id => COUNTRY_IDS.includes(id))
    || !Number.isInteger(r.duration) || r.duration <= 0 || r.duration > MAX_GAME_TICKS
    || !Number.isInteger(r.final) || (!r.checks || typeof r.checks !== 'object') || !Array.isArray(r.orders)) return false;
  return r.orders.every((o, i) => Number.isInteger(o?.tick) && o.tick >= 0 && o.tick < r.duration
    && (!i || o.tick >= r.orders[i - 1].tick) && r.humans.includes(o.countryId) && actions.has(o.cmd?.type));
}

// Faqat tashqi buyruqlar yoziladi. AI har safar aynan o'sha qadamda o'zi qaror qiladi.
export class Replay {
  constructor({ seed, humans, difficulty }, playback = null) {
    this.data = playback ?? { version: VERSION, seed, humans: [...humans], difficulty, orders: [], checks: {} };
    this.playing = !!playback;
    this.index = 0;
    this.errorTick = null;
  }

  attach(sim) {
    sim.replay = this;
    sim.events.on(EVENTS.CHECKSUM, ({ tick, checksum }) => {
      if (this.playing) {
        if (this.data.checks[tick] !== checksum) this.errorTick ??= tick;
      } else this.data.checks[tick] = checksum;
    });
    sim.events.on(EVENTS.GAME_OVER, ({ tick }) => {
      const final = sim.world.checksum();
      if (this.playing) {
        if (this.data.duration !== tick || this.data.final !== final) this.errorTick ??= tick;
      } else Object.assign(this.data, { duration: tick, final });
    });
  }

  beforeStep(tick, queue) {
    const orders = this.data.orders;
    if (this.playing) {
      while (orders[this.index]?.tick === tick) {
        const { countryId, cmd } = orders[this.index++];
        queue.push({ countryId, cmd });
      }
    } else {
      for (const { countryId, cmd } of queue) {
        orders.push({ tick, countryId, cmd: { ...cmd, ...(cmd.unitIds ? { unitIds: [...cmd.unitIds] } : {}) } });
      }
    }
  }
}
