# CLAUDE.md — "Besh davlat"

Brauzerdagi 3D RTS o'yini. 4–5 kishi birga ishlaydigan umumiy repo: **har kim istalgan faylni o'zgartira oladi**.
Fayl egaligi, ruxsat so'rash yoki majburiy review yo'q. Foydalanuvchi bilan o'zbek tilida, sodda va qisqa gaplash.

## Ish tartibi

1. Boshlashdan oldin `git pull`.
2. O'zgarish kiriting, `npm test` va `npm run lint` bilan tekshiring. O'yinga ta'sir qilsa, `npm run dev` da ko'ring.
3. Foydalanuvchi so'rasa: commit (nima va nega), `git pull`, `git push` — to'g'ridan-to'g'ri `main`ga.
   Katta yoki shubhali o'zgarishga branch va PR taklif qiling.
4. Force push qilmang. Conflictda sherikning ishini o'chirmang: ikkala o'zgarishni saqlang.

## Texnik qoidalar (buzilsa o'yin yoki onlayn rejim buziladi)

- JavaScript (ES modullar), Phaser 3, Three.js, Vite, Vitest, ESLint.
- `src/sim/`, `src/countries/`, `src/xarita/`: Phaser, `window`, `document`, `Math.random()`, `Date.now()` ishlatilmaydi.
  Tasodif faqat `world.rng` dan. Onlayn o'yinda hamma mijoz bir xil natija olishi shart.
- `src/view/` faqat chizadi va kiritishni o'qiydi. Simulyatsiya `sim.issueCommand(countryId, cmd)` orqali o'zgaradi.
- Raqamlar `src/sim/core/constants.js` da.
- Modul API'lari [CONTRACTS.md](CONTRACTS.md) da. API o'zgarsa, shu faylni ham yangilang.
- Simulyatsiyadagi yangi funksiyaga Vitest testi yozing.
- Rasm va ko'rinish ishida [`.claude/skills/oyin-dizayni/SKILL.md`](.claude/skills/oyin-dizayni/SKILL.md) ni o'qing.

## Kontent

- Rasm va ovoz faqat **CC0** yoki **CC-BY**; har biri `public/media/MUALLIFLAR.md` ga yoziladi.
- Boshqa o'yinlarning nomi, rasmi, ovozi va ekran dizayni ko'chirilmaydi.
- Haqiqiy bayroq, siyosatchi, haqoratli matn va qon yo'q.

## Saytlar

- Saytga chiqarishni faqat o'qituvchi (@mamarizayev-mashrab) tasdiqlaydi.
- `main`ga push → testlar o'tsa va o'qituvchi **Approve** bossa, GitHub Pages yangilanadi: https://tort-davlat-2026.github.io/my_team_game/
- Onlayn server (Render): https://besh-davlat.onrender.com — o'qituvchi Render'da **Manual Deploy** bilan chiqaradi.
