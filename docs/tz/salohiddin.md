# Salohiddin (@alizoyka-cloud): Iqtisod va binolar, Britaniya

Salohiddin o'yin iqtisodi uchun javob beradi: pul, neft quduqlari, binolar, birlik ishlab chiqarish va maxsus qobiliyatlar. U jamoaning "hakami" hamdir: davlatlarning adolatli ekanini tekshiradigan validator va narx formulasini ham u yozadi. Britaniya davlatini ham u quradi.

| Narsa | Qiymat |
| --- | --- |
| Davlat | Britaniya, ID `britain`, baza xaritaning janubi-g'arbida |
| Yadro fayllari | `src/sim/economy/*`, `src/sim/balance/*`, `tools/validate.js`, `src/view/BuildingRenderer.js`, `src/view/BuildMenu.js` |
| Davlat fayllari | `src/countries/britain/*` |
| Kimga bog'liq | Savronning Grid va Simulation'i, Sardorning `createUnit` funksiyasi (stub bilan boshlaydi) |
| Tartib | 1-vazifa: Iqtisod va binolar (CONTRACTS.md paydo bo'lgandan keyin). 2-vazifa (3-hafta): Britaniya |

**Boshlashdan oldin:** `CONTRACTS.md` hali yo'q bo'lsa, kod yozma. `docs/TZ.md` dagi "Balans tizimi"ni o'qib, savollaringni yoz va Savronni kut.

## 1-vazifa: Iqtisod, binolar, qobiliyatlar va balans

Funksiya nomlari `CONTRACTS.md` dagidek qoladi.

**QADAM 1 — Economy.js**
- `updateEconomy(world)`: har 10 tikda shtab +4, har egallangan quduq +2.
- Quduq egallash: piyoda askar quduqdan 2 plitka ichida 8 s tursa va dushman bo'lmasa → `wellCaptured`. Dushman kelsa, hisob to'xtaydi.
- Pul hech qachon manfiy emas. Testlar: daromad, egallash, egallashning bo'linishi.

**QADAM 2 — Building.js va buildingTypes.js**
- `placeBuilding(world, owner, type, tx, ty)`: faqat o'z hududida (shtab yoki o'z binosidan 10 plitka), plitkalar bo'sh va o'tiladigan, pul yetarli. Aks holda `commandRejected` (sabab bilan).
- Qurilish vaqti narx/20 s, 10% jon bilan boshlanadi va qurilgan sari jon oladi.
- Bino `grid.occupiedBy` ni egallaydi, buzilganda bo'shatadi.
- Mudofaa minorasi: 6 plitkada eng yaqin dushmanga soniyasiga 12 zarar (Sardorning zarar yo'li orqali; kerak bo'lsa, Sardorga SO'ROV).

**QADAM 3 — Ishlab chiqarish**
- PRODUCE: kazarma — piyoda va `'infantry'` maxsus; zavod — tank, artilleriya va `'vehicle'` maxsus. Navbat ≤ 5, pul buyruq paytida olinadi, CANCEL qaytaradi.
- Tayyor birlik binoning markazga qaragan tomonidagi bo'sh plitkada (`createUnit`). 60 chegarada navbat kutadi.

**QADAM 4 — Abilities.js**
- 5 shablon: `airStrike`, `freeze`, `camouflage`, `mobilize`, `fortify` (parametrlar `docs/TZ.md` "Balans tizimi"da).
- `useAbility(world, owner, x, y)`: qayta tiklanishni tekshiradi, `abilityUsed` chiqaradi.
- Qayta tiklanish = max(60, kuch × koeffitsient), formula constants.js da.

**QADAM 5 — balance/ (jamoa hakami)**
- `costFormula.js`: maxsus birlik narxi jon, zarar, masofa va tezlikdan; tankka qo'llansa ~200 (test).
- `validateCountry(config, base)`: ball byudjeti (8), har modifier −20..+20 va 5 ga karrali, maxsus kuch ≤ tank × 1.6, qobiliyat shablon va oraliqlari, ranglar formati, baza: koordinatalar 0–23, shtab/kazarma/2 minora bor, devor ≤ 40, markazga 2 ta 3 plitkali chiqish (BFS). Xato matni aniq: "britain: devor 47 ta, ruxsat 40".
- `tools/validate.js` 4 davlatni tekshiradi (CI ishlatadi).

**QADAM 6 — Ko'rinish**
- BuildingRenderer: har bino turi o'z shakli va davlat rangi bilan, qurilish chizig'i, jon chizig'i, vayrona dog'i, quduq ustida egasining bayroqchasi.
- BuildMenu: pastki panel; "sharpa" (ghost) — mos joyda yashil, bo'lmasa qizil; ishlab chiqarish tugmalari, navbat, jarayon; qobiliyat tugmasi (Q) taymer bilan. Hammasi `issueCommand` orqali.

Har qadam oxirida to'xta.

## 2-vazifa: Britaniya davlati (3-hafta)

Faqat `src/countries/britain/` dagi 3 faylni yozasan (`_template` dan boshla). Bazani CHAP-YUQORI burchak uchun loyihala.

**O'YIN USLUBI:** "Tez va ayyor" — tez birliklar, erta quduq egallash, kutilmagan hujumlar. Katta jangda zaifroq.

**config.js**
- name: `'Britaniya'`. colors: primary `'#a855f7'`, secondary `'#4c1d95'`. emblem: `'crown'`.
- modifiers (8 ball ichida): piyoda va tank tezroq, piyoda tezroq tayyorlanadi, tank va artilleriya joni kamroq. Jadval bilan.
- special: "Komandos" — `'infantry'`, kazarmada. Juda tez, binolarga katta zarar, jon kam, qimmat. Kuchi ≤ tank × 1.6.
- ability: `'camouflage'`, 10 birlik, 12 s.
- aiPersonality: aggression 0.6, expandPriority 0.8, preferredUnits `['infantry','special','tank']`, attackWhenArmyValue 900, harass true.

**base.js:** cho'zilgan baza, binolar xarita chetlari bo'ylab, markazga 3 darvoza (3 plitkadan); minoralar quduq yo'llarini qoplaydi; devor 25–30. decor: kichik qizil budka, toj belgili ustun.

**special.js:** kichik doira, ustida beret uchburchagi, yonida qisqa chiziq.

**Tekshirish:** `npm run validate` da `britain` o'tadi; 3 darvozadan birliklar chiqadi; kamuflyajda birliklar yarim shaffof; turnirda 15–35%.

## Tayyorlik mezonlari

- [ ] Daromad, quduq egallash, pul manfiy emasligi testdan o'tadi
- [ ] Bino faqat o'z hududida va bo'sh joyda, aks holda aniq sabab
- [ ] Navbat, bekor qilish va 60 chegarasi ishlaydi
- [ ] 5 qobiliyat ishlaydi va qayta tiklanishga amal qiladi
- [ ] `validateCountry` har qoida uchun aniq xato beradi (testlar)
- [ ] Tank ko'rsatkichlari bilan `costFormula` ~200
- [ ] "Sharpa" yashil/qizil to'g'ri
- [ ] Britaniya validatordan o'tadi, turnirda 15–35%
- [ ] 4-haftada turnir bo'yicha jamoaga balans tavsiyalari
