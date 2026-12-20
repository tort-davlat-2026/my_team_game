# Jurnal: O'qituvchi (@mamarizayev-mashrab)

Eng yangi yozuv tepada. Shakl: [README](README.md).

## 2026-12-20 (21) · oqituvchi/korish-oynasi
**Holat:** PR ochilmoqda
**Qildim:** Binolar va texnikani yaqindan ko'rish. (1) `VIEW.ZOOM_MAX` 2 → 4. (2) **V** tugmasi — `src/view/three/Inspect3D.js`: tanlangan birinchi narsa alohida WebGL oynada (DOM ustida), OrbitControls (aylantirish, g'ildirak, surish), avto-aylanish, RoomEnvironment yorug'ligi, soya, nom va davlat. Model o'yindagidek, to'liq detal (lod 'hi'); GLB tank dronlari bilan animatsiyada. Esc / V / × / fon — yopish (Esc bino joylashni bekor qilmaydi). Phaser import qilinmaydi — nomlar GameScene'dan beriladi. Headless Chrome'da tank va shtab tekshirildi, konsol toza.
**Fayllar:** src/view/three/Inspect3D.js, src/view/three/renderers.js, src/view/GameScene.js, src/sim/core/constants.js, tests/view/Inspect3D.test.js, CONTRACTS.md, docs/qonun/04-interfeys.md, PROGRESS.md, jurnal/oqituvchi.md
**Boshqalarga ta'siri:** Hamma — V tugmasi band (CONTRACTS §10). Fozil — interfeys yordam matniga V ni qo'shish mumkin. Salohiddin, Sardor — o'z zonangizdagi modellarni V bilan yaqindan tekshiring.
**Keyingi qadam:** holat paneliga "Ko'rish" tugmasi (Fozil bilan).
**Davom ettirish uchun:** `g.inspect3d.toggle()` konsoldan ham ochadi.
**To'siq / savol:** yo'q.
**O'rgandim:** GLB materialiga o'yin tumani (onBeforeCompile) qo'shilgan — alohida oynada material nusxasi va bo'sh onBeforeCompile kerak.

