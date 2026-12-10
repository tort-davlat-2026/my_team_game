# Sherikning PR'ini ko'rib chiqish

Review - bu "xato qidirish" emas, jamoani himoya qilish va o'rganish. Har o'quvchi haftasiga kamida
2 ta PR'ni ko'rib chiqadi.

## Kim kimni ko'rib chiqadi

| PR muallifi | Asosiy ko'rib chiquvchi |
| --- | --- |
| Savron | Fozil |
| Fozil | Savron |
| Sardor | Salohiddin |
| Salohiddin | Sardor |
| `CONTRACTS.md` o'zgarishi | Hamma o'qiydi va izoh yozadi, o'qituvchi tasdiqlaydi |
| `CLAUDE.md`, `docs/` | O'qituvchi |

Asosiy ko'rib chiquvchi 1 kun ichida javob bermasa, istalgan boshqa sherik ko'rib chiqishi mumkin.

## Qanday ko'rib chiqiladi (Claude bilan birga)

```bash
gh pr view <raqam> --repo tort-davlat-2026/my_team_game
gh pr diff <raqam> --repo tort-davlat-2026/my_team_game
gh pr checks <raqam> --repo tort-davlat-2026/my_team_game
```
Claude diff'ni o'quvchiga oddiy tilda tushuntiradi: "Bu PR mana shuni qo'shyapti, mana shu sababdan".
Keyin quyidagi ro'yxat bo'yicha birga tekshiriladi.

## Tekshirish ro'yxati

1. **Faqat egasining fayllari o'zgarganmi?** (Arxitekturadagi egalar ro'yxati / CODEOWNERS.) `PROGRESS.md` hammaga ochiq.
2. **CI yashilmi?**
3. **Kontraktga mosmi?** Funksiya nomlari, parametrlar, hodisalar `CONTRACTS.md` dagidekmi.
4. **`src/sim/` ichida taqiqlar yo'qmi?** `phaser`, `window`, `document`, `Math.random()`, `Date.now()`.
5. **Sehrli raqamlar yo'qmi?** Raqamlar `constants.js` da bo'lishi kerak.
6. **Yangi funksiyaga test bormi?**
7. **PR kichikmi va tavsifi tushunarlimi?** (nima qilindi, qanday tekshirildi)
8. **Hurmat qoidasi:** haqiqiy bayroq, siyosatchi, haqoratli matn, qon yo'q.
9. **Yangi npm paket qo'shilmaganmi?** (`package.json` faqat Savronniki.)

## Izoh qanday yoziladi

- Aniq va muloyim: "`Unit.js` 42-qatorda `Math.random()` bor - `world.rng` bo'lishi kerak (CLAUDE.md, Arxitektura)."
- Savol bo'lsa savol deb yoz: "Savol: nega bu yerda 20? constants.js'ga o'tkazsak bo'ladimi?"
- Yaxshi narsani ham ayt: "Testlar juda aniq yozilgan, rahmat."

Natija uchta bo'ladi:
- **Approve** - hammasi to'g'ri yoki faqat mayda izohlar.
- **Comment** - savollar bor, lekin to'xtatish shart emas.
- **Request changes** - ro'yxatdagi 1, 3, 4 yoki 8-band buzilgan.

```bash
gh pr review <raqam> --repo tort-davlat-2026/my_team_game --approve --body "..."
gh pr review <raqam> --repo tort-davlat-2026/my_team_game --request-changes --body "..."
```

Muhim: review'da sherigining kodini O'ZING tuzatib, uning branch'iga push qilma. Izoh yoz - u tuzatadi.
