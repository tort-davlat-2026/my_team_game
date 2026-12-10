# Savron (@Savronbek12): Yadro asosi va AQSh

Savron jamoa sardori. U Yadroning asosini (simulyatsiya sikli, xarita, kontraktlar) yozadi, davlatlarni bir o'yinga ulaydi va AQSh davlatini quradi. 0-bosqichdagi ishi butun jamoa uchun zarur, shuning uchun u eng birinchi boshlaydi.

| Narsa | Qiymat |
| --- | --- |
| Davlat | AQSh, ID `usa`, baza xaritaning shimoli-g'arbida |
| Yadro fayllari | `src/sim/core/*`, `src/view/GameScene.js`, `MapRenderer.js`, `CameraControl.js`, `src/main.js`, `src/countries/index.js`, `src/countries/_template/` |
| Loyiha fayllari | `package.json`, `vite.config.js`, ESLint, `.nvmrc`, `CONTRACTS.md`, `PROGRESS.md`, `.github/CODEOWNERS` |
| Davlat fayllari | `src/countries/usa/*` |
| Tartib | 1-vazifa: Yadro (0-bosqich va 1–2-hafta). 2-vazifa (3-hafta): AQSh |

## 1-vazifa: Yadro asosi

Sen YADRO ASOSI egasisan va jamoa uchun kontraktni yozasan. Sening ishingga 3 kishi tayanadi: nomlar, parametrlar va hodisalar aniq, to'liq va o'zgarmas bo'lishi kerak. `docs/TZ.md` dagi "O'yin qoidalari" va "Arxitektura" bo'limlarini to'liq o'qi.

