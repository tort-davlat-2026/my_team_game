# Jurnal: Savron (@Savronbek12) - AQSh, yadro asosi

Eng yangi yozuv tepada. Shakl: [README](README.md).

## 2026-12-15 · savron/xarita-chiroyli · PR (yangi)
**Holat:** tugadi (review kutyapti)
**Qildim:** Xarita ko'rinishi yangilandi (o'yin qoidalari o'zgarmadi): har bazada davlat nomi (Issue #24) va kattalashgan emblem ustuni, 3 ta hilpiraydigan davlat bayrog'i (o'yinning o'z bayrog'i: davlat ranglari + emblem, haqiqiy bayroq emas — CLAUDE.md 9-qoida); o't — silliq shovqin dog'lari (plitka 4×4 katakka bo'linadi), o't tolalari va mayda gullar; ko'l — yumaloq qatlamlar (qum → ko'pik → sayoz → chuqur, qirg'oqdan BFS chuqurligi); daraxtlar — soya, toj, yorug'lik; baza — yengil rangli maydon va burchak "qavslari"; quduq — neftli tuproq dog'i va yonib-o'chishi; suvda yaltirash animatsiyasi; xarita ramkasi. "Tasodif" — plitka koordinatasidan xesh, bir xil urug'da bir xil ko'rinish. Raqamlar va ranglar `constants.js` da (`COLORS`, yangi `MAP_STYLE`). Headless brauzerda skrinshot bilan tekshirildi, konsol toza.
**Fayllar:** src/view/MapRenderer.js, src/sim/core/constants.js, PROGRESS.md, jurnal/savron.md
**Boshqalarga ta'siri:** @Fozil — Minimap uchun `COLORS.GRASS_DARK/GRASS_LIGHT/WATER_DEEP` ishlatsangiz, xarita bilan bir xil ko'rinadi. @Salohiddin — binolar hozir stub to'rtburchak; `BuildingRenderer` da devor/bino chizganda yangi xarita ranglariga mos keladi.
**Keyingi qadam:** PR #18 merge; sheriklarning PR'lari.
**Davom ettirish uchun:** —
**To'siq / savol:** —
**O'rgandim:** (Savron o'zi yozadi)

## 2026-12-13 · savron/skeleton · PR #6
**Holat:** tugadi (review kutyapti)
**Qildim:** CONTRACTS.md v1.2 — Sardorning 8 bandi: tugmalar jadvali (F + chap = ATTACK_MOVE, X = STOP, 1..9 / Shift+1..9 guruhlar, A va S kamerada), `findPath` (yo'l yo'q → null, from === to → []), o'qda `sourceType`, yagona zirh formulasi (`ARMOR_MAX` 0.9), `distanceTo` (binogacha eng yaqin chetigacha), `isHidden` va ko'rinmas birlik qoidalari (ATTACK → badTarget, getView ko'rsatmaydi), `grid.nearestPassable`, paydo bo'lish joyi va rally, UNIT_CAP chaqiruvchilari. Turnir fayli `.gitignore` dan chiqarildi (o'qituvchining savoli, variant a). CODEOWNERS: o'qituvchi fayllari, jurnallar. ESLint `.github/jamoa-bot/` ni tekshirmaydi. 101 test. PR #6 dagi barcha izohlarga javob yozildi. Review: PR #12 (qo'riqchi testlari, mening kompyuterimda 25/25) va PR #3 (CI/deploy, 5 eslatma bilan) — ikkalasi Approve.
**Fayllar:** CONTRACTS.md, src/sim/core/geometry.js (yangi), Grid.js, Commands.js, Simulation.js, constants.js, src/sim/units/Pathfinding.js (stub: null), tests/core/Contract12.test.js, tests/contract.test.js, .gitignore, .github/CODEOWNERS, eslint.config.js
**Boshqalarga ta'siri:** @Sardor — 8 bandning hammasi kontraktda; `findPath` stub endi `null` qaytaradi. @Salohiddin — `updateProduction` paydo bo'lish/rally qoidasi, `mobilize` 60 chegarasini tekshiradi, kuch formulasi `projectiles/splash` ni hisobga olsin. @Fozil — AI masofani `distanceTo` bilan hisoblasin; `public/tournament-results.json` repoga commit qilinadi (sizning faylingiz).
**Keyingi qadam:** PR #3 merge → main'ni olish → PR #6 merge.
**Davom ettirish uchun:** branch `savron/skeleton`; kontrakt tugagan, faqat review kerak.
**To'siq / savol:** PR #6 — Fozil va o'qituvchi tasdig'i.
**O'rgandim:** (Savron o'zi yozadi)

## 2026-12-10 · savron/skeleton · PR #6
**Holat:** tugadi (review kutyapti)
**Qildim:** 0-bosqich va Yadro asosi (TZ 1–5-qadamlar): loyiha skeleti; `CONTRACTS.md` v1.1; barcha stub'lar; Rng, Grid, MapGen (simmetrik, 8 quduq, BFS), World, Commands (+`ATTACK_MOVE`), Simulation (tik tartibi, baza aks ettirish, ochko, chiqish, g'olib, 15000 tik); GameScene (x1–x10, pauza, interpolyatsiya, `?seed=`, `?test=stress`), MapRenderer, CameraControl; AQSh config/base/special. 94 test. Jamoa skilli v2 main'dan birlashtirildi; ESLint `.claude/` ni tekshirmaydigan qilindi (hook fayllari lintni qizartirardi).
**Fayllar:** `CONTRACTS.md`, `src/sim/core/*`, `src/view/GameScene.js`, `MapRenderer.js`, `CameraControl.js`, `src/main.js`, `src/countries/*`, stub'lar (`src/sim/units|economy|balance|ai/*`, view stub'lari, `tools/*`), `tests/core/*`, `tests/contract.test.js`, loyiha fayllari
**Boshqalarga ta'siri:** @Sardor — Issue #2 ga javob, kontrakt v1.1 (`ATTACK_MOVE`, `world.units`, `effects`, `UNIT_TUNING`, `?test=stress`). @Salohiddin — `world.economy`, `createBuilding` Yadro bazani yuklashda ishlatiladi, rad sabablari `REJECT` dan. @Fozil — AI `onTick(view)` shakli CONTRACTS §8.5, HUD `scene.setSpeed/togglePause`; PR #3 ga review tayyor (action versiyalari v7/v5). Hamma: BUILD'da bino turi `buildingType`.
**Keyingi qadam:** PR #6 merge'dan keyin — sheriklar PR'larini birlashtirish; 3-hafta: AQSh turniri (15–35%).
**Davom ettirish uchun:** `savron/skeleton` tayyor, faqat review kerak (Fozil + o'qituvchi). PROGRESS.md da #3 va #7 bilan conflict bo'ladi — ikkala qatorni qoldirish. AQSh balansini sozlash faqat `src/countries/usa/config.js` modifierlari orqali, validator va AI tayyor bo'lgach.
**To'siq / savol:** PR #6 review kutyapti. Qo'riqchi testlari o'quvchi kompyuterida 3 ta yiqiladi (o'qituvchi uchun SKILL-TAKLIF #10). Node 20 muddati tugagan (2026-aprel) — `.nvmrc` ni o'zgartirish o'qituvchining qarori.
**O'rgandim:** (Savron o'zi yozadi)

