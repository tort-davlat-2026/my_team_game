# PROGRESS.md — kundalik holat

Har qadamdan keyin 1–2 qator qo'shiladi (eng yangisi tepada).

| Sana | Kim | Nima qilindi | To'siq / savol |
| --- | --- | --- | --- |
| 2026-12-15 | Sardor | 2-vazifa Rossiya: config (8 ball, Raketa qurilmasi, freeze), base "Qal'a" (2 darvoza), special rasmi, 12 test; PR #11 merge, PR #18 tasdiqlandi | Turnir: iqtisod va AI kerak |
| 2026-12-15 | Sardor | 6-qadam: `Selection` (tanlash, ramka, MOVE/ATTACK, F+chap, X, guruhlar, Q) — 1-vazifa tayyor; Issue #24, #25 (davlat nomi/emblemi) | PR uchun #18 merge kerak |
| 2026-12-15 | Sardor | 5-qadam: `UnitRenderer` (birlik shakllari, aylanadigan minora, o'qlar, jon chizig'i, chaqnash, kulrang o'lim tutuni); `?test=stress` da 240 birlik 55-59 FPS | PR uchun #18 merge kerak |
| 2026-12-14 | Sardor | 4-qadam: `updateCombat` (nishon tanlash, quvish, ko'paytuvchilar, zirh, minora) va `updateProjectiles` (splash, kuzatuvchi o'q, 3 snaryadli raketa); 65 test; 240 birlik jangi 2.4 ms/tik | PR uchun #18 merge va #21 javobi kerak |
| 2026-12-14 | Sardor | 3-qadam: `updateMovement` (yo'l bo'ylab yurish, freeze, itarilish, tiqilish, guruh joylashuvi); 60 birlik tor darvozadan 25.5 s da o'tadi; 46 test, 240 birlikda tik ≈ 1 ms | Savronning `Contract11.test.js:20` testi stub'ga tayangan; `tuning.js` raqamlari `UNIT_TUNING` ga ko'chirilishi kerak |
| 2026-12-14 | Sardor | 1-2-qadam (lokal, `sardor/unit-types`): `getUnitStats` (modifierlar, maxsus birlik, kesh), `createUnit`, A* `findPath` (8 yo'nalish, burchak kesilmaydi), yo'l navbati 20/tik, `formationSlots`; 32 test | Issue #19: Savronning testida tank narxi qotirilgan (PR shundan keyin) |
| 2026-12-13 | Savron | `CONTRACTS.md` v1.2: Sardorning PR #6 dagi 8 bandi (tugmalar, `findPath` → null, `sourceType`, zirh formulasi, `distanceTo`, ko'rinmas birliklar, paydo bo'lish/rally); turnir fayli repoda (a); CODEOWNERS yangilandi. 101 test | PR #3 → #6 merge tartibi; Fozil va o'qituvchi review'i kerak |
| 2026-12-10 | Savron | `CONTRACTS.md` v1.1: Sardorning Issue #2 savollariga javob — `ATTACK_MOVE`, `world.units`/`world.economy`, `effects` ma'nosi, `UNIT_TUNING`, `?test=stress` (240 birlik + FPS). 94 test o'tadi. Fozilning PR #3 ko'rib chiqildi | PR #6 ni Fozil ko'rib chiqishi kerak |
| 2026-12-10 | Savron | 5-qadam: GameScene (accumulator, x1/x2/x5/x10, Space pauza, interpolyatsiya), MapRenderer (relyef, quduqlar, baza chegaralari, bezaklar), CameraControl (WASD, chetlar, zoom 0.5–2, `jumpTo`), `?seed=` va urug' ekranda. Brauzerda tekshirildi: konsol toza, x10 da 2 s ≈ 200 tik | — |
| 2026-12-10 | Savron | 3–4-qadam: Rng (mulberry32), Grid, MapGen (simmetrik, 8 quduq, BFS yo'l tekshiruvi), World, Commands, Simulation (tik tartibi, baza aks ettirish, ochko, chiqish, g'olib, 15000 tik). 89 test o'tadi | Iqtisod/birliklar stub — haqiqiy o'yin Sardor va Salohiddin qismlaridan keyin |
| 2026-12-10 | Savron | 2-qadam: `CONTRACTS.md` v1.0 va barcha stub'lar (units, economy, balance, ai, view, tools), `_template` va 4 davlat papkasi; AQSh (`usa`) config/base/special yozildi; `tests/contract.test.js` | Hamma kontraktni o'qisin. BUILD buyrug'ida bino turi `buildingType` (TZ'dagi `type` emas) |
| 2026-12-10 | Savron | 1-qadam: loyiha skeleti — `package.json` (dev/build/preview/test/lint/tournament/validate), Vite (`base: './'`), Vitest, ESLint (`src/sim` da Phaser/window/document/Math.random/Date.now taqiq), `.nvmrc` 20, `CODEOWNERS`, `index.html` | `tournament`/`validate` skriptlari fayllari 2-qadamda stub sifatida qo'shiladi |
| 2026-12-10 | Fozil | 1-qadam: `.github/workflows/ci.yml` (har PR'da npm ci → lint → test → validate → turnir → build, yo'q skript o'tkazib yuboriladi) va `deploy.yml` (main → GitHub Pages, package.json yo'q bo'lsa vaqtinchalik sahifa) | Savrondan: package.json skriptlari va Vite `base: '/my_team_game/'` (SO'ROV yozildi) |
| 2026-12-10 | O'qituvchi | Repo, tashkilot, `main` himoyasi, CLAUDE.md va TZ fayllari qo'shildi | Keyingi qadam: Savron 0-bosqichni boshlaydi (CONTRACTS.md va stub'lar) |
