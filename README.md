# To'rt davlat

4 o'quvchining brauzerda ishlaydigan harbiy strategiya o'yini (Phaser 3 va Three.js).

- **Claude uchun ko'rsatma:** [CLAUDE.md](CLAUDE.md) — har bir Claude sessiyasi shu fayldan boshlanadi.
- **Kontrakt (modullar API):** [CONTRACTS.md](CONTRACTS.md) — kod yozishdan oldin o'qing.
- **Umumiy TZ:** [docs/TZ.md](docs/TZ.md)
- **Shaxsiy TZ'lar:** [Savron](docs/tz/savron.md) · [Sardor](docs/tz/sardor.md) · [Salohiddin](docs/tz/salohiddin.md) · [Fozil](docs/tz/fozil.md)
- **Holat:** [PROGRESS.md](PROGRESS.md)
- **Sayt:** https://tort-davlat-2026.github.io/my_team_game/ (deploy sozlangandan keyin)

## Ishga tushirish

Node 20 kerak (`.nvmrc`).

```bash
npm ci                 # paketlarni o'rnatish (package-lock.json bo'yicha)
npm run dev            # o'yin: http://localhost:5173  (?seed=12345 — aynan bir xil o'yin)
npm test               # testlar
npm run lint           # kod tekshiruvi (src/sim ichida Phaser/Math.random taqiqlangan)
npm run validate       # 4 davlat qoidalarga mosmi
npm run tournament -- --games 10   # brauzersiz AI turniri
npm run build          # sayt uchun yig'ish (dist/)
```

O'yin 3D rejimida ochiladi. Mahalliy serverda [2D rejimini](http://localhost:5173/?view=2d) ham sinab ko'ring. Bir xil xaritada solishtirish uchun `?seed=12345` va `?seed=12345&view=2d` dan foydalaning.

**Boshqaruv** — WASD yoki ekran chetlari bilan kamerani suring, g'ildirak bilan masshtabni, `,` / `.` bilan tezlikni o'zgartiring (x1, x2, x5, x10). Space o'yinni pauzaga qo'yadi. Pauzada ham tezlikni tanlash mumkin. Space yoki ▶ bilan davom eting.

> Windows'da `npm test` "Application Control policy has blocked this file" xatosini bersa — bu Windows Smart App Control
> Rollup'ning native faylini bloklayapti. Yechim: *Windows Security → App & browser control → Smart App Control* ni o'chirish.

## Claude bilan ishlashni boshlash

1. Reponi yuklab oling: `git clone https://github.com/tort-davlat-2026/my_team_game.git`
2. Claude Code'ni shu papkada oching (yoki claude.ai'da shu repo'ni ulang).
3. Birinchi xabar: "Men <ismingiz>man. CLAUDE.md va TZ'imni o'qi, bugun nima qilishim kerak?"