**QADAM 1 — Loyiha skeleti**
- `package.json`: skriptlar `dev`, `build`, `preview`, `test` (vitest), `lint` (eslint), `tournament` (`node tools/tournament.js`), `validate` (`node tools/validate.js` — faylni Salohiddin yozadi, hozircha stub).
- `vite.config.js`: `base: './'` (GitHub Pages uchun). `.nvmrc`: 20. `.gitignore`.
- ESLint: `src/sim/**` ichida `phaser` importi, `window`, `document`, `Math.random`, `Date.now` TAQIQLANSIN (no-restricted-imports, no-restricted-globals, no-restricted-properties).
- `PROGRESS.md` (sana · kim · nima qilindi · to'siq jadvali).
- `.github/CODEOWNERS`: har papkaning egasi (`docs/TZ.md` "Arxitektura"dagi ro'yxat) + `@mamarizayev-mashrab` hamma papkalarga. Username'lar: Savron @Savronbek12, Sardor @saxobesanov2-hash, Salohiddin @alizoyka-cloud, Fozil @Jumanovv.

**QADAM 2 — CONTRACTS.md va barcha stub'lar (ENG MUHIM QADAM)**

`CONTRACTS.md` da quyidagilar to'liq yozilsin:
- Entity shakli: `{id, kind:'unit'|'building', type, owner, x, y, hp, maxHp, ...}`. Koordinata px da.
- World: `tick`, `rng`, `grid`, `entities` (Map), `countries {id: {money, alive, score, wells, controller}}`.
- Simulation API: `new Simulation({seed, countries, controllers})`, `step()`, `issueCommand(countryId, cmd)`, `getView(countryId)`, `speed`, `isOver`, `winner`.
- Buyruqlar: `MOVE{unitIds,x,y}`, `ATTACK{unitIds,targetId}`, `STOP{unitIds}`, `BUILD{type,tx,ty}`, `PRODUCE{buildingId,unitType}`, `CANCEL{buildingId}`, `ABILITY{x,y}`. Noto'g'ri buyruq rad etiladi va `commandRejected` hodisasi chiqadi (sabab bilan).
- Hodisalar: `unitCreated`, `unitKilled`, `buildingPlaced`, `buildingCompleted`, `buildingDestroyed`, `wellCaptured`, `abilityUsed`, `commandRejected`, `countryEliminated`, `gameOver`. Har birining maydonlari.
- Har bir tik ichidagi tizimlar tartibi: buyruqlar → iqtisod → qurilish/ishlab chiqarish → qobiliyatlar → harakat → jang → o'qlar → o'liklarni tozalash → g'alaba tekshiruvi.
- Modul funksiyalari: units/ (Sardor): `updateMovement(world)`, `updateCombat(world)`, `updateProjectiles(world)`, `findPath(grid, from, to)`, `createUnit(world, owner, type, x, y)`. economy/ (Salohiddin): `updateEconomy(world)`, `updateProduction(world)`, `placeBuilding(world, owner, type, tx, ty)`, `useAbility(world, owner, x, y)`, `updateAbilities(world)`. balance/: `validateCountry(config, base)`. ai/ (Fozil): `class AIController { constructor(countryId, personality, difficulty); onTick(view) -> cmd[] }`.
- Davlat sxemasi: `config.js` (id, name, colors, emblem, modifiers, special, ability, aiPersonality), `base.js` (`buildings[{type,tx,ty}]`, `walls[[tx,ty]]`, `decor[]`), `special.js` (`drawSpecial(g, colors)` — faqat `g.fillRect/fillCircle/fillTriangle`, hech narsa import qilmaydi).
- Fayl egalari jadvali.

Keyin Arxitekturadagi HAR BIR fayl uchun stub yoz: to'g'ri eksport, to'g'ri parametrlar, oddiy qiymat qaytaradi, ichida `// STUB: <egasi> almashtiradi` izohi. `_template` davlati va `countries/index.js` (4 davlat `_template` nusxasi sifatida) ham shu qadamda.
Tekshirish: `npm run dev` da bo'sh xarita ochiladi, `npm test` o'tadi, `npm run lint` toza.
Qadam oxirida jamoaga yuboriladigan qisqa xabarni yoz: "Kontrakt tayyor, nimalarga e'tibor berish kerak".

**QADAM 3 — Rng, Grid, MapGen, World**
- Rng: mulberry32, `next()`, `int(a,b)`, `pick(arr)`. Test: bir xil urug' → bir xil ketma-ketlik.
- Grid: 96×96, `passable`, `occupiedBy`, `worldToTile/tileToWorld`, `isInBaseArea(owner, tx, ty)`.
- MapGen(seed): 4 tomonga SIMMETRIK xarita (bir chorak yaratilib, aks ettiriladi): markazda ko'l, o'rmonlar, 8 neft qudug'i, 4 burchakda 24×24 baza hududi. Test: simmetriya va har bazadan har quduqqa yo'l bor (BFS).

**QADAM 4 — Simulation**
- `step()` yuqoridagi tartibda tizimlarni chaqiradi; controllerlardan buyruqlarni har tik oladi.
- Baza yuklash: `base.js` mahalliy koordinatada (0–23); o'ng bazalar uchun x, pastki bazalar uchun y aks ettiriladi. Test: 4 baza xarita ichida va bir-biriga tegmaydi.
- Ochko, davlat chiqishi (shtab hp 0), g'olib, 25 daqiqa (15000 tik) chegarasi. Har biriga test.

**QADAM 5 — Ko'rinish asosi**
- GameScene: simulyatsiyani accumulator bilan yurgizadi, tezlik x1/x2/x5/x10, pauza (Space), interpolyatsiya.
- MapRenderer: plitkalar, ko'l, o'rmon, quduqlar (egasi rangida), baza chegaralari.
- CameraControl: WASD, ekran chetlari, zoom 0.5–2, minimapdan sakrash metodi.
- URL'dan `?seed=` o'qiladi, urug' ekran burchagida ko'rinadi.

Har qadam oxirida to'xta.

## 2-vazifa: AQSh davlati (3-hafta)

Faqat `src/countries/usa/` dagi 3 faylni yozasan: `config.js`, `base.js`, `special.js` (`_template` dan nusxa olib boshla).

**O'YIN USLUBI:** "Texnologik ustunlik" — kam, lekin qimmat va kuchli texnika. Sekin boshlaydi, o'rta o'yinda kuchli.

**config.js**
- name: `'AQSh'`. colors: primary `'#3b82f6'`, secondary `'#1e3a8a'`. emblem: `'star'` (oddiy besh burchakli yulduz).
- modifiers (8 ball ichida): tank jon va zarari oshadi, tank narxi qimmatroq, piyoda biroz sekinroq. Hisob-kitobni jadval qilib ko'rsat.
- special: "Og'ir tank" — archetype `'vehicle'`, zavodda. Juda ko'p jon, sekin, piyodaga qarshi kuchsiz, bino va tanklarga kuchli. Kuchi ≤ tank × 1.6.
- ability: `'airStrike'`, radius 3, zarar ~180.
- aiPersonality: aggression 0.5, expandPriority 0.4, preferredUnits `['tank','special','artillery']`, attackWhenArmyValue 1500.

**base.js** (mahalliy koordinata 0–23)
- Ixcham baza: shtab burchakka yaqin (~tx 5, ty 5), kazarma va 2 minora markaz tomonida.
- Devorlar (≤ 40) shtabni o'raydi, markazga 2 darvoza (3 plitkadan), minoralar darvozalar yonida.
- decor: yulduz belgili ustun, vertolyot maydonchasi chizig'i (faqat bezak).

**special.js:** `drawSpecial(g, colors)` — keng korpus, ikki qator gusenitsa, uzun stvol.

**Tekshirish:** `npm run validate` da `usa` o'tadi; `npm run dev` da baza to'g'ri joyda; `npm run tournament -- --games 10` da g'alaba ulushi 15–35% (bo'lmasa, faqat modifiers'ni sozla).

## Tayyorlik mezonlari

- [ ] 2-kun oxirida `CONTRACTS.md` va barcha stub'lar `main`da, bo'sh xarita saytda ochiladi
- [ ] Sardor, Salohiddin va Fozil kontraktni o'qib, savollariga javob olgan
- [ ] Bir xil urug' bilan ikki simulyatsiya 1000 tikdan keyin aynan bir xil (test)
- [ ] Xarita simmetrik, har bazadan har quduqqa yo'l bor (test)
- [ ] Shtab yo'q qilinganda davlat chiqadi, oxirgisi g'olib (test)
- [ ] x10 tezlikda simulyatsiya to'g'ri ishlaydi
- [ ] AQSh validatordan o'tadi, turnirda 15–35%
- [ ] Har hafta oxirida jamoa uchrashuvi va `PROGRESS.md` yangilanadi
