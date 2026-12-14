// tools/validate.js — 4 davlatni validateCountry bilan tekshiradi (egasi: Salohiddin). CI ishlatadi.
// STUB: Salohiddin almashtiradi (chiroyli jadval, batafsil xatolar). Hozirgi xatti-harakat saqlanadi:
// hamma davlat o'tsa — chiqish kodi 0, aks holda 1.
import { COUNTRIES } from '../src/countries/index.js';
import { validateCountry } from '../src/sim/balance/validateCountry.js';

let failed = 0;
for (const [id, { config, base }] of Object.entries(COUNTRIES)) {
  const { ok, errors } = validateCountry(config, base);
  if (ok) {
    console.log(`✔ ${id}`);
  } else {
    failed += 1;
    console.log(`✘ ${id}`);
    for (const e of errors) console.log(`   - ${e}`);
  }
}
if (failed > 0) {
  console.log(`\n${failed} ta davlat qoidalarga mos emas.`);
  process.exit(1);
}
console.log('\nHamma davlat qoidalarga mos.');
