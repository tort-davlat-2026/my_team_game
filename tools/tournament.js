// tools/tournament.js — brauzersiz AI turniri (egasi: Fozil).
// Ishlatish: npm run tournament -- --games 40 [--quick]
// STUB: Fozil almashtiradi (ulushlar jadvali, o'rtacha davomiylik, me'yor tekshiruvi).
// Hozir: N o'yinni o'tkazadi va natijani public/tournament-results.json ga yozadi.
import fs from 'node:fs';
import path from 'node:path';
import { Simulation } from '../src/sim/core/Simulation.js';
import { AIController } from '../src/sim/ai/AIController.js';
import { COUNTRIES } from '../src/countries/index.js';
import { COUNTRY_IDS, MAX_GAME_TICKS, TICKS_PER_SECOND } from '../src/sim/core/constants.js';

const args = process.argv.slice(2);
const argValue = (name, def) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] !== undefined ? Number(args[i + 1]) : def;
};
const games = argValue('--games', 10);
const quick = args.includes('--quick');
// --quick: CI uchun qisqa o'yin (5 daqiqa o'yin vaqti)
const tickLimit = quick ? 5 * 60 * TICKS_PER_SECOND : MAX_GAME_TICKS;

const wins = Object.fromEntries(COUNTRY_IDS.map((id) => [id, 0]));
const results = [];
for (let g = 0; g < games; g++) {
  const seed = 1000 + g;
  const controllers = {};
  for (const id of COUNTRY_IDS) {
    controllers[id] = new AIController(id, COUNTRIES[id].config.aiPersonality, 'normal');
  }
  const sim = new Simulation({ seed, controllers });
  while (!sim.isOver && sim.tick < tickLimit) sim.step();
  if (sim.winner) wins[sim.winner] += 1;
  results.push({ seed, winner: sim.winner, ticks: sim.tick, finished: sim.isOver });
  console.log(`O'yin ${g + 1}/${games}: urug' ${seed}, g'olib ${sim.winner ?? '-'}, ${sim.tick} tik`);
}

const out = {
  games,
  quick,
  winRates: Object.fromEntries(COUNTRY_IDS.map((id) => [id, games ? wins[id] / games : 0])),
  results,
};
const file = path.resolve('public', 'tournament-results.json');
fs.mkdirSync(path.dirname(file), { recursive: true });
fs.writeFileSync(file, JSON.stringify(out, null, 2));
console.log(`\nNatija: ${file}`);
