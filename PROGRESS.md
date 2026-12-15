# PROGRESS.md — kundalik holat

Har qadamdan keyin 1–2 qator qo'shiladi (eng yangisi tepada).

| Sana | Kim | Nima qilindi | To'siq / savol |
| --- | --- | --- | --- |
| 2026-12-15 | O'qituvchi | Xarita 128×128, zona joyi (`zoneOffset`), mayda ko'llar, daraxtlar, bulutlar; tuman (fog of war) hamma uchun bir xil — davlatlar bir-birining zonasini ko'rmaydi. 132 test | Renderer'lar va Minimap tumanni hisobga olsin (Sardor, Savron, Fozil — SO'ROV) |
| 2026-12-15 | O'qituvchi | Zonalar: xarita rejasi `src/xarita/xarita.js` (o'qituvchi) + `npm run xarita`; har davlatga erkin `zona.js` (o'z AI, rasmlar), baza soni erkin (byudjet 790). 122 test | Renderer'larda `drawWithZona` — Savron, Sardor (SO'ROV) |
| 2026-12-13 | Sardor | Rossiya qog'ozdagi rejasi (8 ball, Raketa qurilmasi kuch 1.02, freeze, 24×24 baza) jurnalga yozildi; PR #6 ga eslatma | PR #6 dagi 8 izoh javobsiz; kuch formulasi splash/projectiles'ni hisobga olmaydi (Salohiddin) |
| 2026-12-13 | Savron | `CONTRACTS.md` v1.2: Sardorning PR #6 dagi 8 bandi (tugmalar, `findPath` → null, `sourceType`, zirh formulasi, `distanceTo`, ko'rinmas birliklar, paydo bo'lish/rally); turnir fayli repoda (a); CODEOWNERS yangilandi. 101 test | PR #3 → #6 merge tartibi; Fozil va o'qituvchi review'i kerak |
| 2026-12-10 | Sardor | TZ o'qildi; savollar Issue #2 da (v1.1 da javob berildi); PR #6 kontraktiga birliklar bo'yicha 8 ta izoh yozildi; Claude va git sozlandi (noreply email), Node 20 | PR #6 merge'ini kutyapman (izohlar: tugmalar to'qnashuvi A/S, findPath qiymati, o'q sourceType) |
| 2026-12-10 | Savron | `CONTRACTS.md` v1.1: Sardorning Issue #2 savollariga javob — `ATTACK_MOVE`, `world.units`/`world.economy`, `effects` ma'nosi, `UNIT_TUNING`, `?test=stress` (240 birlik + FPS). 94 test o'tadi. Fozilning PR #3 ko'rib chiqildi | PR #6 ni Fozil ko'rib chiqishi kerak |
| 2026-12-10 | Savron | 5-qadam: GameScene (accumulator, x1/x2/x5/x10, Space pauza, interpolyatsiya), MapRenderer (relyef, quduqlar, baza chegaralari, bezaklar), CameraControl (WASD, chetlar, zoom 0.5–2, `jumpTo`), `?seed=` va urug' ekranda. Brauzerda tekshirildi: konsol toza, x10 da 2 s ≈ 200 tik | — |
| 2026-12-10 | Savron | 3–4-qadam: Rng (mulberry32), Grid, MapGen (simmetrik, 8 quduq, BFS yo'l tekshiruvi), World, Commands, Simulation (tik tartibi, baza aks ettirish, ochko, chiqish, g'olib, 15000 tik). 89 test o'tadi | Iqtisod/birliklar stub — haqiqiy o'yin Sardor va Salohiddin qismlaridan keyin |
| 2026-12-10 | Savron | 2-qadam: `CONTRACTS.md` v1.0 va barcha stub'lar (units, economy, balance, ai, view, tools), `_template` va 4 davlat papkasi; AQSh (`usa`) config/base/special yozildi; `tests/contract.test.js` | Hamma kontraktni o'qisin. BUILD buyrug'ida bino turi `buildingType` (TZ'dagi `type` emas) |
| 2026-12-10 | Savron | 1-qadam: loyiha skeleti — `package.json` (dev/build/preview/test/lint/tournament/validate), Vite (`base: './'`), Vitest, ESLint (`src/sim` da Phaser/window/document/Math.random/Date.now taqiq), `.nvmrc` 20, `CODEOWNERS`, `index.html` | `tournament`/`validate` skriptlari fayllari 2-qadamda stub sifatida qo'shiladi |
| 2026-12-10 | Fozil | 1-qadam: `.github/workflows/ci.yml` (har PR'da npm ci → lint → test → validate → turnir → build, yo'q skript o'tkazib yuboriladi) va `deploy.yml` (main → GitHub Pages, package.json yo'q bo'lsa vaqtinchalik sahifa) | Savrondan: package.json skriptlari va Vite `base: '/my_team_game/'` (SO'ROV yozildi) |
| 2026-12-10 | O'qituvchi | Repo, tashkilot, `main` himoyasi, CLAUDE.md va TZ fayllari qo'shildi | Keyingi qadam: Savron 0-bosqichni boshlaydi (CONTRACTS.md va stub'lar) |
