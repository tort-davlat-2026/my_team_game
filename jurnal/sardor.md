# Jurnal: Sardor (@saxobesanov2-hash) - Rossiya, birliklar

Eng yangi yozuv tepada. Shakl: [README](README.md).

## 2026-12-14 · sardor/unit-types · PR (hali ochilmagan, #19 ni kutyapti)
**Holat:** davom etyapti (1- va 2-qadam tayyor, push qilinmagan)
**Qildim:** 1-qadam: `getUnitStats` (asosiy × (100 + %) / 100, faqat `MODIFIABLE_STATS`; maxsus birlik `config.special` + standartlar `vs*`=1, `minRange`/`splash`=0, `projectiles`=1, narx `specialUnitCost`; WeakMap kesh, natija muzlatilgan), `createUnit` (+ ichki `pathIndex`, `stuckTicks`; 60 chegarasini tekshirmaydi — kontrakt §8.1). 2-qadam: `findPath` (8 yo'nalishli A*, burchak kesilmaydi, yopiq nishon → `nearestPassable`, bino ostidagi start → avval chiqish plitkasi, deterministik), `requestPath`/`processPathQueue` (`world.units.pathQueue`, 20 yo'l/tik), `formationSlots` (guruh nishon atrofida). 32 test; 20 ta eng uzun yo'l ≈ 36 ms.
**Fayllar:** src/sim/units/unitTypes.js, src/sim/units/Unit.js, src/sim/units/Pathfinding.js, tests/units/unitTypes.test.js, tests/units/Pathfinding.test.js
**Boshqalarga ta'siri:** @Savron - Issue #19: `tests/core/Simulation.test.js:197` AQSh tank narxini 200 deb qotirgan, modifier bilan 230 (ochko 430). @Salohiddin - `getUnitStats` natijasi muzlatilgan: o'zgartirish kerak bo'lsa `{ ...getUnitStats() }`; `queueUnit` narxni shundan olsin (modifierli). `getUnitStats(..., 'special').cost` sizning `specialUnitCost` dan keladi. @Fozil - AI birlik narxini `getUnitStats` dan olsin, `UNIT_STATS` dan emas.
**Keyingi qadam:** TZ 1-vazifa, 3-qadam: `updateMovement` (yo'l bo'ylab yurish, `effects.slow`, itarilish, tiqilish, bino ostidan chiqish, `formationSlots` bilan guruh).
**Davom ettirish uchun:** branch `sardor/unit-types` (lokal commit'lar d2e8f6e, 25642c9). #19 tuzatilgach: `git merge origin/main`, `npm test` → push → PR ("Depends on #19", reviewer Salohiddin). `updateMovement` da: `order` bor, `path === null` → `requestPath(world, unit, formationSlot)`, har tik boshida `processPathQueue(world)`; `unit.noPath` → idle.
**To'siq / savol:** Issue #19 (Savron). Issue #15 (Salohiddin, kuch formulasi) javobsiz.
**O'rgandim:** (Claude yozdi, Sardor tasdiqladi) TZ va kontrakt zid bo'lsa kontrakt ustun; begona fayldagi xatoni o'zim tuzatmay, SO'ROV Issue ochaman (#19); merge'dagi PROGRESS.md conflict'ida ikkala qator qoladi.

