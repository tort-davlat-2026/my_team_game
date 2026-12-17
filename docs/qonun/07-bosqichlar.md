# 07 — Bosqichlar: qaysi qoida qachon va kim tomonidan qo'shiladi

Hamma o'qiydi. Qonun — maqsad; bu bob — unga **qaysi tartibda** boramiz. Hammasi birdan yozilmaydi: har bosqich
o'yinni ishlaydigan holatda qoldiradi.

## Asosiy tartib (har bosqich uchun bir xil)

1. **O'qituvchi** bosqichni boshlaydi: "Q<n> boshlandi" Issue (ro'yxat shu bobdan).
2. **Savron** kontraktni yangilaydi (draft PR): quyidagi "Kontraktga" ustunidagi nomlar, maydonlar, buyruqlar,
   hodisalar, `constants.js` raqamlari. Hamma izoh yozadi, o'qituvchi tasdiqlaydi.
3. Kontrakt `main`ga tushgach — har kim o'z qismini yozadi (stub bilan boshqalarni kutmaydi).
4. Bosqich tugadi = jadvaldagi hamma qator ✅, testlar, turnir me'yorlari (TZ) bajarilgan.

**Muhim:** bosqich kontraktga kirmaguncha **amaldagi kontrakt va TZ qiymatlari** ishlaydi (masalan, Q2 gacha shtab
+4/s beradi va qurilish radiusi 10). Keyingi bosqich narsasini oldindan yozish — X34 (skill 7-bo'lim).
Qonun bandida "⏳ Q<n>" — shu bosqich.

---

## Q1 — Asos (hozir: 1–2-hafta, joriy TZ ishlari)

Generals'ga mos qilib, hozirgi vazifalar tugatiladi. **Yangi kontrakt deyarli kerak emas.**

| Nima | Qonun | Kim | Kontraktga |
| --- | --- | --- | --- |
| Faqat shtab bilan boshlanish, tepalik, 3 kirish, uy qudug'i, tuman | 01-1, 05-2/4, 02-12 | o'qituvchi | ✅ bor |
| ✅ Xarita boshidan tumanda (`startExplored`) | 05-9, 02-12(5) | o'qituvchi | ✅ §5.2, §5.3 |
| ✅ Kirish kengligi 5 plitka | 05-4 | o'qituvchi | — |
| `placeBuilding`, `queueUnit`, `updateProduction`: oldindan to'lov, 100% qaytarish, rally | 01-4, 01-14 | iqtisod egasi (Savron, #28) | ✅ bor |
| Quduq egallash (8 s) | 01-10 | iqtisod egasi | ✅ bor |
| AI: base.js tartibida qurish, 2 s sikl, 30 s qayta qurish, xavfsiz joy | 06-1, 06-2 | Fozil / davlat `createAI` | ✅ §8.4, `AI.*` |
| AI: quduq tanlash formulasi, dushman tanlash, nishon usuli, mudofaa yoyi, pul to'plamaslik | 06-3, 5, 6, 8, 10 | Fozil / davlat `createAI` | ✅ §8.4, `AI.*` |
| AI: qobiliyatni "eng qimmat nuqta"ga | 06-7 | Fozil / davlat `createAI` | — |

## Q2 — Generals iqtisodi (quruvchi, ta'minot, energiya)

O'yinning eng katta o'zgarishi. Shundan keyin o'yin "Generals'dagidek" o'ynaladi.

| Nima | Qonun | Kim | Kontraktga (Savron) |
| --- | --- | --- | --- |
| Quruvchi birlik, boshida 1 ta, shtabda chiqadi | 01-1, 01-2 | Sardor (birlik), iqtisod egasi (navbat) | `UNIT_STATS.builder`, `UNIT_TYPES` |
| Bino quruvchi bilan, 1 jondan o'sadi, davom ettirish | 01-5 | iqtisod egasi | `building.builderId`, BUILD da `builderId`, `BUILDER_REACH` |
| Qurilish radiusi yo'q: ochilgan, bo'sh, yetib boriladigan joy | 01-3 | iqtisod egasi | `REJECT.notExplored`, `noPath`; `BUILD_RADIUS` olib tashlanadi |
| Qurilayotgan binoni bekor qilish 100%, SELL 50% / 6 s | 01-6, 01-15 | iqtisod egasi | `SELL {buildingId}`, `buildingSold`, `SELL_*` |
| REPAIR: quruvchi 2%/s | 01-16 | iqtisod egasi | `REPAIR {unitIds, buildingId}` |
| Ta'minot omborlari xaritada | 05-3, 01-7 | o'qituvchi (xarita), Savron (MapGen/World) | `world.supplies`, `view.supplies` |
| Yig'uvchi va ta'minot markazi, bepul yig'uvchi | 01-8, 01-9 | iqtisod egasi (sikl), Sardor (harakat) | `UNIT_STATS.collector`, `BUILDING_STATS.supplyCenter`, `BOX_*`, `COLLECTOR_*` |
| Shtab daromadi 0; quduq: bir martalik + 12 s | 01-10, 01-11 | iqtisod egasi | `HQ_INCOME_PER_SEC = 0`, `WELL_*` |
| Energiya: stansiya, iste'mol, kamomad oqibatlari | 01-13 | iqtisod egasi; Sardor (minora o'chishi) | `country.power`, `BUILDING_STATS[*].power`, `POWER.*`, `powerChanged` |
| Bino talablari (zinapoya) | 03-1 | iqtisod egasi | `BUILDING_STATS[*].requires`, `REJECT.notUnlocked` |
| Navbat 9, CANCEL istalgan o'rindan | 01-14 | iqtisod egasi | `PRODUCTION_QUEUE_MAX = 9`, `CANCEL.index` |
| G'alaba: hisobga olinadigan binolar; shtab 1 ta va qayta quriladi | 03-10, 03-9 | Savron | `checkVictory`, `BUILDING_STATS[*].limit`, `REJECT.limitReached` |
| Statistika (7 raqam) | 03-11, 04-10 | Savron (hisob), Fozil (ResultScene) | `country.stats` |
| Tuman: 5 s kechikish, bino arvohi, qurilayotgan bino, yengilganga ochiq | 02-12 | Savron (Vision), BuildingRenderer egasi, Fozil (Minimap) | `FOG.LINGER_SECONDS`, `world.ghosts` |
| Radar: shtab + energiya | 02-13 | Fozil (Minimap) | `view.hasRadar` |
| AI yo'llari (markaz/qanot/orqa eshik) | 05-8 | o'qituvchi, Savron | `world.approaches`, `view.approaches` |
| Interfeys: kontekstli panel, arvoh joylash, "soat", jon chizig'i, xabar lentasi, pinglar, tugmalar | 04-1…9 | BuildMenu egasi, Fozil, Sardor | §10 tugmalar jadvali |
| AI: quruvchi, yig'uvchi, kengayish, to'lqinlar, yo'llar | 06-2…4, 06-9 | Fozil / davlat `createAI` | — |

