# Fozil (@Jumanovv): Interfeys, AI va O'zbekiston

Fozil o'yinning "yuzi" va "aqli" uchun javob beradi: interfeys, kompyuter raqibi (AI), jangni real vaqtda kuzatish rejimi va balansni o'lchaydigan turnir. Saytga avtomatik joylashni ham u sozlaydi, shuning uchun uning birinchi ishi butun jamoaga natijani jonli ko'rish imkonini beradi. O'zbekiston davlatini ham u quradi.

| Narsa | Qiymat |
| --- | --- |
| Davlat | O'zbekiston, ID `uzbekistan`, baza xaritaning janubi-sharqida |
| Yadro fayllari | `src/sim/ai/*`, `src/view/HUD.js`, `Minimap.js`, `StatsPanel.js`, `MenuScene.js`, `ResultScene.js`, `tools/tournament.js`, `.github/workflows/*` |
| Davlat fayllari | `src/countries/uzbekistan/*` |
| Tartib | 1-qadam (CI va sayt) Savronning 1-qadami bilan parallel boshlanadi. Qolganlari CONTRACTS.md paydo bo'lgandan keyin. 2-vazifa (3-hafta): O'zbekiston |

## 1-vazifa: Interfeys, AI, kuzatuvchi rejimi va turnir

Nomlar `CONTRACTS.md` dagidek qoladi.

**QADAM 1 — CI va sayt (eng birinchi)**
- `.github/workflows/ci.yml`: har PR'da `npm ci`, `lint`, `test`, `validate`, `tournament --games 4 --quick`, `build`. Hali yo'q skript bo'lsa, "o'tkazib yuborildi" deb yozsin, yiqilmasin.
- `.github/workflows/deploy.yml`: `main`ga push bo'lganda build → GitHub Pages (`actions/upload-pages-artifact`, `actions/deploy-pages`). Pages manbasi allaqachon "GitHub Actions" qilib sozlangan.
- `package.json` hali yo'q bo'lsa, Savronning 1-qadamini kut yoki unga SO'ROV yoz.

**QADAM 2 — MenuScene va ResultScene**
- Menyu: "Kuzatish" (4 AI), "O'ynash" (davlat va qiyinlik: oson/o'rta/qiyin), "Statistika", urug' maydoni.
- Natija: g'olib, har davlat ochkosi, yo'q qilgan birliklari, quduqlari, davomiylik, "Qayta ko'rish" (shu urug') va "Menyu".

**QADAM 3 — HUD va Minimap**
- Yuqorida: pul va daromad/s, birliklar (n/60), tezlik tugmalari (x1 x2 x5 x10, pauza), urug'. (Qobiliyat tugmasi Salohiddinning BuildMenu'sida.)
- Pastki-o'ng: minimap (plitkalar, 4 rangdagi nuqtalar, kamera ramkasi, bosilsa kamera sakraydi).
- Hodisalar lentasi: "Rossiya Britaniyaning minorasini yo'q qildi".

**QADAM 4 — AIController.js**
- Faqat `getView(countryId)` o'qiydi va buyruq qaytaradi. Aldash YO'Q.
- Holatlar: IQTISOD (kazarma, zavod, minora) → KENGAYISH (piyoda guruhlari bilan quduq) → MUDOFAA (bazaga dushman kelsa) → HUJUM (qo'shin qiymati `attackWhenArmyValue` dan oshganda eng zaif/yaqin dushmanga attackMove).
- `personality` (davlat config'idan): aggression, expandPriority, preferredUnits, attackWhenArmyValue, harass, counterAttack. Shu sababli 4 davlat har xil o'ynaydi.
- Qobiliyat: dushman zich joyiga (yoki fortify/mobilize uchun o'z bazasiga).
- Qiyinlik: oson — har 3 s qaror, qobiliyatsiz; o'rta — har 1.5 s; qiyin — har 1 s. Tasodif `world.rng` orqali.

**QADAM 5 — Kuzatuvchi rejimi va StatsPanel**
- Har 5 s (o'yin vaqti) 4 davlatning qo'shin qiymati, pul, quduqlari yoziladi.
- Yon panelda 3 kichik chiziqli grafik (davlat rangida), tepada yetakchi.
- Avtomatik kamera: eng katta jangni kuzatadi (o'chirish mumkin).

**QADAM 6 — tools/tournament.js**
- Node'da, brauzersiz: faqat `src/sim` va `src/countries` import qilinadi. `--games N`, `--quick` (5 daqiqa chegarasi), `--seed-start`.
- Natija `public/tournament-results.json`: g'alaba ulushlari, o'rtacha davomiylik, tugamaganlar ulushi, har o'yin urug'i va g'olibi. Konsolga qisqa jadval.
- O'yin ichida exception bo'lsa, urug'ni yozib, nol bo'lmagan kod bilan chiqadi.
- Statistika sahifasi shu JSON'ni ko'rsatadi.

Har qadam oxirida to'xta.

## 2-vazifa: O'zbekiston davlati (3-hafta)

Faqat `src/countries/uzbekistan/` dagi 3 faylni yozasan (`_template` dan boshla). Bazani CHAP-YUQORI burchak uchun loyihala.

**O'YIN USLUBI:** "Mustahkam mudofaa va qarshi hujum" — bazani himoya qilish oson, dushman kuchsizlanganda qaytarib zarba beradi. Erta hujumda sustroq.

**config.js**
- name: `"O'zbekiston"`. colors: primary `'#22c55e'`, secondary `'#0e7490'`. emblem: `'cotton'` (paxta guli: 5 oq doira, yashil markaz).
- modifiers (8 ball ichida): piyoda joni va masofasi ko'proq, tank arzonroq, artilleriya zarari kamroq. Jadval bilan.
- special: "Tog' otryadi" — `'infantry'`, kazarmada. Jon ko'p, piyodaga qarshi kuchli, o'rtacha tezlik va narx. Kuchi ≤ tank × 1.6.
- ability: `'fortify'`, ta'mir 40%, zirh +30%, 10 s.
- aiPersonality: aggression 0.4, expandPriority 0.7, preferredUnits `['infantry','special','tank']`, attackWhenArmyValue 1800, counterAttack true.

**base.js:** shtab markazga yaqin, 2 qator mudofaa: tashqi devor (40 plitka) va ichkarida 2 minora; markazga 2 darvoza (3 plitkadan); kazarma va zavod uchun joy shtab orqasida. decor: chinorlar, gumbazli kichik bino, paxta belgili ustun.

**special.js:** doira, ustida keng shlyapa uchburchagi, yelkasida qisqa chiziq.

**Tekshirish:** `npm run validate` da `uzbekistan` o'tadi; 2 darvozadan birliklar chiqadi; turnirda 15–35%.

## Tayyorlik mezonlari

- [ ] 2-kun oxirida CI har PR'da ishlaydi, sayt GitHub Pages'da ochiladi
- [ ] Kuzatuvchi rejimida 4 AI o'yinni oxirigacha o'ynaydi, grafiklar jonli
- [ ] 4 davlatning AI'si personality tufayli har xil o'ynaydi
- [ ] AI faqat `getView` va `issueCommand` ishlatadi
- [ ] 40 o'yinlik turnir 10 daqiqadan kam vaqtda tugaydi va JSON'ga yozadi
- [ ] Xato bo'lsa, turnir urug'ni ko'rsatib yiqiladi
- [ ] HUD, minimap, hodisalar lentasi va natija sahnasi ishlaydi
- [ ] O'zbekiston validatordan o'tadi, turnirda 15–35%