## 2026-12-20 (20) · oqituvchi/eisenwolf-glb
**Holat:** PR ochilmoqda
**Qildim:** O'qituvchi Blenderda yaratgan **EISENWOLF A3** tank modeli (uchta dron bilan) Germaniya tankiga qo'yildi. `Revision_02/LODs/LOD3` dan Blender orqali yengil nusxa: 14,6 ming uchburchak, 512 px WebP, Draco, 19 klip, 3 MB → `public/media/model/eisenwolf_a3.glb` (+ Draco dekoderi three paketidan). Yadro: `src/view/three/GlbUnits3D.js` — `GLB_MODELS` katalogi, GLTFLoader + DRACOLoader, har birlikka SkeletonUtils nusxa va AnimationMixer: `Drone Hover` + `Propeller Rotation` doim, `Track Movement` faqat yurganda, `Fire Animation` otganda; minora suyagi (`A3 • Azimuth`) nishonga. `Units3D.attachGlb`: GLB yuklanguncha yoki `maxInstances` (48) to'lsa — protsedur model; stvol uchi va qoldiq protsedur modeldan. Zona: `unitGlb3D: { tank: 'eisenwolf_a3' }`. Brauzerda (headless Chrome) tekshirildi: 3 GLB tank, konsol toza.
**Fayllar:** src/view/three/GlbUnits3D.js, src/view/three/Units3D.js, src/countries/germany/zona.js, public/media/model/*, public/media/MUALLIFLAR.md, tests/view/GlbUnits3D.test.js, tests/zona/zona.test.js, CONTRACTS.md, PROGRESS.md, jurnal/oqituvchi.md
**Boshqalarga ta'siri:** Salohiddin — Germaniya tanki endi GLB model; `texnika3d.js` dagi protsedur tank zaxira sifatida qoladi. Hamma — `zona.unitGlb3D` bilan katalogdagi modelni tanlash mumkin; yangi GLB faqat o'qituvchi orqali.
**Keyingi qadam:** ko'p tankda FPS ni `?test=stress` da kuzatish; kerak bo'lsa `maxInstances` ni kamaytirish.
**Davom ettirish uchun:** model manbasi `Desktop/game-model/Revision_02`; yengil nusxa Blender skripti bilan (import LOD3 → rasm 512 → glTF eksport, Draco, WEBP).
**To'siq / savol:** yo'q.
**O'rgandim:** skeletli GLB uchun har birlikka `SkeletonUtils.clone` kerak (oddiy clone skeletni bo'lishadi); geometriya va material umumiy qoladi.

## 2026-12-20 (19) · oqituvchi/q6-yiguvchi
**Holat:** main'ga qo'shilmoqda
**Qildim:** **I-1 yig'uvchi ombor tanlashi** (qonun 01-8): `Workers.pickSupply` — qutili eng yaqin ombor; yonida (`SUPPLY.AVOID_ENEMY_TILES` 8, ombor chetidan) shu davlatga ko'rinib turgan dushman jangchisi bo'lsa ombor xavfli, xavfsizi bo'lsa o'shanga; hammasi xavfli bo'lsa — eng yaqini (to'xtab qolmaydi). Bo'sh ombor darhol tashlanishi allaqachon bor edi; `SCAN_TILES` qo'shilmadi (xarita kichik — qaror). **J-4** — zarar formulasi qonun 02-2 da "Yakuniy formula" sifatida qotirildi (ko'paytma; Generals'dagi qo'shiluvchi stackdan farq yozildi), kod o'zgarmadi. 1 yangi test (SupplyPick), jami 757; lint, validate, build ✔. **Manba-kod rejasining (06-reja) yadro bandlari hammasi ✅**; qolgani U-1…U-9 — Fozil.
**Fayllar:** src/sim/core/constants.js, src/sim/economy/Workers.js, tests/economy/SupplyPick.test.js, CONTRACTS.md, docs/qonun/{01-iqtisod,02-jang}.md, docs/manba-kod/06-reja.md, PROGRESS.md, jurnal/oqituvchi.md
**Boshqalarga ta'siri:** Salohiddin — yig'uvchi endi dushman turgan ombordan qochadi, Britaniya iqtisod balansida hisobga oling. Fozil — U-1…U-9 rejadagi interfeys bandlari sizda (04-bob).
**Keyingi qadam:** o'quvchi PR'lari va SO'ROV'larini ko'rish; qonun 07 bo'yicha keyingi bosqich.
**Davom ettirish uchun:** `Workers.pickSupply`, `supplyThreatened`.
**To'siq / savol:** —

## 2026-12-20 (18) · oqituvchi/q6-checksum
**Holat:** main'ga qo'shilmoqda
**Qildim:** **R-2 onlayn nazorat yig'indisi** (Generals CRC): `World.checksum()` — 32 bit FNV-1a (tik; davlatlar: pul, tiriklik, unvon; entity'lar: id, egasi, tur, joy, jon, buyruq turi, navbat; xarobalar); `Simulation.step` har `ONLINE.CHECKSUM_SECONDS` (5) da `checksum` hodisasi (23-hodisa). `Online.js` `Match.attach` yig'indini serverga `{type:'checksum', tick, value}` yuboradi; `server.js` o'z simulyatsiyasi yig'indisini saqlaydi (oxirgi 40), o'yinchiniki bilan solishtiradi (server hali yetmagan bo'lsa — keyin), mos kelmasa `{type:'desync', tick}` → `match.status` "Sinxron buzildi (tik N)", `notify`. O'yin to'xtamaydi — ogohlantirish. Testlar: Checksum (1: bir xil urug' → teng, boshqa buyruq/pul → farq, hodisa 50/100-tiklarda), Online.test kengaytirildi (to'g'ri qiymatga javob yo'q, noto'g'risiga desync), Events 23; jami 756; lint (server.js ham), validate, build ✔.
**Fayllar:** src/sim/core/{constants,Events,World,Simulation}.js, src/view/Online.js, server.js, tests/core/{Checksum,Events}.test.js, tests/Online.test.js, CONTRACTS.md, docs/manba-kod/06-reja.md, PROGRESS.md, jurnal/oqituvchi.md
**Boshqalarga ta'siri:** Fozil — `notify({type:'desync', tick})` keladi, GameScene/HUD'da ko'rsatish mumkin (hozir `match.status` orqali chiqadi). Hamma — `src/sim` da deterministik bo'lmagan kod (Math.random, Date.now, Map tartibi o'zgarishi) endi onlaynda `desync` sifatida ko'rinadi.
**Keyingi qadam:** Q6 yadro qismi tugadi (U-1…U-9 — Fozil). Keyin: reja §4 Q7 (bo'lsa) yoki o'quvchi PR'lari/SO'ROV'larini ko'rish.
**Davom ettirish uchun:** `World.checksum`, `server.js` `room.checksums`.
**To'siq / savol:** —

## 2026-12-20 (17) · oqituvchi/q6-astar
**Holat:** main'ga qo'shilmoqda
**Qildim:** **A-2 A* sifati** (qonun 02-14): `UNIT_TUNING.TURN_COST` 0,2 — A* da yo'nalish o'zgarsa jarima (`dirOf` scratch; plitka bo'yicha, taxminiy, deterministik); `ALLY_COST` 0,5 — `processPathQueue` bekor turgan (buyruqsiz, yo'lsiz) o'z birliklari plitkalarini `costAt` orqali qimmatlashtiradi (bir tikda bir marta hisoblanadi, egasi va qatlami bo'yicha), `findPath(grid, from, to, costAt?)`; `SMOOTH_PATH` — topilgan yo'l `smoothPath` (string-pulling, `lineClear` yarim plitka qadam, burchak qoidasi) bilan tekislanadi — `unit.path` endi burilish nuqtalari. `findPath`ning o'zi tekislamaydi (testlar va ko'prik marshruti o'zgarmaydi). 3 yangi test (PathQuality), jami 755; lint, validate, build ✔.
**Fayllar:** src/sim/core/constants.js, src/sim/units/Pathfinding.js, tests/units/PathQuality.test.js, CONTRACTS.md, docs/qonun/02-jang.md, docs/manba-kod/06-reja.md, PROGRESS.md, jurnal/oqituvchi.md
**Boshqalarga ta'siri:** Sardor — `unit.path` qisqa (burilish nuqtalari); yo'l chizadigan debug/ko'rinish bo'lsa nuqtalar orasini chiziq deb oling. Fozil — birliklar endi to'g'ri chiziqda yuradi (ko'rinishda silliq).
**Keyingi qadam:** R-2 onlayn checksum (`world.checksum()`, `checksum` hodisasi, server tekshiruvi) — Q6 oxirgisi; keyin Q7 rejasi.
**Davom ettirish uchun:** `Pathfinding.smoothPath`, `idleAllyTiles`.
**To'siq / savol:** —

## 2026-12-20 (16) · oqituvchi/q6-jamoa
**Holat:** main'ga qo'shilmoqda
**Qildim:** **A-10 jamoa shablonlari** (qonun 06-4): `aiPersonality.teams = [{units: {tank: 1, infantry: 3}}]` — `AIController.currentTeam()` (to'lqin raqami % teams), `nextType(view, b, ctx)`: bino chiqara oladigan shablon turlaridan bor÷kerak nisbati eng kichigi; **nusxa chegarasi** `teamCopies` — tur `kerak × (tugallangan nusxalar + 1)` ga yetsa kutadi (oldinda ketgan tur orqadagini kutadi); shablonda yo'q tur chiqarilmaydi; shablon yo'q — eski aylanma. `validateCountry` teams shaklini tekshiradi. **A-9**: yig'uvchi soni (markaz × `COLLECTORS_PER_CENTER`, har o'tishda har markazga bittadan) va `tooRisky` formulasi allaqachon bor — test qo'shildi, qonun 06-3 Holat ✅. 4 yangi test (Teams), jami 752; lint, validate, build ✔.
**Fayllar:** src/sim/ai/AIController.js, src/sim/balance/validateCountry.js, tests/ai/Teams.test.js, CONTRACTS.md, docs/qonun/06-ai-taktika.md, docs/manba-kod/06-reja.md, PROGRESS.md, jurnal/oqituvchi.md
**Boshqalarga ta'siri:** Hamma zona — `config.js` da `aiPersonality.teams` berib o'z AI qo'shini tarkibini boshqarsa bo'ladi (ixtiyoriy; `npm run validate` tekshiradi). Fozil — zona AI'si yadro `AIController` dan foydalansa shablon o'zi ishlaydi.
**Keyingi qadam:** A-2 A* sifati (burilish/ittifoqchi jarimasi, tekislash), R-2 onlayn checksum.
**Davom ettirish uchun:** `AIController.nextType/teamCopies`.
**To'siq / savol:** —

## 2026-12-20 (15) · oqituvchi/q6-hunt
**Holat:** main'ga qo'shilmoqda
**Qildim:** **A-5 HUNT** (qonun 02-4): `COMMANDS.HUNT {unitIds}` → `order {type:'hunt'}`; `Combat.huntTarget` — xaritadagi eng yaqin ko'rinadigan dushman (birlik/bino/garnizonli xaroba), masofa cheklovisiz, o'lsa keyingisi; ishchi va reaktiv kirmaydi; Selection'da H. **I-3 eshik** (01-3): `Building.exitTile(b)` (spawnPoint shu formulaga o'tdi), `producerExits`, `doorProblem`; `placementProblem` `map.exits` (ixtiyoriy) — o'z eshikli binosining eshigini bosish `blocked`; `placeBuilding` va AI `canPlace` `doorProblem` ham chaqiradi. **I-4 bekor quruvchi** (01-16): `Workers.boredRepair` — `unit.idleTicks` ≥ `BUILDER_BORED_SECONDS` (3) bo'lsa `BUILDER_BORED_TILES` (6) ichidagi shikastlangan bitgan binoga `repair` vazifasi (boshqa quruvchi band bo'lmasa). **A-8 AI sur'ati** (06-2): `AI.PACE`, `AIController.paceFactor(money)` — o'ylash oralig'i va navbat ×0,5 / ×2. **J-5 tuzatish:** `healEntity` bir tikda eng katta manbani qoldiradi (`healedAmount`) — aks holda quruvchining 2 %/s ta'miri general kuchining ta'mirini to'sardi. Testlar: Hunt (1), BoredBuilder (1), ExitTile (1), Pace (1); Healing va Superweapon (nur — quruvchi tuzatmasin) moslandi; jami 748; lint, validate, build ✔.
**Fayllar:** src/sim/core/{constants,Commands,World}.js, src/sim/units/{Combat,Unit}.js, src/sim/economy/{Building,Workers}.js, src/sim/ai/AIController.js, src/view/Selection.js, tests/units/{Hunt,Healing}.test.js, tests/economy/{BoredBuilder,ExitTile}.test.js, tests/ai/Pace.test.js, tests/core/Superweapon.test.js, CONTRACTS.md, docs/qonun/{01-iqtisod,02-jang,06-ai-taktika}.md, docs/manba-kod/06-reja.md, PROGRESS.md, jurnal/oqituvchi.md
**Boshqalarga ta'siri:** SO'ROV: Fozil — `MenuScene` tugmalar ro'yxatiga `['H', 'ov (eng yaqin dushman)']` qo'shish. SO'ROV: Salohiddin — `src/countries/britain/ai.js` `canPlace` yadro bilan teng bo'lishi uchun `doorProblem(view.grid, type, tx, ty) === null` va `placementProblem` ga `exits: producerExits(view.entities, 'britain')` qo'shish (hozir eshik oldiga BUILD bersa yadro `blocked` qaytaradi, AI boshqa joy qidiradi — xato emas, lekin behuda urinish). Sardor — testlarda quruvchi 3 s bekor tursa yaqin shikastlangan binoga o'zi boradi; `order.type === 'hunt'` yangi buyruq turi.
**Keyingi qadam:** A-9 yig'uvchi/ombor tekshiruvi, A-10 jamoa shablonlari (`aiPersonality.teams`), A-2 A* sifati, R-2 checksum.
**Davom ettirish uchun:** `Combat.huntTarget`, `Building.doorProblem`, `Workers.boredRepair`, `AIController.paceFactor`.
**To'siq / savol:** —

## 2026-12-20 (14) · oqituvchi/q6-nishon
**Holat:** main'ga qo'shilmoqda
**Qildim:** **A-6 javob hujumi** (qonun 02-4): `Combat.retaliationTarget` — buyruqsiz birlik `RETALIATE_TILES` (6) ichida oxirgi `RETALIATE_SECONDS` (2) da zarar olgan o'z birligi/binosini (o'zini ham) ko'rsa, hujumchiga `order {type:'attack', retaliate:true, origin}` oladi; boshlang'ich joyidan `CHASE_MAX_TILES` dan uzoqlashsa buyruq tugaydi. O'z zarari (ezish/kuch) javob bermaydi. **A-7 AI sezgirligi**: `AI.ACQUIRE_FACTOR` (1,0/1,2/1,5) — `world.countries[owner].controller.difficulty` bo'yicha avto-nishon leash kengayadi; odam va zona AI'si (difficulty yo'q) ×1. **T-2**: RESEARCH olingan yaxshilashga `REJECT.ALREADY_RESEARCHED`, band tadqiqotga `limitReached` qoladi; HUD matni. Combat.test "raketa 3 snaryad" nishoniga posted guard berildi (javob hujumi bilan yugurmasin). 4 yangi test (Retaliate), jami 744; lint, validate, build ✔.
**Fayllar:** src/sim/core/{constants,Commands}.js, src/sim/units/Combat.js, src/view/HUD.js, tests/units/{Retaliate,Combat}.test.js, CONTRACTS.md, docs/qonun/{02-jang,06-ai-taktika}.md, docs/manba-kod/06-reja.md, PROGRESS.md, jurnal/oqituvchi.md
**Boshqalarga ta'siri:** Sardor — bekor birlik endi o'zi javob beradi (testlarda birlikni joyida ushlash uchun posted `guard` bering). Fozil — zona AI'siga sezgirlik kerak bo'lsa controller'da `difficulty` maydoni bo'lsin. Salohiddin — BuildMenu'da `alreadyResearched` sababini ko'rsatish mumkin.
**Keyingi qadam:** A-5 HUNT buyrug'i, A-8 AI sur'ati puldan, A-9 yig'uvchi soni, A-10 jamoa shablonlari, I-3/I-4, A-2, R-2.
**Davom ettirish uchun:** `Combat.retaliationTarget`, `AI.ACQUIRE_FACTOR`.
**To'siq / savol:** —

## 2026-12-20 (13) · oqituvchi/q6-davolash
**Holat:** main'ga qo'shilmoqda
**Qildim:** **J-5 davolash manbalari qo'shilmaydi** (qonun 01-16). `HEALING.STACK` (false) va `World.healEntity(e, amount, tick)`: bir tikda `e.healedTick` bilan faqat birinchi manba tuzatadi. Hamma uzluksiz tuzatish shu orqali: quruvchi bino ta'miri va zavod/kazarma dala ta'miri (`Building.updateProduction`), general ta'mir kuchi (`GeneralPowers.effects.heal`), veteran o'z-o'zini davolash (`Veterancy.regenerate`), aerodrom ta'miri (`JetFlight.rearm`). Tartib — sikl tartibi: iqtisod (bino/zavod) → kuchlar → jang (veteran). Qobiliyatning bir martalik `fortify.repair` tegilmadi. **A-14 arvoh binolar** tekshirildi — allaqachon to'liq (`world.ghosts`, `ghostsOf`, qayta ko'rilguncha turadi, BuildingRenderer/Minimap chizadi) — reja yopildi. 2 yangi test (Healing), FieldRepair testi tik oshirib tuzatildi (bir tikda ikki chaqiruv endi bitta tuzatish), jami 740; lint, validate, build ✔.
**Fayllar:** src/sim/core/{constants,World}.js, src/sim/units/{Unit,Veterancy,JetFlight}.js, src/sim/economy/{Building,GeneralPowers}.js, tests/units/Healing.test.js, tests/economy/FieldRepair.test.js, CONTRACTS.md, docs/qonun/01-iqtisod.md, docs/manba-kod/06-reja.md, PROGRESS.md, jurnal/oqituvchi.md
**Boshqalarga ta'siri:** Salohiddin — yangi davolash manbasi yozsangiz `healEntity` orqali yozing (to'g'ridan-to'g'ri `hp +=` emas). Sardor — veteran davolash zavod yonida ishlamaydi (zavod oladi), balans jadvalida hisobga oling.
**Keyingi qadam:** Q6 qolgani: A-2 A* sifati (burilish/ittifoqchi jarimasi, string-pulling), A-5 HUNT, A-6 javob hujumi, A-7 acquireFactor, A-8 AI sur'ati, A-9, A-10 jamoa shablonlari, I-3, I-4, T-2, R-2, U-*.
**Davom ettirish uchun:** `World.healEntity`.
**To'siq / savol:** —

## 2026-12-20 (12) · oqituvchi/q6-yol-zonalari
**Holat:** main'ga qo'shilmoqda
**Qildim:** **A-1 yo'l hududlari** (qonun 02-14; Generals "zone"). `Grid.regionOf(tx, ty)`: `passable` bo'yicha to'rt tomonlama flood-fill, bog'langan plitkalar bitta raqam, o'tib bo'lmaydigan −1; kesh `regionCache` — `occupy`/`release` da `invalidateRegions` (asosiy va kema qatlami; havo qatlami hamma o'tadi). `findPath`: boshlanish va manzil (yaqin o'tiladigan plitkaga keltirilgach) hududi har xil → darhol `null`, A* va ko'prik marshruti chaqirilmaydi — ko'l orqasi yoki devor bilan o'ralgan joyga yo'l so'ralganda butun xarita aylanmaydi. Soxta test grid'ida (`regionOf` yo'q) eski yo'l. 2 yangi test (PathRegions), jami 738; lint, validate, build ✔.
**Fayllar:** src/sim/core/Grid.js, src/sim/units/Pathfinding.js, tests/units/PathRegions.test.js, CONTRACTS.md, docs/qonun/02-jang.md, docs/manba-kod/06-reja.md, PROGRESS.md, jurnal/oqituvchi.md
**Boshqalarga ta'siri:** Sardor — `findPath` tezroq rad etadi; `unit.noPath` oldingidek. Zona AI — `view.grid.regionOf(tx, ty)` bilan manzil yetib boriladimi tekshirsa bo'ladi (A-2 A* sifati keyingi).
**Keyingi qadam:** A-14 arvoh binolar (02-12), J-5 davolash stack emas (01-16), A-2 A* sifati.
**Davom ettirish uchun:** `Grid.regionOf`; kesh `invalidateRegions`.
**To'siq / savol:** —

## 2026-12-20 (11) · oqituvchi/q6-magazin
**Holat:** main'ga qo'shilmoqda
**Qildim:** **J-3 magazin va qayta yuklash** (qonun 02-3). `UNIT_STATS[type].clip` (0/yo'q — cheksiz) va `reloadSeconds`; `createUnit` → `unit.clip`, `ammo`, `reloadTicks`, `reloadUntilTick`. `Combat.updateUnit`: o'qdon bo'shasa `reloadUntilTick` gacha otmaydi (nishon va `inRange` saqlanadi), keyin to'la o'qdon. Generals'dagidek qayta yuklash oxirgi o'qdan keyingi oraliqni almashtiradi: sikl = (clip − 1) × 1 s + reload. Balans: raketachi clip 3 / 2 s, zarar 24 → 32 (3 × 32 / 4 s = 24/s — o'rtacha o'zgarmadi), zenit clip 5 / 1 s, zarar 14 (5 × 14 / 5 s). Reaktivlar: `flight.ammo` olib tashlandi, `unit.ammo` (clip = `JET.AMMO`), aerodromda `u.ammo < u.clip` to'ladi — xatti-harakat o'zgarmadi. Maxsus birlik `special.clip/reloadSeconds` ixtiyoriy (`SPECIAL_DEFAULTS` 0, validator: clip butun ≥ 0, reloadSeconds ≥ 0, clip > 0 → reload > 0). 2 yangi test (Magazine), JetFlight/Takliflar/unitTypes testlari `unit.ammo`/`clip` ga, jami 736; lint, validate, build ✔.
**Fayllar:** src/sim/core/constants.js, src/sim/units/{Unit,Combat,JetFlight,unitTypes}.js, src/sim/balance/validateCountry.js, tests/units/{Magazine,JetFlight,unitTypes}.test.js, tests/core/Takliflar.test.js, CONTRACTS.md, docs/qonun/02-jang.md, docs/manba-kod/06-reja.md, PROGRESS.md, jurnal/oqituvchi.md
**Boshqalarga ta'siri:** Fozil — UnitRenderer/HUD: `unit.ammo`/`unit.clip` bo'yicha o'q pips (reaktivda avval `flight.ammo` edi — endi `unit.ammo`; 3D/2D renderda `flight.ammo` ishlatgan bo'lsangiz almashtiring). Salohiddin — raketachi zarari 32 ko'rinadi, lekin o'rtacha 24/s; balans jadvallarida sikl hisobga olinsin. Zona egalari — `special.clip/reloadSeconds` berib maxsus birlikka magazin qo'shsa bo'ladi.
**Keyingi qadam:** A-1 yo'l zonalari (02-14), A-14 arvoh binolar, J-5 davolash stack emas.
**Davom ettirish uchun:** `Combat.updateUnit` magazin bloki; reaktiv — `JetFlight.rearm`.
**To'siq / savol:** —

## 2026-12-20 (10) · oqituvchi/q6-teglar
**Holat:** main'ga qo'shilmoqda
**Qildim:** **R-1 birlik teglari** (Generals KindOf analogi, Q6 birinchi band). `constants.js`: `UNIT_TAG_NAMES`, `unitTags(type, stats)` — teglar ko'rsatkichlardan chiqariladi (archetype, airborne, jet, naval, submarine, WORKER_TYPES, heavyTank; heavy = kema/og'ir tank/tank/maxsus; capturer = oddiy piyoda; garrison = piyoda archetype, maxsus emas), `UNIT_TAGS` (standart turlar), `hasTag(unitOrType, tag)`. `getUnitStats` natijasiga `tags` qo'shildi (maxsus birlik — sozlamadan), `createUnit` → `unit.tags`. Yadro almashtirildi: `Combat.armorType` (`['tank','special','ship','sachsen']` → `heavy`), `Unit.crusher`, Commands (`isWorker`, CAPTURE ×2 → capturer, ENTER → garrison), Economy (capturer ×2), Building `chooseBuilder` (builder), Mines (builder), Veterancy va Simulation armyValue (worker), AI (builder/harvester/capturer, producible worker). `WORKER_TYPES` eksporti qoladi (teg manbai). Yagona xatti-harakat o'zgarishi: raketachi (`rocket`) ham garnizonga kira oladi (Generals'da har piyoda kiradi). 3 yangi test (Tags), unitTypes testlari `tags` bilan, jami 734; lint, validate, build ✔.
**Fayllar:** src/sim/core/{constants,Commands,Simulation}.js, src/sim/units/{unitTypes,Unit,Combat,Veterancy}.js, src/sim/economy/{Economy,Building,Mines}.js, src/sim/ai/AIController.js, tests/units/{Tags,unitTypes}.test.js, CONTRACTS.md, docs/manba-kod/06-reja.md, PROGRESS.md, jurnal/oqituvchi.md
**Boshqalarga ta'siri:** Zona AI — `view.entities[i].tags` bilan birlikni ajrating (`hasTag(e, 'air')`), `type` ro'yxatlari shart emas. Sardor/Fozil — renderda ham `tags` ishlatsa bo'ladi. Yangi birlik turi qo'shilsa yadro kodi o'zgarmaydi: teglar o'zi chiqadi.
**Keyingi qadam:** J-3 magazin/qayta yuklash (02-3), A-1 yo'l zonalari (02-14), A-14 arvoh binolar.
**Davom ettirish uchun:** `constants.unitTags` — yangi teg shu yerga.
**To'siq / savol:** —

## 2026-12-20 (9) · oqituvchi/q5-mudofaa-aylanasi
**Holat:** main'ga qo'shilmoqda
**Qildim:** **A-11 mudofaa aylanasi** (qonun 06-8). `AIController.plan`: base.js minoralari `AI.DEFENSE_TOWERS` (3) dan kam bo'lsa qolgani avtomatik `tower` yozuvi (ishlab chiqarish binolaridan keyin — erta ortiqcha mudofaa yo'q). `findSpot('tower')` → `defenseSpot`: shtab markazidan `DEFENSE_RING_TILES` (8) radiusda, yo'nalish `view.approaches[me]` center → side1 → side2 (mavjud minoralar soni bo'yicha navbat), approaches bo'lmasa — xarita markazi; nuqta atrofida `DEFENSE_SEARCH_TILES` (4) ichida bo'sh joy (`spotAround` — eski spiral qidiruv alohida funksiyaga ajratildi, xatti-harakati o'zgarmadi). 2 yangi test (DefenseRing), jami 731; lint, validate, build ✔. **Q5 ning yadro bandlari tugadi** (J-11, J-10, J-9, A-13, J-7, A-11); U-3/U-4/U-7 — Fozil.
**Fayllar:** src/sim/core/constants.js, src/sim/ai/AIController.js, tests/ai/DefenseRing.test.js, CONTRACTS.md, docs/qonun/{06-ai-taktika,07-bosqichlar}.md, docs/manba-kod/06-reja.md, PROGRESS.md, jurnal/oqituvchi.md
**Boshqalarga ta'siri:** Zona egalari — base.js da 3 ta minora bersangiz avtomatik qo'shilmaydi; kam bersangiz yadro to'ldiradi. Fozil — AI bazasi endi kirish tomonida minorali, turnirda kuzating.
**Keyingi qadam:** Q6 (reja §4): R-1 birlik teglari (yadro `type === 'tank'` o'rniga), keyin J-3 magazin/qayta yuklash, A-1 yo'l zonalari, A-14 arvoh binolar.
**Davom ettirish uchun:** `AIController.defenseSpot`, `spotAround`.
**To'siq / savol:** —

## 2026-12-20 (8) · oqituvchi/q5-garnizon
**Holat:** main'ga qo'shilmoqda
**Qildim:** **J-7 garnizon** (qonun 02-8, 05-5). Xarobalar endi obyekt: `MapGen` chorakdagi xarobalarni qaytaradi va to'rt burchakka aks ettiradi (`map.ruins`), `World` ulardan `world.ruins` yasaydi (`id` manfiy, `kind:'ruin'`, jon `GARRISON.HP`, `garrison[]`, `owner`), `getEntity` manfiy id'ni xarobadan topadi (o'qlar, ATTACK). Yangi `src/sim/units/Garrison.js`: `ENTER` → `order {type:'enter'}` (yurish nuqtasi — xaroba chetidagi o'tiladigan plitka), chetidan 1,5 plitka ichida kirish: `unit.garrisonId`, markazda turadi, `updateMovement` uni o'tkazib yuboradi (itarilmaydi ham). `Combat`: ichidagi nishon bo'lmaydi (`validTarget`), masofa + 1 plitka, faqat o'q yetadigan dushmanni oladi (quvmaydi); garnizonli xaroba dushman uchun bino kabi nishon (`buildings` ro'yxatiga qo'shiladi, zirh 30 %, `structure` zirh turi), bo'sh xaroba nishon emas va splash olmaydi. Jon 35 % dan tushsa `evictAll` — atrofdagi bo'sh plitkalarga chiqariladi, qayta kirish yopiq. Har qanday harakat buyrug'i (`ownUnits`) ichidagini chiqaradi; `EXIT {unitIds|ruinId}`. `getView`: dushman garnizoni ko'rinmaydi, `view.ruins` bor. Selection (Sardor fayli, kichik): o'ng tugma xarobaga — ENTER, kursor `copy`. 5 yangi test (Garrison), hodisa 22 ta, jami 729; lint, validate, build ✔.
**Fayllar:** src/sim/units/Garrison.js (yangi), src/sim/core/{constants,Events,World,MapGen,Commands,Simulation,geometry}.js, src/sim/units/{Combat,Unit}.js, src/view/Selection.js, tests/units/Garrison.test.js, tests/core/Events.test.js, CONTRACTS.md, docs/qonun/{02-jang,05-xarita,07-bosqichlar}.md, docs/manba-kod/06-reja.md, PROGRESS.md, jurnal/oqituvchi.md
**Boshqalarga ta'siri:** Hamma — piyodani xarobaga kiritib markazni ushlab turish mumkin; dushman garnizonini tank/artilleriya bilan xarobani otib chiqaring. Zona AI — `ENTER {unitIds, ruinId}` (view.ruins) bilan o'z AI'ingizga garnizon taktikasi qo'shing (qonun 06). Fozil — RelyefRenderer/HUD: garnizonli xarobada egasi rangida belgi va ichidagilar soni (`view.ruins[i].owner`, `garrison.length`), `garrisonEntered/Left` ovozi (U). Sardor — Selection'da garnizondagi birlikni tanlash (hozir faqat xaroba markazini bosib).
**Keyingi qadam:** A-11 mudofaa aylanasi (06-8); keyin Q6 (R-1 teglar).
**Davom ettirish uchun:** kirish/chiqish — `Garrison.js`; nishon qoidasi — `Combat.validTarget` va `updateCombat` (xaroba `buildings` ga).
**To'siq / savol:** —

## 2026-12-20 (7) · oqituvchi/q5-egallash
**Holat:** main'ga qo'shilmoqda
**Qildim:** Q5 birinchi to'plami (manba-kod reja). **J-11 dushman binosini egallash** (qonun 02-9): `CAPTURE {unitIds, buildingId}` — `capture` yaxshilashi, bino bitgan/sotilmayotgan/ko'rinadigan/devor emas; piyoda bino chetidan 2 plitka ichida 20 s tursa (`CAPTURE_RESEARCH.buildingSeconds/buildingRadius`) `Economy.updateBuildingCapture` → `captureBuilding`: egasi almashadi, navbat bo'shaydi (pul qaytmaydi), rally/sotish o'chadi, strategik qurol o'rni yangi egaga, `buildingCaptured`; ikki davlat bir vaqtda — hech kimga; piyoda ketsa/o'lsa jarayon 0. Nishon nuqtasi — bino markaziga eng yaqin o'tiladigan plitka (`grid.nearestPassable`). Ko'rinish (Selection, Sardor fayli, kichik): **C** + o'ng tugma dushman binosiga, kursor `copy`. **J-10 reaktivlar chegarasi** (02-15): tirik + navbatdagi reaktivlar ≤ qo'nish joylari (aerodrom, texnologiya markazi) × `JET.PAD_SLOTS`; PRODUCE `limitReached`; AI `jetBudget` (bir o'tishda ham oshmaydi — Germaniya cheksiz pul bilan 32 rad bergan edi). Aerodromsiz samolyot jon yo'qotmaydi — qonun «aylanib kutadi». **A-13** AI bo'sh quruvchi xavf bo'lmasa joni `AI.REPAIR_BELOW` (0,6) dan tushgan bitgan binoni tuzatadi; sotish qo'shilmadi (Generals AI ham sotmaydi). **J-9** mina tozalash allaqachon bor — yopildi. 6 yangi test (BuildingCapture 4, JetCap, AI Repair), jami 724; lint, validate, build ✔.
**Fayllar:** src/sim/core/{constants,Events,Commands}.js, src/sim/economy/{Economy,Building}.js, src/sim/ai/AIController.js, src/view/Selection.js, tests/economy/{BuildingCapture,JetCap}.test.js, tests/ai/Repair.test.js, tests/core/Events.test.js, CONTRACTS.md, docs/qonun/{02-jang,04-interfeys,06-ai-taktika,07-bosqichlar}.md, docs/manba-kod/06-reja.md, PROGRESS.md, jurnal/oqituvchi.md
**Boshqalarga ta'siri:** Hamma — endi dushman piyodasi binoni egallashi mumkin: bazani minora/qo'shin bilan qo'riqlang; strategik qurol egallansa raqibniki bo'ladi. Zona AI (Salohiddin, Sardor) — `CAPTURE {buildingId}` dan foydalanishi mumkin (view.entities da dushman binosi, `capture` yaxshilashi kerak). Fozil — HUD lentasiga `buildingCaptured` xabari (ixtiyoriy). Reaktiv ko'p chiqaradigan zona AI `limitReached` olmasligi uchun aerodrom soniga qarasin.
**Keyingi qadam:** J-7 garnizon (02-8, 05-5) — avval xaritaga fuqaro binolari (`src/xarita/xarita.js`, o'qituvchi) va qonun bandi; A-11 mudofaa aylanasi; Q6 bandlari (R-1 teglar birinchi).
**Davom ettirish uchun:** egallash hisobi `Economy.updateBuildingCapture`; chegara `Building.jetCapOf`.
**To'siq / savol:** —

## 2026-12-20 (6) · oqituvchi/q4-yakuni-2
**Holat:** main'ga qo'shilmoqda
**Qildim:** Q4 yakunining qolgan yadro bandlari. **A-3** guruh tezligi: `planNewOrders` da bir buyruqdagi guruhga `unit.groupSpeed` = eng sekin a'zo tezligi (reaktivsiz), `stepPx` buyruq bo'yicha yurganda shu tezlikni oladi, jangga kirganda yoki yolg'iz — o'z tezligi (`UNIT_TUNING.GROUP_SPEED`). **A-4** og'ir shikast tezligi 0,5/0,8 `HEALTH_STATES.slowFactor` konstantasiga ko'chdi (xatti-harakat o'zgarmadi). **I-2** daromad binosi: tekshirildi — ishlaydi, 03-1 zinapoyasida; rejadagi «kam energiyada to'xtaydi» rad etildi (qonun 01-12 bunday demaydi, Generals'da ham tomchi daromad energiyaga bog'liq emas) — testga izoh, qonun 01-12 ✅. 2 yangi test (Movement), jami 718; lint, validate ✔. Q4 ro'yxatidan yadroga tegishli hamma band tugadi; U-1 (tugma holatlari) va U-5 (radar pinglari) — Fozil zonasi.
**Fayllar:** src/sim/core/constants.js, src/sim/units/Unit.js, tests/units/Movement.test.js, tests/economy/Technology.test.js, CONTRACTS.md, docs/qonun/{01-iqtisod,02-jang}.md, docs/manba-kod/06-reja.md, PROGRESS.md, jurnal/oqituvchi.md
**Boshqalarga ta'siri:** Sardor — `Unit.js` da `groupSpeed` (yadro, kichik); AI qo'shinlari endi birga yetib boradi — Britaniya/Rossiya AI testlari o'tdi. Fozil — U-1, U-5 navbatda (ixtiyoriy, o'z zonasi).
**Keyingi qadam:** Q5 (06-reja §4): J-3 magazin/o'q-dori, J-7 garnizon, I-1 ta'minot ombori modeli, A-1 yo'l zonalari — avval qonunga band, keyin kod. Fozilning 04-14 PR'i kelsa — review.
**Davom ettirish uchun:** Q5 tartibi va bog'liqliklar 06-reja §4–5 da.
**To'siq / savol:** —

## 2026-12-20 (5) · oqituvchi/q4-yakuni-1
**Holat:** main'ga qo'shilmoqda
**Qildim:** Manba-kod rejasining Q4 yakuni kichik vazifalari (S) bitta PR'da. **I-5** yig'ilish nuqtasi: `SET_RALLY {buildingId, x, y}` (`Building.setRally`; faqat o'z, tirik, birlik chiqaradigan bino; `x: null` o'chiradi), Selection'da bino panelda tanlangan bo'lsa o'ng tugma — nuqta, bino ustiga — o'chirish, bayroqcha va binodan chiziq (`drawRallyFlag`); standart AI tinch paytda ishlab chiqaruvchi binolariga rally o'rnatadi. **I-6** kam energiya: tekshirildi — radar, minora, strategik qurol taymeri, kuch taymeri, ishlab chiqarish allaqachon yadroda; `POWER.BROWNOUT` hujjat ro'yxati va `tests/economy/Brownout.test.js` (5 oqibat bir joyda). **J-6** qayta yashirinish: `CAMOUFLAGE_BREAK.recloakSeconds` 3, `unit.exposedUntilTick` (otganda `Combat.fire`, zarar olganda `applyDamage`), `camouflage` shunday birlikni o'tkazib yuboradi. **J-8** `freeze` EMP naqshi: `ABILITY_TEMPLATES.freeze.affects` — piyodaga ta'sir yo'q, havodagi reaktiv yiqiladi (o'ldirgan — ishlatgan davlat, tajriba/ochko unga), qolgani sekinlashadi; eski test tankka o'tkazildi. **A-12** AI "eng qimmat nuqta": `AIController.richestPoint(view, ctx, radius)` — nomzod har ko'rinayotgan dushman obyekti + arvoh bino, ball = radiusdagi narx × vazn (1 → 0,5), havodagi hisob emas, dushman strategik quroli ×3, `MIN_VALUE` 300 (`AI.VALUE_TARGET`); strategik qurol, `heavyStrike`, `strike`, `airStrike` shu nuqtaga, `freeze` — eng zich to'plamga. CONTRACTS 1.10; qonun 01-13/14, 02-10, 03-6, 04-6, 06-7; reja 5 band ✅. 9 yangi test, jami 716; lint, validate, build ✔.
**Fayllar:** src/sim/core/{constants,Commands}.js, src/sim/economy/{Building,Abilities}.js, src/sim/units/{Unit,Combat}.js, src/sim/ai/AIController.js, src/view/Selection.js, tests/economy/{Brownout,Rally,Abilities}.test.js, tests/ai/Targeting.test.js, CONTRACTS.md, docs/qonun/{01-iqtisod,02-jang,03-texnologiya,04-interfeys,06-ai-taktika}.md, docs/manba-kod/06-reja.md, PROGRESS.md, jurnal/oqituvchi.md
**Boshqalarga ta'siri:** Sardor — `Selection.js` ga `rallyClick`/`drawRallyFlag` qo'shildi (yadro, kichik; o'z uslubiga moslashi mumkin); Fozil — A-12 tayyor, HUD'da nishon ko'rinishi ixtiyoriy (U-*); Salohiddin — `freeze` tanlagan davlat (Rossiya? — config'ga qarang) piyodaga endi ta'sir qilmaydi, balansga e'tibor; zona AI'lari `richestPoint` dan foydalana olmaydi (yadro sinfi) — o'z hisobini yozadi yoki standartga tayanadi.
**Keyingi qadam:** Q4 yakuni qolganlari: I-2, A-4, A-3, U-1, U-5 (Fozil). Keyin Q5 (06-reja §4).
**Davom ettirish uchun:** `richestPoint` vaznlari `AI.VALUE_TARGET` da; rally AI qoidasi `commandArmy` oxirida.
**To'siq / savol:** —

## 2026-12-20 (4) · oqituvchi/general-kuchlari
**Holat:** main'ga qo'shilmoqda
**Qildim:** Manba-kod rejasining birinchi yadro vazifasi T-1 — general unvoni va kuchlar menyusi (qonun 03, 4–6-band; Generals rank/science/special power mexanikasi, kod ko'chirilmadi). Yadro: `constants.js` — `RANK` (XP 0/200/375/625/1250, ochko 1/1/1/1/3, strategik qurol 100), `GENERAL_POWERS` (8 kuch: `special`, `ability`, `drill` passiv; `paradrop` 4/8/16, `strike` 1/2/3×150 r1,5, `repair` 3/5/8 %/s 10 s r3, `scout` r6 30 s 90 s taymer, `heavyStrike` 1000 r3 360 s), `POWER_REVEAL`, `DEFAULT_AI.POWER_ORDER`. Yangi `src/sim/economy/GeneralPowers.js`: `creditRankXp` (removeDead ichida, `Veterancy.xpValueOf` bilan bir xil qiymat), `buyPower`, `useGeneralPower`, `updateGeneralPowers` (taymer kam energiyada to'xtaydi, `effects.heal`). Buyruqlar `BUY_POWER {power}`, `USE_POWER {power,x,y}` (eski `USE_POWER {x,y}` strategik qurol o'zgarmadi), `ABILITY` = `ability` kuchi; rad: `rankTooLow`, `noPowerPoints`, `powerLocked`. Hodisalar `countryPromoted`, `powerBought`, `powerUsed`. Maxsus birlik `special` kuchisiz navbatga olinmaydi; `drill` — piyoda 1-darajada chiqadi (`promoteUnit`). `world.reveals` — vaqtli ochish (`updateVision`). AI: `AIController.buyPowers/usePowers` (+`densestEnemyPoint`), `src/sim/ai/powers.js` yordamchisi, `createAI` o'rami zona AI o'rniga sotib oladi va yopiq kuch buyrug'ini tashlaydi; `validateCountry` `powerOrder`. Ko'rinish: `src/view/ui/GeneralPanel.js` (Z — menyu, "SOTIB OL", nishonlash rejimi, ESC), HUD qobiliyat katagi "Z · SOTIB OL". CONTRACTS 1.9 (§3.1, §6, §7, §8, §9, §10). Qonun 03-4/5/6 ✅, 06-7, 07 Q4, 04-3 (Z). AI testi: strategik qurolga yig'ayotgan AI (`reserve`) pul to'plash testidan chiqarildi. 20 yangi test (`tests/economy/GeneralPowers.test.js`), jami 707; lint, validate, build ✔.
**Fayllar:** src/sim/core/{constants,Events,Commands,World,Simulation,Vision}.js, src/sim/economy/{GeneralPowers,Abilities,Building}.js, src/sim/units/Veterancy.js, src/sim/ai/{AIController,powers}.js, src/sim/balance/validateCountry.js, src/countries/createAI.js, src/view/ui/GeneralPanel.js, src/view/{GameScene,HUD}.js, tests/economy/{GeneralPowers,Building}.test.js, tests/ai/AIController.test.js, tests/core/Events.test.js, CONTRACTS.md, docs/qonun/{03-texnologiya,04-interfeys,06-ai-taktika,07-bosqichlar}.md, docs/manba-kod/06-reja.md, PROGRESS.md, jurnal/oqituvchi.md
**Boshqalarga ta'siri:** Hamma — davlat kuchi (Q) va maxsus birlik endi o'yin boshidagi 1 ochkoga sotib olinadi (AI o'zi oladi; odam — Z menyusi). Zona AI yozganlar (Salohiddin, Sardor): o'zlari `BUY_POWER` bermasa o'ram standart tartibda oladi; `aiPersonality.powerOrder` bilan tartibni o'zgartirish mumkin; `USE_POWER {power}` bilan desant/zarba/ta'mir/razvedka ishlatish mumkin (view.me.powers, powerCooldowns). Fozil — `GeneralPanel` yadro ko'rinishi, HUD bilan birlashtirib bezash (U-1) uning zonasi; `ABILITY_NAMES` HUD'dan eksport qilindi.
**Keyingi qadam:** I-6 (kam energiya — ishlab chiqarish sekinlashuvi bor, tekshirish), I-5 yig'ilish nuqtasi, J-6, J-8, A-12 (AI "eng qimmat nuqta"). Fozilning 04-14 PR'i kelsa — review.
**Davom ettirish uchun:** Raqamlar `GENERAL_POWERS` da; yangi kuch qo'shish: konstanta → `useGeneralPower` switch → `GeneralPanel.POWER_NAMES` → AI `usePowers` → test.
**To'siq / savol:** —

## 2026-12-20 (3) · oqituvchi/manba-kod
**Holat:** main'ga qo'shilmoqda
**Qildim:** O'qituvchi topshirig'i: EA'ning ochiq Generals Zero Hour repozitoriysini to'liq o'rganib, mexanikasini loyihaga ko'chirish rejasini tuzish. Repo (shallow clone, 6 076 fayl, faqat C++; INI/xarita/rasm yo'q) 5 yo'nalishda o'rganildi: arxitektura (GameEngine/GameLogic/GameClient/Network/Device/Libraries/Tools, 30 kadr/s, 3 RNG, lockstep, INI bloklari, ~205 modul sinfi, KindOf), jang (WeaponTemplate maydonlari, bonus formulalari, 38 zarar turi × zirh, jon holatlari .5/.1, tajriba, stealth/detector, ezish, konteyner/garnizon, holatlar, mina, havo), iqtisod (ombor/markaz/yig'uvchi qoidalari, dozer, joylash qonuniyligi tartibi, sotish, navbat 9, energiya jarimasi, upgrade/science/rank, maxsus kuch taymerlari, g'alaba, egallash), AI (A* narxlari, zonalar, ierarxik bloklar, qochish, guruh, lokomotor, buyruq/holat ro'yxati, nishon tanlash, kayfiyat, javob hujumi, skirmish sikli, jamoa shablonlari, yig'uvchi/dozer/mudofaa/dushman/superqurol tanlovi, skript dvigateli, shroud, radar), interfeys (ControlBar holatlari va kontekstlari, kiritish ustuvorligi, kursorlar, joylash arvohi, EVA, taymerlar, radar hodisalari, kamera, .map formati, ModelCondition, jon chizig'i, zarrachalar, ovoz). Natija `docs/manba-kod/`: README (nima bor/yo'q, huquq), 01–05 boblar (har bo'limda "Bizda" jadvali: ✅/🟡/⏳/✖), 06-reja — 45 vazifa kod bilan (T-1 general kuchlari L; J-3 magazin, J-7 garnizon, J-11 bino egallash; I-5 yig'ilish nuqtasi, I-6 brownout; A-1 yo'l zonalari, A-11 mudofaa aylanasi, A-12 superqurol nishoni; U-1…U-9 interfeys; R-1 teglar, R-2 checksum), bosqichlar Q4 yakuni / Q5 / yangi Q6, bog'liqliklar, olinmaydiganlar sababi bilan. Qonun 07 ga Q6 bo'limi, 08 ga 4-bo'lim eslatmasi, README havola. Kod ko'chirilmadi (GPL + EA shartlari), faqat mexanika.
**Fayllar:** docs/manba-kod/{README,01-arxitektura,02-jang,03-iqtisod,04-ai,05-interfeys,06-reja}.md, docs/qonun/{07-bosqichlar,08-manbalar,README}.md, PROGRESS.md, jurnal/oqituvchi.md
**Boshqalarga ta'siri:** Hamma — qonun bandi yozishdan oldin `docs/manba-kod/` tegishli bobiga qarang; Fozil — U-1…U-9 ro'yxati uning zonasi, A-12 (superqurol nishoni) yadroda rejalashtirildi; Sardor — A-1…A-3 yo'l topish uning moduli (yadro, kontrakt bilan); Salohiddin — A-11 `base.js` mudofaa aylanasi, J-3 balans; Savron — R-1 teglar kontrakti.
**Keyingi qadam:** T-1 (general unvoni va kuchlar menyusi) — qonun 03-4…6 → `RANK`, `GENERAL_POWERS`, `BUY_POWER`/`USE_POWER`, testlar. Keyin I-6, I-5, J-6, J-8, A-12.
**Davom ettirish uchun:** Vazifa kodlari 06-reja §3 da; har bob "Bizda" jadvalidagi 🟡/⏳ shu kodlarga ishora qiladi. To'liq agent hisobotlari o'qituvchi sessiyasi tarixida.
**To'siq / savol:** —

## 2026-12-20 (2) · oqituvchi/qarorlar-2
**Holat:** main'ga qo'shilmoqda
**Qildim:** O'qituvchi topshirig'i: ochiq 10 Issue bo'yicha hamma qaror avtonom qabul qilindi. Yadroga kirdi: (1) #81 Salohiddin — kamuflyajni buzish (qonun 02, 10-band Q5→Q4): birlik otsa `effects.hidden` o'chadi (`Combat.fire`), qurilib bitgan minora har 1 s da `FOG.BUILDING_SIGHT.tower` radiusidagi dushman ko'rinmaslarini ochadi (`detectHidden`, `Abilities.js`); raqamlar `CAMOUFLAGE_BREAK` da. 3 yangi test; `Combat.test.js` dagi ko'rinmas dushman endi quruvchi (otmaydi). (2) #63 Savron — 2D havo zarbasi radiusga qarab kattalashadi (3D bilan bir nisbat), zarba to'lqini halqasi va tutun ustuni (`Effects.shockwave`). Qonunga yozildi: 02-10 holati, 04-14 yangi band (pul manbalari belgisi va davlatlar ro'yxati — Fozil zonasi, #78/#25), 07 Q4 jadvali, CONTRACTS §hidden. Rad: #76 (1 pulga bir zarbada shtab — qonunga zid; bombardimonchi roli hamma uchun `attackJet` da), #65 (razvedka binosi — bazalar ochiq, qonun 05-9; razvedka — general kuchi 03-6). #69 — kutubxonaga emas, Sardor o'z zonasida `zona.unitModel3D` (#99) bilan. #28, #45, #22 — eskirgan, yopildi.
**Fayllar:** src/sim/core/constants.js, src/sim/units/Combat.js, src/sim/economy/Abilities.js, src/view/media/Effects.js, tests/economy/Abilities.test.js, tests/units/Combat.test.js, docs/qonun/{02-jang,04-interfeys,07-bosqichlar}.md, CONTRACTS.md, PROGRESS.md, jurnal/oqituvchi.md
**Boshqalarga ta'siri:** Salohiddin — Britaniya kamuflyaji endi otganda buziladi va minora ochadi, AI'da hisobga olsin; Fozil — qonun 04-14 (Issue #78, #25) uning zonasi; Sardor — #69 va #65 javobi Issue'da; Savron — #76 javobi Issue'da, AQSh "uchar qanot" ko'rinishini `attackJet` uchun o'z zonasida bera oladi.
**Keyingi qadam:** Fozil 04-14 ni qilsa — review. Salohiddinning `salohiddin/britaniya-balans` PR'ini kutish.
**Davom ettirish uchun:** `CAMOUFLAGE_BREAK.detectors` ga yangi aniqlovchi qo'shish uchun faqat ro'yxatni kengaytirish yetarli.
**To'siq / savol:** —

## 2026-12-20 · oqituvchi/oquvchi-prlar-2 · PR #101
**Holat:** main'ga qo'shilmoqda
**Qildim:** O'quvchilarning to'rt ochiq PR'i (#88 bomba, #90 O'zbekiston 3D shakli, #94 interfeys tuzatishlari — Fozil; #97 jurnal — Sardor) bitta branch'da birlashtirildi, hammasi main bilan konfliktda edi. Konfliktlar: `PROGRESS.md` va `jurnal/fozil.md` — ikkala tomon qoldi; `Minimap.js` — main'dagi `this.docked` (pastki panel hamma davlatda) saqlanib, Fozilning `minimapOrigin` hisobi kuzatuvchi rejimi uchun ulandi. #90 main'dagi yangi `airfield` binosini bilmasdi, test hamma bino turini talab qiladi — Fozil uslubida aerodrom shakli qo'shildi (`uzbekistan/rasm3d.js`). Shu kuni: #36 (bot "kimga") va #68 (muddatli Git ruxsat) merge; #70 (eski strategik qurol branch'i, mazmuni main'da) yopildi. 684 test, lint, validate, build toza.
**Fayllar:** PROGRESS.md, jurnal/oqituvchi.md, src/countries/uzbekistan/rasm3d.js (aerodrom), qolgani o'quvchilar commit'lari
**Boshqalarga ta'siri:** Fozil — aerodrom shakli o'qituvchi tomonidan vaqtincha chizildi, o'z zonasida xohlagancha o'zgartirsin; Salohiddin — `salohiddin/britaniya-balans` branch'iga hali PR ochilmagan.
**Keyingi qadam:** #101 CI yashil bo'lgach merge; Salohiddinga PR ochishni eslatish; qaror kutayotgan Issue'lar: #81, #78, #76, #63, #28; #66, #67 (bo'sh) yopish.
**Davom ettirish uchun:** birlashtirish tartibi PR #87 va #101 tavsifida.
**To'siq / savol:** —

## 2026-12-19 (2) · oqituvchi/zona-3d-model
**Holat:** main'ga qo'shilmoqda
**Qildim:** O'qituvchi: Salohiddinning SO'ROV #99 ga javob berib, uni qabul qildi va "globalga chiqar" dedi. Yadro: `src/view/three/zonaKit.js` — `KIT3D` (`THREE`, `Builder`, `unitModel`, `buildingModel`) va `zonaModel3D`/`modelFromZona` (xato, `null` yoki noto'g'ri shakl — umumiy model, bir marta ogohlantirish). `Units3D.modelFor` va `Buildings3D.modelFor` avval `zona.unitModel3D`/`zona.buildingModel3D` ni so'raydi. Germaniya: `three/bundeswehr.js` → `countries/germany/texnika3d.js`, `three/germanSites.js` → `countries/germany/binolar3d.js` (three va Builder endi `kit` dan), `germany/zona.js` ikki ilgakni beradi. `_template/zona.js` ga ilgaklar namunasi. CONTRACTS §9.4: ilgaklar, kit, natija shakli, chaqiruvchilar jadvali; `architecture`, `detail3D`, `vehicleDetail3D` ham kod blokida. Test `tests/zona/model3d.test.js` (6 ta), `GermanRendering.test.js` ilgak orqali. 639 test, lint, validate, build. Material va tanlov halqasi rangi zonaga berilmadi (javobning 4-bandi).
**Fayllar:** src/view/three/{zonaKit,Units3D,Buildings3D}.js, src/countries/germany/{zona,texnika3d,binolar3d}.js, src/countries/_template/zona.js, tools/germany-command.mjs, tests/zona/{model3d,zona}.test.js, tests/view/GermanRendering.test.js, CONTRACTS.md
**Boshqalarga ta'siri:** Salohiddin: `zona.unitModel3D`/`buildingModel3D` tayyor, Britaniyani `src/countries/britain/` ichida to'liq yasashing mumkin (namuna — `germany/texnika3d.js`, `binolar3d.js`). Hamma: ilgak ixtiyoriy, bermasangiz hech narsa o'zgarmaydi. Fozil: PR #90 ga ta'sir yo'q (`detail3D` avvalgidek ishlaydi).
**Keyingi qadam:** Britaniya va O'zbekiston shakli bir-biridan farq qilishini review'da kuzatish (qonun 07).
**Davom ettirish uchun:** `KIT3D`, `zonaModel3D` (`src/view/three/zonaKit.js`).
**To'siq / savol:** —

## 2026-12-19 (1) · oqituvchi/oquvchi-takliflari
**Holat:** main'ga qo'shilmoqda
**Qildim:** O'qituvchi: "Ularning taklifini hammasini 100% qabul qilib, o'yinga qo'sh". 7 ta Issue o'quvchilar yozganidek: #96 — strategik qurol zarbasi raqib strategik qurol binosini bir zarbada yo'q qiladi (`SUPERWEAPON_KILLS_SUPERWEAPON`, hamma shakl). #84 — bomba tushgan joyda 12 s, r 3 yonib turgan zona, dushman birlik va binosiga 20/s (`SUPERWEAPONS.bomba.fire`, `world.fires`, olov/tutun effekti). #80 — minalar Q4: kazarma yaxshilashi `mines` (300, 30 s), har bino burchagiga 4 mina, dushman ko'rmaydi, yer birligi portlatadi (160, r 1,5), dushman quruvchisi tozalaydi (`Mines.js`, `world.mines`). #73 — Aerodrom (`airfield`) hamma davlatga: qiruvchi, zarbdor samolyot (reaktiv), vertolyot, razvedka droni (ko'rish 14); zavodda zenit; portda suv osti kemasi; `ANTI_AIR` (zenit/Gepard ×4, minora ×2, raketachi ×1,5); reaktivlar aerodromga qo'nadi. #74/#79 — Germaniya buyruq paneli hamma davlatga: rasmli kartalar (portret o'yindagi 3D modeldan, `three/portraits.js`), "Havo" va "PVO · Suv" bo'limlari, o'ngda portret, jon (yashil→sariq→qizil), zirh, zarar, masofa, bir nechta tanlanganda turlar soni, 1…0 guruh tugmalari (0 — klaviaturada ham), davlat emblemi (Britaniyada toj). #79 — kutubxonaga `zamonaviy` tank, `gaubitsa`, `piyoda-mashina` ko'rinishlari, Britaniya skin'i ularga o'tdi. #95 — Scene3D hamma davlatda `scene.scale.on('resize')`. Server: buyruqda `upgrade` maydoni o'tadi (onlayn tadqiqot ishlamasdi). Qonun 02, 03, 04, 07 yangilandi. Test `tests/core/Takliflar.test.js` (5 ta). 633 test, lint, validate, turnir 4 o'yin.
**Fayllar:** src/sim/core/{constants,World,Simulation,Vision}.js, src/sim/economy/{Superweapon,Mines}.js, src/sim/units/{Combat,JetFlight}.js, src/sim/ai/AIController.js, server.js, src/view/{BuildMenu,HUD,Minimap,GameScene,Selection,BuildingRenderer}.js, src/view/ui/{germanCommand,germanCatalogue}.js, src/view/three/{Scene3D,Effects3D,models,germanSites,bundeswehr,portraits}.js, src/view/media/{library,StrategicEffects,Effects}.js, src/countries/{britain,germany}/zona.js, tests/core/Takliflar.test.js, tests/zona/britain.test.js, docs/qonun/{02-jang,03-texnologiya,04-interfeys,07-bosqichlar}.md
**Boshqalarga ta'siri:** Hamma: yangi bino `airfield` va birliklar (`fighter`, `attackJet`, `helicopter`, `drone`, `zenit`, `submarine`) — o'z AI'ingizga qo'shishingiz mumkin. Fozil: AI yonib turgan zonadan qochishi hali yo'q (`world.fires`). Salohiddin: Britaniya skin'i `zamonaviy`/`gaubitsa`/`piyoda-mashina` ga o'tkazildi, xohlasang `zona.js` da qaytarasan. Sardor: guruhlar uchun Selection API kerak bo'lmadi — panel `selection.groups` va `groupKey` ni ishlatadi.
**Keyingi qadam:** saytda har bir davlat bilan panelni ko'rish; transport vertolyoti (Fozil, ixtiyoriy) — Q5.
**Davom ettirish uchun:** `MINES`, `ANTI_AIR`, `SUPERWEAPONS.bomba.fire`, `PortraitSheet`.
**To'siq / savol:** —

## 2026-12-18 (7) · oqituvchi/reaktiv-samolyot
**Holat:** ko'rib chiqishda
**Qildim:** O'qituvchi: samolyotlar haqiqiydek baland uchsin, aylanib manevr qilib dushmanni yo'q qilsin, iz qoldirsin, ovoz chiqarsin, tez yursin. Tanlov: faqat reaktivlar (CH-53 muallaq qoladi), o'q-dori tugasa aerodromga qaytadi. Sim: `JET` raqamlari, `jet`/`flight` maydonlari, `JetFlight.js` (burilish tezligi bilan uchish, orbita, extend, rtb, rearm, 4 o'rinli aerodrom), `Combat.js` `updateJetCombat` (burun konusi, bir o'tishda 2 raketa, zarar × 2,5). Ko'rinish: 2,6 balandlik, hujumda sho'ng'ish, qo'nganda pastda, burilishda qiyshayish, yerda soya, `JetTrails3D` oq iz, `otish-raketa` ovozi (kutubxonadagi `raketa_start`). `?test=havo` sinov sahnasi. Qonun 02, 15-band; CONTRACTS. Testlar: `tests/units/JetFlight.test.js` (8), `tests/view/JetTrails3D.test.js` (2). 620 test, lint. AI o'yini: eng sekin tik 74 ms. Brauzerda `?test=havo` ko'rildi: 6 tank yo'q qilindi, konsolda xato yo'q.
**Fayllar:** src/sim/core/{arsenal,constants,debug}.js, src/sim/units/{JetFlight,Unit,Combat}.js, src/view/GameScene.js, src/view/media/library.js, src/view/three/{Units3D,JetTrails3D,style3d}.js, tests/units/JetFlight.test.js, tests/view/JetTrails3D.test.js, docs/qonun/02-jang.md, CONTRACTS.md
**Boshqalarga ta'siri:** Sardor (birliklar): reaktiv samolyot yo'l topish va `separate` dan chiqarildi, harakati `JetFlight.js` da. AI: samolyotlar endi aerodromga qaytadi — Aviazavodsiz samolyot o'q-dorisiz qoladi.
**Keyingi qadam:** havoga otadigan qurol farqi (⏳ 15-band oxiri).
**Davom ettirish uchun:** `JET` (constants.js), `updateJetMovement`, `updateJetCombat`.
**To'siq / savol:** —

## 2026-12-18 (6) · oqituvchi/germaniya-cheksiz-birlik
**Holat:** ko'rib chiqishda
**Qildim:** O'qituvchi: "birlikni ham cheksiz qil Germaniyaga". O'lchov: to'liq cheksiz bo'lsa AI Germaniya 25 daqiqada 1219 birlik chiqardi, eng sekin tik 228 ms (100 ms bo'lishi kerak) — o'yin qotadi. O'qituvchi tanlovi: faqat odam o'ynaganda cheksiz. `constants.js`: `UNLIMITED_UNITS`, `unitCapOf(owner, human)`; `queueUnit`, ta'minot markazi yig'uvchisi, Ford samolyoti, safarbarlik shu funksiyadan; standart AI har doim `UNIT_CAP`. HUD va Germaniya paneli "N/∞". Qonun 01, 21-band; CONTRACTS. Test `tests/economy/UnlimitedUnits.test.js` (4 ta). Qayta o'lchov: AI Germaniya max 60, eng sekin tik 82 ms. 610 test, lint.
**Fayllar:** src/sim/core/constants.js, src/sim/economy/{Building,Abilities}.js, src/sim/ai/AIController.js, src/view/HUD.js, src/view/ui/germanCommand.js, tests/economy/UnlimitedUnits.test.js, docs/qonun/01-iqtisod.md, CONTRACTS.md
**Boshqalarga ta'siri:** Hamma: odam o'ynagan Germaniya 60 dan ko'p birlik chiqara oladi (240 dan oshsa brauzer FPS tushadi).
**Keyingi qadam:** reaktiv samolyotlar: baland uchish, sho'ng'ib zarba, aylanib qaytish, iz, ovoz, aerodromga qaytib to'ldirish.
**Davom ettirish uchun:** `unitCapOf`.
**To'siq / savol:** —

## 2026-12-18 (5) · oqituvchi/yopiq-sababi
**Holat:** ko'rib chiqishda
**Qildim:** O'qituvchi skrinshoti: Germaniya panelida CH-53G "Hozir yopiq". Sabab — Aviazavod qurilmagan (birlikni faqat o'z binosi chiqaradi), qoida to'g'ri, lekin yozuv chalg'itardi. Yangi `src/view/ui/lockReason.js` (`unitLockReason`, Phaser'siz): "Kerak: X", "X qurilmoqda", "X quring". BuildMenu har tugmaga `reason` yozadi (bino: "Allaqachon bor", "Kerak: ...", "Quruvchi yo'q", "Pul yetmaydi"; tadqiqot: "Kerak: ...", "Boshqa tadqiqot ketyapti" va h.k.). germanCommand: `focus.reason ?? 'Hozir yopiq'`. Test `tests/view/YopiqSababi.test.js` (3 ta). 606 test, lint, build.
**Fayllar:** src/view/ui/lockReason.js (yangi), src/view/BuildMenu.js, src/view/ui/germanCommand.js, tests/view/YopiqSababi.test.js
**Boshqalarga ta'siri:** Fozil (interfeys): `button.reason` — yopiq tugma sababi, boshqa panellarda ham ishlatsa bo'ladi.
**Keyingi qadam:** brauzerda Germaniya bilan ko'rish.
**Davom ettirish uchun:** `unitLockReason`, `BuildMenu.buildState().reason`.
**To'siq / savol:** —

## 2026-12-18 (4) · oqituvchi/germaniya-hammasi-ochiq
**Holat:** ko'rib chiqishda
**Qildim:** O'qituvchi: "hali yopiq texnika va binolarni och" (Germaniya uchun). Qonunga istisno: 03-texnologiya, 12-band. `constants.js`: `UNLOCK_ALL = {countries: ['germany']}`. `Building.unlockProblem` va `missingUnitRequirement` shu davlat uchun `requires` ni tekshirmaydi; `limit` (shtab, tex. markaz, strategik qurol bittadan) va qaysi bino nimani chiqarishi o'zgarmadi. BuildMenu va AI shu funksiyalardan foydalanadi — avtomatik ochildi. Testlar: `tests/economy/UnlockAll.test.js` (4 ta); Superweapon va GermanForces testlaridagi "Germaniya tex. markazsiz yopiq" tekshiruvi yangi qoidaga moslandi. 603 test, lint, validate, build.
**Fayllar:** src/sim/core/constants.js, src/sim/economy/Building.js, tests/economy/UnlockAll.test.js, tests/core/Superweapon.test.js, tests/view/GermanForces.test.js, CONTRACTS.md, docs/qonun/03-texnologiya.md
**Boshqalarga ta'siri:** Hamma: Germaniya boshidan tex. markaz, strategik qurol, samolyot va kemalarni qura oladi (cheksiz pul bilan birga — juda kuchli).
**Keyingi qadam:** merge → deploy.
**Davom ettirish uchun:** ro'yxat — `UNLOCK_ALL.countries`.
**To'siq / savol:** —

## 2026-12-18 (3) · oqituvchi/oquvchi-prlar
**Holat:** ko'rib chiqishda
**Qildim:** O'qituvchi: "o'quvchilar yuborgan so'rovlarni qabul qilib live'ga chiqar". Ochiq o'quvchi PR'lari bitta branch'da birlashtirildi (qo'riqchi o'quvchi branch'iga push qilishga ruxsat bermaydi): #75 Sardor (jurnal), #82 Fozil (O'zbekiston config), #77 Salohiddin (Britaniya zonasi va AI), #83 Fozil (yangi HUD paneli). Konfliktlar: PROGRESS.md va jurnal/fozil.md — ikkala tomon saqlandi. src/view/HUD.js — Fozilning yangi paneli asos qilindi, unga main'dagi strategik qurol taymerlari (panel ostida, o'ngda), superweapon xabarlari, NO_POWER matni, onlayn rejim (tezlik tugmasiz), activeAbility, pauza belgisi, Germaniya o'z panelida bo'lganda HUD'ni yashirish va cheksiz pul ∞ qayta qo'shildi. tests/zona/britainAI.test.js: 5 daqiqalik o'yinda Germaniya cheksiz pul bilan Britaniya binolarini buzib, iqtisod testlarini yiqitardi — testda Germaniyaga oddiy pul qoidasi qo'llandi. 599 test, lint, validate, build.
**Fayllar:** PROGRESS.md, jurnal/{fozil,oqituvchi}.md, src/view/HUD.js, tests/zona/britainAI.test.js (+ o'quvchilar PR'laridagi fayllar)
**Boshqalarga ta'siri:** Fozil: HUD'ingizga main'dagi funksiyalar qo'shildi; strategik taymerlar panel ostida. Salohiddin: britainAI testida Germaniya oddiy pul bilan. Hamma: Germaniya AI cheksiz pul bilan juda kuchli (5 daqiqada 43 birlik).
**Keyingi qadam:** merge → Render va GitHub Pages o'zi yangilanadi.
**Davom ettirish uchun:** PR'lar #75, #77, #82, #83 shu branch merge bo'lgach avtomatik "merged" bo'ladi.
**To'siq / savol:** Determinizm testi (AIController) to'liq to'plamda bir marta vaqtga sig'madi, alohida o'tdi.

## 2026-12-18 (2) · oqituvchi/germaniya-cheksiz-pul
**Holat:** ko'rib chiqishda
**Qildim:** O'qituvchi: "Germaniyaning pulini doimiy cheksiz qil" (tanlov: har doim, hamma o'yinda). Qonunga istisno sifatida yozildi: 01-iqtisod, 20-band. `constants.js`: `UNLIMITED_MONEY` ({countries: ['germany'], amount: 1 000 000}). `World.addCountry`: `unlimitedMoney` bayrog'i, boshlang'ich pul shu miqdorda; `refillUnlimitedMoney` har tik oxirida (8-qadamdan keyin) pulni to'ldiradi, to'ldirish `moneyCollected` ga kirmaydi. `getView().me.unlimitedMoney`. HUD, StatsPanel va Germaniya paneli pul o'rniga ∞ ko'rsatadi. Boshqa cheklovlar (energiya, birlik chegarasi, qurilish vaqti) o'zgarmagan. Testlar: `tests/core/UnlimitedMoney.test.js` (4 ta); ikki eski test Germaniyani istisno qiladigan qilib moslandi. 562 test, lint, validate, build, turnir (10 o'yin; Germaniya g'olib bo'lmadi) o'tdi.
**Fayllar:** src/sim/core/{constants,World,Simulation}.js, src/view/{HUD,StatsPanel}.js, src/view/ui/germanCommand.js, tests/core/UnlimitedMoney.test.js, tests/ai/AIController.test.js, tests/core/Simulation.test.js, CONTRACTS.md (§3.1, o'zgarishlar jadvali), docs/qonun/01-iqtisod.md (20-band)
**Boshqalarga ta'siri:** Hamma: Germaniyaga qarshi o'yinda u pul cheklovisiz. O'z zonasida cheksiz pul qo'shish mumkin emas (faqat yadro ro'yxati). Salohiddin (balans): turnir natijalarida Germaniyaning pul statistikasi alohida.
**Keyingi qadam:** merge'dan keyin Render (endi main'dan avto-deploy) va GitHub Pages o'zi yangilanadi.
**Davom ettirish uchun:** ro'yxatni o'zgartirish — `UNLIMITED_MONEY.countries`.
**To'siq / savol:** —

## 2026-12-17 (11) · oqituvchi/chala-bino
**Holat:** ko'rib chiqishda
**Qildim:** O'qituvchi: "chala qolgan binolarni qayta qurdirib bo'lmayapti". Sabab: simulyatsiya REPAIR bilan chala binoni davom ettiradi (qonun 01, 5-band), lekin quruvchini tanlab binoga o'ng tugma bosilsa Selection faqat MOVE yuborardi — quruvchi borib turib qolardi. `Selection.repairClick`: o'z chala/shikastlangan binosiga o'ng tugma + tanlanganlar ichida quruvchi bo'lsa — eng yaqin quruvchiga `REPAIR {buildingId, builderId}` (bir nechta quruvchi tezlatmaydi), sariq belgi. 3D da tomga bosish uchun bino maydoni 0,5 plitka kengaytirib tekshiriladi. Test (Q2): quruvchi ketib qolgan chala kazarma — REPAIR bilan o'zi yurib borib qurib bitiradi. Brauzerda: chala stansiyaga o'ng tugma → quruvchi borib qurdi, konsol toza.
**Fayllar:** src/view/Selection.js, tests/economy/Q2.test.js, CONTRACTS.md (§10 Selection), docs/qonun/01-iqtisod.md (5-band holati)
**Boshqalarga ta'siri:** Sardor: Selection'ga `repairClick` qo'shildi (o'ng tugma — avval ta'mir tekshiriladi, keyin ATTACK/MOVE).
**Keyingi qadam:** o'qituvchi o'ynab ko'radi.
**Davom ettirish uchun:** `Selection.rightClick` → `repairClick`; raqamlar `STYLE.BUILDING_PICK_TILES`, `MARKER_REPAIR`.
**To'siq / savol:** —

## 2026-12-17 (10) · oqituvchi/harbiy-ui
**Holat:** ko'rib chiqishda
**Qildim:** O'qituvchi: "to'liq UI, menyular, xaritalarni harbiy uslubda qil, hamma qismini". Yangi modul `src/view/ui/military.js`: ranglar va tizim shriftlari (`MIL`, `MIL_TEXT`), metall plita (parchin, qirra, tekstura), sarlavha tasmasi, sariq-qora ogohlantirish chizig'i, tugma holatlari (tanlangan — sariq, burchak qavslar), segmentli ko'rsatkich, `MilButton`, taktik xarita foni (kamuflyaj, relyef chiziqlari, A1 to'r) va radar supurgichi. Qayta chizildi: MenuScene ("operatsiyani tanlang", davlat tugmalarida davlat rangi chizig'i, qiyinlik, kuzatish, boshqaruv kalitlari, "MAXFIY" muhri), HUD (shtab paneli: pul, energiya va birlik ko'rsatkichlari, general kuchi tayyorlik chizig'i, tezlik; xabarlar plitada), BuildMenu (BINO/ASKAR qatorlari, holat bo'yicha tugmalar, ko'rsatma), Minimap ("taktik xarita": ramka, sektor to'ri A–H × 1–8, radar supurgichi, harbiy xarita ranglari), StatsPanel ("razvedka hisoboti", yetakchi belgisi), ResultScene ("jang hisoboti"), GameScene yuklanish chizig'i, urug'/FPS yozuvlari. Brauzerda: menyu, o'yin, kuzatuv, natija, stress — konsol toza; UI FPS'ga ta'sir qilmaydi (240 birlikda UI bilan ham, UIsiz ham ~28 FPS — 3D sahna). Test `tests/view/MilitaryUI.test.js` (4 ta). 345 test, lint, build.
**Fayllar:** src/view/ui/military.js (yangi), src/view/{MenuScene,HUD,BuildMenu,Minimap,StatsPanel,ResultScene,GameScene}.js, tests/view/MilitaryUI.test.js, .claude/skills/oyin-dizayni/SKILL.md (17-bo'lim), CONTRACTS.md (1.6)
**Boshqalarga ta'siri:** Hamma: interfeysga yangi narsa kerak bo'lsa — `military.js` yordamchilari bilan (o'z rangi/shrifti yo'q). Fozil: UI uslubi endi skill 17-bo'limda. FPS yozuvi chap-pastda.
**Keyingi qadam:** o'qituvchi o'ynab ko'radi; 240 birlikda FPS 30 dan biroz past (3D sahna) — keyin 3D optimallash.
**Davom ettirish uchun:** ranglar/shriftlar `MIL`, tugma holatlari `buttonPlate`; panel joylari har modulning `STYLE` ida.
**To'siq / savol:** —

## 2026-12-17 (9) · oqituvchi/3d · PR #59 (davomi)
**Holat:** ko'rib chiqishda
**Qildim:** O'qituvchi: "davlatlarda devor (qoya halqasi) bo'lmasin, juda katta daryolar, ularda bazalar va kemalar bo'lsin". `plateau: false`. MapGen: xarita o'rtasidan xoch shaklida ikki egri-bugri daryo (`riverWidth` 16), har yarmida `bridges` (2) ko'prik — `TERRAIN.BRIDGE` (quruqlik ham, kema ham o'tadi). Kema qatlami: `grid.navalView()` / `layerFor(unit)`, `unit.naval`; yo'l, harakat, itarilish qatlamga qarab. Port (qirg'oqda, `notShore`) kema chiqaradi, kema port yonidagi suvda paydo bo'ladi. AI: asosiy daryo qirg'og'iga port, ≤4 kema, 2 tasi yig'ilsa dushman tomonga suv bo'ylab. Daryo bilan A* sekinlashdi (240 birlikda tik ~0,9 s) — endi boshqa qirg'oqqa yo'l ko'priklar ketma-ketligi orqali bo'lakma-bo'lak (55 ms → 3,6 ms). 3D: ko'prik modeli (asfalt, panjara, chiroq, tayanchlar), port (pristan, ombor, kran, mayoq; suv tomonga buriladi), kema (korpus, ko'prik, radar, mo'ri, aylanadigan to'p); daryo xarita chetidan tashqariga davom etadi. Testlar: `tests/core/Daryo.test.js` (7 ta), simmetriya testi tezlashtirildi, MONEY_FLOAT testi navbatdagilarni ham hisoblaydi. 341 test, lint, build, validate o'tadi.
**Fayllar:** src/xarita/xarita.js, src/sim/core/{constants,mapConfig,MapGen,Grid,Commands}.js, src/sim/units/{Unit,Pathfinding}.js, src/sim/economy/Building.js, src/sim/ai/AIController.js, src/view/{BuildMenu,HUD,Minimap}.js, src/view/three/{models,Terrain3D,Units3D,Buildings3D,style3d}.js, tools/xarita.js, tests (4 ta), CONTRACTS.md (1.5), docs/qonun/{01,05}, docs/TZ.md
**Boshqalarga ta'siri:** Hamma: yangi bino `port` va birlik `ship` (zona AI'si xohlasa ishlatadi). Kodda "suv = o'tib bo'lmaydi" deb qotirmang — `grid.layerFor(unit)` ishlating. Ko'prik — `TERRAIN.BRIDGE`.
**Keyingi qadam:** o'qituvchi o'ynab ko'radi; kema balansini turnirda ko'rish.
**Davom ettirish uchun:** daryo raqamlari `src/xarita/xarita.js` (`riverWidth`, `bridges`) va `MAPGEN.RIVER_*`; port/kema `constants.js`.
**To'siq / savol:** —

## 2026-12-17 (8) · oqituvchi/3d · PR #59 (davomi)
**Holat:** ko'rib chiqishda
**Qildim:** O'qituvchi: "xarita cheksiz bo'lsin, davlatlar bir-birini tez topmasin, devorlar bo'lmasin, sichqoncha bilan surish". Xarita 128 → 256 (`mapConfig` chegarasi 64..256), ko'l/o'rmon/daraxt/xaroba/quduq/bulut soni katta xaritaga moslandi. Yangi sozlama `baseWalls: false` (`BASE_WALLS`): base.js devorlari na boshida, na AI rejasida quriladi. Xarita chekkasi: tashqarisi o't teksturali yer + qalin o'rmon (14 plitka), suv faqat xarita ichida, tuman shaderi chekkani qora qilmaydi. O'ng tugmani bosib sudrash — kamera (3D va 2D); o'ng tugma buyrug'i endi qo'yib yuborilganda (6 px dan kam sudralsa). Testlar xarita o'lchamiga bog'liq bo'lmadi; MONEY_FLOAT testi birlik chegarasiga yetgan davlatni hisobga oladi (katta xaritada jang kechroq). Turnir: 10 o'yinning hammasi 15000 tikkacha (ochko bilan g'olib).
**Fayllar:** src/xarita/xarita.js, src/sim/core/{mapConfig,constants,Simulation}.js, src/sim/ai/AIController.js, src/view/{Selection,CameraControl,MenuScene}.js, src/view/three/{Camera3D,Terrain3D,materials,style3d}.js, tests (4 ta), CONTRACTS.md (1.4), docs/qonun/{04,05}, docs/TZ.md
**Boshqalarga ta'siri:** Hamma: base.js dagi `walls` endi qurilmaydi (o'qituvchi qarori). Xarita o'lchamini kodda qotirmang.
**Keyingi qadam:** o'qituvchi o'ynab ko'radi; kerak bo'lsa tepalik qoyasini (`plateau`) ham o'chirish.
**Davom ettirish uchun:** xarita raqamlari `src/xarita/xarita.js`; chekka o'rmon `STYLE3D.OUTSIDE_FOREST_*`.
**To'siq / savol:** turnirda O'zbekiston 10 dan 7 marta yutdi — keyin balansni ko'rish kerak.

## 2026-12-17 (7) · oqituvchi/3d · PR #59 (davomi)
**Holat:** ko'rib chiqishda
**Qildim:** O'qituvchi: "harbiy texnika, piyoda askar va boshqa jismlarni ham shunday yaxshila". `models.js`: gusenitsali korpus (yetaklovchi/yo'l g'ildiraklari, gupchak, trak, ekran, faralar, zaxira trak, panjara, bochkalar), tank minorasi (yonoqlar, niqob, komandir minorachasi + periskop + pulemyot, tutun otgichlar, antenna, savat, termo-g'ilof, ejektor, dulo tormozi), raketa bloki (ramka, gidravlika, naycha og'izlari, usti qopqoq va tasmalar), yuk mashinasi (rama, 6 g'ildirak, qanot, kabina, oyna ramkasi, ko'zgu, fara, panjara, bamper, bak), askar (etik, jilet, xaltacha, qo'llar miltiqda, kaska soyaboni, ryukzak), SPG (qalqon, qaytaruvchi silindr, soshnik), sisterna/kuzov, kran (ogohlantirish chiziqlari, ilmoq, tayanch). Tabiat: daraxtlar notekis, tosh yo'sinli, kachalka, ta'minot uyumi (paddon, brezent), xaroba (deraza o'rni, armatura, kuyik), bayroq (hilpiragan), maydoncha chiroqlari, samolyot (strela qanot, raketa). Unumdorlik: LOD (zoom < 1.25 — sodda model: mayda detal yo'q, fask yo'q), daraxt/tosh 16×16 bo'laklarga (ko'rinmagan bo'lak chizilmaydi). Intel UHD 730 da 240 birlik: 17 → 28 FPS.
**Fayllar:** src/view/three/{models,style3d,Units3D,Buildings3D,Terrain3D}.js, PROGRESS.md, jurnal/oqituvchi.md
**Boshqalarga ta'siri:** —
**Keyingi qadam:** o'qituvchi o'ynab ko'radi; PR #57 → #58 → #59 merge.
**Davom ettirish uchun:** LOD chegaralari `STYLE3D.LOD_*` da; `Builder(seed, 'lo')` mayda detalni o'zi tashlaydi.
**To'siq / savol:** —

## 2026-12-17 (6) · oqituvchi/3d · PR #59 (davomi)
**Holat:** ko'rib chiqishda
**Qildim:** O'qituvchi: "binolarda har bir mayda detalga e'tibor, yumshoq qirralar, ranglar aniq-tiniq". `models.js`: `rbox` (RoundedBoxGeometry — fask), `pipe`; detal yordamchilari (oyna, eshik, lavha, narvon, panjara, parapet, ventilyator, konditsioner, likopcha, antenna, chiroq, bochka, yashik, ogohlantirish chiziqlari, panel choklari, asfalt). Hamma bino qayta yozildi (shtab, bunker, uy, zavod, stansiya, ta'minot, 2 minora, devor). Yuz tonlari farqi 0.1 → 0.04, tone mapping ACES → Neutral (ranglar tiniq). Bug' — oq yumshoq sprite; bino ostidagi bezak yashiriladi. O'qituvchining Chrome'ida tekshirildi (GPU qayta ishga tushgach 3D ishladi).
**Fayllar:** src/view/three/{models,style3d,Scene3D,Effects3D,Terrain3D}.js, PROGRESS.md, jurnal/oqituvchi.md
**Boshqalarga ta'siri:** —
**Keyingi qadam:** texnika modellariga ham shu darajadagi detal.
**Davom ettirish uchun:** detal yordamchilari `models.js` "Binolar" bo'limida.
**To'siq / savol:** —

## 2026-12-17 (5) · oqituvchi/3d · PR (yangi, #58 ustiga)
**Holat:** ko'rib chiqishda
**Qildim:** O'qituvchi qarori: "to'liq 3D" — Three.js (paket `three` 0.187, o'qituvchi ruxsati). Dunyo pastki WebGL kanvasda, Phaser kanvasi (interfeys) shaffof va ustida; 3D da Phaser Canvas rejimida (bitta WebGL kontekst). `src/view/three/`: `Scene3D` (renderer, quyosh + soya, havo pardasi, tuman teksturasi), `Camera3D` (qiya kamera, surish/zoom/burish, `toWorld/toScreen/getViewRect`), `Terrain3D` (relyef, ko'l chuqurligi, kutubxona teksturalaridan yer, suv, daraxt/qoya instancing, xaroba, quduq, ta'minot uyumi), `models.js` (hamma ko'rinish va kamuflyaj uchun low-poly modellar), `Units3D`/`Buildings3D` (interpolyatsiya, minora nishonga, qurilish o'sishi, sotish, arvoh, qoldiq, xaroba), `Effects3D` (lentalar sprite, o'qlar yoyi, yorug'lik, samolyot), `Overlay3D` (jon chiziqlari, buyruq halqalari, bino arvohi). Selection/BuildMenu/Sound `ctx.camera.toWorld/getViewRect` orqali (2D da eskicha). Qonun 04-4: burish bor, qiyalik o'zgarmas. Sinov: 334 test (6 yangi), lint, validate, build; headless brauzerda baza, jang (240 birlik), butun xarita, burilgan kamera, bosib tanlash va buyruq.
**Fayllar:** src/view/three/*, src/view/{GameScene,Selection,BuildMenu}.js, src/view/media/Sound.js, src/main.js, package.json, package-lock.json, tests/view/Models3D.test.js, CLAUDE.md, CONTRACTS.md, docs/qonun/{README,04-interfeys,07-bosqichlar}.md, .claude/skills/oyin-dizayni/SKILL.md
**Boshqalarga ta'siri:** @Hamma - o'yin endi 3D. Ko'rinish `zona.skin` dan (3D da ham). `zona.drawUnit/drawBuilding/drawSpecial` faqat `?view=2d` da. @Sardor @Salohiddin - Selection/BuildMenu da ekran↔dunyo endi `ctx.camera.toWorld` (yadro tuzatishi).
**Keyingi qadam:** haqiqiy brauzerda FPS (240 birlik); kerak bo'lsa soya sifatini pasaytirish sozlamasi.
**Davom ettirish uchun:** `npm run dev`, `?view=2d` bilan solishtirish; modellar — `three/models.js`, raqamlar — `three/style3d.js`.
**To'siq / savol:** headless (swiftshader) da soya shaderi ba'zan "VALIDATE_STATUS" ogohlantiradi va FPS past — dasturiy GPU, haqiqiy brauzerda tekshirish kerak.

## 2026-12-17 (4) · oqituvchi/dizayn-tizimi · PR (yangi, #57 ustiga)
**Holat:** ko'rib chiqishda
**Qildim:** O'qituvchi qarori: o'zi tanlagan namunalar (chabull to'plami; Warzone 2100 va 0 A.D. — faqat kayfiyat) butun o'yinning rasmiy uslubi, ovoz ham qo'shiladi. Yagona kutubxona: `assets-src/rasm/` (471 rasm) → `tools/media.js` (paketsiz atlas yig'uvchi) → `public/media/atlas|effekt|ovoz` + avtomatik `src/view/media/catalog.js`; `library.js` (uslub raqamlari, texnika/bino ko'rinishlari, standart terilar, effekt va ovoz ta'riflari), `Media.js` (yuklash, bo'yoq, belgi, shakl soyasi), `Effects.js` (chaqnash, zarba, portlash, qoldiq, xaroba, tutun, havo zarbasi samolyoti), `Sound.js` (39 ovoz, 3 shina, joyga bog'liq ovoz, e'lonchi navbati — qonun 04-8, M tugmasi). Yer, ko'l, daraxt, qoya, xaroba va bulut yangi uslubda. `zona.skin` — o'quvchi kutubxonadan tanlaydi. Skill `.claude/skills/oyin-dizayni` (18 bo'lim), CLAUDE.md, qonun (04, 07, README 1.2), CONTRACTS (§9.4 skin, §10, §11, §12), jamoa-ishi 11.3 yangilandi. Mualliflar: `public/media/MUALLIFLAR.md`. Sinov: 328 test (14 yangi), lint, validate, build; headless brauzerda kuzatuvchi va o'yinchi rejimi, ovozlar (buyruq, xato, pul yetmaydi, baza hujumda) chalinishi tekshirildi, konsol toza.
**Fayllar:** assets-src/**, public/media/**, tools/media.js, src/view/media/*, src/view/{GameScene,UnitRenderer,BuildingRenderer,MapRenderer,RelyefRenderer,CloudRenderer}.js, tests/view/MediaLibrary.test.js, .claude/skills/oyin-dizayni/SKILL.md, docs/dizayn/**, CLAUDE.md, CONTRACTS.md, docs/qonun/{README,04-interfeys,07-bosqichlar}.md, .claude/skills/jamoa-ishi/SKILL.md, package.json
**Boshqalarga ta'siri:** @Hamma - hamma davlat avtomatik yangi uslubda. O'z ko'rinishingizni `zona.js` ga `skin: { camo, tint, units, buildings }` qo'shib tanlang (skill 8-bo'lim). `drawSpecial` endi zaxira: maxsus birlik kutubxonadan chiziladi. Rasm/ovoz faylini o'zingiz qo'shmang — SO'ROV.
**Keyingi qadam:** HUD/BuildMenu tugmalariga `ctx.sound.play('ui-tugma')` (Fozil zonasi bilan kelishib), HUD xabar lentasi (Q2).
**Davom ettirish uchun:** yangi rasm — skill 11-bo'lim; `npm run media` va `npx vitest run tests/view`.
**To'siq / savol:** headless brauzerda (swiftshader) kadrlar bir necha soniyadan keyin to'xtaydi — #57 versiyasida ham bir xil, o'yin xatosi emas; haqiqiy brauzerda tekshirish kerak.

## 2026-12-17 (3) · oqituvchi/jiddiy-uslub · PR (yangi)
**Holat:** ko'rib chiqishda
**Qildim:** O'qituvchi so'rovi: texnika va binolar "bolalarcha" emas, jiddiy harbiy ko'rinishda. Avval namunalar (Desktop/texnika-namunalar) — 8-namuna tanlandi. Yadro ko'rinishiga kiritildi: `src/view/art/Iso.js` (qiya proyeksiya: yer tekis, balandlik yuqoriga; prizma, qiya tom, yorug'lik bo'yicha tus, soya, deterministik kir naqshi), `models.js` (tank, artilleriya, raketa bloki, askar, quruvchi, yig'uvchi; shtab, stansiya, kazarma, zavod, ta'minot markazi, minora, devor, ombor uyumi — shakllar o'zimizniki), `ArtCache.js` (bir marta chizib Phaser rasmiga aylantiradi; texnika 16 yo'nalish lentasi). `UnitRenderer`/`BuildingRenderer` rasmlarni `ctx.objectLayer` ga qo'yadi (y bo'yicha tartib); minora va tank quroli nishonga buriladi, chaqnash stvol uchida; qurilayotgan bino pastdan o'sadi; arvoh — kulrang rasm. Zona ilgaklari (`drawUnit`, `drawBuilding`, `drawSpecial`) ustun, `false` bo'lsa — yangi standart rasm. Sinov: 314 test, lint, validate, build; brauzerda kuzatuvchi va o'yinchi rejimi, konsolda xato yo'q; 244 birlikli stress — FPS eski versiya bilan bir xil (chizish kadriga 0,23 ms).
**Fayllar:** src/view/art/{Iso,models,ArtCache}.js (yangi), src/view/{UnitRenderer,BuildingRenderer,GameScene}.js, CONTRACTS.md, PROGRESS.md, jurnal/oqituvchi.md
**Boshqalarga ta'siri:** @Hamma - texnika va binolar yangi uslubda, hech narsa qilish shart emas. Maxsus birlik hali yassi: u sizning `special.js` (drawSpecial) rasmingiz — xohlasangiz o'z zonangizda yangilang. `zona.drawUnit/drawBuilding` endi ham ishlaydi, `false` qaytarsa yangi standart rasm chiziladi.
**Keyingi qadam:** xarita yeri (o't, tuproq) ham shu uslubga moslashtirilsa yaxshi — bu xarita ko'rinishi (o'qituvchi qarori). Keyin Q2 interfeys (qonun 04).
**Davom ettirish uchun:** model qo'shish — `art/models.js` ga funksiya, `UNIT_ART`/`BUILDING_ART` jadvaliga yozuv.
**To'siq / savol:** —

## 2026-12-17 (2) · oqituvchi/test-vaqt · PR (yangi)
**Holat:** ko'rib chiqishda
**Qildim:** #44, #48–#55 main'ga merge bo'ldi (CI yashil, sayt joylandi). Lokal to'liq testda determinizm testi (3 × 1000 tik) 5 s chegaradan oshib, vaqti-vaqti bilan yiqilardi — unga 30 s berildi. Mantiq o'zgarmadi.
**Fayllar:** tests/core/Simulation.test.js, PROGRESS.md, jurnal/oqituvchi.md
**Boshqalarga ta'siri:** @Hamma - `git pull` (main'da Q1 va Q2 yadrosi). Lokal `npm test` da shu test yiqilgan bo'lsa — bu PR'dan keyin yo'qoladi.
**Keyingi qadam:** Q2 interfeys (qonun 04).
**Davom ettirish uchun:** —
**To'siq / savol:** —

## 2026-12-17 · oqituvchi/q2-ai · PR (yangi, q2-golib ustiga)
**Holat:** ko'rib chiqishda
**Qildim:** Q2 AI qismi. (1) Yo'llar (qonun 05, 8-band): `MapGen` har baza uchun 3 kirishni beradi (`world.approaches`, `view.approaches`): `center` (diagonal), `side1`, `side2` — har biri `entry` (qoya ichidagi kirish) va `gather` (tashqaridagi to'planish nuqtasi), 4 davlatga aynan simmetrik. (2) To'lqinlar (06, 4-band): AI qo'shini chegaraga yetsa yo'l tanlaydi (markaz → qanot → orqa eshik navbat bilan), yo'l boshida to'planadi, hamma kelsa yoki 60 s o'tsa birga kiradi; har keyingi to'lqin 25% kattaroq (oson 3, o'rta 4, qiyin 5 to'lqingacha). Bazaga xavf bo'lsa to'planish bekor. (3) Hujum nishoni: shtab, bo'lmasa ko'rinib turgan eng yaqin bino, bo'lmasa arvohi — avval AI bo'sh baza markazida turib qolardi, pul 12 000 gacha yig'ilardi. (4) Ochilish (06, 9-band): talabi qurilayotgan bino uchun pul saqlanadi (ta'minot markazidan oldin kazarma qurilmaydi). (5) AI ishchi chiqarishda ham `UNIT_CAP` ni tekshiradi (70 ta `unitCap` rad etilishi yo'qoldi). 314 test (4 yangi, `tests/ai/Waves.test.js`); 6 ta 12 daqiqalik va 2 ta 25 daqiqalik AI o'yinida rad etilgan buyruq 0, uzoq o'yinlar g'alaba bilan tugadi.
**Fayllar:** src/sim/core/{constants,MapGen,World,Simulation}.js, src/sim/ai/AIController.js, tests/ai/Waves.test.js, CONTRACTS.md, docs/qonun/{05,06,07}*.md, jurnal/oqituvchi.md, PROGRESS.md
**Boshqalarga ta'siri:** @Hamma - standart AI endi to'lqin bilan, har xil yo'ldan hujum qiladi: bazangizning 3 kirishini ham himoya qiling. O'z AI'si bor davlatlar `view.approaches` dan foydalanishi mumkin. Zonada hech narsa kutilmaydi.
**Keyingi qadam:** Q2 oxiri: interfeys (qonun 04).
**Davom ettirish uchun:** scratchpad `q2c.mjs <seed> <daqiqa> <qiyinlik>` — AI to'lqin holatlarini yozadi.
**To'siq / savol:** jamoa shablonlari (`{units, minSize, priority}`) Q3 ga qoldirildi; AI'ning binoni sotishi qonunda yo'q.

## 2026-12-16 (tun, 7) · oqituvchi/q2-golib · PR (yangi, q2-iqtisod ustiga)
**Holat:** ko'rib chiqishda
**Qildim:** Q2 davomi. (1) Yengilish (qonun 03, 10-band): davlat devordan boshqa birorta binosi (qurilayotgani ham) qolmaganda chiqadi, kim oxirgi binosini buzgani yoziladi; shtab yo'qligi yengilish emas — quruvchi uni qayta quradi (500 = Generals 2000 ÷ 4), shtabsiz quruvchi chiqmaydi va general kuchi yo'q (`REJECT.noHq`). Oxirgi binosini sotgan ham chiqadi. (2) Statistika (03, 11-band): `country.stats` — 7 raqam hodisalardan, topilgan pul `earn()` orqali (qaytarilgan pul kirmaydi); `gameOver.stats`; natija sahnasida jadval. (3) Tuman (02, 12-band): joy 5 s ochiq turadi, qurilayotgan bino faqat o'z maydonini ochadi, yengilganga butun xarita ochiq, dushman binosining arvohi (`world.ghosts`, `ghostsOf`, `view.ghosts`) — BuildingRenderer va minikartada xira. (4) Radar (02, 13-band): `hasRadar` — qurilgan shtab + energiya; aks holda minikarta o'rnida "Radar yo'q". AI: shtabi yo'q bo'lsa eski joyida qayta quradi, tayanch nuqtasi boshqa bino bo'ladi, shtabsiz general kuchini ishlatmaydi. Panelda "Shtab" tugmasi (bor bo'lsa — "Shtab bor"). Brauzerda sinaldi: shtab buzildi → "Radar yo'q", "shtab yo'q", "Shtab 500" ochildi → qayta qurildi → radar qaytdi; g'alaba va 7 raqamli jadval; konsolda xato yo'q. 310 test (14 yangi, `tests/core/Q2Golib.test.js`); AI 12 daqiqalik o'yinlarda shtabni qayta qurdi, o'yin g'alaba bilan tugadi.
**Fayllar:** src/sim/core/{constants,Commands,World,Simulation,Vision}.js, src/sim/economy/{Building,Economy,Workers,Abilities}.js, src/sim/ai/AIController.js, src/view/{BuildMenu,BuildingRenderer,HUD,Minimap,ResultScene}.js, tests/core/Q2Golib.test.js, tests/core/Simulation.test.js, tests/economy/Building.test.js, tests/xarita/tuman.test.js, CONTRACTS.md, docs/qonun/{02,03,07}*.md, jurnal/oqituvchi.md, PROGRESS.md
**Boshqalarga ta'siri:** @Hamma - shtabingiz buzilsa o'yin tugamaydi: boshqa binolaringiz turgan bo'lsa quruvchi bilan qayta quring. O'z AI'si bor davlatlar: `view.ghosts` (tumandagi dushman binolari), `view.hasRadar`, `REJECT.noHq`. Zonada hech narsa kutilmaydi.
**Keyingi qadam:** Q2 oxiri: AI yo'llari (05-8), interfeys (04), AI to'lqinlari (06-4/9), AI'ning binoni sotishi.
**Davom ettirish uchun:** AI sinovi skripti: shtabni 2-daqiqada sun'iy buzadi va hodisalarni yozadi (scratchpad `q2b.mjs`).
**To'siq / savol:** shtab narxi 500 qonunda yo'q edi — Generals ÷ 4 masshtabi bilan olindi, qonun 03-10 Holat qatoriga yozildi.

## 2026-12-16 (tun, 6) · oqituvchi/q2-iqtisod · PR (yangi, #52 ustiga)
**Holat:** ko'rib chiqishda
**Qildim:** Q2 ning 1-qismi — Generals iqtisodi (qonun 01, 03; 07-bosqichlar Q2). Yadro: (1) quruvchi — har davlat shtab + 1 quruvchi bilan boshlaydi, shtab quruvchi chiqaradi; bino faqat quruvchi yonida o'sadi, quruvchi ketsa to'xtaydi, REPAIR bilan istalgan quruvchi davom ettiradi (`Workers.js`). (2) Qurish radiusi yo'q: `notExplored`, `noPath`, `noBuilder`, `nearSupply` (`placementProblem` — yadro, AI va panel uchun yagona). (3) Zinapoya: stansiya → ta'minot markazi → zavod; minora stansiyadan keyin; shtab bitta (`requires`, `limit`, `notUnlocked`, `limitReached`). (4) Energiya: `country.power`, kamomadda qurilish/ishlab chiqarish 0,5..0,8 tezlikda, minora otmaydi, `powerChanged`. (5) Ta'minot: har chorakda 3 ta ombor (uy, kengayish, markaz tomonda kichik uyum; MapGen, simmetrik), yig'uvchi 4 quti × 20 tashiydi, markaz qurilganda bepul yig'uvchi, kichik uyum tugasa yo'qoladi. (6) Shtab daromadi 0; quduq egallansa +250, har 12 s da +50. (7) SELL (chala — 100% darhol, qurilgan — 6 s dan keyin 50%), REPAIR 2%/s bepul, navbat 9, `CANCEL.index`. Standart AI: stansiya va markazni o'zi qo'shadi, 2 quruvchi + markazga 2 yig'uvchi, chala binoni REPAIR bilan tugatadi, uzoq omborga kengayadi, ortiqcha pulni xavfsiz joyda qo'shimcha kazarma/zavodga sarflaydi, energiya yetmasa avval stansiya quradi. Ko'rinish: panelda stansiya/ta'minot, yopiq tugma "kerak: ..." deb yozadi, quruvchi/yig'uvchi tugmalari, "Ta'mir" va "Sotish" rejimi; quruvchi (kran) va yig'uvchi (qutilar) rasmi; omborlar qutilar uyumi; sotilayotgan bino belgisi; energiyasiz minora xira; HUD'da energiya qatori va 8 yangi sabab; minikartada omborlar. Brauzerda sinaldi: stansiya → markaz → yig'uvchi pul tashidi, omborga yaqin joy rad etildi, konsolda xato yo'q. 296 test (20 yangi, `tests/economy/Q2.test.js`), lint, validate, build o'tadi; AI 8 daqiqalik o'yinlar 3 urug'da rad etilgan buyruqsiz.
**Fayllar:** src/sim/core/{constants,MapGen,World,Events,Commands,Simulation}.js, src/sim/economy/{Building,Economy,Workers}.js, src/sim/units/{Unit,Combat}.js, src/sim/ai/AIController.js, src/view/{BuildMenu,BuildingRenderer,UnitRenderer,HUD,Minimap}.js, tests/**, CONTRACTS.md, docs/qonun/{01,03,07}*.md, jurnal/oqituvchi.md, PROGRESS.md
**Boshqalarga ta'siri:** @Hamma - o'yin endi Generals'dagidek boshlanadi: shtab + quruvchi, pul ta'minotdan. Zonangizda hech narsa kutilmaydi — `base.js` dagi bino talabi bo'lsa (zavod, minora) standart AI kerakli stansiya va markazni o'zi qo'shadi; xohlasangiz `base.js` boshiga `powerPlant` va `supplyCenter` qo'ying. O'z AI'ingiz bo'lsa: `view.me.power`, `view.supplies`, `REJECT.notUnlocked` va BUILD `builderId` ni hisobga oling (CONTRACTS §6, §8.2). `isInTerritory` va `BUILD_RADIUS` olib tashlandi.
**Keyingi qadam:** Q2 davomi: g'alaba/statistika (03-10/11), tuman arvohi va radar (02-12/13), AI yo'llari (05-8), interfeys (04), AI to'lqinlari (06-4/9).
**Davom ettirish uchun:** omborlar joyi hozir `MapGen` da (`MAPGEN.HOME_SUPPLY_*`, `EXPANSION_SUPPLY_OUT`, `CENTER_PILE_OUT`); o'qituvchi xohlasa `xarita.js` ga `homeSupply/expansionSupply/supplyPiles` sifatida ko'chiriladi.
**To'siq / savol:** yo'q. Yig'uvchi yaratish vaqti 8 s — o'qituvchi tasdiqladi (qonun 01, 8-band Holat).

## 2026-12-16 (tun, 5) · oqituvchi/korinish-oynash · PR (yangi, #51 ustiga)
**Holat:** ko'rib chiqishda
**Qildim:** O'yinni odam qo'lda o'ynay oladigan qildim (faqat `src/view/`, qoida yo'q — hamma tekshiruv simulyatsiyada). MenuScene: "Kuzatish" yoki 4 davlatdan birini tanlab o'ynash, qiyinlik (Oson/O'rta/Qiyin), tugmalar ro'yxati. BuildMenu: pastki panel — bino tugmasi → sichqoncha ostida yashil/qizil soya (`isInTerritory`, bo'sh joy, pul), chap — BUILD, o'ng yoki Esc — bekor, Shift — ketma-ket (devor uchun); birlik tugmalari navbati eng qisqa binoga PRODUCE, o'ng tugma — CANCEL, navbatdagi soni ko'rinadi. HUD: vaqt, tezlik/pauza tugmalari, pul, birlik/60, quduq, qobiliyat tiklanishi, ochko; lenta — rad etilgan buyruq sababi o'zbekcha, bino qurildi/buzildi, quduq, raqib qobiliyati, davlat chiqdi. BuildingRenderer: tuman (dushman binosi faqat ko'rinsa), har tur o'z shakli, qurilish iskala + jarayon chizig'i, jon chizig'i, fortify hoshiyasi, `zona.drawBuilding`. Minimap: relyef, quduqlar, binolar/birliklar (tuman bilan), kamera ramkasi, bosilsa sakrash. StatsPanel (kuzatuvchi): pul/qo'shin/quduq/ochko. ResultScene: G'alaba/Mag'lubiyat, ochkolar, "Yana o'ynash" (o'sha davlat va qiyinlik bilan), "Menyu". Brauzerda sinaldi: kazarma qurildi, piyoda chiqdi, hududdan tashqari rad xabari chiqdi, kuzatuvchida jang va jadval, natija sahnasi, konsolda xato yo'q. Sinovda topilgan xato tuzatildi: kuzatuvchi rejimida "Quduq qo'ldan ketdi" chiqardi (null === null).
**Fayllar:** src/view/{MenuScene,BuildMenu,HUD,BuildingRenderer,Minimap,StatsPanel,ResultScene,GameScene}.js, CONTRACTS.md, jurnal/oqituvchi.md, PROGRESS.md
**Boshqalarga ta'siri:** @Salohiddin @Fozil - BuildMenu, BuildingRenderer, HUD, Minimap, StatsPanel endi yadro (CONTRACTS §10): qayta yozmang. Binolaringiz ko'rinishini `src/countries/<id>/zona.js` dagi `drawBuilding(g, type, colors, w, h)` bilan bering ((0,0) — bino markazi). @Fozil - turnir, deploy va o'z AI'ingiz zonangizda qoladi. @Hamma - endi `npm run dev` da o'z davlatingiz bilan o'ynab tekshira olasiz.
**Keyingi qadam:** Q2 yadro (qonun 07): quruvchi, ta'minot markazi, elektr stansiyasi.
**Davom ettirish uchun:** `window.__game.scene.start('ResultScene', {...})` bilan natija sahnasini o'yinni kutmasdan sinash mumkin.
**To'siq / savol:** yo'q.

## 2026-12-16 (tun, 4) · oqituvchi/yadro-balans · PR (yangi, #50 ustiga)
**Holat:** ko'rib chiqishda
**Qildim:** Topilma: `validateCountry` stub edi ("hozircha hamma davlat o'tadi") — `npm run validate` va CI 8 ballik byudjet, maxsus birlik kuchi, qobiliyat oralig'i va baza adolatini umuman tekshirmasdi. Yadroda yozildi: (1) validator — id/nom/rang/emblem, modifierlar (birlik, ko'rsatkich, −20..+20, 5 ga karrali, ball ≤ 8), maxsus birlik (archetype, producedAt, sonlar, minRange < range, kuch ≤ 1.6), qobiliyat (shablon oralig'i, ortiqcha parametr yo'q), aiPersonality, base (shtab 1, zonada, ustma-ust emas, byudjet ≤ 790, 2 ta 3 plitkalik mustaqil darvoza — "bitta to'siq hamma yo'lni yopmasin" usuli). (2) costFormula — kontrakt formulasi + splash (+15%/plitka) va minRange (−5%/plitka), Sardorning izohi bo'yicha; narx = 200 × kuch (5 ga yaxlit); qobiliyat tiklanishi 60..120 s parametrlarning kuchiga qarab. Hamma davlat, namuna va Sardorning hali kirmagan Rossiyasi (kuch 1,46) o'tadi. 276 test (21 yangi).
**Fayllar:** src/sim/balance/{validateCountry,costFormula}.js, src/sim/economy/buildingTypes.js, src/sim/core/constants.js, CONTRACTS.md, tests/balance/validateCountry.test.js, tests/economy/Abilities.test.js, jurnal/oqituvchi.md, PROGRESS.md
**Boshqalarga ta'siri:** @Hamma - endi validator haqiqatan tekshiradi: config.js yoki base.js ni o'zgartirsangiz `npm run validate` ni ishga tushiring, xato matni nima tuzatishni aytadi. AQSh maxsus birligi narxi 315 (kuch 1,57), qobiliyat tiklanishi 91 s. @Salohiddin - balans yadroda; Britaniya zonangiz va turnir tahlili sizda. @Sardor - Rossiyangiz yangi validatordan o'tadi (raketa 290).
**Keyingi qadam:** ko'rinish (o'yinchi qo'lda o'ynashi uchun menyu, HUD, qurilish menyusi).
**Davom ettirish uchun:** QONUN-TAKLIF: maxsus birlik `buildTime` ga pastki chegara yo'q (1 s qilib qo'yish mumkin) — qonunda bandi yo'q, o'qituvchi qarori kerak.
**To'siq / savol:** yuqoridagi QONUN-TAKLIF.
**O'rgandim:** "validate o'tdi" degan yashil belgi stub ham bo'lishi mumkin — tekshiruvchining o'zini tekshirish kerak.

## 2026-12-16 (tun, 3) · oqituvchi/yadro-birliklar · PR (yangi, #49 ustiga)
**Holat:** ko'rib chiqishda
**Qildim:** #17 merge qilindi (Savron tasdiqlagan). Sardorning `sardor/unit-types` branchi (16 commit: A* yo'l topish, harakat, jang, o'qlar, SpatialHash, Selection, UnitRenderer, 4 test fayli) PR'siz qolgan edi — uni o'zgartirmasdan `merge` qilib yadroga olib kirdim (commit muallifi Sardor bo'lib qoladi). Conflict faqat PROGRESS.md da (ikkala tomon, sana tartibida). Haqiqiy birliklar bilan 4 test eski taxminda qolgan edi: ATTACK_MOVE testi endi `processCommand` ni to'g'ridan-to'g'ri tekshiradi (harakat shu tikda yo'l hisoblaydi), ochko testi narxni modifierli `getUnitStats` dan oladi, AI testlari "qurdimi/chiqardimi"ni hodisalar bo'yicha tekshiradi (jang paytida binolar buziladi) + yangi test: jang bo'ladi. 4 AI bilan 4 daqiqada 72 birlik halok bo'ladi, quduqlar egallanadi, buzilgan bino 30 s dan keyin qayta quriladi, rad etilgan buyruq yo'q. 255 test, lint, validate, build. O'quvchilarning eski PR'lariga (#18, #20, #23, #26) conflict ko'rsatmasi yozildi; #44, #48, #36 ga Savrondan review so'raldi.
**Fayllar:** src/sim/units/*, src/view/{Selection,UnitRenderer}.js, tests/units/* (Sardor), tests/core/{Contract11,Simulation}.test.js, tests/ai/AIController.test.js, CONTRACTS.md, PROGRESS.md, jurnal/oqituvchi.md
**Boshqalarga ta'siri:** @Sardor - birliklar ishingiz yadroga kirdi (tarixda muallif sizsiz); endi `sardor/rossiya` dan faqat zonangizni (`src/countries/russia/`) PR qiling. @Hamma - birliklar yuradi va jang qiladi: turnir natijasi endi ma'noli bo'ladi.
**Keyingi qadam:** balans yadrosi: `validateCountry` va `costFormula` hali stub (validate hamma davlatni o'tkazib yuboradi).
**Davom ettirish uchun:** merge tartibi #44 → #48 → #49 → shu PR.
**To'siq / savol:** #44, #48, #36 ga ikkinchi odamning tasdig'i kerak (main himoyasi).
**O'rgandim:** Jang kirgach "4 daqiqadan keyin bazada kazarma bor" degan test noto'g'ri bo'lib qoladi: urushda holat emas, hodisa tekshiriladi.

## 2026-12-16 (tun, 2) · oqituvchi/yadro-iqtisod · PR (yangi, #48 ustiga)
**Holat:** ko'rib chiqishda
**Qildim:** Yadroning Q1 bo'shlig'i markazda yozildi (qonun 1.1 bo'yicha, hech kim kutmasin). (1) `Building.js`: `placeBuilding` (xarita/joy/hudud/pul, narx oldindan), `queueUnit` (qurilgan, tur, navbat 5, 60 chegara navbat bilan, pul), `cancelUnit` (oxirgisi, 100%), `updateProduction` (qurilish narx÷20 s, birlik buildTime, markaz tomonda chiqish, rally); umumiy `isInTerritory` (devor hudud bermaydi). (2) `Economy.js`: har soniya shtab +4, quduq +2; quduq egallash 8 s (faqat piyoda, dushman yo'q). (3) `Abilities.js`: 5 shablon — havo zarbasi (3 s kechikish, zirh bilan), muzlatish, kamuflyaj, safarbarlik (60 chegarasi), mustahkam mudofaa; ta'sirlar muddati, cooldown. (4) Standart `AIController` qonun 06 bo'yicha: base.js tartibida qurish (2 s, 30 s qayta qurish, xavfsiz joy), zavod/kazarma bo'lmasa avtomatik joy, aralash qo'shin, pul to'plamaslik, quduqlar (kengayish formulasi), dushman tanlash (5 s, jarima 17), hujum/chekinish, nishon (easy/normal/hard), qobiliyat. `createAI` AI'ga base.js beradi. `DEFAULT_AI` sozlamalari constants.js da. CONTRACTS §8.2, §8.4; qonun 06/07 holat qatorlari. 186 test (36 yangi), lint, validate, turnir, build. 4 AI bilan 5 daqiqalik o'yinda birorta buyruq rad etilmadi.
**Fayllar:** src/sim/economy/{Building,Economy,Abilities}.js, src/sim/ai/AIController.js, src/countries/createAI.js, src/sim/core/constants.js, CONTRACTS.md, docs/qonun/{06-ai-taktika,07-bosqichlar}.md, tests/economy/*, tests/ai/AIController.test.js, jurnal/oqituvchi.md, PROGRESS.md
**Boshqalarga ta'siri:** @Salohiddin - iqtisod va qobiliyatlar endi yadroda: ularni qayta yozmang; o'z zonangiz (`src/countries/britain/`) va balans (`costFormula`, validator) sizda. @Fozil - standart AI yadroda; o'z `zona.createAI` ingizni xohlasangiz shundan o'rganing. @Sardor - harakat va jang hali main'da stub: `sardor/unit-types` branchingizni PR qiling, shunda AI qo'shini yuradi va jang qiladi. @Hamma - turnir hozir vaqt bo'yicha tugaydi (birliklar yurmaydi) — natijaga qarab balans qilmang.
**Keyingi qadam:** #17 → #44 → #48 → shu PR merge; Sardorning birliklar PR'i kelgach — AI hujumini haqiqiy jangda tekshirish.
**Davom ettirish uchun:** AI sozlamalari `DEFAULT_AI` da; qoida raqamlari `AI` da (o'zgartirish — qonun bilan).
**To'siq / savol:** yo'q.
**O'rgandim:** "Teng holatda id bo'yicha" tartib arzon kazarmani doim birinchi qo'yib, tank uchun pul yig'ilishiga yo'l qo'ymasdi — sun'iy o'yin yurgizib ko'rmaguncha bu ko'rinmaydi.

## 2026-12-16 (tun) · oqituvchi/qonun-mustaqil · PR (yangi, #44 ustiga)
**Holat:** ko'rib chiqishda
**Qildim:** O'qituvchi tuzatishi: qonun o'quvchilarni bir-birini kutishga majbur qilmasin (kechagi zona qoidasi). Qonun 1.1: umumiy qoidalar — **yadro**, ularni Claude markazda (o'qituvchi sessiyasida, xaritadek) kontrakt va testlar bilan yozadi; har o'quvchi faqat **o'z zonasini** rivojlantiradi; zona bermasa standart ishlaydi; yadroda yo'q mexanika kutilmaydi; Claude qonunni o'zi nazorat qiladi. 07-bosqichlar qayta yozildi (har bosqich: "Yadroga" va "Zonada (har kim o'zi)" ustunlari), README, boblar sarlavhalari, CLAUDE.md, skill 11-bo'lim va X34. "Savron kontraktni yozadi → keyin hamma" zanjiri olib tashlandi; #46, #47 yopildi, #45 yangilandi.
**Fayllar:** docs/qonun/{README,01-iqtisod,02-jang,03-texnologiya,04-interfeys,05-xarita,06-ai-taktika,07-bosqichlar}.md, CLAUDE.md, .claude/skills/jamoa-ishi/SKILL.md, jurnal/oqituvchi.md, PROGRESS.md
**Boshqalarga ta'siri:** @Hamma - hech kimni kutmang: har kuni o'z zonangiz (`src/countries/<id>/`: `base.js` tartibi, `zona.createAI`, `config.js`, rasmlar). Qonun mexanikasi yadroga kirgach zonangizni unga moslaysiz. @Savron - Q2 kontraktini yozish sizdan so'ralmaydi (#47 yopildi). @Fozil - #46 yopildi: o'z zonangiz AI'si qonunga amal qilsin, standart AI yadroda.
**Keyingi qadam:** #17 → #44 → shu PR merge; keyin yadroda Q1 qoldiqlari (qurish/ishlab chiqarish, standart AI qoidalari).
**Davom ettirish uchun:** yadro bosqichi — 07-bosqichlar.md jadvali bo'yicha bitta PR (kod + constants + CONTRACTS + test).
**To'siq / savol:** o'quvchilarning TZ'dagi yadro modullari (iqtisod, birliklar, AI, interfeys) rasman kimda qoladi — o'qituvchi qarori.
**O'rgandim:** Qonun qanchalik to'g'ri bo'lmasin, "kim kimni kutadi" zanjiri jamoani to'xtatadi: umumiy qism bitta joyda, shaxsiy qism har kimda.

## 2026-12-16 (kechqurun) · oqituvchi/q1-ai-raqamlar · PR (yangi)
**Holat:** ko'rib chiqishda
**Qildim:** #37, #42, #43 merge bo'ldi. Qonunning Q1 AI qismi uchun raqamlar `constants.js` ga: `AI` (qurish sikli 2 s, qayta qurish 30 s, xavfsiz radius 10, kengayish formulasi 0,4/0,6, dushman 5 s va jarima 17, nishon usuli qiyinlik bo'yicha random/closest/focus, pul to'plamaslik 400) va `AI_DIFFICULTIES`; CONTRACTS §8.4 da AI qoidalari jadvali; qonun 06/07 nomlari moslandi. PR #17 (Rossiya TZ) main bilan conflict'i hal qilindi (PROGRESS va jurnal — ikkala tomon, sana tartibida). 150 test (yangi `tests/core/AiRules.test.js`), lint, validate.
**Fayllar:** src/sim/core/constants.js, CONTRACTS.md, tests/core/AiRules.test.js, docs/qonun/{06-ai-taktika,07-bosqichlar}.md, jurnal/oqituvchi.md, PROGRESS.md
**Boshqalarga ta'siri:** @Fozil - AI Q1 qoidalari endi kontraktda (§8.4) va raqamlar `AI.*` da: kutmasdan yozishingiz mumkin (SO'ROV Issue). @Hamma - o'z `zona.createAI` ingiz ham shu qoidalarga amal qilsin. @Savron - `constants.js` ga yangi `AI` bloki qo'shildi (o'z PR'laringizda conflict bo'lsa, ikkalasini saqlang).
**Keyingi qadam:** shu PR va #17 merge; Q2 tayyorgarligi (Savron, kontrakt loyihasi).
**Davom ettirish uchun:** AI raqamini o'zgartirish — `constants.js` dagi `AI`, keyin `npm test`.
**To'siq / savol:** -
**O'rgandim:** Qonundagi har raqam kodga kirishdan oldin kontraktda va constants.js da bo'lishi kerak — aks holda har AI o'z raqamini o'ylab topadi.

## 2026-12-16 (kech) · oqituvchi/q1-xarita · PR (yangi, #42 ustiga)
**Holat:** ko'rib chiqishda
**Qildim:** Qonunning Q1 xarita qismi (05-xarita, 4- va 9-band). (1) `xarita.js`: `startExplored: true` — Generals'ning onlayn o'yinidagidek butun xarita boshidan "ilgari ko'rilgan" (relyef ma'lum, dushman faqat ko'rilganda); `mapConfig.js` tekshiradi, `FOG.START_EXPLORED`, `Vision.initVision` hamma plitkani `EXPLORED` qiladi (o'chiq bo'lsa eskicha — faqat o'z hududi). (2) `rampWidth` 4 → 5 (kirish 5 tank uzunligidan tor emas). CONTRACTS §5.2, §5.3 va o'zgarishlar ro'yxati; `npm run xarita` yangi sozlamani ko'rsatadi; qonundagi holat ✅. 145 test (yangi: startExplored true/false, noto'g'ri qiymat), lint, validate, turnir, build, xarita.
**Fayllar:** src/xarita/xarita.js, src/sim/core/{Vision,constants,mapConfig}.js, tools/xarita.js, tests/xarita/{tuman,xarita}.test.js, CONTRACTS.md, docs/qonun/{02-jang,05-xarita,07-bosqichlar}.md, jurnal/oqituvchi.md, PROGRESS.md
**Boshqalarga ta'siri:** @Fozil - AI endi o'yin boshida butun relyefni biladi (`view.fog` da `HIDDEN` yo'q), dushman birliklari va binolarini esa baribir razvedka bilan topadi; `Minimap` tumanni chizganda butun xarita qorong'i bo'ladi. @Hamma - testlarda "dushman hududi qora" deb kutmang: `FOG.START_EXPLORED` ga qarang.
**Keyingi qadam:** #37 → #42 → shu PR merge; Q2 boshlash Issue'si.
**Davom ettirish uchun:** eskicha (faqat o'z hududi ma'lum) — `xarita.js`: `startExplored: false`.
**To'siq / savol:** menyu hozir faqat kuzatuvchi rejimini ochadi, shuning uchun tumanni brauzerda ko'rib bo'lmaydi (MenuScene — Fozil).
**O'rgandim:** Generals'da "qora" qatlam faqat kampaniyada; onlayn o'yinda razvedka relyef uchun emas, dushman uchun kerak.

## 2026-12-16 · oqituvchi/generals-qonun · PR (yangi, #37 ustiga)
**Holat:** ko'rib chiqishda
**Qildim:** "O'yin qonuni" — `docs/qonun/` (8 bob): Generals/Zero Hour tizimlari qanday ishlashi tasdiqlangan manbalardan (EA ochiq kodi, asl INI fayllar, rasmiy qo'llanma va strategiya kitobi) o'rganildi va bizning o'yinga moslandi. Har band: "Generals'da" / "Bizda" / "Farq" / "Boshlang'ich qiymat" / "Holat" (✅ / ⏳ Q1–Q5), ishonch belgisi [T]/[Y]/[Z]. Boblar: 01 iqtisod (quruvchi, ta'minot, energiya, sotish, ta'mir), 02 jang (zarar×zirh jadvali, tajriba, ezish, tuman), 03 texnologiya (bino zinapoyasi, yaxshilash, general unvoni va kuchlari, strategik qurol, g'alaba), 04 interfeys, 05 xarita, 06 AI va taktika, 07 bosqichlar (Q1–Q5: kim, nima, kontraktga nima), 08 manbalar. Pul miqyosi: Generals ÷ 4, soniya va foizlar o'zgarmaydi. CLAUDE.md, skill (11-bo'lim, X32–X34), sessiya hook'i (qonun o'zgarsa xabar), TZ'ga havola.
**Fayllar:** docs/qonun/*.md, docs/TZ.md, CLAUDE.md, .claude/skills/jamoa-ishi/SKILL.md, .claude/hooks/sessiya-boshi.mjs, jurnal/oqituvchi.md, PROGRESS.md
**Boshqalarga ta'siri:** @Hamma - har sessiyada `docs/qonun/README.md` va o'z bobingizni o'qing; yangi mexanika — avval qonundagi band, keyin kontrakt, keyin kod. Qonunda yo'q g'oya — QONUN-TAKLIF Issue. Hozir Q1: amaldagi TZ va kontrakt qiymatlari ishlaydi. @Savron - Q2 boshlanganda kontrakt ro'yxati 07-bosqichlar.md da. @Fozil - AI qoidalari 06-bobda (Q1 qismi hozir ham kerak).
**Keyingi qadam:** PR merge (#37 dan keyin); Q1 qismlari: `startExplored`, kirish kengligi 5; Q2 boshlash Issue'si.
**Davom ettirish uchun:** batafsil tadqiqot `research_notes/Generals qoidalari dizayni va taktikasi/` (repoda emas).
**To'siq / savol:** -
**O'rgandim:** Generals'da adolat simmetriyadan emas, teng resurs va teng masofadan; qiyin AI ham pul yoki jon bonusi olmaydi.

## 2026-12-15 (kechqurun) · oqituvchi/generals-zona · PR (yangi)
**Holat:** ko'rib chiqishda
**Qildim:** Avval Generals'dagi bazani o'rgandim (zona chizig'i yo'q, baza tepalikda va kirish yo'llari bor, baza yonida resurs, markazda egasiz binolar, o'yin faqat shtab bilan boshlanadi). Shu asosda `xarita.js` ga yangi sozlamalar qo'shdim: `startWith: 'shtab'` (base.js dan faqat shtab, pul 300+790=1090), `plateau` (zona atrofida qoya `TERRAIN.CLIFF`, 3 ta kirish yo'li: ikki yon va diagonal), `homeWell` (tepalik ichida o'z quduqi, boshidan egasiniki), `ruins` (markaz atrofida xaroba bloklari `TERRAIN.RUIN`), `zoneBorders: false`. Tuman: o'z hududi boshidan ma'lum, o'z qudug'i atrofi ko'rinadi. `RelyefRenderer` qoya va xarobalarni chizadi. Brauzerda tekshirildi, konsol toza. 143 test (yangilari: tepalik halqasi, kirishlar soni 1/2/3, uy qudug'i, xarobalar, 'shtab'/'baza' rejimi, boshlang'ich ko'rinish), lint, validate, turnir, build, qo'riqchi 25/25.
**Fayllar:** src/xarita/xarita.js, src/sim/core/{MapGen,Simulation,World,Vision,constants,mapConfig}.js, src/view/{RelyefRenderer,GameScene,MapRenderer}.js, tools/xarita.js, tests/xarita/*, tests/core/Simulation.test.js, CONTRACTS.md, docs/TZ.md, .claude/*, .github/CODEOWNERS
**Boshqalarga ta'siri:** @Hamma - o'yin endi faqat shtab bilan boshlanadi: base.js dan faqat shtab joyi va bezaklar olinadi; bazani o'z AI'ingiz BUILD bilan quradi (CONTRACTS §5.4, §9.2). @Salohiddin - `placeBuilding` endi o'yin uchun eng muhim: usiz hech kim bino qura olmaydi; qoya va xarobaga qurish mumkin emas. @Fozil - AI bazani qurishi kerak; `Minimap` qoya/xarobani chizsin. @Savron - `MapRenderer` da zona chizig'i `MAP_CONFIG.zoneBorders` ga bog'landi (1 qator), PR #23 bilan conflict bo'lishi mumkin. @Sardor - Rossiya base.js dan faqat shtab ishlatiladi.
**Keyingi qadam:** PR merge; SO'ROV'lar.
**Davom ettirish uchun:** eskicha (tayyor baza) qaytarish — `xarita.js`: `startWith: 'baza'`; tepaliksiz — `plateau: false`.
**To'siq / savol:** `placeBuilding` hali stub — Salohiddin yozmaguncha o'yinda faqat shtablar turadi.
**O'rgandim:** Generals'da zona chizig'i yo'q: chegara relyefning o'zi (qoya va kirish yo'llari).

## 2026-12-15 (kech) · oqituvchi/xarita-tuman · PR (yangi, #29 ustiga)
**Holat:** ko'rib chiqishda
**Qildim:** Xarita 128×128; zona joyi `zoneOffset` (burchakdan 6 plitka ichkarida); mayda ko'llar (3/chorak), yakka daraxtlar (40/chorak), o'rmon 14 bo'lak, 12 quduq; bulutlar (16, `CloudRenderer`, soyasi bilan, shamol bo'ylab suzadi). Tuman (Generals'dagidek): `Vision.js` — har davlat faqat o'z birlik/binolari ko'rgan joyni ko'radi (qora / qorong'i / ochiq), hamma uchun bir xil; `getView` dushmanni faqat ko'rinsa beradi + `view.fog`; tumandagi dushmanga ATTACK — `badTarget`; `FogRenderer` (yumshoq chetli tekstura). Tezlik: tuman faqat o'zgargan plitkalarni yangilaydi (15000 tikli test sekinlashmadi). Testlar xarita raqamlariga bog'liq emas (`ZONE_OFFSET`, `WELL_COUNT`, `baseOrigin`). Headless Chrome'da tekshirildi: o'yinchi faqat o'z zonasini ko'radi (0 dushman), kuzatuvchida tuman yo'q, bulutlar suzadi, konsol toza. 132 test, lint, validate, turnir, build, qo'riqchi 25/25.
**Fayllar:** src/xarita/xarita.js, src/sim/core/{Vision.js,Grid.js,MapGen.js,Simulation.js,Commands.js,constants.js,mapConfig.js}, src/view/{FogRenderer.js,CloudRenderer.js,GameScene.js}, tools/xarita.js, tests/xarita/*, tests/core/{Grid,MapGen,Simulation}.test.js, CONTRACTS.md, docs/TZ.md, .claude/*, .github/CODEOWNERS
**Boshqalarga ta'siri:** @Hamma - zona endi burchakda emas: joyni faqat `grid.baseOrigin(id)` / `localToMap` dan oling, 0 yoki 96 ni qotirmang. @Sardor - `UnitRenderer` va `Selection` o'yinchi rejimida dushmanni faqat `isVisibleTo(world, ctx.countryId, e)` bo'lsa chizsin/tanlasin. @Savron - `BuildingRenderer` xuddi shunday; `constants/Grid/MapGen/Simulation/Commands` dagi o'zgarishlarni ko'ring (PR #18/#23 bilan conflict bo'lishi mumkin). @Fozil - AI dushmanni topish uchun razvedka qilsin (`view.fog`); `Minimap` tumanni ko'rsatsin va yashirin dushmanni chizmasin.
**Keyingi qadam:** #29, keyin shu PR merge; SO'ROV'lar.
**Davom ettirish uchun:** tumanni o'chirish - `xarita.js`: `fogOfWar: false`.
**To'siq / savol:** Renderer'lar tuzatilmaguncha dushman birliklari tumanning "qorong'i" qismida xira ko'rinishi mumkin (qora qismda ko'rinmaydi).
**O'rgandim:** Har tik butun xaritani aylanish 15000 tikli o'yinda sezilarli sekin - faqat o'zgargan joyni yangilash kerak.

## 2026-12-15 · oqituvchi/zonalar · PR (yangi)
**Holat:** ko'rib chiqishda
**Qildim:** Har kim o'z zonasida mustaqil, xaritani o'qituvchi boshqaradi. (1) Xarita rejasi `src/xarita/xarita.js`: kattalik, zona o'lchami, ko'l, o'rmon, quduqlar; `constants.js` shundan oladi (`MAP_CONFIG`), `mapConfig.js` tekshiradi, `MapGen` imkonsiz rejada tushunarli xato beradi; `npm run xarita [-- urug']` xaritani terminalda chizadi va bazalar zonaga sig'ishini tekshiradi. (2) Har davlatga `zona.js` (ixtiyoriy: `createAI`, `drawBuilding`, `drawUnit`, `drawDecor`) va papkada xohlagan yangi fayl; `createAI(id, difficulty)` (GameScene, turnir), `drawWithZona` — xato bersa standart ishlaydi, o'yin to'xtamaydi. Boshqa davlat papkasidan import — test ushlaydi. (3) Baza: bino soni/devor/bezak erkin, adolat — shtab 1, `START_BUILDINGS_BUDGET` 790, 2 chiqish. ESLint sim qoidalari `src/countries`, `src/xarita` ga ham. CONTRACTS §5.2, §9, §9.2, §9.4, §12; TZ, CLAUDE.md, skill 6-bo'lim, qo'riqchi, CODEOWNERS. 122 test (21 yangi: 64/128 xarita, ko'lsiz, 4 quduq), lint, validate, turnir, build, qo'riqchi 25/25.
**Fayllar:** src/xarita/xarita.js, src/sim/core/mapConfig.js, src/sim/core/constants.js, src/sim/core/MapGen.js, src/countries/*/zona.js, src/countries/index.js, src/countries/createAI.js, src/view/GameScene.js, tools/tournament.js, tools/xarita.js, package.json, eslint.config.js, tests/xarita/, tests/zona/, tests/core/MapGen.test.js, CONTRACTS.md, docs/TZ.md, CLAUDE.md, .claude/skills/jamoa-ishi/SKILL.md, .claude/hooks/jamoa-qorovul.mjs, .github/CODEOWNERS
**Boshqalarga ta'siri:** @Hamma - `src/countries/<id>/zona.js` sizniki: o'z modulingizda kutish bo'lsa, shu yerda ishlang (CONTRACTS §9.4). Kodda 96/24 qotirmang - xarita o'zgaradi. @Savron - `constants.js` xarita qismi endi `xarita.js` dan; `createAI.js` sizniki; `BuildingRenderer` (`drawBuilding`), `MapRenderer` (`drawDecor`, noma'lum bezak turi) va `validateCountry` (yangi `BASE_RULES`) - SO'ROV Issue'lari. PR #18/#23 bilan `CONTRACTS.md`/`constants.js` da kichik conflict bo'lishi mumkin. @Sardor - `UnitRenderer` da `drawWithZona(owner, 'drawUnit', ...)`; `BASE_RULES.MAX_WALLS/BARRACKS_COUNT/TOWER_COUNT` yo'q - Rossiya testlari `START_BUILDINGS_BUDGET` ga o'tsin (Rossiya bazasi 700 ≤ 790). @Fozil - turnir endi `createAI` orqali (zona.js dagi AI yoki sizning AIController).
**Keyingi qadam:** PR merge; Renderer'lar uchun SO'ROV'lar bajarilishi.
**Davom ettirish uchun:** xaritani o'zgartirish - `src/xarita/xarita.js`, keyin `npm run xarita` va `npm test`.
**To'siq / savol:** -
**O'rgandim:** Mustaqillik uchun har modul "bermasa - standart" qoidasi bilan ishlashi kerak: shunda hech kim boshqasini kutmaydi.
## 2026-12-14 · oqituvchi/tz-rossiya-piyoda · PR (yangi)
**Holat:** tugadi (review kutyapti)
**Qildim:** PR #3 (Fozil, CI va deploy) va PR #12 (qo'riqchi testlari, SKILL-TAKLIF #10 yopildi) merge qilindi. PR #6 (Savron, kontrakt v1.2) yangi main bilan alohida papkada tekshirildi: lint toza, 101/101 test, build OK, `src/sim/` da taqiqlangan API yo'q. Shundan keyin tasdiqlandi (Approve). Issue #16 ga javob berildi: `buildTime` modifier bo'lmaydi, Sardorning "piyoda narxi −20%" yechimi qabul qilindi. `docs/tz/sardor.md` matni shunga moslandi.
**Fayllar:** docs/tz/sardor.md, PROGRESS.md, jurnal/oqituvchi.md
**Boshqalarga ta'siri:** @Savron - PR #6 da `PROGRESS.md` conflict'i bor (PR #3 tufayli): `git merge origin/main`, ikkala qatorni qoldiring, push qiling; yangi CI shu PR'da birinchi marta ishlaydi. @Sardor - Rossiya rejangiz (8 ball) tasdiqlandi, SO'ROV kerak emas. @Hamma - endi har PR'da `Tekshiruv` (CI) ishlaydi.
`main` himoyasida `Tekshiruv` (CI) majburiy status check qilindi (`strict: false` - branch main bilan har doim teng bo'lishi shart emas; 1 tasdiq, force push va o'chirish taqiqi saqlandi).
**Keyingi qadam:** PR #6 merge bo'lgach 1-bosqich boshlanadi. CI'dan oldin ochilgan PR'lar (#6, #11) bir marta `git merge origin/main` + push qilishi kerak, aks holda `Tekshiruv` ishlamaydi va merge bloklanadi.
**Davom ettirish uchun:** PR #6 conflict'i Savronda; PR #11 Salohiddinning review'ini kutyapti.
**To'siq / savol:** Telegram bot tokenini @BotFather'da `/revoke` qilib yangilash hali qilinmagan.


## 2026-12-10 (kech) · oqituvchi/skill-taklif-10 · PR (yangi)
**Holat:** ko'rib chiqishda
**Qildim:** SKILL-TAKLIF #10 (Savron) hal qilindi: qo'riqchi testlari endi kompyuterdagi haqiqiy gh login'ni aniqlab ({self}), begona akkaunt holatlarini boshqa a'zo nomidan ({other}) tekshiradi. 25 ta test. Skill 9.3 ga qoida. PR #8, #9 merge; repo: faqat merge commit, branch'lar avtomatik o'chadi; eski branch'lar o'chirildi.
**Fayllar:** .claude/hooks/jamoa-qorovul.test.mjs, .claude/skills/jamoa-ishi/SKILL.md, jurnal/oqituvchi.md
**Boshqalarga ta'siri:** @Hamma - `node .claude/hooks/jamoa-qorovul.test.mjs` endi har kimning kompyuterida o'tishi kerak; o'tmasa sozlamangizda (gh login yoki noreply email) muammo bor. @Savron - taklifingiz uchun rahmat, aynan shunday ishlashi kerak edi.
**Keyingi qadam:** PR #3 -> #6 -> #11 merge; "Tekshiruv" status check.
**Davom ettirish uchun:** -
**To'siq / savol:** PR #6 da Sardorning 8 ta izohi javob kutyapti.
**O'rgandim:** Testni yozgan odamning kompyuterida o'tishi yetarli emas - jamoaning hamma kompyuterida o'tishi kerak.

## 2026-12-10 (kech) · oqituvchi/jamoa-skill-v2 · PR #5
**Holat:** ko'rib chiqishda
**Qildim:** PR #6 (Savron) lokal tekshirildi: lint toza, 89 test o'tdi, build va validate ishlaydi, `src/sim` toza. PR #7 (Sardor) ko'rildi. `.gitattributes` ikkala PR'da bor edi: PR #5 dan olib tashlandi, egasi endi Savron.
**Fayllar:** .claude/hooks/jamoa-qorovul.mjs, .claude/skills/jamoa-ishi/SKILL.md, jurnal/oqituvchi.md
**Boshqalarga ta'siri:** @Savron - `.gitattributes` sizniki. @Hamma - PR'lar 4 tasi `PROGRESS.md` ni o'zgartiradi: merge tartibi #3 -> #6 -> #7 -> #5, har biridan keyin keyingisi `git merge origin/main` qiladi.
**Keyingi qadam:** PR #3, #6 ni merge; status check "Tekshiruv".
**Davom ettirish uchun:** -
**To'siq / savol:** Issue #2 (Sardorning 13 savoli) javobsiz; kontraktda `attackMove` yo'q.
**O'rgandim:** Bir faylni ikki kishi bir vaqtda qo'shsa (`.gitattributes`), egalar jadvalida ham ziddiyat chiqadi. Egasini oldindan bitta qilish kerak.

## 2026-12-10 · oqituvchi/jamoa-skill-v2 · PR #5
**Holat:** ko'rib chiqishda
**Qildim:** Jamoa ishi skilli v2 tayyorlandi. Unda: akkaunt nazorati, qo'riqchi hook, sessiya boshidagi avtomatik `git fetch`, skill o'zini rivojlantirish tartibi (`skill-taklif` Issue'lari) va jamoa jurnali (`jurnal/`).
**Fayllar:** .claude/skills/jamoa-ishi/SKILL.md, .claude/hooks/*, .claude/settings.json, .gitattributes, docs/BOSHLASH.md, jurnal/*, CLAUDE.md
**Boshqalarga ta'siri:** Hamma - merge'dan keyin `docs/BOSHLASH.md` bo'yicha Claude'ni sozlang. Bundan keyin har ish qadamida o'z jurnalingizga yozuv qo'shiladi.
**Keyingi qadam:** PR #3 (Fozil, CI) merge; status check qoidasi "Tekshiruv".
**Davom ettirish uchun:** -
**To'siq / savol:** Savron hali boshlamagan, 0-bosqich unga bog'liq.
**O'rgandim:** Hook ko'rsatmadan kuchliroq: u buyruqni haqiqatan to'xtatadi. Lekin uni ham sinash kerak - birinchi versiya PR matnidagi so'zni buyruq deb o'ylagan edi.

## 2026-12-10 · oqituvchi/telegram-bot, oqituvchi/bot-merge-poll · PR #13 (merge), yangi PR
**Holat:** #13 merge bo'ldi; tuzatish ko'rib chiqishda
**Qildim:** Telegram jamoa boti (`.github/jamoa-bot/bot.mjs`, `.github/workflows/jamoa-bot.yml`). U har 10 daqiqada repo'ni tekshiradi, 09:00 va 17:00 da to'liq hisobot yuboradi va har a'zoga ismi bilan (o'qituvchi - Mashrab) yozadi. Har ishda: oddiy tildagi izoh ("📖 Nega"), Claude'ga tayyor prompt, oxirgi harakatning aniq sanasi va havolasi. Guruh buyruqlari: `/holat`, `/<ism>`, `/lugat`, `/yordam`. Token faqat GitHub Secrets'da. Bot fayllari faqat o'qituvchiniki (qo'riqchi). Tuzatish: merge hodisasi (`pull_request_target`) GitHub'da startup_failure berdi, shuning uchun trigger olib tashlandi va merge'ni har 10 daqiqadagi tekshiruv aniqlaydigan qilindi.
**Fayllar:** .github/jamoa-bot/bot.mjs, .github/workflows/jamoa-bot.yml, .claude/hooks/jamoa-qorovul.mjs, .claude/skills/jamoa-ishi/SKILL.md, CLAUDE.md
**Boshqalarga ta'siri:** Hamma - guruhdagi botdan o'z ismingiz ostidagi matnni nusxalab, Claude Code'ga yuboring. Fozil - `.github/workflows/jamoa-bot.yml` sizning papkangizda bo'lsa ham o'qituvchiniki.
**Keyingi qadam:** tuzatish PR'ini merge qilish, birinchi jadval ishga tushishini Actions'da kuzatish.
**Davom ettirish uchun:** sinov: `GITHUB_TOKEN=$(gh auth token) DRY_RUN=1 BOT_MODE=poll BOT_STATE_FILE=<fayl> node .github/jamoa-bot/bot.mjs`.
**To'siq / savol:** Token chatda ochiq yozilgan - keyinroq @BotFather'da `/revoke` qilib, yangisini Secrets'ga qo'yish tavsiya etiladi.
**O'rgandim:** GitHub jadvali va qo'lda ishga tushirish ishonchli; PR hodisasi esa sababsiz startup_failure berishi mumkin. Holatni o'zimiz tekshirish (poll) soddaroq va xavfsizroq.
