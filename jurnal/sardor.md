# Jurnal: Sardor (@saxobesanov2-hash) - Rossiya, birliklar

Eng yangi yozuv tepada. Shakl: [README](README.md).

## 2026-12-13 · sardor/progress-jurnal · PR #11
**Holat:** tugadi (0-bosqich: Rossiya qog'ozdagi rejasi; kod yo'q)
**Qildim:** main birlashtirildi (5.6). PR #6 kontrakti (v1.1) qayta o'qildi: Issue #2 dagi 13 savolga javob bor, lekin 10-dekabrdagi 8 ta review izohim javobsiz - PR #6 ga eslatma yozildi (1-band: A tugmasi kamera bilan to'qnashadi, 4-band: `findPath` qiymati). Rossiya (3-hafta) rejasi tuzildi, quyida.
**Rossiya rejasi (3-hafta uchun, `src/countries/russia/`):**
- *Modifierlar (8 ball):* piyoda `cost` −20 (+4), `hp` +10 (+2), `speed` +5 (+1); artilleriya `range` +15 (+3); tank `hp` −10 (−2). Jami 8.
- *Maxsus birlik "Raketa qurilmasi":* `vehicle`, `factory`; hp 220, damage 50, range 11, minRange 3, speed 0.8, buildTime 18, projectiles 3, splash 1, vsInfantry 1.2, vsVehicle 0.8, vsBuilding 1. CONTRACTS §8.3 dagi tavsiya formulasi bo'yicha kuch = 1.02 (tank 1.00, chegara 1.6).
- *Qobiliyat:* `{ type: 'freeze', radius: 4, slow: 50, duration: 8 }` (TZ bo'yicha).
- *AI:* aggression 0.7, expandPriority 0.6, preferredUnits `['infantry','artillery','special']`, attackWhenArmyValue 1000.
- *base.js:* hq (3,3), barracks (10,10), tower (16,11), tower (11,16). Devor 31 ta: x=18 da y 0..7 va 11..18; y=18 da x 0..7 va 11..17. Darvozalar: sharq x=18, y 8..10; janub y=18, x 8..10 (3 plitka keng). Zavod uchun bo'sh joy (10,3) 4×3. Bezak: emblemPole (1,1), sandbags (15,8), crates (7,8). Kod bilan tekshirildi: 0..23 ichida, ustma-ust yo'q.
**Fayllar:** jurnal/sardor.md, PROGRESS.md
**Boshqalarga ta'siri:** @Salohiddin - §8.3 kuch formulasi `splash` va `projectiles` ni hisobga olmaydi: 3 snaryadli, splash'li birlik qog'ozda tankdek ko'rinadi, aslida kuchliroq (balans teshigi). @O'qituvchi - TZ "piyoda tezroq tayyorlanadi" deydi, lekin `buildTime` modifier ro'yxatida (`BALANCE.MODIFIABLE_STATS`) yo'q; hozircha arzonlik bilan almashtirildi.
**Keyingi qadam:** PR #6 merge bo'lgach - TZ 1-qadam: `getUnitStats` va `createUnit` (`sardor/unit-types`).
**Davom ettirish uchun:** `git pull origin main`, CONTRACTS.md ni qayta o'qish (8 izohga javob bo'yicha o'zgargan bo'lishi mumkin), `src/sim/units/unitTypes.js` dan boshlash. Rossiya rejasi shu yozuvda - 3-haftada `_template` dan nusxa olib shu qiymatlarni yozish.
- *TZ bilan farqlar (3-haftada tuzatish):* (1) TZ "ikki qator devor (qal'a)" talab qiladi - chizmada bitta qator (31 ta); devor ≤ 40 bo'lgani uchun ikkinchi qatorni faqat darvozalar atrofiga qo'yish yoki bazani kichraytirish kerak. (2) TZ bezagi "qor bosgan archalar va qalqon belgili ustun" - chizmada sandbags/crates; `tree` bilan almashtirish (emblemPole qoladi).
**To'siq / savol:** PR #6 dagi 8 izoh javobsiz (eslatma 2026-12-13). Ikki topilma Issue qilindi: #15 (Salohiddin - kuch formulasi splash/projectiles), #16 (o'qituvchi - buildTime modifier emas).
**O'rgandim:** Kontraktni o'zimiz tuzatmay, egasiga eslatma yozish kerak.

## 2026-12-10 · sardor/progress-jurnal · PR (yangi)
**Holat:** tugadi
**Qildim:** 0-bosqich tayyorgarligi. `docs/tz/sardor.md` va `docs/TZ.md` o'qildi; Savronga 13 ta savol (Issue #2) - javoblar CONTRACTS.md v1.1 ga kirdi. PR #6 kontraktini (4.2, 4.4, 8.1, 10) stub'lar bilan solishtirib, review izohi yozildi: 8 ta band. Claude skill 2-bo'lim bo'yicha sozlandi (noreply email, `jamoa.ism`), Node 20 (fnm). Kod yozilmadi - kontrakt hali merge bo'lmagan.
**Fayllar:** PROGRESS.md, jurnal/sardor.md
**Boshqalarga ta'siri:** @Savron - PR #6 dagi izohim: `CameraControl` A/S tugmalari Selection bilan to'qnashadi (taklif: F = attack-move, X = stop, Shift+1..9 = guruh); `findPath` yo'l yo'q bo'lsa `null`; o'qqa `sourceType`. @Salohiddin - bino birlik ustiga qurilsa uni `updateMovement` chiqarishini taklif qildim; spawn joyi va rally kim yozishi PR #6 da so'raldi; `mobilize` ham 60 chegarasini tekshirishi kerak. @Fozil - binogacha masofa va ko'rinmas birliklar `getView` da qoidasi so'raldi.
**Keyingi qadam:** PR #6 merge bo'lgach - TZ 1-qadam: `getUnitStats` va `createUnit` (`sardor/unit-types`).
**Davom ettirish uchun:** `git pull origin main`, CONTRACTS.md ni qayta o'qish (izohlarga javob bo'yicha o'zgargan bo'lishi mumkin), keyin `src/sim/units/unitTypes.js` dan boshlash.
**To'siq / savol:** PR #6 review izohi (8 band) javobsiz.
**O'rgandim:** main'ga to'g'ridan-to'g'ri yozilmaydi: branch -> commit -> push -> PR.

