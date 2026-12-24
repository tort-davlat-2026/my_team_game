# Besh davlat

Brauzerda ishlaydigan 3D real vaqt strategiya o'yini (Phaser 3 va Three.js). Xaritada 5 davlat:
AQSh, Rossiya, Britaniya, O'zbekiston va Germaniya.

- **Onlayn o'yin (5 kishi):** https://besh-davlat.onrender.com
- **Oflayn o'yin (AI bilan):** https://tort-davlat-2026.github.io/my_team_game/

Bu umumiy loyiha: **jamoaning har bir a'zosi istalgan faylni o'zgartirishi va yangi narsa qo'shishi mumkin.**

## Boshlash

Node 20.19 yoki yangirog'i kerak.

```bash
git clone https://github.com/tort-davlat-2026/my_team_game.git
cd my_team_game
npm ci
npm run dev        # o'yin: http://localhost:5173
```

## O'zgarish kiritish

Hech kimning ruxsatini kutmaysiz: o'zgartirdingiz, tekshirdingiz, push qildingiz — saytga chiqdi.

```bash
git pull                          # 1. avval sheriklarning yangiliklarini oling
# 2. fayllarni o'zgartiring, o'yinda sinab ko'ring
npm test                          # 3. testlar o'tsin
git add -A
git commit -m "Nima qildim va nega"
git pull                          # 4. shu orada kimdir push qilgan bo'lishi mumkin
git push
```

Claude Code ishlatsangiz, shunchaki yozing: **"Falon narsani qo'sh"**. Tekshirib, o'zi push qiladi.

Kichik qoidalar:

- **Asosiy o'yin qoidalari hamma davlat uchun bir xil.** O'z davlatingizga maxsus ustunlik qo'shmang.
- **Tez-tez va kichik commit qiling**, shunda to'qnashuv (conflict) kam bo'ladi.
- **Conflict chiqsa**, sherigingizning kodini o'chirib tashlamang: ikkala o'zgarishni ham saqlang.
- **Force push qilmang** (GitHub baribir ruxsat bermaydi).

### Branch yoki Pull Request bilan

Branch'ga push qilsangiz yoki PR ochsangiz ham tasdiq kerak emas: testlar o'tsa, o'zgarish 3 daqiqacha ichida
o'zi `main`ga qo'shiladi. O'tmasa yoki conflict bo'lsa: branch'da `git pull origin main` qiling, tuzating va
qayta push qiling.
Hozircha saytga chiqmasin desangiz, branch nomini `qoralama/...` qiling.

## Izoh va g'oyalar

- **Kod haqida:** GitHub'da commitni oching va kerakli qator yonidagi `+` tugmasini bosib yozing.
- **Xato yoki g'oya:** [Issues](https://github.com/tort-davlat-2026/my_team_game/issues) bo'limida yangi Issue oching.

## Qayerda nima bor

| Nima qilmoqchisiz | Qayerga qarang |
| --- | --- |
| Narx, kuch, tezlik va boshqa raqamlar | `src/sim/core/constants.js` |
| Davlatning bazasi, sozlamasi, ko'rinishi, AI'si | `src/countries/<davlat>/` |
| Xarita: kattalik, ko'l, o'rmon, quduqlar | `src/xarita/xarita.js` |
| O'yin qoidalari (iqtisod, jang, birliklar, AI) | `src/sim/` |
| Grafika va interfeys | `src/view/` |
| Rasm va ovozlar | `assets-src/`, `public/media/` |
| Onlayn server | `server.js` |

Modullarning funksiya va hodisa nomlari [CONTRACTS.md](CONTRACTS.md) da yozilgan.

## Buyruqlar

```bash
npm run dev            # o'yinni ishga tushirish (?view=2d — 2D ko'rinish, ?seed=12345 — bir xil xarita)
npm test               # testlar
npm run lint           # kod tekshiruvi
npm run validate       # davlatlar balansi
npm run tournament -- --games 10   # brauzersiz AI turniri
npm run build          # sayt uchun yig'ish
npm start              # onlayn server: http://localhost:3000 (avval build qiling)
```

**Boshqaruv:** WASD — kamera, g'ildirak — masshtab, `,` / `.` — tezlik, Space — pauza, R — strategik qurol,
Home — kamerani tiklash.

## Taktik boshqaruv

| Tugma | Amal |
| --- | --- |
| B | Keyingi bo‘sh quruvchiga o‘tish |
| J | O‘z aviatsiyangizni tanlash |
| L + chap tugma | Tanlangan jangchilarni ko‘rsatilgan joyda safga tizish |
| P | Jangchilarni tarqatish |
| G + chap tugma | Nuqtani yoki harakatdagi o‘z yer birligingizni qo‘riqlash |
| T yoki hujum xabari | Oxirgi hujumga uchragan binoga kamerani olib borish |

**Transport.** Piyoda yoki raketachilarni tanlab, o‘z yig‘uvchi mashinangiz ustiga o‘ng tugmani bosing. To‘rt kishi minadi. Mashinani manzilga yuboring, so‘ng **U** bilan tushiring. Telefonda **Mindir** va **Tushir** tugmalari bor. Mashina bo‘shagach yana ta’minot yig‘adi.

**Aloqa posti va garaj.** Piyodani bino ichiga kiriting. Aloqa posti atrofni kengroq ko‘rsatadi. Garaj jangdan chiqqan yaqin texnikangizni ta’mirlaydi. Oxirgi askar chiqsa xizmat to‘xtaydi.

**Jang yozuvi.** Natijadan **Jangni ko‘rish** yoki menyudan **Jang yozuvi**ni bosing. Brauzerda oxirgi tugagan jang saqlanadi. Kuzatuvchi kamerani erkin boshqaradi. Space pauza qiladi, vergul va nuqta tezlikni o‘zgartiradi. Esc yoki pastdagi yozuv menyuga qaytaradi.

## Onlayn o'ynash

1. Davlatni tanlang va **Yangi xona yaratish** tugmasini bosing yoki kod bilan kiring.
2. Havola yoki 8 belgili kodni to'rt sherigingizga bering.
3. Ikki kishidan boshlab jangni boshlashingiz mumkin. Qolgan davlatlarni AI boshqaradi. Beshinchi o‘yinchi qo‘shilsa jang avtomatik boshlanadi.

Xonalar server xotirasida turadi: server qayta ishga tushsa, faol janglar tugaydi.

## Windows eslatmasi

`npm test` "Application Control policy has blocked this file" xatosini bersa, Smart App Control Rollup faylini
bloklayapti: *Windows Security → App & browser control → Smart App Control* ni o'chiring.
