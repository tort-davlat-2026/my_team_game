# CONTRACTS.md — modullar orasidagi kelishuv (API)

Versiya: **1.29** · 2026-12-22 (o'zgarishlar ro'yxati — oxirida)

Modullar orasidagi API qo'llanmasi: bu yerdagi **nomlar, parametrlar, maydonlar va hodisalar** kodda ham shunday.
Istalgan a'zo o'zgartirishi mumkin: API'ni o'zgartirsangiz, chaqiruvchi kodni, testlarni va shu faylni birga yangilang.
Matndagi ism, "Egasi" ustuni, "SO'ROV" va "qonun" havolalari tarix uchun qolgan: hozir fayl egaligi yo'q.

`tests/contract.test.js` kontraktni avtomatik tekshiradi: u doim o'tishi shart.

---

## 1. Asosiy qoidalar

- `src/sim/**` — sof JavaScript. **Taqiqlangan:** `phaser` importi, `window`, `document`, `Math.random()`, `Date.now()`, `performance` (ESLint ushlaydi).
- Tasodif faqat `world.rng` dan: `world.rng.next()`, `world.rng.int(a, b)`, `world.rng.pick(arr)`.
- Vaqt faqat tiklarda: soniyasiga **10 tik** (`TICKS_PER_SECOND`). Soniyani tikka: `secondsToTicks(s)` (`src/sim/core/World.js`).
- Barcha raqamlar `src/sim/core/constants.js` da. Yangi raqam kerak bo'lsa — shu faylga qo'shing.
- Davlat ID'lari faqat: `'usa'`, `'russia'`, `'britain'`, `'uzbekistan'`, `'germany'` (`COUNTRY_IDS`).
- Koordinatalar: entity `x, y` — **piksel** (birlik/bino markazi). Plitka `tx, ty` — butun son. 1 plitka = 32 px. Xarita hozir 256×256 plitka = 8192×8192 px — o'lcham `src/xarita/xarita.js` da belgilanadi (§5.2). Kodda 96/24 yozilmaydi: faqat `MAP_TILES`, `MAP_PX`, `BASE_SIZE`.
- Simulyatsiyani o'zgartirish faqat `sim.issueCommand(countryId, cmd)` orqali. Natijalar `sim.events.on(name, fn)` orqali.
- `src/view/**` faqat chizadi va kiritishni o'qiydi. `sim.world` ni **faqat o'qiydi**, hech qachon o'zgartirmaydi.

---

## 2. Simulation API (`src/sim/core/Simulation.js`, Savron)

```js
import { Simulation } from './sim/core/Simulation.js';
const sim = new Simulation({ seed, countries, controllers });
```

