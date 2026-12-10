# Jamoa jurnali

Bu papkada har bir jamoa a'zosining **o'z ish daftari** bor. Har kim faqat o'z faylini yozadi, shuning uchun
conflict bo'lmaydi. Hamma esa hamma fayllarni o'qiydi.

| Fayl | Kimniki |
| --- | --- |
| [savron.md](savron.md) | Savron (AQSh, yadro asosi) |
| [sardor.md](sardor.md) | Sardor (Rossiya, birliklar) |
| [salohiddin.md](salohiddin.md) | Salohiddin (Britaniya, iqtisod) |
| [fozil.md](fozil.md) | Fozil (O'zbekiston, interfeys, AI) |
| [oqituvchi.md](oqituvchi.md) | O'qituvchi |

## Nima uchun

1. **Bir-biriga ulanish.** Sardor `createUnit`ni o'zgartirsa, Salohiddin buni jurnaldan bilib oladi
   va kodni taxmin qilib o'qishiga hojat qolmaydi.
2. **Davom ettirish.** Kimdir kasal bo'lsa yoki ish qayta taqsimlansa, boshqa odam yozuvni o'qib, ishni
   aynan to'xtagan joyidan davom ettiradi.
3. **O'rganish.** Har yozuvda "O'rgandim" qatori bor. 4 hafta oxirida bu sizning o'quv kundaligingiz bo'ladi.

## Qoidalar

- Yozuvni **Claude yozadi**, o'quvchi tekshiradi. U har ish qadami tugaganda, PR ochishdan oldin yoziladi.
  Yozuv o'sha PR ichiga kiradi.
- **Eng yangi yozuv tepada** bo'ladi, sarlavhadan keyin.
- Aniq yoziladi: funksiya nomi, fayl, PR raqami. "Ba'zi narsalarni tuzatdim" deb yozilmaydi.
- Token, parol va shaxsiy ma'lumot yozilmaydi.
- `PROGRESS.md` ga baribir 1 qator xulosa yoziladi. U jamoaning umumiy jadvali, jurnal esa tafsilotlari.

## Yozuv shakli (shundan nusxa oling)

```markdown
## 2026-12-11 · sardor/pathfinding · PR #7
**Holat:** tugadi | davom etyapti | to'xtab qoldi
**Qildim:** A* yo'l topish (`findPath`), navbat - har tikda 20 ta yo'l. 6 ta test.
**Fayllar:** src/sim/units/Pathfinding.js, tests/units/pathfinding.test.js
**Boshqalarga ta'siri:** @Salohiddin - `findPath` to'siq ichidagi nishon uchun eng yaqin plitkani qaytaradi;
  binolar `grid` ga yozilmasa, birliklar ular orqali yuradi.
**Keyingi qadam:** updateMovement (TZ, 3-qadam).
**Davom ettirish uchun:** branch `sardor/pathfinding`, hammasi push qilingan; navbat `world.units.pathQueue` da.
**To'siq / savol:** Issue #9 - Savrondan `grid.passable` shakli.
**O'rgandim:** A* qanday ishlaydi; testni koddan oldin yozish xatoni tez topadi.
```
