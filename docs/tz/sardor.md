# Sardor (@saxobesanov2-hash): Birliklar tizimi va Rossiya

Sardor o'yindagi barcha birliklarning "tanasi" uchun javob beradi: ular qanday yuradi, yo'l topadi, nishon tanlaydi va jang qiladi. Shuningdek, o'yinchi birliklarni sichqoncha bilan boshqaradigan qismni va Rossiya davlatini quradi. Birliklarning tiqilib qolishi va o'yin qotishi loyihaning eng katta texnik xavfi, shuning uchun sinovlarga ko'proq vaqt ajratiladi.

| Narsa | Qiymat |
| --- | --- |
| Davlat | Rossiya, ID `russia`, baza xaritaning shimoli-sharqida |
| Yadro fayllari | `src/sim/units/*`, `src/view/UnitRenderer.js`, `src/view/Selection.js` |
| Davlat fayllari | `src/countries/russia/*` |
| Kimga bog'liq | Savronning Grid va Simulation'i (stub'lar bilan boshlaydi) |
| Tartib | 1-vazifa: Birliklar tizimi (CONTRACTS.md paydo bo'lgandan keyin). 2-vazifa (3-hafta): Rossiya |

**Boshlashdan oldin:** `CONTRACTS.md` hali yo'q bo'lsa, kod yozma. TZ'ni o'qib, savollaringni yoz va Savronni kut.

## 1-vazifa: Birliklar tizimi

Sen BIRLIKLAR TIZIMI egasisan: `src/sim/units/*`, `src/view/UnitRenderer.js`, `src/view/Selection.js`. Stub'lardagi funksiya nomlari va parametrlari `CONTRACTS.md` dagidek qolishi SHART.

**QADAM 1 — unitTypes.js va createUnit**
- `getUnitStats(world, owner, type)`: constants.js dagi asosiy qiymat + davlat `config.modifiers` (± %) + maxsus birlik uchun `config.special.stats`. Natija keshlanadi.
- Birlik holati: `{id, owner, type, x, y, hp, maxHp, path, pathIndex, targetId, order:'idle'|'move'|'attack'|'attackMove', cooldown, slowUntilTick, slowFactor, invisibleUntilTick, stuckTicks}`.
- 60 birlik chegarasi; oshsa `createUnit` null qaytaradi va `commandRejected` chiqadi.

**QADAM 2 — Pathfinding.js**
- 8 yo'nalishli A* plitka panjarasida, burchakni kesib o'tish yo'q.
- Navbat: har tikda ko'pi bilan 20 yo'l, qolgani keyingi tikka.
- Guruh buyrug'ida birliklar nishon atrofida tartibli joylashadi.
- Nishon to'siq ichida bo'lsa, eng yaqin o'tiladigan plitka.
- Testlar: devorni aylanib o'tish, burchak kesilmasligi, yo'l yo'q bo'lsa null.

**QADAM 3 — updateMovement**
- Yo'l bo'ylab yurish, tezlik config va slowFactor bilan.
- Birliklar bir-biridan itariladi (spatial hash, 4×4 plitkali katak).
- Tiqilish: 3 s da 0.3 plitkadan kam yurgan birlik yo'lni qayta hisoblaydi; 2 marta qayta hisoblashdan keyin ham yurmasa, idle.
- Test: 60 birlik tor darvozadan o'tib, nishonga 30 s da yetadi, hech biri boshqasining ustida emas.

**QADAM 4 — updateCombat va Projectile.js**
- Avtomatik nishon: masofadagi eng yaqin dushman; birliklar binolardan oldin. Ko'rinmas dushman tanlanmaydi.
- `attack` — nishonni quvadi; `attackMove` — yo'lda uchragan dushmanga hujum.
- Koeffitsientlar constants.js dan: tank→piyoda +50%, piyoda→tank −50%, artilleriya→bino +50%.
- Artilleriya: yaqin masofa 3 plitka, snaryad 0.8 s uchadi, 1 plitka splash, o'zlariga zarar yo'q.
- O'lim: `unitKilled` (killer, value).
- Testlar: koeffitsientlar, yaqin masofa, splash, ko'rinmas birlik.

**QADAM 5 — UnitRenderer.js** (faqat chizish)
- Piyoda: doira. Tank: to'rtburchak + aylanadigan stvol. Artilleriya: uzun stvol. Maxsus: davlatning `drawSpecial`.
- Davlat rangi, jon chizig'i (zarar olganda), tanlov halqasi, otishda chaqnash, o'limda kulrang tutun (qon YO'Q). Kamera tashqarisidagilar chizilmaydi.

**QADAM 6 — Selection.js = HumanController**
- Chap tugma: tanlash; ramka; Shift qo'shish; ikki marta bosish — ekrandagi shu turdagi hammasi.
- O'ng tugma: yer → MOVE, dushman → ATTACK. A + chap → attackMove. S → STOP.
- Ctrl+1..9 guruh saqlash, 1..9 tanlash.
- Hammasi faqat `sim.issueCommand` orqali.

Har qadam oxirida to'xta. 4-qadamdan keyin 240 birlikli sinov sahnasini (`?test=stress`) qo'sh va FPS'ni ekranda ko'rsat.

## 2-vazifa: Rossiya davlati (3-hafta)

Faqat `src/countries/russia/` dagi 3 faylni yozasan (`_template` dan boshla). Bazani CHAP-YUQORI burchak uchun loyihala.

**O'YIN USLUBI:** "Ommaviy qo'shin va artilleriya" — arzon piyoda ko'p, uzoqdan artilleriya bosimi. Tanklari zaifroq.

**config.js**
- name: `'Rossiya'`. colors: primary `'#ef4444'`, secondary `'#7f1d1d'`. emblem: `'shield'`.
- modifiers (8 ball ichida): piyoda arzonroq (bir xil pulga ko'proq askar; `buildTime` modifier emas, faqat `BALANCE.MODIFIABLE_STATS` dagi ko'rsatkichlar), artilleriya masofasi uzoqroq, tank joni kamroq. Jadval bilan ko'rsat.
- special: "Raketa qurilmasi" — `'vehicle'`, zavodda. Juda uzoq masofa, zarbada 3 kichik snaryad (har biri 1 plitka splash), sekin, jon kam. Kuchi ≤ tank × 1.6.
- ability: `'freeze'`, radius 4, sekinlash 50%, 8 s.
- aiPersonality: aggression 0.7, expandPriority 0.6, preferredUnits `['infantry','artillery','special']`, attackWhenArmyValue 1000.

**base.js:** keng baza, shtab orqa burchakda, oldida ochiq maydon; ikki qator devor ("qal'a"), markazga 2 keng darvoza (3 plitkadan); 2 minora darvozalarni qoplaydi; kazarma darvozaga yaqin. decor: qor bosgan archalar, qalqon belgili ustun.

**special.js:** yuk mashinasi korpusi va orqasida qiya 3 raketa trubasi.

**Tekshirish:** `npm run validate` da `russia` o'tadi; birliklar 2 darvozadan erkin chiqadi; turnirda 15–35%.

## Tayyorlik mezonlari

- [ ] Birliklar devor, ko'l va binolarni aylanib o'tadi, burchak kesmaydi (test)
- [ ] 60 birlik tor darvozadan o'tib nishonga yetadi (test)
- [ ] `?test=stress` da 240 birlik bilan 30 FPS dan yuqori
- [ ] Koeffitsientlar, artilleriya yaqin masofasi va splash testdan o'tadi
- [ ] Ramka bilan tanlash, guruhlar, attack-move ishlaydi
- [ ] Boshqaruv faqat `issueCommand` orqali
- [ ] Rossiya validatordan o'tadi, turnirda 15–35%
