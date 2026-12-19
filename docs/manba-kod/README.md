# Generals manba kodi o'rganuvi — "Besh davlat" uchun

**Maqsad:** EA 2025-yil fevralda Command & Conquer: Generals va Zero Hour'ning C++ manba kodini GPL v3 bilan ochdi.
O'qituvchi topshirig'i (2026-12-20): repozitoriyni **to'liq o'rganish** — fayllar, kutubxonalar, dasturlar, o'yin ichidagi
hodisalar, tartib-qoidalar, dizayn tizimlari — va shularning hammasini bizning loyihaga **ko'chirish rejasini** tuzish.
Bu papka shu o'rganuvning natijasi. [O'yin qonuni](../qonun/README.md) shu manbadan tuzilgan edi; bu yerda qonundan
chuqurroq, **kod darajasidagi** tafsilotlar va qonunga hali kirmagan tizimlar bor.

Manba: https://github.com/electronicarts/CnC_Generals_Zero_Hour (arxiv, o'zgarmaydi). O'rganilgan holat: 2026-12-20,
`GeneralsMD/Code` (Zero Hour; `Generals/` — eski nusxa). 6 076 fayl, 108 MB: 2 701 `.cpp`, 2 809 `.h`.

## Muhim: repoda nima BOR va nima YO'Q

| Bor | Yo'q |
| --- | --- |
| Dvigatel kodi: simulyatsiya, AI, yo'l topish, interfeys, tarmoq, asboblar | O'yin ma'lumotlari: `Data/INI/*.ini` (birlik raqamlari, narx, zarar, zirh jadvali) |
| INI **sxemasi**: har maydon nomi, turi, koddagi standart qiymati | Xaritalar (`.map`), modellar (`.w3d`), rasm, ovoz, musiqa, video |
| Formulalar: zarar, energiya jarimasi, A* narxi, tajriba | Skirmish AI skriptlari (`SkirmishScripts.scb`) |
| Hodisalar ro'yxati: holatlar, buyruqlar, radar hodisalari, EVA | Balans raqamlari (ular retail INI da; qonun 08-manbalar jamoat patch repo'siga tayanadi) |

Demak koddan **mexanika** olinadi (nima qanday ishlaydi), raqamlar esa qonun 08-manbalar dagi INI manbalaridan.

## Huquqiy chegara (o'zgarmaydi)

GPL v3 + EA qo'shimcha shartlari. Biz **kod ko'chirmaymiz** (C++ dan JS ga tarjima ham ko'chirma), nom, rasm, ovoz, xarita
ishlatmaymiz. Faqat mexanikani o'qib, o'zimiz noldan yozamiz, o'z nomlarimiz bilan (CLAUDE.md "Mexanika olinadi,
ko'chirma qilinmaydi"). Shu papkadagi har hujjat shu qoidaga bo'ysunadi: fayl yo'llari — manbaga havola, kod parchasi yo'q.

## Boblar

| Bob | Mavzu | Bizdagi mos modul |
| --- | --- | --- |
| [01-arxitektura.md](01-arxitektura.md) | Dvigatel tuzilishi, kutubxonalar, asboblar, asosiy sikl, determinizm, tarmoq, INI tizimi, modul tizimi, KindOf | `src/sim/core/`, `CONTRACTS.md` |
| [02-jang.md](02-jang.md) | Qurol, zarar turi × zirh, jon holati, tajriba, ko'rinmaslik, ezish, konteynerlar, holatlar, mina, havo, o'qlar | `src/sim/units/`, `Veterancy.js`, `Mines.js` |
| [03-iqtisod.md](03-iqtisod.md) | Pul, ta'minot, qurilish, joylash qoidalari, ishlab chiqarish, energiya, yaxshilash, fan va unvon, maxsus kuchlar, g'alaba, egallash | `src/sim/economy/`, `Superweapon.js`, `Abilities.js` |
| [04-ai.md](04-ai.md) | Yo'l topish, lokomotor, buyruqlar va holatlar, nishon tanlash, skirmish AI, skript dvigateli, tuman, radar | `src/sim/ai/`, `Pathfinding.js`, `Vision.js` |
| [05-interfeys.md](05-interfeys.md) | Buyruq paneli, kiritish, kamera, xarita fayli, ko'rinish holatlari, zarrachalar, ovoz | `src/view/` |
| [06-reja.md](06-reja.md) | **Ko'chirish rejasi**: tizim-tizim taqqoslash (bor / qo'shiladi / olinmaydi), bosqichlar, vazifalar, kim qiladi | `docs/qonun/07-bosqichlar.md` |

## Qanday o'qiladi

- Qonun bandini yozayotganda yoki yangi mexanika kiritishda avval shu yerdagi tegishli bobni oching: kodda bu qanday
  ishlagan, qaysi maydonlar bor, qaysi hodisalar chiqadi.
- Har bobda **"Bizda"** ustuni bor: ✅ bor · 🟡 qisman · ⏳ rejada (06-reja da raqam) · ✖ olinmaydi (sababi bilan).
- Band shakli qonundagidek: "manba-kod 02, 4-bo'lim".