## Q3 — Jang chuqurligi (zirh, tajriba, ezish)

| Nima | Qonun | Kim | Kontraktga (Savron) |
| --- | --- | --- | --- |
| Zarar turi × zirh jadvali (DAMAGE_MULTIPLIERS o'rniga) | 02-2 | Sardor | `ARMOR_TABLE`, `damageType`, `armorType`, `config.special.damageType` |
| Raketachi piyoda | 02-1, 03-2 | Sardor | `UNIT_STATS.rocket`; balans: `BALANCE.MODIFIABLE_UNITS` ga qo'shiladimi — Salohiddin |
| Ezish | 02-7 | Sardor | `crusher`, `crushable` |
| Tajriba (4 daraja, bonuslar, o'zi tuzalish) | 02-5 | Sardor | `unit.veterancy`, `unit.xp`, `VETERANCY.*`, `unitPromoted` |
| Holat chegaralari, og'ir shikast tezligi | 02-6 | Sardor (sim + rasm), BuildingRenderer egasi | `HEALTH_STATES` |
| Quvish chegarasi, GUARD, yo'l nuqtalari, majburiy otish | 02-4, 04-3 | Sardor | `GUARD`, `order.waypoints`, `CHASE_*` |
| Egallash yaxshilashi va CAPTURE (quduq) | 02-9, 01-10 | iqtisod egasi, Sardor | `CAPTURE`, `RESEARCH` (faqat shu bitta) |
| Zavod/kazarma yonida ta'mir | 01-16 | iqtisod egasi | `REPAIR_REACH` |
| Tumanni ochish radiusi | 02-12(3) | Savron | `FOG.CLEAR_FACTOR` |
| Daraja belgilari, kursorlar | 04-7 | Sardor | — |

## Q4 — Texnologiya va general

| Nima | Qonun | Kim | Kontraktga (Savron) |
| --- | --- | --- | --- |
| Texnologiya markazi, daromad binosi | 03-1, 01-12 | iqtisod egasi | `BUILDING_STATS.techCenter`, `incomeBuilding` |
| Yaxshilashlar (RESEARCH) | 03-3 | iqtisod egasi | `RESEARCH`, `UPGRADES`, `country.upgrades`, `upgradeCompleted` |
| General unvoni | 03-4 | Savron | `country.rankXp/rank/powerPoints`, `RANK.*`, `countryPromoted` |
| General kuchlari menyusi (davlat kuchi = `config.ability`) | 03-5, 03-6 | iqtisod egasi (Abilities) | `BUY_POWER`, `USE_POWER`, `GENERAL_POWERS`, `ABILITY` → `USE_POWER` |
| Strategik qurol, ochiq taymer, ogohlantirishlar | 03-7, 03-8, 04-11 | iqtisod egasi, Fozil (HUD) | `config.superweapon`, `world.superweapons`, `superweapon*` hodisalari |
| Artilleriya texnologiya markazini, maxsus birlik kuchni talab qiladi | 03-2 | iqtisod egasi | `UNIT_STATS[*].requires` |
| AI: kuch tartibi, strategik qurol | 06-7 | Fozil / davlat `createAI` | `aiPersonality.powerOrder` |

## Q5 — Ixtiyoriy (vaqt qolsa, o'qituvchi qarori bilan)

Havo kuchlari va aerodrom (02-15), garnizon binolari (02-8, 05-5), ko'rinmaslikni buzish va aniqlovchilar (02-10),
minalar (02-11), neytral shifoxona va ta'mirxona (05-6), nur strategik qurolini yurgizish (03-7).

---

## TZ bilan munosabat

`docs/TZ.md` dagi o'yin qoidalari — **Q1 holati**. Har bosqich kontraktga kirganda TZ'dagi tegishli qator eskiradi,
qonun va kontrakt to'g'ri hisoblanadi. Doim o'zgarmaydigan farqlar (Generals'dan ataylab): 4 davlat bir xil qoida bilan,
`UNIT_CAP` 60, 25 daqiqa va ochko, 2D (burish yo'q), tugmalar (04-3), tashqi rasm/ovoz yo'q.

## Ish jadvaliga ta'siri

TZ jadvali (1–4-hafta) Q1 ni qoplaydi. Q2–Q4 — o'qituvchi har birini alohida Issue bilan boshlaydi; vaqt
o'quvchilarning sur'atiga qarab belgilanadi. 4-haftadagi balans va turnir har bosqich oxirida takrorlanadi.
