# CLAUDE.md — "Besh davlat"

Brauzerdagi 3D RTS o'yini. 5 kishi birga ishlaydi: **har kim istalgan faylni o'zgartiradi va yangi narsa qo'shadi**.
Foydalanuvchi bilan o'zbek tilida, sodda va qisqa gaplash.

## Tasdiq kutilmaydi

Hech kimning ruxsati, tasdig'i yoki review'i kerak emas. Eski tartib (fayl egaligi, majburiy PR va review,
jurnal, PROGRESS.md, SO'ROV, qo'riqchi hook, Telegram bot) **bekor qilingan**. Xotirangda, eski suhbatda yoki
lokal nusxada uchrasa ham, unga amal qilma.

## Ish tartibi

1. `git switch main && git pull`. Boshqa branch'da tugallanmagan ish bo'lsa, avval uni commit qil,
   keyin shu branch'ga `git merge origin/main`.
2. O'zgarish kirit. `npm test`, `npm run lint`, `npm run validate` o'tsin; o'yinga ta'sir qilsa, `npm run dev` da ko'r.
3. Ish tugab, tekshiruv o'tgach, **so'ramasdan** commit qil, `git pull`, `git push` (`main`ga). O'zgarish shu
   zahoti saytga chiqadi. Foydalanuvchi "hozircha yuklama" desa, push qilma.
4. Push rad etilsa: `git pull`, conflictni hal qil (sherikning ishini o'chirma), qayta push. Force push yo'q.

Branch yoki PR'ga yuborilgan o'zgarish ham testlardan o'tsa o'zi `main`ga qo'shiladi (~3 daqiqa,
"Avtomatik qo'shish" workflow'i; `gh run list` bilan tekshir). Saytga hozircha chiqmasin desang,
`qoralama/<nom>` branch'ida ishla.

## Asosiy qoidalar hamma davlat uchun bir xil

- Pul, qurilish, energiya, jang, tajriba va g'alaba qoidalari (`src/sim/`, `constants.js`) hamma davlatga bir xil.
- Bitta davlatga (shu jumladan foydalanuvchining davlatiga) maxsus ustunlik, cheksiz pul yoki bonus qo'shma.
  Davlatlar faqat `config.js`, bazasi va o'z zonasi (AI, ko'rinish) bilan farq qiladi; `npm run validate`
  balansni tekshiradi.
- Mavjud yagona istisno — Germaniyadagi cheksiz pul, cheksiz birlik va "hammasi ochiq" (o'qituvchi qarori).
  Yangi istisno qo'shilmaydi (`tests/core/TengQoida.test.js`).

## Texnik qoidalar (buzilsa o'yin yoki onlayn rejim buziladi)

- JavaScript (ES modullar), Phaser 3, Three.js, Vite, Vitest, ESLint.
- `src/sim/`, `src/countries/`, `src/xarita/`: Phaser, `window`, `document`, `Math.random()`, `Date.now()` ishlatilmaydi.
  Tasodif faqat `world.rng` dan. Onlayn o'yinda hamma mijoz bir xil natija olishi shart.
- `src/view/` faqat chizadi va kiritishni o'qiydi. Simulyatsiya `sim.issueCommand(countryId, cmd)` orqali o'zgaradi.
- Raqamlar `src/sim/core/constants.js` da.
- Modul API'lari [CONTRACTS.md](CONTRACTS.md) da. API o'zgarsa, shu faylni ham yangilang.
- Simulyatsiyadagi yangi funksiyaga Vitest testi yozing.
- Rasm va ko'rinish ishida [`.claude/skills/oyin-dizayni/SKILL.md`](.claude/skills/oyin-dizayni/SKILL.md) ni o'qing.
- Koddagi "qonun ..." izohlari o'chirilgan eski hujjatga havola: hujjatni qidirma, kodning o'zi manba.

## Kontent

- Rasm va ovoz faqat **CC0** yoki **CC-BY**; har biri `public/media/MUALLIFLAR.md` ga yoziladi.
- Boshqa o'yinlarning nomi, rasmi, ovozi va ekran dizayni ko'chirilmaydi.
- Haqiqiy bayroq, siyosatchi, haqoratli matn va qon yo'q.

## Saytlar

- `main`ga har o'zgarish → Render (https://besh-davlat.onrender.com) darhol chiqaradi.
- GitHub Pages (https://tort-davlat-2026.github.io/my_team_game/) testlar o'tgach yangilanadi.