| A'zo | Tavsif |
| --- | --- |
| `new Simulation({seed = 1, countries = COUNTRIES, controllers = {}})` | `countries`: `id → {config, base, drawSpecial}` (standart `src/countries/index.js`). `controllers`: `id → {onTick(view) → cmd[]}` yoki `null` (odam o'yinchi). Har davlat avval `validateCountry` dan o'tadi; o'tmasa `Error` (sabablar bilan). |
| `sim.step()` | 1 tik. O'yin tugagan bo'lsa hech narsa qilmaydi. |
| `sim.issueCommand(countryId, cmd)` | Buyruqni navbatga qo'yadi, **keyingi `step()` boshida** bajariladi. `true` qaytaradi. Rad etilsa `commandRejected` hodisasi. |
| `sim.getView(countryId)` | Boshqaruvchi uchun dunyo **nusxasi** (pastda). |
| `sim.events` | `EventBus`: `on(name, fn) → unsubscribe`, `off(name, fn)`. |
| `sim.world` | `World` (faqat o'qish uchun — view renderlari shu yerdan chizadi). |
| `sim.speed` | Ko'rinish tezligi (1, 2, 5, 10). Simulyatsiya buni ishlatmaydi, `GameScene` o'rnatadi. |
| `sim.tick` | Joriy tik (getter). |
| `sim.isOver` | O'yin tugadimi (getter). |
| `sim.winner` | G'olib ID yoki `null` (getter). |
| `sim.destroy()` | Obunalarni tozalash. |

### Jang yozuvi

`src/sim/core/Replay.js` ichidagi `new Replay({seed, humans, difficulty}, playback = null).attach(sim)` yozishni yoki takrorlashni ulaydi.
`beforeStep(tick, queue)` AI qadamidan oldin odamlarning buyruqlarini tartib bilan yozadi yoki tiklaydi. AI o‘sha urug‘ va qiyinlikda qayta ishlaydi.
Qayta ko‘rishda `sim.issueCommand` tashqi buyruqni rad etadi. `replay.data` ichida
`version, seed, humans, difficulty, orders[{tick,countryId,cmd}], checks, duration, final` bor.
`checks` har besh soniyadagi nazorat yig‘indilarini qadam raqami bo‘yicha saqlaydi. `errorTick` birinchi farq yoki `null`.
`GameScene` ga `{replay}` berilsa kuzatuvchi rejimi ochiladi. `src/view/replayStore.js` oxirgi tugagan jangni brauzerda saqlaydi.
Bir-biriga mos kelmaydigan qoidalar yangilanganda yozuvning `VERSION` raqamini oshiring.

### 2.1. Har tik ichidagi tartib (`step()`) — O'ZGARMAYDI

| # | Bosqich | Kim | Funksiya |
| --- | --- | --- | --- |
| – | `prevX/prevY ← x/y` (interpolyatsiya uchun) | Savron | `Simulation.step` |
| 0 | Boshqaruvchilardan buyruqlar (COUNTRY_IDS tartibida) | Savron | `controller.onTick(view)` |
| 1 | **Buyruqlar** (navbat tartibida) | Savron | `processCommand` |
| 2 | **Iqtisod** (daromad, quduqlar) | Salohiddin | `updateEconomy(world)` |
| 3 | **Qurilish / ishlab chiqarish** | Salohiddin | `updateProduction(world)` |
| 4 | **Qobiliyatlar** | Salohiddin | `updateAbilities(world)` |
| 5 | **Harakat** | Sardor | `updateTransport(world)`, `updateMovement(world)`, `syncPassengers(world)` |
| 6 | **Jang** (birliklar va minoralar) | Sardor | `updateCombat(world)` |
| 7 | **O'qlar** | Sardor | `updateProjectiles(world)` |
| 8 | **O'liklarni tozalash**, keyin **tuman** (kim nimani ko'radi) | Savron | `removeDead()`, `updateVision(world)` |
| 9 | `tick += 1`, **ochko** va **g'alaba tekshiruvi** | Savron | `updateScores()`, `checkVictory()` |

**Muhim:** hech bir tizim entity'ni o'zi o'chirmaydi. Zarar beruvchi `target.hp` ni kamaytiradi va `target.lastAttackerId`, `target.lastAttackerOwner` ni yozadi. O'chirish, hodisa va ochko — 8-bosqichda Yadroda.

---

## 3. World (`src/sim/core/World.js`, Savron)

| Maydon | Turi | Tavsif |
| --- | --- | --- |
| `seed` | number | Urug' |
| `tick` | number | Joriy tik (0 dan) |
| `rng` | `Rng` | Yagona tasodif manbai |
| `grid` | `Grid` | Plitkalar (pastda) |
| `roads` | `object[]` | `generateMap` qaytaradigan yo'llar ro'yxati. Har bir yo'l `{points: [x, y][], dirt: boolean}` shaklida. Nuqtalar plitka birligida. Tuproq yo'lda `dirt` qiymati `true`. 2D, 3D va radar shu ro'yxatni o'qiydi. |
| `entities` | `Map<id, entity>` | Barcha birlik va binolar. Aylanish tartibi = qo'shilish tartibi (determinizm uchun) |
| `projectiles` | `object[]` | Uchayotgan o'qlar (Sardor) |
| `wells` | `object[]` | `WELL_COUNT` ta quduq: `{id, tx, ty, home, owner, captureOwner, captureProgress}`; `home` — uy qudug'i bo'lsa davlat ID'si, aks holda null (§5.4) |
| `ruins` | `object[]` | **Garnizon binolari** `{id, kind:'ruin', style, tx, ty, w, h, x, y, hp, maxHp, owner, garrison: unitId[]}`. `style` ko‘rinish va xizmatni belgilaydi. Ichida piyoda bor `relay` 15 plitka radiusda kuzatadi. `garage` 4 plitka ichidagi o‘z yer texnikasiga so‘nggi zarbadan 5 soniya o‘tgach har soniyada 2,5% jon qaytaradi. `healEntity` tiklanish manbalarini jamlamaydi. Oxirgi piyoda chiqsa xizmat to‘xtaydi va tuman odatdagi muddatda qaytadi. `relay` — aloqa posti, `garage` — garaj, `ruin` — xaroba. `world.getEntity(id)` manfiy id'ni shu yerdan topadi. Plitkalari `TERRAIN.RUIN` (o'tib bo'lmaydi). `owner` — ichidagilarning davlati yoki `null` |
| `supplies` | `object[]` | Ta'minot omborlari (Q2, §3.3): `{id, kind, tx, ty, w, h, boxes, home, loaderId}` |
| `countries` | `{id: CountryState}` | Davlatlar holati |
| `units` | `object` | **Sardorning** ichki joyi (masalan `world.units.pathQueue`, `world.units.spatialHash`). Boshqalar tegmaydi |
| `economy` | `object` | **Salohiddinning** ichki joyi (masalan faol qobiliyatlar ro'yxati). Boshqalar tegmaydi |
| `events` | `EventBus` | Hodisalar |
| `nextId` | number | Keyingi id. Entity uchun `addEntity` o'zi oladi; o'q kabi entity bo'lmagan narsalar `world.nextId++` bilan oladi (id'lar hech qachon takrorlanmaydi) |
| `over`, `winner` | bool, string\|null | Natija |

Metodlar: `addEntity(fields) → entity` (id, prevX, prevY, effects, lastAttacker* ni o'zi qo'yadi), `getEntity(id)`, `removeEntity(id)` (faqat Yadro va eliminate), `unitsOf(owner)`, `buildingsOf(owner)`, `emit(name, payload)` (`tick` ni o'zi qo'shadi).

### 3.1. CountryState — `world.countries[id]`

| Maydon | Kim yozadi | Tavsif |
| --- | --- | --- |
| `id`, `config`, `controller` | Yadro | `config` — davlatning `config.js` |
| `money` | Salohiddin | Pul (boshida 300). Kasr bo'lishi mumkin; ko'rsatishda `Math.floor` |
| `unlimitedMoney` | Yadro | `true` — `UNLIMITED_MONEY.countries` dagi davlat (hozir `germany`): boshida va har tik oxirida (`refillUnlimitedMoney`, 8-qadamdan keyin) puli `UNLIMITED_MONEY.amount` gacha to'ldiriladi; to'ldirish `moneyCollected` ga kirmaydi. `getView` ham beradi; ekranda pul o'rniga `∞` (qonun 01, 20-band) |
| `alive` | Yadro | Devordan boshqa birorta binosi (qurilayotgani ham) qolmasa `false` (qonun 03, 10-band). Shtab yo'qligi yengilish emas: quruvchi uni qayta quradi (`hq.cost` = 500), shtabsiz quruvchi chiqmaydi va general kuchi yo'q (`noHq`) |
| `stats` | Yadro (hodisalardan) | `{unitsBuilt, unitsLost, unitsKilled, buildingsBuilt, buildingsLost, buildingsKilled, moneyCollected}` — natija jadvali (qonun 03, 11-band). Boshlang'ich baza kiradi, devor kirmaydi; `moneyCollected` — faqat topilgan pul (`earn`), qaytarilgan pul emas |
| `score` | Yadro | `armyValue + killValue + wells × 50` (har tik) |
| `wells` | Yadro | Egallangan quduqlar soni (`well.owner` dan hisoblanadi) |
| `armyValue` | Yadro | Tirik birliklar `cost` yig'indisi |
| `killValue` | Yadro | Yo'q qilingan dushman birlik/binolari qiymati |
| `abilityCooldown` | Salohiddin | Qobiliyat qayta tiklanishigacha qolgan **tiklar** |
| `rank`, `rankXp`, `powerPoints` | Yadro (`GeneralPowers.js`) | General unvoni 1..5, davlat tajribasi (faqat dushman birlik/binosini yo'q qilishdan, `xpValueOf`; strategik qurol binosi `RANK.SUPERWEAPON_XP`), kuch sotib olish ochkosi. Chegaralar `RANK.XP`, ochkolar `RANK.POINTS` (qonun 03, 4-band). Boshida 1-unvon, 1 ochko |
| `powers`, `powerCooldowns` | Yadro (`GeneralPowers.js`) | `{power: daraja}` va `{power: qolgan tiklar}` — `GENERAL_POWERS` kalitlari. `UNLOCK_ALL` davlatida hamma kuch eng yuqori darajada (`powerLevel`). Kam energiyada taymer to'xtaydi; yengilganda 0 |
| `power` | Yadro (`updatePower`) | `{produced, used}` — faqat **qurib bo'lingan** binolar `BUILDING_STATS[type].power` yig'indisi (+ — beradi, − — yeydi). O'zgarsa `powerChanged` |
| `decor` | Yadro | Bezaklar xarita koordinatasida `{kind, tx, ty, w, h}` |

### 3.2. Quduq — `world.wells[i]`

`{id: 0..7, tx, ty, owner: id|null, captureOwner: id|null, captureProgress: tiklar}`.
Egallash: tadqiqotdan keyin CAPTURE olgan oddiy piyoda quduqdan 2 plitka ichida 25 soniya (250 tik) tursa va yaqinda dushman bo'lmasa → `owner` o'zgaradi, `wellCaptured` chiqadi, egasiga bir martalik `WELL_CAPTURE_BONUS` (250) (`updateEconomy`).
To'lov (qonun 01, 11-band): har `WELL_PAYOUT_SECONDS` (12 s) da har quduq egasiga `WELL_PAYOUT` (50).

### 3.3. Ta'minot ombori — `world.supplies[i]` (Q2, qonun 01, 7–9-band)

`{id, kind: 'big'|'pile'|'small', tx, ty, w, h, boxes, home: id|null, loaderId: unitId|null}`.
- Joyini `MapGen` beradi (har chorakda: uy katta ombori, kengayish katta ombori, markaz tomonda kichik uyum; simmetrik). Ombor plitkalari `grid` da **manfiy** id bilan band: `supplyGridId(s) = -(s.id + 1)` (`World.js`).
- 1 quti = `SUPPLY.BOX_VALUE` (20). Yig'uvchi `SUPPLY.COLLECTOR_BOXES` (4) quti oladi: har quti `BOX_LOAD_SECONDS`, markazda `UNLOAD_SECONDS` dan keyin pul.
- Bir omborda bir vaqtda **bitta** yig'uvchi yuklaydi (`loaderId`). Kichik uyum/`pile` tugasa ro'yxatdan o'chadi va plitkasi bo'shaydi; katta ombor `boxes: 0` bilan qoladi.

---

### Strategik qurol (03, 7–9-bandlar)

Zavod → techCenter (600, 1 200 HP, −2, 3×3) → superweapon (1 250, 2 000 HP, −10, 4×4).
Ikkala yangi bino ham davlatga bittadan. Tanlov config.superweapon orqali qilinadi.
world.superweapons va har bir getView(id).superweapons elementi
`{ownerId, buildingId, weapon, readyTick, ready, paused}`. View nusxa oladi. Qolgan vaqt
`max(0, readyTick - tick)` tik. Energiya kamaysa hisob to‘xtaydi, tayyor qurol ham otilmaydi.
Bino sotib yuborilsa yoki yo‘q qilinsa yozuv o‘chadi. Qurilish boshlanganidan bino atrofi
SUPERWEAPON_REVEAL (3 plitka) hammaga ko‘rinadi. Ishlatilgach taymer qayta boshlanadi.

SUPERWEAPONS qiymatlari: nur 240 s, 10 s davomida 200/s (r 1,5), zalp 300 s,
9 zarba (r 6 ichida, har biri r 5 da 75 va r 1 da qo‘shimcha 250), bomba 360 s,
r 0 dan 6 gacha 1 750 dan 150 gacha chiziqli kamayadi. Masofa bino chetigacha o‘lchanadi.
O‘z birliklariga zarar tegmaydi. Zirh umumiy jang qoidasi bilan hisoblanadi.

## 4. Entity shakli

### 4.1. Umumiy maydonlar (har bir entity)

| Maydon | Tavsif |
| --- | --- |
| `id` | Butun son, 1 dan (Yadro beradi) |
| `kind` | `'unit'` \| `'building'` |
| `type` | birlik: `UNIT_TYPES` (`'infantry'\|'tank'\|'artillery'\|'special'\|'builder'\|'collector'\|'ship'`); bino: `BUILDING_TYPES` (`'hq'\|'powerPlant'\|'barracks'\|'supplyCenter'\|'factory'\|'tower'\|'wall'\|'port'\|'techCenter'\|'superweapon'`). Birlikda `naval` (true — kema, faqat suvda) |
| `owner` | Davlat ID |
| `x`, `y` | Markaz, piksel |
| `prevX`, `prevY` | Oldingi tikdagi joy (Yadro yozadi; view interpolyatsiya qiladi) |
| `hp`, `maxHp` | Jon |
| `lastAttackerId`, `lastAttackerOwner` | Oxirgi zarar bergan (ochko uchun; jang yozadi) |
| `healedTick` | Oxirgi tuzatilgan tik. **Davolash manbalari qo'shilmaydi** (`HEALING.STACK` false, qonun 01, 16-band): har uzluksiz tuzatish (`World.healEntity`) bir tikda bitta — quruvchi/bino ta'miri → general kuchi → veteran → aerodrom tartibida birinchisi oladi |
| `effects` | Qobiliyat ta'sirlari (Salohiddin yozadi, Sardor hisobga oladi, `untilTick` o'tgach Salohiddin o'chiradi):<br>`slow: {factor, untilTick}` — **tezlik ko'paytuvchisi** (0.5 = 50% sekin, freeze);<br>`hidden: {untilTick}` — dushman nishonga ololmaydi (camouflage);<br>`armor: {bonus, untilTick}` — qo'shimcha zirh ulushi 0..1 (fortify) |

### 4.2. Birlik (`kind: 'unit'`) — `createUnit` yaratadi

| Maydon | Tavsif |
| --- | --- |
| `archetype` | `'infantry'` \| `'vehicle'` |
| `tags` | **Teglar** (R-1, Generals KindOf analogi): `UNIT_TAGS[type]` yoki maxsus birlikda `getUnitStats(...).tags`. Nomlar `UNIT_TAG_NAMES`: `infantry`/`vehicle`, `air`, `jet`, `naval`, `submarine`, `worker`, `builder`, `harvester`, `heavy` (tank zirhi), `crusher`, `hero`, `capturer` (quduq/bino egallaydi), `garrison` (xarobaga kiradi). Tekshirish: `hasTag(unit, tag)` — yadro `type === '...'` o'rniga shuni ishlatadi |
| `cost`, `damage`, `range`, `speed` | `getUnitStats` dan (modifierlar qo'llangan). damage — soniyasiga, range — plitka, speed — plitka/soniya |
| `order` | `null` \| `{type:'move', x, y}` \| `{type:'attackMove', x, y}` \| `{type:'attack', targetId}` \| `{type:'hunt'}` (§6 HUNT). Buyruqlar yozadi; istisno — birlikni **yaratgan** tizim boshlang'ich buyruqni yozishi mumkin (`updateProduction` rally, `mobilize`, `spawnStressArmy`) |
| `path` | `null` yoki `[{tx,ty}, ...]`. Buyruq kelganda `null` bo'ladi → harakat tizimi qayta hisoblaydi |
| `targetId` | Joriy nishon yoki `null` |
| `xp`, `veterancy` | Jang tajribasi va daraja (0–3). Chegaralar va bonuslar: 02-5, VETERANCY |
| `lastDamageTick` | Oxirgi zarar tiki yoki null. 2–3-daraja 5 soniyadan so'ng 10 jon/s tiklaydi |
| `clip`, `ammo`, `reloadUntilTick` | **Magazin** (qonun 02, 3-band): `clip` — o'qdon (`UNIT_STATS[type].clip`, 0 — cheksiz; reaktivda `JET.AMMO`), `ammo` — qolgan o'q, bo'shagach `reloadUntilTick` gacha otmaydi (`reloadSeconds`; sikl = (clip − 1) × zarba oralig'i + reload). Reaktiv faqat aerodromda to'ldiradi (`flight.ammo` yo'q — endi `unit.ammo`). Ko'rinish: o'q pips — Fozil |
| `cooldown` | Keyingi o'q uchun qolgan vaqt, oddiy birlik tiklarida. Daraja tezligi bilan kamayadi |
| `angle` | Qarash burchagi, radian (chizish uchun) |
| `task` | Ishchi vazifasi (`WORKER_TYPES`, Q2) yoki `null`. Quruvchi: `{type:'build'\|'repair', buildingId, tries}`; yig'uvchi: `{type:'collect', state:'toSupply'\|'loading'\|'toCenter'\|'unloading', supplyId, centerId, timer}`. `MOVE`/`ATTACK_MOVE`/`STOP` uni `null` qiladi |
| `carry` | Yig'uvchidagi quti soni (0..`COLLECTOR_BOXES`) |
| `garrisonId` | Xaritadagi garnizonda manfiy id, mashina ichida musbat id, tashqarida `null`. Garnizondagi askar qo‘shimcha masofadan otadi. Mashinadagi piyoda alohida ko‘rmaydi, otmaydi, nishon bo‘lmaydi va faqat tushirilgach yuradi. |
| `passengers?` | Yig‘uvchidagi piyodalar id ro‘yxati. `order.boardId` minishga ketayotgan piyodada, `order.escortId` kuzatuvchida bo‘ladi. |

Ishchilar (`builder`, `collector`) qurolsiz (`damage: 0`): jang qilmaydi, `ATTACK` ularni tashlab ketadi, `armyValue` va ochkoga kirmaydi, lekin `UNIT_CAP` ga kiradi.

Sardor o'z ichki maydonlarini qo'shishi mumkin (masalan `pathIndex`, `stuckTicks`, `pushX/pushY`) — ularni boshqalar ishlatmaydi. Yuqoridagilar o'zgarmaydi.

### 4.3. Bino (`kind: 'building'`) — `createBuilding` yaratadi

| Maydon | Tavsif |
| --- | --- |
| `tx`, `ty`, `w`, `h` | Chap-yuqori plitka va o'lcham (plitka). `x, y` — markaz |
| `completed` | Qurib bo'lindimi |
| `buildProgress` | 0..1 |
| `queue` | Ishlab chiqarish navbati: `['tank', 'infantry', ...]` (ko'pi bilan `PRODUCTION_QUEUE_MAX`) |
| `produceProgress` | Navbatdagi birinchi birlik uchun o'tgan tiklar |
| `rallyX`, `rallyY` | Yangi birlik boradigan nuqta (piksel) yoki `null`. `SET_RALLY` bilan o'rnatiladi (§6) |
| `capture` | `{owner, progress}` — egallanayotgan bo'lsa (§6 CAPTURE buildingId), aks holda `null`/yo'q |
| `armor` | Zirh ulushi 0..1 (fortify) |
| `cooldown`, `targetId` | Minora uchun (Sardor). Minora energiya kamomadida, sotilayotganda va chala bo'lsa otmaydi |
| `selling` | `null` yoki `{untilTick, refund}` — sotilyapti (SELL), shu tikda o'chadi va `refund` qaytadi |

Bino plitkalari `grid.occupiedBy` da bino `id` si bilan band. `removeEntity` ularni bo'shatadi.

### 4.4. O'q — `world.projectiles[i]` (Sardor)

`{id, owner, sourceId, sourceType, x, y, prevX, prevY, targetId|null, tx, ty, speed, damage, splash, forced?}`. Faqat majburiy otishda `forced: true`. `tx, ty` — mo'ljal (piksel), `splash` — plitka radiusi (0 = bitta nishon).

- `sourceType` — otgan birlik/bino turi (`'tank'`, `'artillery'`, `'special'`, `'tower'`...). Zarar ko'paytuvchisi o'q **tekkan paytda** nishon turiga qarab olinadi; UnitRenderer o'q/snaryad/raketani shu bilan farqlaydi.
- `id` = `world.nextId++`; `prevX/prevY` ni **`updateProjectiles` (Sardor)** har tik yozadi (Yadro faqat `entities` uchun yozadi).

---

## 5. Grid (`src/sim/core/Grid.js`, Savron)

| Metod | Tavsif |
| --- | --- |
| `width`, `height` | 96 |
| `terrain` | `Uint8Array`, `TERRAIN.GRASS=0`, `WATER=1`, `FOREST=2`, `CLIFF=3` (tepalik qoyasi), `RUIN=4` (xaroba), `BRIDGE=5` (ko'prik). Quruqlik birligi `GRASS` va `BRIDGE` dan o'tadi; bino faqat `GRASS` ga |
| `navalView()` | Kema qatlami: shu grid'ning ko'rinishi, unda `WATER` va `BRIDGE` o'tiladi (bino band qilishi umumiy) |
| `layerFor(unit)` | `unit.naval` bo'lsa — `navalView()`, aks holda grid'ning o'zi. Yo'l, harakat, joylashuv shu qatlamda |
| `inBounds(tx, ty)` | Xarita ichidami |
| `terrainAt(tx, ty)` | Plitka turi (tashqarida −1) |
| `isWalkableTerrain(tx, ty)` | Relyef bo'yicha o'tsa bo'ladimi (binolarsiz) |
| `passable(tx, ty)` | O't **va** bino yo'q — birlik o'ta oladi |
| `occupantAt(tx, ty)` | Bino id yoki 0 |
| `isAreaFree(tx, ty, w, h)` | Bino qo'yish uchun bo'shmi |
| `occupy(tx, ty, w, h, id)`, `release(tx, ty, w, h, id)` | Band qilish / bo'shatish |
| `worldToTile(x, y)` | → `{tx, ty}` |
| `tileToWorld(tx, ty)` | → `{x, y}` plitka markazi |
| `baseOrigin(owner)` | Baza hududining chap-yuqori plitkasi |
| `isInBaseArea(owner, tx, ty)` | 24×24 baza hududidami |
| `localToMap(owner, lx, ly, w, h)` | `base.js` koordinatasini xaritaga o'giradi |
| `regionOf(tx, ty)` | **Yo'l hududi** (A-1): o'zaro o'tib boriladigan plitkalar bitta raqam, o'tib bo'lmaydigan — −1. Kesh bino qo'yilganda/olinganda (`occupy`/`release` → `invalidateRegions`) yangilanadi; kema qatlami o'z keshi bilan. `findPath` hududlar har xil bo'lsa darhol `null` qaytaradi (A* ishlamaydi) |
| `nearestPassable(tx, ty, maxRadius?)` | Eng yaqin o'tiladigan plitka `{tx, ty}` yoki `null` (deterministik) |

### 5.1. Geometriya (`src/sim/core/geometry.js`, Savron)

| Funksiya | Qoida |
| --- | --- |
| `distanceTo(x, y, target)` | Masofa, px. **Birlikkacha — markazdan markazgacha. Binogacha — bino to'rtburchagining eng yaqin nuqtasigacha** (ichida 0). Jang, minora, AI va qobiliyatlar shuni ishlatadi |
| `isHidden(entity, tick)` | `effects.hidden.untilTick > tick` |

Burchaklar: `usa` — shimoli-g'arb, `russia` — shimoli-sharq (x aks), `britain` — janubi-g'arb (y aks), `uzbekistan` — janubi-sharq (ikkalasi). `germany` shimolda, x bo'yicha xarita kengligining choragiga suriladi (`fifthBase: true`).

---

### 5.2. Xarita rejasi (`src/xarita/xarita.js`, o'qituvchi)

Bu faylda xarita sozlanadi: kattalik, zona (baza) o'lchami, ko'l, o'rmon, quduqlar.
`constants.js` shu fayldan `MAP_CONFIG`, `MAP_TILES`, `MAP_PX`, `BASE_SIZE`, `MAPGEN`, `WELL_COUNT` ni oladi;
`src/sim/core/mapConfig.js` (`validateMapConfig`, `assertMapConfig`) rejani tekshiradi — xato bo'lsa o'yin aniq o'zbekcha xabar bilan to'xtaydi.

| Sozlama | Ma'nosi | Chegara |
| --- | --- | --- |
| `mapTiles` | Xarita tomoni (plitka) | 64..256, juft |
| `zoneSize` | Davlat zonasi tomoni (= `BASE_SIZE`) | 16..xarita yarmi − 16 |
| `zoneOffset` | Zona burchakdan qancha ichkarida (= `ZONE_OFFSET`) | 0..yarmi − zona − 12 |
| `zoneClearMargin` | Zona atrofida o'rmonsiz chiziq | 0..8 |
| `lakeRadius` | Markaziy ko'l (0 — yo'q) | 0..yarmi − (zoneOffset + zona) − 4 |
| `ponds`, `pondRadiusMin/Max` | Mayda ko'llar (chorakda) | 0..10; 1..8 |
| `trees` | Yakka daraxtlar (chorakda, o'tib bo'lmaydi) | 0..300 |
| `forestClusters`, `forestClusterMin/Max` | O'rmon bo'laklari (chorakda) | 0..40; 1..100 |
| `centerCorridor` | O'rta chiziqlarda o'rmonsiz yo'lak | 0..8 |
| `wellsPerQuadrant`, `wellMinDistFromZone`, `wellMinDistBetween` | Quduqlar | 1..4; 2..30; 3..30 |
| `clouds` | Bulutlar (faqat bezak, `CloudRenderer`) | 0..60 |
| `fogOfWar` | Tuman yoqilganmi (§5.3) | true / false |
| `startExplored` | Xarita boshidan `EXPLORED` (relyef ma'lum, dushman ko'rinmaydi) yoki faqat o'z hududi (§5.3) | true / false |
| `startWith` | Boshlanish (§5.4): `'shtab'` — faqat shtab, `'baza'` — base.js dagi tayyor baza | 'shtab' / 'baza' |
| `plateau`, `cliffDistance`, `cliffThickness` | Zona tepalikda: atrofida qoya (`TERRAIN.CLIFF`), zonadan `cliffDistance` uzoqda | true/false; 3..10; 1..4 |
| `ramps`, `rampWidth` | Tepalikka kirish yo'llari: 1 — diagonal (markazga), 2 — ikki yon, 3 — hammasi | 1..3; 3..8 |
| `homeWell` | Uy qudug'i: tepalik ichida, zona yonida, boshidan shu davlatniki (`well.home`) | true / false |
| `ruins` | Har chorakdagi egasiz garnizon binolari soni | 0..12 |
| `zoneBorders` | Zona atrofida rangli to'rtburchak chizilsinmi (`MapRenderer`) | true / false |
| `baseWalls` | `base.js` dagi devorlar quriladimi (boshida ham, AI rejasida ham). `false` — baza ochiq (`BASE_WALLS`) | true / false |
| `riverWidth` | Xoch shaklidagi ikki daryo eni (juft son; 0 — daryo yo'q) | 0..24 |
| `bridges` | Har daryo yarmidagi ko'priklar soni | 1..4 |

Xarita doim 4 tomonga simmetrik (adolat). O'quvchilar bu faylga tegmaydi; kod `MAP_TILES`/`BASE_SIZE`/`ZONE_OFFSET` qiymatiga tayanmasligi kerak (xarita o'zgarishi mumkin). Zona joyi faqat `grid.baseOrigin(id)` va `grid.localToMap(...)` dan olinadi — `0` yoki burchak qotirib yozilmaydi.
**Sakkiz ko'prik** rejasida (`src/xarita/vodiy.js`) asfalt yo'llar bazalarni ko'priklar bilan bog'laydi.
Yo'l yelkalari va garnizonlarning kirish joylari ochiq qoladi. Yo'l harakat tezligi yoki qurilish qoidalarini o'zgartirmaydi.
Xarita o'lchami, zona yoki ko'priklar joyi rejaga mos kelmasa, generator oddiy xarita yaratadi va `roads` bo'sh bo'ladi.

Tekshirish: `npm run xarita [-- urug']` (`tools/xarita.js`) — xaritani terminalda chizadi, bazalar zonaga sig'ishini tekshiradi.

### 5.3. Tuman — fog of war (`src/sim/core/Vision.js`)

Qoida **hamma davlat uchun bir xil** (odam ham, AI ham). `FOG.ENABLED` = `xarita.js` dagi `fogOfWar`.

- `world.vision[id]` — `Uint8Array(width × height)`, indeks `ty × width + tx`: `FOG.HIDDEN` (0, hali ko'rilmagan), `FOG.EXPLORED` (1, ilgari ko'rilgan), `FOG.VISIBLE` (2, hozir ko'rinadi). Tuman o'chiq — `world.vision = null`.
- Ko'rish radiusi: birlik — `max(FOG.UNIT_SIGHT_MIN, range + FOG.UNIT_SIGHT_BONUS)`, bino — `FOG.BUILDING_SIGHT[type]` (+ yarim o'lchami). Har tik oxirida `updateVision(world)` birlik, bitgan bino va quduqning ko'rish radiusini `FOG.CLEAR_FACTOR` (1,5) ga ko'paytiradi, so'ng bino uchun yarim o'lchamni qo'shadi.
- `isVisibleTo(world, viewerId, entity)` — dushman entity hozir ko'rinadimi (o'ziniki — doim; tuman o'chiq yoki `viewerId` null — doim `true`). `tileVisibleTo`, `tileExploredBy`, `sightOf` ham eksport.
- **getView** dushmanning ko'rinmaydigan birlik va binolarini bermaydi; `view.fog` — o'z tuman massivi (faqat o'qish). Quduqlar (joyi va egasi) doim ko'rinadi.
- **ATTACK** ko'rinmayotgan dushmanga — `badTarget`. Qobiliyat (ABILITY) nuqtaga beriladi — tumanga ham mumkin.
- **Boshlanish:** `FOG.START_EXPLORED` (`xarita.js` dagi `startExplored`) — butun xarita boshidan `EXPLORED` (Generals'ning onlayn o'yinidagidek: relyef ma'lum, dushman faqat ko'rilganda). O'chiq bo'lsa — faqat o'z hududi (zona va tepalik, qoyasi bilan) boshidan `EXPLORED`. O'z quduqlari (uy qudug'i va egallanganlar) atrofi `FOG.WELL_SIGHT` radiusda ko'rinadi.
- **Q2 (qonun 02, 12-band):** plitka oxirgi ko'rilgandan keyin `FOG.LINGER_SECONDS` (5) ochiq turadi (`world.visionUntil`); qurilayotgan bino faqat o'z maydonini ochadi; yengilgan davlatga butun xarita `VISIBLE` (u kuzatuvchi). **Arvoh:** `world.ghosts[viewerId]` — `Map(binoId → {id, owner, type, tx, ty, w, h, x, y, hp, maxHp, completed, buildProgress})`, dushman binosi ko'ringan har tikda yangilanadi; joy qayta ko'rilganda bino yo'q bo'lsa o'chadi. `ghostsOf(world, viewerId)` — hozir ko'rinmaydigan arvohlar.
- **Radar (qonun 02, 13-band):** `hasRadar(world, owner)` (`Building.js`) — qurib bo'lingan shtab va `hasPower`. Minimap radarsiz "Radar yo'q" ko'rsatadi; kuzatuvchida doim bor.
- **Ko'rinish:** `FogRenderer` o'yinchi davlati tumanini chizadi (kuzatuvchida yo'q). `UnitRenderer`, `BuildingRenderer`, `Minimap`, `Selection` o'yinchi rejimida dushmanni faqat `isVisibleTo(world, ctx.countryId, e)` bo'lsa chizadi/tanlaydi.

### 5.4. Zona — Generals uslubi (o'qituvchi, `xarita.js`)

- **Tepalik:** zona atrofida `cliffDistance` masofada qoya halqasi; ichi bo'sh (baza kengayadi), kirish yo'llari faqat markazga qaragan tomonlarda. Qoyadan o'tib ham, unga qurib ham bo'lmaydi (`grid.passable` = false).
- **Uy qudug'i:** har davlatga bitta, tepalik ichida (`well.home = id`), o'yin boshida egasi shu davlat. Boshqa quduqlar kabi tortib olinishi mumkin. `WELL_COUNT` uni ham sanaydi.
- **Xarobalar:** markaziy ko'l atrofida egasiz `TERRAIN.RUIN` bloklari — to'siq va pana.
- **Boshlanish `startWith: 'shtab'`:** `loadBase` base.js dan **faqat shtabni** (va bezaklarni) qo'yadi; boshqa binolar va devorlar qo'yilmaydi. Ularning byudjeti (`BASE_RULES.START_BUILDINGS_BUDGET`, 790) `START_MONEY` ga qo'shiladi: 300 + 790 = 1090. Bazani o'yinchi (yoki AI) BUILD bilan o'zi quradi. `'baza'` — eskicha, base.js to'liq.
- Hammasi 4 tomonga aks ettiriladi: hamma davlat uchun bir xil.

---

## 6. Buyruqlar (`src/sim/core/Commands.js`)

Hamma buyruq `{type, ...}` obyekt. `type` — `COMMANDS` dan.

| Buyruq | Maydonlar | Kim bajaradi |
| --- | --- | --- |
| `LINE` | `{type:'LINE', unitIds, x, y}` | Jangchilar yo‘nalishga ko‘ndalang safga o‘tadi. Yo‘lda eng sekin a’zo tezligiga moslashadi. |
| `SCATTER` | `{type:'SCATTER', unitIds}` | Jangchilar guruh markazidan tarqaladi. Reaktiv samolyot va kemalar ikkala saf buyrug‘iga kirmaydi. |
| `ESCORT` | `{type:'ESCORT', unitIds, targetId}` | O‘z yer birligini harakatda qo‘riqlash. Nishon yo‘qolsa tugaydi. |
| `BOARD` | `{type:'BOARD', unitIds, targetId}` | Piyoda va raketachilar o‘z yig‘uvchisiga minadi. `TACTICS.SEATS` tagacha joy band qilinadi, qutilar saqlanadi. |
| `UNLOAD` | `{type:'UNLOAD', targetId}` | Yig‘uvchi to‘xtaydi, piyoda atrofiga tushadi. Mashina vayron bo‘lganda ham piyoda chiqadi. |
| `MOVE` | `{type:'MOVE', unitIds:number[], x, y, append?:boolean}` (piksel) | Yadro: `unit.order = {type:'move',x,y}`, `path=null`, `targetId=null` |
| `FORCE_FIRE` | `{type:'FORCE_FIRE', unitIds, x, y}` | Alt + o'ng. Nuqtaga otadi, o'z kuchlariga ham zarar tegadi. |
| `RESEARCH` | `{type:'RESEARCH', buildingId, upgrade:'capture'}` | Y. Kazarmada 250 pul, 30 s. Kazarma sotilsa yoki vayron bo'lsa bekor qilinadi. |
| `CAPTURE` | `{type:'CAPTURE', unitIds, wellId}` | Oddiy piyodalar quduqqa boradi va egallaydi. |
| `CAPTURE` | `{type:'CAPTURE', unitIds, buildingId}` | **Dushman binosini egallash** (qonun 02, 9-band, Q5): `capture` yaxshilashi (`notUnlocked`), bino bitgan va sotilmayapti (`notCompleted`), ko'rinadi, devor emas, o'ziniki emas (`badTarget`), piyoda (`noUnits`). Piyoda bino chetidan `CAPTURE_RESEARCH.buildingRadius` (2) plitka ichida `buildingSeconds` (20 s) tursa — egasi almashadi (`building.capture = {owner, progress}`); ikki davlat bir vaqtda — hech kimga. Natija: `queue` bo'shaydi (pul qaytmaydi), rally va sotish o'chadi, strategik qurol o'rni yangi egaga; `buildingCaptured`. Ko'rinish: **C** + o'ng tugma |
| `GUARD` | `{type:'GUARD', unitIds, x, y}` | Jangchilar joyni qo'riqlaydi, quvish tugagach qaytadi. |
| `ATTACK_MOVE` | `{type:'ATTACK_MOVE', unitIds, x, y}` | Yadro: `unit.order = {type:'attackMove',x,y}` — yo'lda dushman uchrasa hujum qiladi, keyin davom etadi (Sardor) |
| `ATTACK` | `{type:'ATTACK', unitIds, targetId}` | Yadro: `unit.order = {type:'attack',targetId}`, `targetId`, `path=null` |
| `STOP` | `{type:'STOP', unitIds}` | Yadro: `order=null`, `path=null`, `targetId=null` |
| `HUNT` | `{type:'HUNT', unitIds}` | **Ov** (qonun 02, 4-band, Q6): `order={type:'hunt'}` — xaritadagi eng yaqin ko'rinadigan dushmanga (birlik, bino, garnizonli xaroba) masofa cheklovisiz, u o'lsa keyingisiga; dushman qolmasa joyida turadi, buyruq saqlanadi. Ishchi va reaktiv samolyot kirmaydi (`noUnits`). Interfeys: H |
| `BUILD` | `{type:'BUILD', buildingType, tx, ty, builderId?}` | `placeBuilding` — quruvchiga vazifa beradi; `builderId` bo'lmasa eng yaqin bo'sh quruvchi |
| `PRODUCE` | `{type:'PRODUCE', buildingId, unitType}` | `queueUnit` (Salohiddin) |
| `CANCEL` | `{type:'CANCEL', buildingId, index?}` | `cancelUnit` — `index` (butun son) o'rnidagini, bo'lmasa **oxirgi**sini bekor qiladi, 100% qaytadi |
| `SELL` | `{type:'SELL', buildingId}` | `sellBuilding` (qonun 01, 14–15-band) |
| Avtomatik ta'mir | Buyruqsiz | O'z kazarmasida piyoda, zavodida quruqlik texnikasi bino chetidan 2 katak ichida 2%/s tiklanadi. |
| `REPAIR` | `{type:'REPAIR', buildingId, builderId?}` | `repairBuilding` — chala binoni davom ettirish yoki shikastlanganini bepul ta'mirlash (`REPAIR_RATE` = 2%/s) |
| `SET_RALLY` | `{type:'SET_RALLY', buildingId, x, y}` (piksel; `x: null` — o'chirish) | `setRally` — yig'ilish nuqtasi, faqat o'z tirik, birlik chiqaradigan binoga (`badBuilding`); xaritadan tashqari — `outOfBounds`. Qonun 01, 14-band |
| `USE_POWER` | `{type:'USE_POWER', x, y}` (piksel) | `usePower` — strategik qurol, kursor ustida R |
| `USE_POWER` | `{type:'USE_POWER', power, x, y}` (piksel) | `useGeneralPower` — general kuchi (`GENERAL_POWERS` kaliti: `paradrop`, `strike`, `repair`, `scout`, `heavyStrike`, `ability`), qonun 03, 5–6-band. Shtab kerak (`noHq`), sotib olinmagan — `powerLocked`, taymer — `abilityCooldown`. Nishon atrofi `POWER_REVEAL` soniya ochiq (`world.reveals`) |
| `ABILITY` | `{type:'ABILITY', x, y}` (piksel) | = `USE_POWER {power:'ability'}` — davlat kuchi (`useAbility`, Salohiddin); 1-unvon kuchi sotib olinmaguncha `powerLocked` |
| `ENTER` | `{type:'ENTER', unitIds, ruinId}` | **Garnizon** (qonun 02, 8-band): piyodalar xarobaga yuradi (`order {type:'enter'}`), chetidan `GARRISON.ENTER_TILES` ichida kirsa `garrisonId` yoziladi. Rad: joy to'la (`limitReached`), boshqa davlat ichida yoki jon ≤ 35 % (`badTarget`), piyoda yo'q (`noUnits`). Bir xarobada `GARRISON.SLOTS` (5) |
| `EXIT` | `{type:'EXIT', unitIds}` yoki `{type:'EXIT', ruinId}` | Garnizondan chiqish. Har qanday harakat buyrug'i (MOVE, ATTACK, STOP, GUARD, CAPTURE...) ichidagini o'zi chiqaradi. Xaroba joni `EVICT_HP_RATIO` dan tushsa hamma chiqariladi (`garrisonLeft {reason:'evicted'}`) va kirish yopiladi |
| `BUY_POWER` | `{type:'BUY_POWER', power}` | `buyPower` — 1 ochkoga keyingi daraja (`GENERAL_POWERS[power].levels` gacha). `rankTooLow`, `noPowerPoints`, `limitReached`. Passiv kuchlar: `special` — maxsus birlik navbati ochiladi (aks holda `notUnlocked`), `drill` — piyoda `GENERAL_POWERS.drill.veterancy` darajada chiqadi |

> ⚠️ TZ'da `BUILD{type,tx,ty}` deb yozilgan, lekin `type` maydoni buyruq turi uchun band. Shuning uchun bino turi **`buildingType`** deb ataladi.

`unitIds` dagi begona yoki o'lgan birliklar jimgina tashlab ketiladi; birortasi qolmasa — rad.

### 6.1. Rad etish sabablari (`REJECT`)

| Sabab | Qachon |
| --- | --- |
| `unknownCommand` | Turi noma'lum yoki buyruq obyekt emas |
| `countryDead` | Davlat o'yindan chiqqan |
| `noUnits` | `unitIds` da o'z tirik birligingiz yo'q |
| `outOfBounds` | Nuqta/plitka xaritadan tashqarida |
| `badTarget` | Nishon yo'q, o'lgan, o'zingizniki yoki **ko'rinmas** (camouflage) |
| `badBuilding` | Bino turi noma'lum, yoki bino yo'q/sizniki emas (SELL: shtab) |
| `badUnitType` | Birlik turi noma'lum yoki bu bino uni chiqarmaydi |
| `notEnoughMoney` | Pul yetmaydi |
| `notExplored` | Joy hali ko'rilmagan (tuman `HIDDEN`) |
| `noPath` | Quruvchi joyga yetib bora olmaydi |
| `noBuilder` | Quruvchi yo'q (yoki `builderId` quruvchi emas) |
| `alreadyResearched` | RESEARCH: bu yaxshilash allaqachon olingan (bir martalik, qonun 03, 3-band). Tadqiqot band bo'lsa — `limitReached` |
| `nearSupply` | Ta'minot markazi omborga `SUPPLY_CENTER_GAP` (3) plitkadan yaqin |
| `notShore` | Port qirg'oqda emas: chetiga `PORT_SHORE_MIN_WATER` dan kam suv plitkasi tegadi |
| `notUnlocked` | `BUILDING_STATS[type].requires` dagi bino qurib bo'linmagan |
| `limitReached` | Turi bo'yicha chegara (`limit`, masalan shtab — 1) |
| `nothingToRepair` | REPAIR: bino butun |
| `alreadySelling` | SELL: bino allaqachon sotilyapti |
| `blocked` | Joy band, suv yoki o'rmon |
| `unitCap` | 60 birlik chegarasi (navbatdagilar ham hisoblanadi) |
| `queueFull` | Navbat to'la (`PRODUCTION_QUEUE_MAX` = 9) |
| `queueEmpty` | Bekor qilishga narsa yo'q |
| `notCompleted` | Bino hali qurilmagan |
| `abilityCooldown` | Qobiliyat hali tiklanmagan |
| `noPower` | USE_POWER uchun energiya yetmaydi. Bino yo‘q yoki sotilmoqda — `badBuilding`, taymer tugamagan — `abilityCooldown` |
| `noHq` | ABILITY / USE_POWER {power}: qurib bo'lingan shtab yo'q |
| `rankTooLow` | BUY_POWER: kuch uchun unvon yetmaydi |
| `noPowerPoints` | BUY_POWER: ochko yo'q |
| `powerLocked` | USE_POWER {power} / ABILITY: kuch sotib olinmagan |
| `notImplemented` | Stub hali almashtirilmagan |

Economy funksiyalari (`placeBuilding`, `queueUnit`, `cancelUnit`, `sellBuilding`, `repairBuilding`, `useAbility`) **`{ok: true}` yoki `{ok: false, reason}`** qaytaradi, `reason` — shu jadvaldan. `commandRejected` hodisasini ular emas, Yadro chiqaradi.

---

## 7. Hodisalar (`src/sim/core/Events.js`, `EVENTS`)

Har bir hodisada `tick` maydoni bor (Yadro qo'shadi). Hodisani chiqarish: `world.emit(EVENTS.X, {...})`.

| Hodisa | Maydonlar | Kim chiqaradi |
| --- | --- | --- |
| `unitCreated` | `unitId, owner, type, x, y` | `createUnit` (Sardor) |
| `unitPromoted` | `unitId, owner, level` (bir martada erishilgan eng yuqori daraja) | Yadro (`removeDead`) |
| `unitKilled` | `unitId, owner, type, x, y, killerId, killerOwner, value` | Yadro (`removeDead`) |
| `baseHit` | `owner, buildingId, x, y` | Devorlardan boshqa bino raqibdan zarar olganda bir qadamda bir marta. Faqat jabrlangan bino manzili beriladi. |
| `buildingPlaced` | `buildingId, owner, type, tx, ty` | `createBuilding` (Salohiddin) |
| `buildingCompleted` | `buildingId, owner, type` | `createBuilding` (completed=true) yoki `updateProduction` |
| `buildingDestroyed` | `buildingId, owner, type, tx, ty, killerOwner, value` | Yadro (`removeDead`) |
| `wellCaptured` | `wellId, owner, prevOwner` | `updateEconomy` (Salohiddin) |
| `abilityUsed` | `owner, ability, x, y` | `useAbility` (Salohiddin) |
| `garrisonEntered` | `unitId, owner, ruinId` | `Garrison.enterGarrison` |
| `garrisonLeft` | `unitId, owner, ruinId, reason ('order'\|'evicted'\|'destroyed')` | `Garrison.leaveGarrison` |
| `buildingCaptured` | `buildingId, owner, prevOwner, type` | `Economy.captureBuilding` (egallash tugadi) |
| `countryPromoted` | `countryId, rank, powerPoints` | `creditRankXp` (`removeDead` ichida) — unvon oshdi |
| `powerBought` | `countryId, power, level` | `buyPower` |
| `powerUsed` | `owner, power, level, x, y` | `useGeneralPower` (`ability` uchun `abilityUsed` bilan birga) |
| `buildingSold` | `buildingId, owner, type, refund` | `sellBuilding` / `updateProduction` (sotish tugaganda) |
| `superweaponBuilt` | `owner, buildingId, weapon` | Bino bitdi, hisob boshlandi |
| `superweaponReady` | `owner, buildingId, weapon` | Har zaryadga bir marta |
| `superweaponFired` | `owner, buildingId, weapon, x, y, impacts?` | Zalpda `impacts` 9 ta piksel nuqtasi |
| `powerChanged` | `countryId, produced, used` | `updatePower` (`updateEconomy` boshida) |
| `commandRejected` | `countryId, cmd, reason` | Yadro (`processCommand`) |
| `countryEliminated` | `countryId, byCountryId` | Yadro |
| `gameOver` | `winner, reason ('conquest'\|'timeout'), scores {id: score}, stats {id: country.stats nusxasi}` | Yadro |
| `checksum` | `tick, checksum` — holat nazorat yig'indisi (`World.checksum()`, 32 bit FNV-1a: tik, davlatlar, entity'lar, xarobalar), har `ONLINE.CHECKSUM_SECONDS` (5) da | Yadro (`Simulation.step`), manba-kod R-2 |

Ro'yxatda yo'q nom bilan `on`/`emit` — xato.

---

## 8. Modul funksiyalari

### 8.1. units/ — yadro (Sardor yozgan, `sardor/unit-types`; o'qituvchi sessiyasida yadroga qo'shildi)

| Fayl | Funksiya | Shartnoma |
| --- | --- | --- |
| `unitTypes.js` | `getUnitStats(world, owner, type)` | → `{cost, hp, damage, range, speed, buildTime, archetype, minRange?, splash?, projectiles?, vsInfantry?, vsVehicle?, vsBuilding?}`. Asosiy qiymat × (1 + modifier/100). `special` — `config.special` + narx `specialUnitCost` dan |
| `Unit.js` | `createUnit(world, owner, type, x, y)` | Entity yaratadi (`world.addEntity`), `unitCreated` chiqaradi, entity qaytaradi. 60 chegarasini **chaqiruvchi** tekshiradi: `queueUnit` (navbatdagilar bilan), `mobilize` qobiliyati (Salohiddin — chegaradan oshganini yaratmaydi); `spawnStressArmy` — sinov, istisno |
| `Unit.js` | `updateMovement(world)` | `order` bo'yicha yurish, A*, itarilish, 3 s tiqilsa qayta hisoblash, `effects.slow` |
| `Pathfinding.js` | `findPath(grid, from, to, costAt?)` | `from`, `to`: `{tx, ty}`. → `[{tx,ty}, ...]` (from kirmaydi, to kiradi). **`from === to` — `[]`, yo'l yo'q — `null`.** `to` o'tib bo'lmaydigan bo'lsa (bino, ko'l) — unga eng yaqin o'tiladigan plitkagacha yo'l |
| `Combat.js` | `updateCombat(world)` | Nishon tanlash, zarar (soniyasiga ÷ 10 har tik yoki cooldown bilan), ko'paytuvchilar, minoralar, `lastAttacker*` |
| `Projectile.js` | `updateProjectiles(world)` | O'qlarni siljitish, yetganda zarar (splash) |

Raqamlar: `UNIT_STATS`, `ARMOR_TABLE`, `UNIT_CAP`, `REPATH_SECONDS`, `UNIT_TUNING` (`PATHS_PER_TICK`, `RADIUS_PX`, `ATTACK_INTERVAL_SECONDS`, `PROJECTILE_SPEED`, `ARTILLERY_PROJECTILE_SPEED`, `ARRIVE_DISTANCE_PX`, `AUTO_ACQUIRE_BONUS`, `STUCK_MIN_MOVE_TILES`, `STUCK_MAX_REPATHS`, `SPATIAL_CELL_TILES`). Yangisi kerak bo'lsa — SO'ROV.
Minoralar otishi ham Sardorda (`updateCombat`, `BUILDING_STATS.tower.damage/range`).

Zarar ko'paytuvchilari: `ARMOR_TABLE[armorType][damageType]` (02-2). Maxsus birlikda `config.special.damageType` berilmasa eski `vsInfantry/vsVehicle/vsBuilding` ishlaydi. Kema tank zirhi va zirhteshar qurol ishlatadi. Maxsus texnika tank zirhiga ega.

**Zirh (yagona formula):** `zarar × (1 − min(ARMOR_MAX, armor + (effects.armor?.bonus ?? 0)))`, `ARMOR_MAX = 0.9`. `armor` va `effects.armor` faqat **binolarda** (fortify); birliklarda zirh 0.

**Masofa:** `distanceTo` (§5.1) — binogacha eng yaqin chetigacha. Minora `range` ham shunday o'lchanadi.

**Bino ostida qolgan birlik:** `updateMovement` o'tib bo'lmaydigan plitkada turgan birlikni `grid.nearestPassable` bilan eng yaqin o'tiladigan plitkaga chiqaradi (Sardor). `placeBuilding` birliklarni tekshirmaydi.

**Ko'rinmas birliklar (`effects.hidden`):** splash zarari **tegadi**; avtomatik nishon tanlanmaydi; `updateCombat` ko'rinmas bo'lib qolgan `targetId` ni `null` qiladi; Yadro ko'rinmas dushmanga `ATTACK` ni `badTarget` bilan rad etadi; `getView` dushmanning ko'rinmas birliklarini ko'rsatmaydi. **Buzilish (qonun 02-10, 2026-12-20):** birlik otsa `hidden` o'chadi (`CAMOUFLAGE_BREAK.onFire`); qurilib bitgan aniqlovchi bino (`CAMOUFLAGE_BREAK.detectors`, hozir `tower`) har `intervalSeconds` da o'z `FOG.BUILDING_SIGHT` radiusidagi dushman ko'rinmaslarini ochadi (`detectHidden`, `Abilities.js`). **Qayta yashirinish:** otgan yoki zarar olgan birlikda `unit.exposedUntilTick = tick + recloakSeconds` (3 s); shu vaqtgacha `camouflage` uni o'tkazib yuboradi (bor `hidden` zarardan o'chmaydi).

### 8.2. economy/ — yadro (o'qituvchi sessiyasida Claude; qonun 1.1)

| Fayl | Funksiya | Shartnoma |
| --- | --- | --- |
| `buildingTypes.js` | `getBuildingStats(type)` | → `{cost, hp, w, h, produces[], damage?, range?}` |
| `Building.js` | `createBuilding(world, owner, type, tx, ty, completed = false)` | Faqat joy bo'shligini tekshiradi, plitkalarni band qiladi, `buildingPlaced` (+ completed bo'lsa `buildingCompleted`) chiqaradi. → entity yoki `null`. Yadro bazani shu bilan yuklaydi |
| `Building.js` | `placeBuilding(world, owner, type, tx, ty, builderId = null)` | BUILD (radius yo'q, qonun 01, 3-band): tur (`badBuilding`), `outOfBounds`, `blocked`, `notExplored`, `notShore` (port), `nearSupply`, `notUnlocked`, `limitReached`, `noBuilder`, `noPath`, `notEnoughMoney` — shu tartibda. Narx **oldindan** olinadi, quruvchiga `task` beriladi → `{ok, reason?, building?}` |
| `Building.js` | `placementProblem({grid, fog, supplies, exits?}, type, tx, ty)` | Joy qoidasi (yagona, `null` yoki REJECT): chegara, band, ko'rilmagan, omborga yaqin; `exits` (ixtiyoriy, `producerExits(buildings, owner)`) berilsa — o'z eshikli binosining chiqish plitkasini bosish `blocked` (I-3). Yadro, AI va BuildMenu shuni ishlatadi |
| `Building.js` | `exitTile(b)`, `producerExits(buildings, owner)`, `doorProblem(grid, type, tx, ty)` | Eshik (I-3, qonun 01, 3-band): bino xarita markaziga qaragan tomon o'rtasi — yangi birlik shu yerda chiqadi (`spawnPoint`); `doorProblem` — eshikli yangi binoning o'z eshigi band bo'lsa `blocked` (port — yo'q). `placeBuilding` va AI `canPlace` `placementProblem` dan keyin chaqiradi; zona AI ham chaqirsin, aks holda BUILD `blocked` qaytishi mumkin |
| `Building.js` | `unlockProblem(entities, owner, type)` | Zinapoya (`requires`, qurib bo'lingan) va `limit` → `null` / `notUnlocked` / `limitReached` |
| `Building.js` | `sellBuilding(world, owner, buildingId)` | SELL: shtab sotilmaydi (`badBuilding`), `alreadySelling`. Chala bino — darhol 100%; qurilgan — navbat 100% darhol, `SELL_SECONDS` dan keyin `SELL_REFUND_RATIO` (50%) |
| `Building.js` | `repairBuilding(world, owner, buildingId, builderId = null)` | REPAIR: `nothingToRepair`, `noBuilder`; quruvchiga `task` |
| `Building.js` | `updatePower(world)`, `hasPower(country)`, `powerRate(country)` | Energiya (qonun 01, 13-band): yetarli — 1; kamomad — `produced/used`, `POWER.MIN_RATE..MAX_RATE` (0,5..0,8) ichida. Qurilish va ishlab chiqarish shu tezlikda, minora kamomadda otmaydi |
| `Workers.js` | `updateBuilders(world)` | Quruvchi bino yonida (`BUILDER_REACH`) bo'lsa — to'xtaydi, bino o'sadi; bo'sh bo'lib qolsa `WORKER_RETRIES` marta qayta yuboriladi. → `Map(buildingId → 'build'\|'repair')` |
| `Workers.js` | `updateCollectors(world)` | Yig'uvchi sikli (§3.3): eng yaqin qutili ombor → yuklash → eng yaqin o'z markazi → tushirish (pul). Bo'sh yig'uvchi (`order = null`) o'zi boshlaydi |
| `Building.js` | `queueUnit(world, owner, buildingId, unitType)` | PRODUCE: qurilgan (`notCompleted`), shu turni chiqaradi (`badUnitType`; maxsus — `config.special.producedAt` binosida), navbat (`queueFull`), 60 chegara navbatdagilar bilan (`unitCap`), pul — shu tartibda. Narx navbatga qo'yilganda olinadi → `{ok, reason?}` |
| `Building.js` | `cancelUnit(world, owner, buildingId, index)` | CANCEL: `index` o'rnidagi (yo'q bo'lsa — oxirgi) birlik, pul `CANCEL_REFUND_RATIO` (100%) qaytadi → `{ok, reason?}` |
| `Building.js` | `updateProduction(world)` | Qurilish (narx ÷ 20 s, faqat quruvchi yonida, × `powerRate`), ta'mir, sotish va navbat (× `powerRate`); ta'minot markazi qurilganda bepul yig'uvchi; tayyor birlik → `createUnit`. **Paydo bo'lish joyi:** binoning xarita markaziga qaragan tomonidagi qo'shni plitkadan `grid.nearestPassable` — o'sha plitka markazi. **Rally:** `rallyX/rallyY` bo'lsa, `createUnit` dan keyin `unit.order = {type:'move', x: rallyX, y: rallyY}` yozadi |
| `Economy.js` | `updateEconomy(world)` | `updatePower` → `updateCollectors` → quduqlar. Shtab daromadi `HQ_INCOME_PER_SEC = 0` (Generals: pul ta'minotdan); quduq to'lovi §3.2 (o'yindan chiqqan davlatga yo'q). Quduq egallash §3.2: doirada faqat bitta davlatning piyodasi va boshqa davlat birligi yo'q bo'lsa `captureProgress` o'sadi, aks holda 0 |
| `Abilities.js` | `useAbility(world, owner, x, y)` | ABILITY → `{ok, reason?}`, `abilityUsed`. `airStrike` — `delaySeconds` dan keyin radius ichidagi **dushman** birlik va binolariga zarar (zirh formulasi bilan); `freeze` — dushman birliklariga `effects.slow`; `camouflage` — nuqtaga eng yaqin `units` ta o'z birligiga `effects.hidden`; `mobilize` — shtab yonida bepul piyoda (60 chegarasigacha), `order = move (x,y)`; `fortify` — hamma o'z binolari `repair`% ta'mir va `effects.armor`. Qayta tiklanish `abilityCooldownSeconds` |
| `Abilities.js` | `updateAbilities(world)` | Faol ta'sirlar, `abilityCooldown` kamayishi |
| `Abilities.js` | `scheduleStrike(world, owner, x, y, radius, damage, delaySeconds)` | Kechikkan zarba (general kuchlari ham ishlatadi) |
| `GeneralPowers.js` (yadro) | `creditRankXp(world, victim)` | Qurbon uchun o'ldirgan davlatga tajriba (`xpValueOf`), unvon oshsa `countryPromoted`. Tikda `removeDead` ichida, `creditVeterancy` dan oldin |
| `GeneralPowers.js` | `buyPower(world, owner, power)` / `useGeneralPower(world, owner, power, x, y)` / `powerLevel(world, owner, power)` | §6 BUY_POWER / USE_POWER {power}. `paradrop` — nuqta atrofida `grid.nearestPassable` bilan `soldiers[level-1]` piyoda (UNIT_CAP ichida); `strike` — `blasts[level-1]` portlash, birinchisi nuqtada, qolganlari `scatter` ichida `world.rng`; `repair` — radiusdagi o'z texnikasi (`archetype 'vehicle'`) va bitgan binolariga `effects.heal` (`seconds` davomida har tik); `scout` — `world.reveals` ga yozuv; `heavyStrike` — bitta katta zarba |
| `GeneralPowers.js` | `updateGeneralPowers(world)` | Tikda `updateAbilities` dan keyin: `powerCooldowns` kamayadi (faqat `hasPower`), `effects.heal` ta'siri |
| `Veterancy.js` | `xpValueOf(victim)`, `promoteUnit(world, unit, level)` | Qurbon tajriba qiymati (02, 5-band); birlikni darajaga ko'tarish (`unitPromoted`) |

### 8.3. balance/ — yadro (o'qituvchi sessiyasida Claude)

| Fayl | Funksiya | Shartnoma |
| --- | --- | --- |
| `validateCountry.js` | `validateCountry(config, base)` | → `{ok, errors: string[]}`. Har xato aniq, o'zbekcha. Tekshiradi: id, nom, rang, emblem; modifierlar (birlik/ko'rsatkich, −20..+20, 5 ga karrali, ball ≤ 8); maxsus birlik (archetype, producedAt, musbat sonlar, `minRange < range`, kuch ≤ 1.6); qobiliyat (shablon, har parametr oraliqda, ortiqcha parametr yo'q); `aiPersonality`; base: shtab 1 ta, bino zonada va ustma-ust emas, byudjet ≤ 790, darvozalar (pastda) |
| `validateCountry.js` | `modifierPoints(stat, percent)` | Bitta modifier ballari: foydali +5% (narxda −5%) = +1, zararli = −1 |
| `costFormula.js` | `powerRatio(stats)` | Kuch tankka nisbatan (tank = 1) |
| `costFormula.js` | `specialUnitCost(special)` | Narx; tank ko'rsatkichlarida ≈ 200 |
| `costFormula.js` | `abilityCooldownSeconds(ability)` | `60 × (1 + o'rtacha ulush × BALANCE.ABILITY_COOLDOWN_SPREAD)`: har parametrning oraliqdagi o'rni (min = 0, max = 1) — 60..120 s |

**Darvozalar (validator):** shtabdan zonaning markazga qaragan chetiga (o'ng yoki past, mahalliy koordinatada) `GATE_WIDTH`×`GATE_WIDTH` kvadrat sig'adigan yo'l bo'lishi va bitta shunday to'siq bilan hamma yo'lni yopib bo'lmasligi kerak (= kamida `MIN_GATES` 2 ta mustaqil chiqish). Devorsiz ochiq baza ham mos.

**Kuch formulasi** (`powerRatio`, yadroda yozilgan):

```
powerRatio = sqrt((hp / 450) × (damage / 35)) × (0.5 + 0.25 × speed / 1.2 + 0.25 × range / 5) × avg(vsInfantry, vsVehicle, vsBuilding)
             × (1 + 0.15 × splash) × (1 − 0.05 × minRange)
specialUnitCost = round5(200 × powerRatio)
```

> Sardorning izohi hisobga olindi: `splash` — ustunlik (`BALANCE.SPLASH_POWER_PER_TILE` 0,15), `minRange` — kamchilik (`BALANCE.MIN_RANGE_POWER_PER_TILE` 0,05). `projectiles` kuchga kirmaydi: `damage` — soniyasiga **jami** zarar, snaryadlar uni bo'ladi (Combat.js). Natija: tank 1,00, artilleriya ≈ 0,97, Rossiya raketasi ≈ 1,46.

### 8.4. ai/ — umumiy AI: yadro (o'qituvchi sessiyasida Claude); davlatning o'z AI'si — zonada (§9.4)

```js
class AIController {
  constructor(countryId, personality, difficulty = 'normal', base = null) // difficulty: 'easy' | 'normal' | 'hard'
  // base — davlatning base.js i (qurish shabloni, 06-1); createAI uzatadi
  onTick(view) // → cmd[]  (har tik chaqiriladi)
}
```

AI faqat `view` ni o'qiydi va buyruq qaytaradi. Tasodif kerak bo'lsa — o'zining urug'li `Rng` nusxasi (`new Rng(view.tick ^ ...)`) yoki deterministik qoida; `Math.random` taqiqlangan.

**AI qoidalari (O'yin qonuni `docs/qonun/06-ai-taktika.md`, Q1)** — umumiy `AIController` ham, davlatning `zona.createAI` si ham shularga amal qiladi. Raqamlar `constants.js` dagi `AI` va `AI_DIFFICULTIES` da:

| Qoida | Raqam | Qonun |
| --- | --- | --- |
| Baza ro'yxati (`base.js` tartibi) har `AI.BUILD_PASS_SECONDS` da tekshiriladi; birinchi qurilmagan va xavfsiz joydagi bino — pul yetsa quriladi, yetmasa bu safar hech narsa | 2 s | 06-1, 06-2 |
| Yo'q qilingan bino `AI.REBUILD_DELAY_SECONDS` dan keyin qayta quriladi | 30 s | 06-2 |
| Joy xavfli: `AI.SAFE_RADIUS` ichida ko'rinib turgan dushman jangchisi bor | 10 plitka | 06-2 |
| Kengayish (quduq): o'ziga eng yaqin; rad, agar `EXPAND_OWN_WEIGHT × d_o'z² > EXPAND_ENEMY_WEIGHT × d_dushman²` | 0,4 / 0,6 | 06-3 |
| Dushman har `AI.ENEMY_REASSESS_SECONDS` da baholanadi, birlik yoki zavodi qolmasa almashadi; eng yaqin bazali; boshqa AI hujum qilayotganiga `+ENEMY_TARGETED_PENALTY` plitka | 5 s; 17 | 06-5 |
| Nishon: `AI.TARGETING[difficulty]` — `random` / `closest` / `focus` (hammasi bitta nishonga) | — | 06-6 |
| Pul `AI.MONEY_FLOAT` dan oshsa — albatta qurish yoki chiqarish | 400 | 06-10 |
| Mudofaa aylanasi: minoralar jami `AI.DEFENSE_TOWERS` (base.js + avtomatik), avtomatiklari shtab markazidan `AI.DEFENSE_RING_TILES` radiusda, `approaches` center → side1 → side2 tomonga, `DEFENSE_SEARCH_TILES` ichida bo'sh joy (`AIController.defenseSpot`) | 3, 8, 4 | 06, 8-band |
| Qiyinlik pul, jon, zarar yoki tezlik bonusi **bermaydi** | — | 06 (umumiy) |

Standart `AIController` uslubi (qoida emas, zona AI'si o'zinikini tanlaydi): `constants.js` dagi `DEFAULT_AI`.

### 8.5. `getView(countryId)` shakli

```js
{
  tick, countryId,
  me,         // {id, money, unlimitedMoney, alive, score, wells, armyValue, killValue, abilityCooldown, rank, rankXp, powerPoints, powers, powerCooldowns, power, stats} yoki null
  config,     // o'z davlatining config.js
  countries,  // {id: me bilan bir xil shakl} — hamma davlatlar (tuman yo'q)
  entities,   // barcha entity'larning NUSXASI (path = null)
  wells,      // quduqlar nusxasi
  supplies,   // ta'minot omborlari nusxasi (§3.3) — xarita obyekti, tumanda ham ko'rinadi
  grid,       // Grid (faqat o'qish: passable, worldToTile, ...)
  baseOrigin, // {tx, ty} — o'z bazasining chap-yuqori plitkasi
  fog,        // o'z tuman massivi (Uint8Array, §5.3) yoki null (tuman o'chiq). Faqat o'qish
  ghosts,     // tumandagi dushman binolari arvohi (nusxa, §5.3)
  hasRadar,   // radar (minimap) bormi (§5.3)
  approaches, // AI yo'llari: {id: {center, side1, side2}}, har biri {entry:{tx,ty}, gather:{tx,ty}} (qonun 05, 8-band). Faqat o'qish
}
```

Entity nusxasida `task` va `selling` ham bor.

Tuman: `entities` da dushmanning faqat hozir ko'rinadigan birlik va binolari bor (§5.3). AI dushmanni topish uchun razvedka qiladi.

---

## 9. Davlat sxemasi (`src/countries/<id>/`)

Har davlat papkasi — shu davlatning **erkin zonasi**. Majburiy 4 fayl: `config.js`, `base.js`, `special.js`, `zona.js`.
Papka ichida **xohlagancha yangi fayl** yaratish mumkin (masalan, `ai.js`, `rasmlar.js`) va ularni shu 4 fayldan import qilish mumkin.
Papkadagi kod faqat o'z papkasidan va `src/sim/core/constants.js`, `src/sim/core/Rng.js` dan import qiladi; boshqa davlat papkasidan — **hech qachon**.
`src/countries/**` da ham `src/sim` qoidalari amal qiladi: `Math.random`, `Date.now`, `window`, `document`, Phaser — taqiq (ESLint).
`_template/` — namuna. `index.js` besh davlatni import qiladi.

### 9.1. `config.js` — `export default {...}`

```js
{
  id: 'usa',                       // papka nomi bilan bir xil
  name: 'AQSh',
  colors: { primary: '#3b82f6', secondary: '#1e3a8a' },
  emblem: 'star',                  // 'star' | 'shield' | 'crown' | 'cotton' | 'circle'
  modifiers: {                     // FOIZ: −20..+20, 5 ga karrali; yo'q kalit = 0
    infantry:  { hp, damage, speed, range, cost },
    tank:      { ... },
    artillery: { ... },
  },
  special: {
    name, archetype: 'infantry'|'vehicle', producedAt: 'barracks'|'factory',
    hp, damage, range, speed, buildTime,
    vsInfantry?, vsVehicle?, vsBuilding?,   // standart 1
    minRange?,     // plitka, standart 0 (artilleriyadek yaqinga otolmaydi)
    splash?,       // plitka radiusi, standart 0 (bitta nishon)
    projectiles?,  // bir zarbadagi snaryadlar soni, standart 1 (Rossiya: 3)
  },
  superweapon: 'bomba', // 'nur' | 'zalp' | 'bomba', 8 ballik byudjetdan tashqari
  ability: { type: 'airStrike', radius: 3, damage: 180 },   // shablon parametrlari (pastda)
  aiPersonality: { aggression, expandPriority, preferredUnits: [...], attackWhenArmyValue, powerOrder?: [...],
                   teams?: [{ units: { tank: 1, infantry: 3 } }, ...] }, // teams — jamoa shablonlari (06, 4-band, A-10): to'lqin raqami bo'yicha navbatma-navbat; qo'shin shu nisbatda chiqariladi (oldinda ketgan tur orqadagini kutadi), shablonda yo'q tur chiqarilmaydi; yo'q bo'lsa — preferredUnits aylanmasi // powerOrder — GENERAL_POWERS kalitlari, sotib olish tartibi (06, 7-band); yo'q bo'lsa DEFAULT_AI.POWER_ORDER
}
```

Ball: foydali +5% (yoki `cost` −5%) = 1 ball, zararli = −1 ball. Jami ≤ 8 (`BALANCE.POINT_BUDGET`).

Qobiliyat parametrlari (`ABILITY_TEMPLATES`):

| `type` | Parametrlar |
| --- | --- |
| `airStrike` | `radius` 2–4, `damage` 100–250 |
| `freeze` | `radius` 3–5, `slow` 30–60 (%), `duration` 5–10 (s). `ABILITY_TEMPLATES.freeze.affects` (hamma uchun): piyodaga ta'sir yo'q, havodagi reaktiv (`jet`) yiqiladi (o'ldirgan — ishlatgan davlat), qolgani sekinlashadi |
| `camouflage` | `units` 5–15, `duration` 8–15 (s) |
| `mobilize` | `soldiers` 4–10 |
| `fortify` | `repair` 20–50 (%), `armor` 20–40 (%) |

### 9.2. `base.js` — `export default {...}`

```js
{
  buildings: [{ type: 'hq', tx, ty }, { type: 'barracks', ... }, { type: 'tower', ... }, { type: 'tower', ... }],
  walls: [[tx, ty], ...],           // ≤ 40
  decor: [{ kind, tx, ty, w?, h? }], // kind: 'emblemPole'|'helipad'|'tree'|'rock'|'sandbags'|'crates'
}
```

- **Diqqat:** xarita rejasida `startWith: 'shtab'` bo'lsa (Generals uslubi, §5.4), o'yinda base.js dan faqat **shtab joyi** va **bezaklar** olinadi. Qolgan binolar o'yin davomida BUILD bilan quriladi — tartibni o'z AI'ingizda (`zona.createAI`) yozing.
- Koordinatalar **mahalliy**, 0..23, doim **chap-yuqori** burchak uchun. Markaz tomoni — o'ng-past.
- `tx, ty` — binoning chap-yuqori plitkasi; bino to'liq 0..23 ichida bo'lishi shart.
- Koordinata chegarasi: 0..`BASE_SIZE − 1` (standart 0..23; o'qituvchi zonani o'zgartirsa — o'zgaradi).
- **Erkin:** qaysi binolar, nechta, qayerda; devorlar soni; bezaklar. Boshlang'ich bazada `hq`, `barracks`, `factory`, `tower`, `wall` bo'lishi mumkin.
- **Adolat (`BASE_RULES`):** shtab aynan 1 ta; shtabdan boshqa binolar va devorlar narxi (`BUILDING_STATS.cost`) yig'indisi ≤ `START_BUILDINGS_BUDGET` (790 = kazarma + 2 minora + 40 devor);
  markazga kamida `MIN_GATES` (2) ta, har biri ≥ `GATE_WIDTH` (3) plitka keng chiqish. Validator (`validateCountry`) shularni tekshiradi.
- Bezak plitkani band qilmaydi, faqat chiziladi. `kind` — `DECOR_KINDS` dan biri **yoki** davlat `zona.drawDecor` da o'zi chizadigan yangi tur.

### 9.3. `special.js`

```js
export function drawSpecial(g, colors) { ... }
```

- Hech narsa import qilmaydi. Faqat `g.fillStyle(color, alpha)`, `g.fillRect`, `g.fillCircle`, `g.fillTriangle`.
- `colors` — `{primary, secondary}` **son** ko'rinishida (`0x3b82f6`).
- Rasm (0,0) markazda, ~32×32 px, **o'ngga (+x) qaragan**. Burish va joylashni UnitRenderer qiladi.

### 9.4. `zona.js` — davlatning erkin qismi (hammasi ixtiyoriy)

```js
export default {
  createAI: null,      // (countryId, personality, difficulty) → { onTick(view) → cmd[] }
  drawBuilding: null,  // (g, type, colors, wPx, hPx) → true (chizdim) | false (standart chizilsin)
  drawUnit: null,      // (g, type, colors) → true | false   type: 'infantry'|'tank'|'artillery'
  drawDecor: null,     // (g, kind, colors, wPx, hPx) → true | false
  skin: null,          // { camo, tint, units: {tur: ko'rinish}, buildings: {tur: ko'rinish} } — dizayn kutubxonasidan
  architecture: null,  // { [binoTuri | 'default']: [[x, z, kenglik, chuqurlik, balandlik], ...] } — pastda "Bino me'morchiligi"
  detail3D: null,      // { [binoTuri]: (b, { W, H, G, team, out }) → void } — umumiy 3D bino ustiga detal
  vehicleDetail3D: null, // (type, hb, tb, { team, pivot }) → void — umumiy 3D texnika ustiga detal (tb — minora, yo'q bo'lsa null)
  unitModel3D: null,   // (type, { lod, loaded, look, camo, team }, kit) → { hull, turret, pivot, muzzle, height, legs? } | null
  buildingModel3D: null, // (type, { w, h, lod, look, team }, kit) → { body, height, emitters?, ... } | null
  unitGlb3D: null,     // { [birlikTuri]: glbNomi } — tayyor GLB model katalogdan (src/view/three/GlbUnits3D.js, GLB_MODELS)
}
```

- **To'liq o'z 3D modeli** (`unitModel3D`, `buildingModel3D`; o'qituvchi qarori 2026-12-19, Issue #99): davlat
  birlik yoki binoning 3D shaklini **to'liq o'zi** beradi. Qoida hamma davlatga bir xil (Germaniya ham shu ilgakdan).
  - `kit` — yadro beradigan asboblar: `{ THREE, Builder, unitModel, buildingModel }`. Zona `three` va
    `src/view/three/models.js` ni **import qilmaydi** (§9 import qoidasi o'zgarmaydi: zona kodi turnirda ham yuklanadi).
    `kit.unitModel` / `kit.buildingModel` — umumiy model ustiga qurish uchun.
  - Natija `unitModel` / `buildingModel` bilan bir xil shaklda: birlik — `hull` (BufferGeometry), `turret` (yoki
    `null`), `pivot`, `muzzle`, `height`, ixtiyoriy `legs: [{ geo, pivot }]`; bino — `body`, `height`, ixtiyoriy
    `emitters`. Lokal o'qlar `models.js` dagidek: birlikda +x oldinga, y yuqoriga; binoda (0,0,0) — maydon markazi.
  - `lod`: `'hi'` | `'lo'` (kamera uzoqda — kam detal). `loaded` — yig'uvchi yuk olgan. `look` — `skin` dagi
    ko'rinish nomi, `camo` va `team` — rang (son).
  - `null` qaytarsa, xato bersa yoki shakl noto'g'ri bo'lsa — umumiy model (`architecture`, `detail3D`,
    `vehicleDetail3D` bilan) ishlaydi; konsolda bir marta ogohlantirish. Faqat ko'rinish — kuch `config.js` dan.
  - Rasm va ovoz fayli qo'shilmaydi, model faqat koddan (skill `oyin-dizayni`). Material va tanlov halqasi rangi
    zonadan berilmaydi.
- **Tayyor GLB model** (`unitGlb3D`, o'qituvchi qarori 2026-12-20): zona birlik turi uchun **katalogdagi nomni**
  tanlaydi (`{ tank: 'eisenwolf_a3' }`). Fayl, o'lcham, minora suyagi va animatsiya moslamasi yadroda —
  `GLB_MODELS` (`src/view/three/GlbUnits3D.js`), fayllar `public/media/model/` (muallifi `MUALLIFLAR.md` da).
  Model yuklanguncha, yuklanmasa, nom noto'g'ri bo'lsa yoki `maxInstances` to'lsa — `unitModel3D` / umumiy model.
  Minora va stvol uchi, qoldiq protsedur modeldan (u ko'rinmas holda qoladi). Yangi GLB — faqat o'qituvchi
  sessiyasida katalogga. Faqat ko'rinish — kuch `config.js` dan.
- 3D tartibi: (`unitGlb3D` tayyor bo'lsa) → `unitModel3D` / `buildingModel3D` → (`null` bo'lsa) umumiy model + `skin` + `vehicleDetail3D` /
  `architecture` + `detail3D`.

- **`skin`** (2026-12-17): davlat ko'rinishini **o'yinning dizayn kutubxonasidan tanlaydi** (`src/view/media/library.js`).
  `camo`: `''` | `'b'` | `'c'` | `'d'`; `tint`: `0xRRGGBB` (yengil); `units` — `UNIT_LOOKS` nomlari (`tank`, `artillery`,
  `special`, `builder`, `collector`); `buildings` — `BUILDING_LOOKS` nomlari. Noto'g'ri qiymat e'tiborsiz (standart
  `DEFAULT_SKINS[id]`), `checkSkin` testi yiqiladi. Faqat ko'rinish — kuch `config.js` dan. Qoidalar: skill `oyin-dizayni`.
- Rasm tartibi: `drawUnit`/`drawBuilding` (`true` qaytarsa) → kutubxona (`skin`) → eski soxta 3D (kutubxona yuklanmasa).
  **Maxsus birlik:** kutubxona yuklangan bo'lsa `skin.units.special`; `special.js → drawSpecial` — zaxira (o'qituvchi qarori).

- `null` yoki `false` qaytarsa — **standart** (umumiy) versiya ishlaydi. Shuning uchun hech kim boshqasini kutmaydi.
- Rasm funksiyalari: `special.js` qoidalari — faqat `g.fillStyle/fillRect/fillCircle/fillTriangle`, (0,0) markaz, `colors` son ko'rinishida; birlik o'ngga (+x) qaragan.
- `createAI`: `AIController` bilan bir xil shartnoma (§8.4): faqat `view` ni o'qiydi, buyruq qaytaradi, tasodif faqat urug'li `Rng`.
- **Xavfsizlik:** `createAI` dan kelgan AI xato bersa — o'sha tikda buyruq yo'q (o'yin to'xtamaydi); rasm funksiyasi xato bersa — standart rasm. Konsolda bir marta ogohlantirish.

Kim chaqiradi:

| Funksiya | Chaqiruvchi |
| --- | --- |
| `createAI` | `createAI(id, difficulty)` — `src/countries/createAI.js` (Savron). `GameScene` va `tools/tournament.js` shu orqali AI yaratadi |
| `drawBuilding` | `BuildingRenderer`: avval `drawWithZona(owner, 'drawBuilding', g, type, colors, wPx, hPx)`, `false` bo'lsa — o'z standart rasmi |
| `drawUnit` | `UnitRenderer`: avval `drawWithZona(owner, 'drawUnit', g, type, colors)`, `false` bo'lsa — standart |
| `drawDecor` | `MapRenderer`: avval `drawWithZona(owner, 'drawDecor', g, kind, colors, wPx, hPx)`, `false` bo'lsa — standart (noma'lum tur chizilmaydi) |
| `unitModel3D` | `Units3D.modelFor`: avval `zonaModel3D(owner, 'unitModel3D', type, opts)` (`src/view/three/zonaKit.js`), `null` bo'lsa — `unitModel` |
| `buildingModel3D` | `Buildings3D.modelFor`: avval `zonaModel3D(owner, 'buildingModel3D', type, opts)`, `null` bo'lsa — `buildingModel` |
| `detail3D`, `vehicleDetail3D` | `models.js` `buildingModel` / `unitModel` (umumiy model qurilayotganda) |

`src/countries/index.js`: `COUNTRIES` (`id → {config, base, drawSpecial, zona}`), `TEMPLATE_COUNTRY`, `colorToNumber('#rrggbb') → 0xrrggbb`, `drawWithZona(id, hook, ...args) → bool`.

---

#### Bino me'morchiligi

Davlatlarning binolari tuzilishi bilan farqlanadi. Ixtiyoriy `zona.architecture` obyekti bino turi yoki `default` kalitida
qismlar ro'yxatini saqlaydi. Har qism `[x, z, kenglik, chuqurlik, balandlik]`.
Dastlabki to'rt qiymat bino o'lchamiga nisbatan, markaz (0, 0), balandlik plitkada.
2D va 3D bir xil chizmadan foydalanadi.

## 10. Ko'rinish modullari (`src/view/`)

`GameScene` (Savron) barcha modullarni yaratadi: **`new Modul(scene, ctx)`**, har kadr **`update(alpha, deltaMs)`**, sahna yopilganda **`destroy()`**.
UI modullarda ixtiyoriy **`containsPoint(screenX, screenY) → bool`** — sichqoncha panel ustida bo'lsa `true` (shunda dunyo bosishi e'tiborsiz qoladi).

`ctx` (GameScene.ctx):

| Maydon | Tavsif |
| --- | --- |
| `scene` | GameScene |
| `sim`, `world` | Simulation va uning dunyosi (faqat o'qish) |
| `mode` | `'observe'` \| `'play'` |
| `countryId` | O'yinchi davlati yoki `null` (kuzatuvchi) |
| `worldLayer` | Dunyo qatlami (zoom bilan) — xarita, bino, birliklar |
| `uiLayer` | Interfeys qatlami (zoomsiz, ekran px) — HUD, menyu, minimap |
| `camera` | 3D: `Camera3D` — `jumpTo(x, y)`, `getViewRect()`, `toWorld(sx, sy) → {x, y}` (ekran → yer, px), `toScreen(x, y, h) → {x, y} \| null`, `zoom`, `yaw`. 2D: `CameraControl` — `jumpTo`, `getViewRect`, `zoomAt(z, sx, sy)`. Ekran↔dunyo hisobini **faqat** shu orqali qiling (`cameras.main.getWorldPoint` emas) |
| `art` | `ArtCache` (`src/view/art/`): soxta 3D rasmlarni bir marta chizib, Phaser rasmiga aylantiradi (`strip` — 16 yo'nalish, `single` — bino) |
| `media` | `Media` (`src/view/media/Media.js`): `ready`, `skinOf(id)`, `unitLook(e)`, `buildingLook(id, type)`, `frame(id)`, `partTexture`, `shadowTexture`, `buildingTexture`, `supplyTexture` — dizayn kutubxonasi |
| `fx` | 2D `Effects` yoki 3D `Effects3D`: `enabled`, `play(name, x, y)`, `unitDied(e)` — portlash, chaqnash, qoldiq, xaroba, tutun, samolyot (o'q otishni renderer o'zi chaqiradi) |
| `sound` | `SoundDirector`: `play(name, x?, y?)`, `announce(name)` — ovoz va e'lonchi (qonun 04, 8-band). UI tugmalari: `ctx.sound.play('ui-tugma')` |
| `decalLayer`, `shadowLayer` | Container'lar `objectLayer` ostida: yerdagi izlar (qoldiq, xaroba) va birlik soyalari |
| `objectLayer` | Texnika va binolar rasmlari uchun Container (`worldLayer` ichida); har kadr `depth` (= oyog'ining `y` i) bo'yicha tartiblanadi — pastdagi oldinda |
| `isPointerOverUI(pointer)` | Sichqoncha biror UI panel ustidami |

**Qoida:** har bir yaratilgan Phaser obyekti `ctx.worldLayer.add(obj)` yoki `ctx.uiLayer.add(obj)` ga qo'shiladi (aks holda ikki kamerada ikki marta chiziladi).
Interpolyatsiya: `x = prevX + (x − prevX) × alpha`.

| Modul | Egasi | Qatlam | Qachon yaratiladi |
| --- | --- | --- | --- |
| `MapRenderer` | Savron | world | doim. `drawEmblem(g, emblem, x, y, size, color)` eksport qiladi |
| `BuildingRenderer` | yadro | world | doim. Standart rasm — soxta 3D (`art/models.js`): bino, minora quroli (nishonga buriladi), ta'minot ombori, arvoh; qurilayotgan bino pastdan yuqoriga "o'sadi". Tuman, jon chizig'i; davlat `zona.drawBuilding(g, type, colors, w, h)` bersa va `true` qaytarsa — uning rasmi ((0,0) — bino markazi) |
| `UnitRenderer` | yadro (Sardor yozgan) | world | doim. Standart rasm — soxta 3D, 16 yo'nalish: korpus harakatga, minora nishonga buriladi. Davlat `zona.drawUnit` bersa va `true` qaytarsa — uning rasmi; maxsus birlik — `COUNTRIES[id].drawSpecial` |
| `Selection` | Sardor | world/ui | faqat `play`. `selectedIds` maydoni. Chap tugma — tanlash/ramka, o'ng — MOVE/ATTACK (quruvchi tanlangan bo'lsa, o'z chala yoki shikastlangan binosiga o'ng tugma — eng yaqin quruvchiga REPAIR: qurilish davom etadi), **F** + chap — ATTACK_MOVE, **G** + chap — GUARD, **Shift + o'ng** — MOVE (append: true) joriy yurish yo'liga nuqta qo'shadi, **X** — STOP, **Shift+1..9** — guruhni saqlash, **1..9** — guruhni tanlash, **V** — doiraviy kuch radiusini ko'rish, **Q** — ABILITY. Buyruqni **to'g'ridan-to'g'ri** `ctx.sim.issueCommand(ctx.countryId, cmd)` bilan yuboradi (bufer yo'q; simulyatsiyada o'yinchi davlatining boshqaruvchisi `null`) |
| `BuildMenu` | yadro | ui | faqat `play`. Pastki panel: bino tugmasi → soya (yashil/qizil) → chap BUILD, o'ng/Esc bekor, Shift ketma-ket; birlik tugmasi → PRODUCE (navbati eng qisqa bino), o'ng → CANCEL. Joylashda `containsPoint` butun ekran uchun `true` |
| `HUD` | yadro | ui | doim. Tezlik tugmalari `scene.setSpeed(n)`, `scene.togglePause()` |
| `Minimap` | yadro | ui | doim. `ctx.camera.jumpTo`, `ctx.camera.getViewRect()` |
| `StatsPanel` | yadro | ui | faqat `observe` |
| `TouchControls` | O'qituvchi (yadro) | ui | doim (tugmalar — faqat `play` va sensorli qurilmada). Qonun 04, 16-band. **Birinchi** yaratiladi (pointerdown tinglovchisi boshqalardan oldin). `ctx.touch`: `mods` (Set: `'SHIFT'` — Navbat, `'C'` — Egallash; `Selection.held()` va `BuildMenu.repeatHeld` o'qiydi), `touchCount`, `visible`. Barmoq hodisalari (`pointer.wasTouch`) Selection'ga to'g'ridan-to'g'ri bormaydi: bosish → `clickSelect` / `rightClick` / `repairClick` / `inspect` / `clear`, ramka → `boxSelect`, nishonli tugmalar → `abilityAt`, `attackMove`, `guardAt`, `forceFireAt`, `rallyClick`. Kamera: `panBy(ax, ay, bx, by)`, `zoomAt`, `rotateBy(rad)` (2D da bo'sh), `worldZoom`. BuildMenu joylashda barmoq bilan `touchAnchor`, `placeAtAnchor()`, `panelContains()` |
| `GeneralPanel` (`ui/GeneralPanel.js`) | yadro | ui | faqat `play`. **Z** — general kuchlari menyusi: unvon, tajriba chizig'i, ochko, 8 kuch qatori. "SOTIB OL" — `BUY_POWER`; faol kuch nomi — nishonlash rejimi (`containsPoint` butun ekranga `true`, kursor nishon), xaritani bosish — `USE_POWER {power, x, y}`, o'ng tugma / ESC — bekor. Unvon oshsa o'zi ochiladi. Fozil HUD bilan birlashtirib qayta bezashi mumkin (manba-kod reja U-1) |
| `RelyefRenderer` | O'qituvchi | world | doim. Tepalik qoyasi va xarobalar, xarita ustida, binolar ostida |
| `CloudRenderer` | O'qituvchi | world | doim. Bulutlar (bezak), birliklar ustida |
| `FogRenderer` | O'qituvchi | world | doim (faqat `play` da chizadi). Tuman, eng ustida |
| **3D:** `three/Scene3D`, `Camera3D`, `Terrain3D`, `Buildings3D`, `Units3D`, `Effects3D`, `Overlay3D` | O'qituvchi (yadro) | Three.js kanvasi (Phaser kanvasi ostida) | **standart**. Phaser asosiy kamerasi yashirin, interfeys kamerasi ishlaydi. `MapRenderer`, `RelyefRenderer`, `Building/UnitRenderer`, `CloudRenderer`, `FogRenderer`, `Effects` — faqat 2D da (`?view=2d` yoki WebGL yo'q). 3D da davlat ko'rinishi `zona.skin` dan; `zona.drawUnit/drawBuilding/drawSpecial` faqat 2D da ishlaydi |
| `Effects` (`media/Effects.js`) | O'qituvchi (yadro) | world | doim. `ctx.fx`; hodisalar: `buildingDestroyed`, `abilityUsed`; o'q yo'qolsa — tekkan joyda effekt |
| `SoundDirector` (`media/Sound.js`) | O'qituvchi (yadro) | — | doim. `ctx.sound`; hodisalarni tinglaydi; o'yinchi buyruqlarini kuzatadi (sim o'zgarmaydi); **M** — ovoz |

**Dizayn kutubxonasi:** `GameScene.preload()` `preloadMedia(scene)` bilan atlaslar, effekt lentalari va ovozlarni yuklaydi
(`public/media/`). Yuklanmasa — o'yin eski rasmlar bilan ishlaydi. Qoidalar va katalog: skill `.claude/skills/oyin-dizayni`.

**Interfeys mavzusi:** `src/view/ui/military.js` (yadro) — `MIL` ranglar/shriftlar, `MIL_TEXT`, `stencil`, `plate`, `headerStrip`,
`hazard`, `buttonPlate(g, x, y, w, h, state, accent)`, `gauge`, `MilButton` (`setSelected`), `tacticalBackdrop`, `radarSweep`.
Har UI modul (HUD, BuildMenu, Minimap, StatsPanel, MenuScene, ResultScene) shu bilan chiziladi (skill 17-bo'lim).

**Sinov rejimi:** `?test=stress` — o'yin boshida har davlatga 60 birlik (`spawnStressArmy`, `src/sim/core/debug.js`), hammasi markazga ATTACK_MOVE; chap-pastda FPS va birliklar soni. Unumdorlikni (240 birlik, ≥ 30 FPS) shu bilan tekshiring.

GameScene ochiq API: `scene.speed`, `scene.paused`, `setSpeed(1|2|5|10)`, `changeSpeed(±1)`, `togglePause()`, `setPaused(bool)`, `scene.seed`.
**Klaviatura — kim qaysi tugmani band qiladi (boshqa modul tegmaydi):**

| Tugma | Modul | Vazifa |
| --- | --- | --- |
| W A S D, ekran chetlari, g'ildirak | CameraControl / Camera3D | Kamera, zoom 0.5–4 |
| Z, C, o'rta tugma bilan sudrash, R / Home | Camera3D | Kamerani burish, standart holat (qonun 04-4) |
| O'ng tugmani bosib sudrash | Camera3D, CameraControl | Xaritani surish; qisqa bosish (`VIEW.RIGHT_DRAG_MIN_PX` dan kam) — buyruq, Selection (qonun 04-2) |
| Ko'rinib turgan garnizon ustida o'ng tugma | Selection | `garrison` tegli piyodalar bo'sh o'rin bo'lsa kiradi. Dushman joylashgan binoga hujum buyrug'i beriladi. O'z garnizoningizni chap tugma bilan bossangiz, ichidagi askarlar birga tanlanadi. |
| Space, `,` `.` | GameScene | Pauza, tezlik −/+ |
| B, J, T | Selection, HUD | Bo‘sh quruvchi, barcha havo birliklari, so‘nggi hujum joyi |
| L + chap, P, G + o‘z birligi | Selection | Saf, tarqalish, kuzatib qo‘riqlash |
| Piyoda bilan yig‘uvchiga o‘ng tugma, U | Selection | Mindirish, tanlangan mashinalardan tushirish |
| F + chap, X, 1..9, Shift+1..9, Q | Selection | ATTACK_MOVE, STOP, guruhlar, qobiliyat |
| Esc | BuildMenu | Bino joylashni bekor qilish |
| M | SoundDirector | Ovozni o'chirish/yoqish |
| V | Inspect3D (GameScene) | Tanlangan bino/texnikani katta oynada ko'rish (aylantirish, zoom); Esc / V — yopish. Faqat 3D |

Ctrl+raqam ishlatilmaydi (brauzer tab almashtiradi).

Sahnalar: `MenuScene` → `this.scene.start('GameScene', {mode, countryId?, difficulty?, seed?})`. O'yin tugagach GameScene → `ResultScene` ga `{winner, reason, scores, tick, seed, mode, countryId, difficulty}` beradi. Urug' bo'lmasa `?seed=` URL dan, u ham bo'lmasa tasodifiy.

Onlayn (`src/view/Online.js`, `server.js`): `Match` har `ONLINE.CHECKSUM_SECONDS` da `checksum` hodisasini serverga yuboradi; server o'z simulyatsiyasi yig'indisi bilan solishtiradi, mos kelmasa `desync` qaytaradi — `match.status` "Sinxron buzildi (tik N)", `notify({type:'desync', tick})` (o'yin to'xtamaydi; sabab — deterministik bo'lmagan kod, `src/sim` da `Math.random`/`Date.now` taqiqi shuning uchun).

Erta boshlash: xonada `ONLINE.MIN_PLAYERS` (2) va undan ko'p o'yinchi bo'lsa, istalgani `match.begin()` → `{type:'begin'}` yuboradi (5 kishi to'lsa — o'zi). Server `{type:'start', seed, humans}` beradi; `humans` dan tashqari davlatlarni server ham, har mijoz ham `createAI(id, ONLINE.AI_DIFFICULTY)` bilan boshqaradi (`match.humans`). `players` xabarida `min`. Boshlangandan keyin bo'sh (AI) davlatga kirib bo'lmaydi. `Simulation.step` boshqaruvchi buyruqlarini `issueCommand` orqali emas, to'g'ridan-to'g'ri navbatga qo'yadi (onlayn o'ram AI'ni to'smasin).

---

## 11. Asboblar

| Buyruq | Fayl | Egasi | Shartnoma |
| --- | --- | --- | --- |
| `npm run validate` | `tools/validate.js` | Salohiddin | Hamma davlat o'tsa chiqish kodi 0, aks holda 1 |
| `npm run tournament -- --games N [--quick]` | `tools/tournament.js` | Fozil | Natija `public/tournament-results.json` |
| `npm run media` | `tools/media.js` | O'qituvchi | `assets-src/rasm/` → `public/media/atlas/`, `public/media/effekt/`, `src/view/media/catalog.js` (avtomatik) |

---

## O'zgarishlar ro'yxati

| Versiya | Nima o'zgardi | Sabab |
| --- | --- | --- |
| 1.29 erta-boshlash (o'qituvchi, 2026-12-22) | §10 onlayn: `ONLINE.MIN_PLAYERS`, `ONLINE.AI_DIFFICULTY`, `{type:'begin'}`, `start.humans`, `match.begin()`, `match.humans`; bo'sh davlatlar AI; boshqaruvchi buyruqlari to'g'ridan-to'g'ri `commandQueue` ga | O'qituvchi: 2 kishi kirsa ham o'yinni boshlash mumkin bo'lsin |
| 1.28 (2026-12-22) | §3 `world.roads` va `ruins[].style`, §5.2 “Sakkiz ko'prik”, §10 garnizon boshqaruvi | Yo'llar va garnizonlar 2D hamda 3D da bir xil joyda ko'rinadi. |
| 1.27 mobil (o'qituvchi, 2026-12-21) | §10 `TouchControls` (`ctx.touch`), `src/view/screen.js` (`uiScale`, `isTouchDevice`, `fitGame`, to'liq ekran); Phaser `Scale.NONE` + `zoom` (kichik ekranda mantiqiy o'lcham kattaroq), `input.activePointers`; `Selection.held/selectSameType/selectAllOnScreen/inspect/clear/guardAt/forceFireAt/abilityAt`; kameralarga `panBy`, `rotateBy`; `BuildMenu.touchAnchor/placeAtAnchor/panelContains/repeatHeld`; `constants.js`: `TOUCH`, `SCREEN`; `index.html`: viewport, PWA manifest, tik holat oynasi | O'qituvchi: o'yin telefonda 100% ishlasin (qonun 04, 16-band). O'yin qoidasi o'zgarmadi |
| 1.26 korish-oynasi (o'qituvchi, 2026-12-20) | §10 klaviatura: **V** — `src/view/three/Inspect3D.js` (tanlangan bino/texnika alohida WebGL oynada, OrbitControls, GLB animatsiyasi bilan); `VIEW.ZOOM_MAX` 2 → 4 | O'qituvchi: binolar va texnikani katta qilib yaxshilab ko'rish |
| 1.25 eisenwolf-glb (o'qituvchi, 2026-12-20) | §9.4 `zona.unitGlb3D` — tayyor GLB model katalogdan; `src/view/three/GlbUnits3D.js` (`GLB_MODELS`, GLTFLoader + DRACOLoader, har birlikka SkeletonUtils nusxa va AnimationMixer); `Units3D.attachGlb`; `public/media/model/` (EISENWOLF A3, Draco dekoder). Germaniya tanki — EISENWOLF A3 va uchta dron | O'qituvchi qarori: o'qituvchi yaratgan 3D model Germaniyaga |
| 1.24 q6-yiguvchi (o'qituvchi, 2026-12-20) | Yig'uvchi ombor tanlashi (I-1): `Workers.pickSupply` — eng yaqin qutili ombor, yonida (`SUPPLY.AVOID_ENEMY_TILES` 8) ko'rinib turgan dushman jangchisi bo'lgan ombor faqat xavfsizi qolmaganda; bo'sh ombor darhol tashlanadi (bor edi). J-4 — zarar formulasi qonun 02-2 da qotirildi (ko'paytma): kod o'zgarmadi | Manba-kod reja I-1, J-4 (Q6), qonun 01-8, 02-2 |
| 1.23 q6-checksum (o'qituvchi, 2026-12-20) | §7 `checksum` hodisasi, `World.checksum()`, `ONLINE.CHECKSUM_SECONDS`; §10 onlayn: `Match` yig'indini serverga yuboradi (`{type:'checksum', tick, value}`), server (`server.js`) o'zinikiga solishtiradi, mos kelmasa `{type:'desync', tick}` → `match.status` "Sinxron buzildi", `notify({type:'desync'})` | Manba-kod reja R-2 (Q6) |
| 1.22 q6-astar (o'qituvchi, 2026-12-20) | §8.1 A* sifati (A-2): `UNIT_TUNING.TURN_COST` (0,2, yo'nalish o'zgarsa), `ALLY_COST` (0,5, bekor turgan o'z birligi plitkasi — `processPathQueue` `costAt` beradi), `SMOOTH_PATH` — navbatda topilgan yo'l `smoothPath` (string-pulling) bilan tekislanadi: `unit.path` endi faqat burilish nuqtalari; `findPath(grid, from, to, costAt?)`, `smoothPath(grid, from, path)`, `lineClear(grid, a, b)` eksport | Manba-kod reja A-2 (Q6), qonun 02-14 |
| 1.21 q6-jamoa (o'qituvchi, 2026-12-20) | §9 `aiPersonality.teams` (A-10): `AIController.currentTeam/nextType/teamCopies`, `validateCountry` tekshiradi; A-9 — yig'uvchi soni (`COLLECTORS_PER_CENTER`) va `tooRisky` formulasi test bilan tasdiqlandi, yangi konstanta yo'q | Manba-kod reja A-9, A-10 (Q6), qonun 06-3, 06-4 |
| 1.20 q6-hunt (o'qituvchi, 2026-12-20) | §6 `HUNT` (A-5), `order {type:'hunt'}`; §5 `exitTile`, `producerExits`, `doorProblem`, `placementProblem` `exits` (I-3); bekor quruvchi `BUILDER_BORED_SECONDS` (3) dan keyin `BUILDER_BORED_TILES` (6) ichidagi shikastlangan bitgan binoga o'zi `repair` oladi (I-4, `unit.idleTicks`); AI sur'ati `AI.PACE` (A-8, `AIController.paceFactor`); `healEntity` — bir tikda eng katta manba qoladi (`healedAmount`) | Manba-kod reja A-5, A-8, I-3, I-4 (Q6), qonun 01-3, 01-16, 02-4, 06-2 |
| 1.19 q6-nishon (o'qituvchi, 2026-12-20) | REJECT `alreadyResearched` (T-2); `AI.ACQUIRE_FACTOR` — AI birligi avto-nishonni qiyinlik bo'yicha kengroq sezadi (A-7, `country.controller.difficulty`); javob hujumi (A-6): bekor birlik `RETALIATE_TILES` (6) ichida oxirgi `RETALIATE_SECONDS` (2) da zarar olgan o'zinikining hujumchisiga o'zi `order {type:'attack', retaliate:true, origin}` oladi, `CHASE_MAX_TILES` dan uzoq quvmaydi | Manba-kod reja T-2, A-6, A-7 (Q6), qonun 02-4, 03-3, 06-6 |
| 1.18 q6-davolash (o'qituvchi, 2026-12-20) | §4.1 `healedTick`, `World.healEntity(e, amount, tick)`, `HEALING.STACK`; hamma uzluksiz tuzatish shu orqali (Building ta'miri, zavod/kazarma, general kuchi `heal`, veteran, aerodrom). A-14 arvoh binolar allaqachon bor (`world.ghosts`) — reja yopildi | Manba-kod reja J-5, A-14 (Q6), qonun 01-16 |
| 1.17 q6-yol-zonalari (o'qituvchi, 2026-12-20) | §5.1 `Grid.regionOf`, `invalidateRegions`; `findPath` hududlar har xil → `null` (A* chaqirilmaydi) | Manba-kod reja A-1 (Q6), qonun 02-14 |
| 1.16 q6-magazin (o'qituvchi, 2026-12-20) | §4.2 `clip`, `ammo`, `reloadUntilTick`; `UNIT_STATS[*].clip/reloadSeconds` (raketachi 3/2 s, zarar 24→32; zenit 5/1 s); reaktiv `flight.ammo` → `unit.ammo` (`clip` = `JET.AMMO`); `special.clip/reloadSeconds` ixtiyoriy (validator) | Manba-kod reja J-3 (Q6), qonun 02-3 |
| 1.15 q6-teglar (o'qituvchi, 2026-12-20) | §4.2 `unit.tags`; `constants.js`: `UNIT_TAG_NAMES`, `unitTags(type, stats)`, `UNIT_TAGS`, `hasTag`; `getUnitStats(...).tags`; yadro (Combat zirh turi, Commands capturer/garrison/worker, Building builder, Mines, Veterancy, Simulation armyValue, AI builder/harvester/capturer) teglarga qaraydi; `WORKER_TYPES` ro'yxati qoladi (teg manbai) | Manba-kod reja R-1 (Q6) |
| 1.14 q5-mudofaa-aylanasi (o'qituvchi, 2026-12-20) | §8.4 mudofaa aylanasi: `AI.DEFENSE_TOWERS/DEFENSE_RING_TILES/DEFENSE_SEARCH_TILES`, `AIController.defenseSpot`, `spotAround` (findSpot dan ajratildi) | Manba-kod reja A-11 (Q5), qonun 06-8 |
| 1.13 q5-garnizon (o'qituvchi, 2026-12-20) | §3 `world.ruins` (manfiy id, `getEntity`), §4.2 `unit.garrisonId`, §6 `ENTER`/`EXIT`, §7 `garrisonEntered`/`garrisonLeft`; `GARRISON` konstantasi; `src/sim/units/Garrison.js`; `Combat`: garnizonli xaroba bino kabi nishon, ichidagi nishon emas, masofa bonusi; `ATTACK` xarobaga (`getEntity`); `MapGen` → `map.ruins`; Selection: o'ng tugma xarobaga — ENTER | Manba-kod reja J-7 (Q5), qonun 02-8, 05-5 |
| 1.12 q5-egallash (o'qituvchi, 2026-12-20) | §6 `CAPTURE {buildingId}`, `building.capture`, §7 `buildingCaptured` (`Economy.updateBuildingCapture/captureBuilding`, `CAPTURE_RESEARCH.buildingSeconds/buildingRadius`); reaktivlar chegarasi `Building.jetCapOf/jetsWithQueued` (qo'nish joyi × `JET.PAD_SLOTS`, PRODUCE → `limitReached`), AI `jetBudget`; AI bo'sh quruvchi `AI.REPAIR_BELOW` dan tushgan binoni tuzatadi; Selection: C + o'ng — egallash | Manba-kod reja J-11, J-10, A-13 (Q5) |
| 1.11 q4-yakuni-2 (o'qituvchi, 2026-12-20) | `HEALTH_STATES.slowFactor` (0,5 / 0,8 konstantada); `UNIT_TUNING.GROUP_SPEED`, `unit.groupSpeed` — guruh eng sekin a'zo tezligida (`planNewOrders`, `stepPx`); daromad binosi kam energiyada ham to'laydi (qonun 01-12) | Manba-kod reja A-3, A-4, I-2 |
| 1.10 q4-yakuni-1 (o'qituvchi, 2026-12-20) | §6 `SET_RALLY` (`Building.setRally`); `unit.exposedUntilTick`, `CAMOUFLAGE_BREAK.recloakSeconds`; `ABILITY_TEMPLATES.freeze.affects`; `POWER.BROWNOUT` ro'yxati (hujjat); `AI.VALUE_TARGET` — `AIController.richestPoint` (strategik qurol, zarba kuchlari, airStrike nishoni); AI `SET_RALLY`; Selection: bino tanlanganda o'ng tugma — yig'ilish nuqtasi, bayroqcha | Manba-kod reja I-5, I-6, J-6, J-8, A-12 |
| 1.9 general-kuchlari (o'qituvchi, 2026-12-20) | §3.1 `rank`, `rankXp`, `powerPoints`, `powers`, `powerCooldowns`; §6 `BUY_POWER`, `USE_POWER {power}`, ABILITY = power `ability`, `rankTooLow`/`noPowerPoints`/`powerLocked`; §7 `countryPromoted`, `powerBought`, `powerUsed`; §8 `GeneralPowers.js`, `Veterancy.xpValueOf/promoteUnit`, `Abilities.scheduleStrike`; §9 `aiPersonality.powerOrder`; §10 `GeneralPanel` (Z); `constants.js`: `RANK`, `GENERAL_POWERS`, `POWER_REVEAL`, `DEFAULT_AI.POWER_ORDER/REPAIR_POWER_HP_RATIO`; `world.reveals`; `createAI` o'rami zona AI uchun kuch sotib oladi va yopiq kuch buyrug'ini tashlaydi; maxsus birlik `special` kuchi bilan ochiladi | Qonun 03, 4–6-band (Q4), manba-kod reja T-1 |
| zona-3d-model (o'qituvchi, 2026-12-19) | §9.4: `zona.unitModel3D`, `zona.buildingModel3D` (yadro `kit` beradi: `THREE`, `Builder`, `unitModel`, `buildingModel`), `src/view/three/zonaKit.js` (`KIT3D`, `zonaModel3D`); `detail3D`, `vehicleDetail3D`, `architecture` §9.4 jadvaliga yozildi; Germaniya modellari `src/countries/germany/texnika3d.js`, `binolar3d.js` ga ko'chdi, `Units3D`/`Buildings3D` da `owner === 'germany'` model sharti olib tashlandi | Salohiddinning SO'ROV #99 — o'qituvchi qarori |
| oquvchi-takliflari (o'qituvchi, 2026-12-19) | `BUILDING_TYPES` + `airfield`; `UNIT_TYPES` + `submarine`, `zenit`, `fighter`, `attackJet`, `helicopter`, `drone` (`UNIT_STATS.sight`); `ANTI_AIR`; `UPGRADES.mines`, `MINES`, `world.mines` (`Mines.js` `updateMines`, tikda `updateSuperweapons` dan keyin); `SUPERWEAPONS.bomba.fire`, `world.fires`; `SUPERWEAPON_KILLS_SUPERWEAPON`; `DAMAGE_TYPES.mine`; JetFlight aerodromi: `techCenter`, `airfield`, Ford; buyruq paneli hamma davlatda (`BuildMenu.nameOf`, `three/portraits.js`); serverda `upgrade` maydoni | O'quvchilar takliflari #96, #84, #80, #73, #74, #79, #95 — o'qituvchi qarori |
| reaktiv-samolyot (o'qituvchi, 2026-12-18) | `UNIT_STATS`/arsenal `jet: true`; `constants.js`: `JET`; birlikda `jet`, `flight` (`mode`: cruise/extend/rtb/rearm, `ammo`, `passShots`, `padId`, `slot`); `JetFlight.js` `updateJetMovement`; `Combat.js` reaktiv otishi; ko'rinish: balandlik, qiyshayish, `JetTrails3D`, ovoz `otish-raketa`; `?test=havo` | O'qituvchi qarori: samolyot real parvoz qiladi (qonun 02, 15-band) |
| cheksiz-birlik (o'qituvchi, 2026-12-18) | `constants.js`: `UNLIMITED_UNITS`, `unitCapOf(owner, human)` (`human` = `!country.controller`); `queueUnit`, yig'uvchi, Ford samolyoti, safarbarlik `unitCapOf` ishlatadi; AI har doim `UNIT_CAP`; HUD/Germaniya paneli `N/∞` | O'qituvchi qarori: Germaniya birlik soni cheksiz (qonun 01, 21-band) |
| hammasi-ochiq (o'qituvchi, 2026-12-18) | `constants.js`: `UNLOCK_ALL`; §8.2 `unlockProblem` va `missingUnitRequirement` `UNLOCK_ALL.countries` dagi davlat uchun `requires` ni tekshirmaydi (`limit` tekshiriladi) | O'qituvchi qarori: Germaniyaga hamma bino va texnika boshidan ochiq (qonun 03, 12-band) |
| cheksiz-pul (o'qituvchi, 2026-12-18) | §3.1 `unlimitedMoney`; `constants.js`: `UNLIMITED_MONEY`; `World.js`: `refillUnlimitedMoney`; view: `getView().me.unlimitedMoney`; HUD, StatsPanel, Germaniya paneli `∞` ko'rsatadi | O'qituvchi qarori: Germaniya puli doimo cheksiz, hamma o'yinda (qonun 01, 20-band) |
| dizayn-tizimi (o'qituvchi, 2026-12-17) | §9.4 `zona.skin`, rasm tartibi, `drawSpecial` — zaxira; §10 `ctx.media`, `ctx.fx`, `ctx.sound`, `decalLayer`, `shadowLayer`, `Effects`, `SoundDirector`, `GameScene.preload`, M tugmasi; §11 `npm run media`; §12 kutubxona egasi | O'qituvchi qarori: yagona dizayn uslubi va ovoz (skill `oyin-dizayni`). O'yin qoidasi o'zgarmadi |
| yadro-balans (o'qituvchi, 2026-12-16) | §8.3 egasi — yadro; validator qoidalari ro'yxati, darvozalar algoritmi; kuch formulasiga splash/minRange; qobiliyat tiklanishi formulasi; `BALANCE` ga yangi raqamlar | `validateCountry` stub edi — validate hech narsani tekshirmasdi |
| jiddiy-uslub (o'qituvchi, 2026-12-17) | §10 `ctx.art`, `ctx.objectLayer`; `BuildingRenderer` va `UnitRenderer` standart rasmi soxta 3D (`src/view/art/`); zona ilgaklari o'zgarmadi | O'qituvchi so'rovi: jiddiy harbiy uslub. Faqat ko'rinish, o'yin qoidasi o'zgarmadi |
| q2-ai (o'qituvchi, 2026-12-17) | §8.5 `approaches` (`world.approaches`, `MapGen` beradi); `constants.js`: `MAPGEN.APPROACH_GATHER_OUT`, `AI.TEAM_WAIT_SECONDS`, `AI.WAVE_MAX`, `AI.WAVE_GROWTH`, `DEFAULT_AI.GATHER_RADIUS`, `DEFAULT_AI.ENTRY_RADIUS` | Qonun 07, Q2: 05-8, 06-4, 06-9 |
| q2-golib (o'qituvchi, 2026-12-16) | §3.1 `alive` yangi yengilish qoidasi, `stats`; §5.3 tuman kechikishi, qurilayotgan bino, yengilganga ochiq, arvohlar, radar; §6 BUILD `hq` (qayta qurish), `noHq`; §7 `gameOver.stats`; §8.5 `ghosts`, `hasRadar`, `me.stats`; `constants.js`: `FOG.LINGER_SECONDS`, `hq.cost` 500 | Qonun 07, Q2: 03-10, 03-11, 02-12, 02-13 |
| q2-iqtisod (o'qituvchi, 2026-12-16) | §3 `supplies`, `power`, quduq to'lovi; §3.3 ombor; §4 yangi turlar, `task`, `carry`, `selling`; §6 `SELL`, `REPAIR`, `BUILD.builderId`, `CANCEL.index`, 8 yangi REJECT, `notInTerritory` olib tashlandi, navbat 9; §7 `buildingSold`, `powerChanged`; §8.2 `placementProblem`, `unlockProblem`, `sellBuilding`, `repairBuilding`, energiya, `Workers.js`; `isInTerritory` va `BUILD_RADIUS` olib tashlandi; §8.5 `supplies`, `me.power` | Qonun 07, Q2 — Generals iqtisodi (qonun 01, 03) |
| korinish-oynash (o'qituvchi, 2026-12-16) | §10: BuildingRenderer, BuildMenu, HUD, Minimap, StatsPanel egasi — yadro; BuildMenu va BuildingRenderer xatti-harakati yozildi; ResultScene ma'lumotiga `difficulty` qo'shildi | Odam o'ynashi uchun ko'rinish kerak edi; qonun 1.1 — umumiy qism markazda |
| yadro-birliklar (o'qituvchi, 2026-12-16) | §8.1 egasi — yadro (kod — Sardorniki, o'zgarishsiz); `getUnitStats` endi modifierlarni qo'llaydi | Sardorning tayyor ishi PR'siz qolgan edi; AI qo'shini yurishi va jang qilishi uchun |
| yadro-iqtisod (o'qituvchi, 2026-12-16) | §8.2 egasi — yadro; har funksiya tekshiruv tartibi aniq yozildi; yangi `isInTerritory`; §8.4 `AIController` 4-parametr `base`, egasi — yadro; `constants.js`: `DEFAULT_AI` | Qonun 1.1: umumiy qoidalar markazda yoziladi, o'quvchilar kutmaydi |
| q1-ai (o'qituvchi, 2026-12-16) | §8.4 AI qoidalari jadvali; `constants.js`: `AI`, `AI_DIFFICULTIES` | O'yin qonuni 06-ai-taktika (Q1): AI raqamlari faqat constants.js da bo'lsin |
| q1-xarita (o'qituvchi, 2026-12-16) | §5.2 `startExplored` (yangi), `rampWidth` 5; §5.3 boshlanish: `FOG.START_EXPLORED` | O'yin qonuni 05-xarita, 4- va 9-band (Q1) |
| generals-zona (o'qituvchi, 2026-12-15) | §5.2 `startWith`, `plateau`, `cliffDistance`, `cliffThickness`, `ramps`, `rampWidth`, `homeWell`, `ruins`, `zoneBorders`; §5.4 yangi: tepalik va kirish yo'llari, uy qudug'i (`well.home`), xarobalar, faqat shtab bilan boshlanish (`START_MONEY` 1090); `TERRAIN.CLIFF`, `TERRAIN.RUIN`; §5.3 o'z hududi boshidan ma'lum, o'z qudug'i ko'radi (`FOG.WELL_SIGHT`); §9.2 base.js dan faqat shtab; §10 `RelyefRenderer` | O'qituvchi: zona haqiqiy Generals'dagidek bo'lsin |
| tuman (o'qituvchi, 2026-12-15) | Xarita 128×128; §5.2 `zoneOffset` (zona joyi), mayda ko'llar, yakka daraxtlar, bulutlar, `fogOfWar`; §5.3 tuman (`Vision.js`, `world.vision`, `isVisibleTo`), §2.1 8-bosqichda `updateVision`, §8.5 `view.fog` va dushman faqat ko'rinsa, ATTACK tumandagiga — `badTarget`; §10 `CloudRenderer`, `FogRenderer` | O'qituvchi: Generals'dagidek — davlatlar bir-birining zonasini ko'rmasin |
| zona (o'qituvchi, 2026-12-15) | §5.2 xarita rejasi `src/xarita/xarita.js` (o'qituvchi): kattalik, zona, ko'l, o'rmon, quduqlar; `MAP_CONFIG`, `mapConfig.js`, `npm run xarita`. §9 davlat papkasi — erkin zona, §9.4 `zona.js` (o'z AI, bino/birlik/bezak rasmlari), `createAI`, `drawWithZona`. §9.2 baza: bino soni erkin, `START_BUILDINGS_BUDGET` 790; `BARRACKS_COUNT`, `TOWER_COUNT`, `MAX_WALLS` olib tashlandi. ESLint sim qoidalari `src/countries` va `src/xarita` ga ham | O'qituvchi: har kim o'z zonasida mustaqil ishlasin, xaritani o'qituvchi boshqaradi |
| 1.6.1 | `UNIT_TUNING`: `STUCK_MIN_MOVE_TILES`, `STUCK_MAX_REPATHS`, `SPATIAL_CELL_TILES`; §3 da `world.nextId`; `BAD_TARGET` izohi (o'lgan yoki ko'rinmas nishon ham) | Sardor (Issue #21), PR #6 |
| 1.6 | §10: interfeys mavzusi `src/view/ui/military.js`; FPS yozuvi chap-pastda | O'qituvchi qarori (2026-12-17): butun UI harbiy uslubda |
| 1.5 | `TERRAIN.BRIDGE`, `grid.navalView()/layerFor(unit)`, `unit.naval`; `port` bino va `ship` birlik; `notShore`; `riverWidth`, `bridges` (§5.2); kema port yonidagi suvda paydo bo'ladi; `plateau: false` | O'qituvchi qarori (2026-12-17): qoya halqasi yo'q, katta daryolar, port va kemalar |
| 1.4 | Xarita 256×256 (§5.2 `mapTiles` 64..256), `baseWalls` / `BASE_WALLS`; o'ng tugma bilan sudrash — kamera, o'ng tugma buyrug'i qo'yib yuborilganda (§10) | O'qituvchi qarori (2026-12-17): katta xarita, devorsiz baza, sichqoncha bilan surish |
| 1.3 | 3D ko'rinish (Three.js): §10 `ctx.camera.toWorld/toScreen`, 3D modullar, Z/C/R tugmalari; §12 `src/view/three/*`; 2D — zaxira | O'qituvchi qarori (2026-12-17) |
| 1.2 | Tugmalar jadvali (F/X/1..9/Shift+1..9, A va S kamerada); bino ostidagi birlikni chiqarish; paydo bo'lish joyi va rally; `findPath` → `null`/`[]`; o'qda `sourceType`, o'q `prevX/prevY` ni Sardor yozadi; yagona zirh formulasi (`ARMOR_MAX`); `distanceTo`, `isHidden`, `grid.nearestPassable`; ko'rinmas birlik qoidalari; `UNIT_CAP` chaqiruvchilari; kuch formulasi eslatmasi | Sardorning PR #6 dagi 8 bandi |
| 1.1 | `ATTACK_MOVE` buyrug'i va `order.type = 'attackMove'`; `world.units` / `world.economy` ichki joylari; `effects` ma'nosi aniqlashtirildi; `UNIT_TUNING` va `STRESS_TEST` raqamlari; `special.projectiles/splash/minRange` tavsifi; Selection buyruqni to'g'ridan-to'g'ri yuboradi; `?test=stress` | Sardorning savollari (Issue #2) |
| 1.0 | Birinchi versiya | 0-bosqich |
| 1.8 | Strategik qurol, texnologiya markazi, USE_POWER, taymerlar va uchta hodisa | O‘qituvchi qarori (2026-12-17), 03 §7–8. 1.7 vertolyot uchun ajratilgan |
