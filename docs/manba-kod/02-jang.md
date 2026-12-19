# 02 — Jang: qurol, zarar, zirh, tajriba, ko'rinmaslik, holatlar

Manba: `GeneralsMD/Code/GameEngine/Source/GameLogic/Object/` (Weapon.cpp, WeaponSet.cpp, Armor.cpp, Body/ActiveBody.cpp,
ExperienceTracker.cpp, FiringTracker.cpp, Update/StealthUpdate.cpp, StealthDetectorUpdate.cpp, Contain/*, Behavior/*).
Qonun bobi: [02-jang.md](../qonun/02-jang.md). Bizdagi kod: `src/sim/units/Combat.js`, `Unit.js`, `Projectile.js`,
`Veterancy.js`, `src/sim/economy/Abilities.js`, `Mines.js`, `constants.js` (`UNIT_STATS`, `ARMOR_TABLE`, `DAMAGE_TYPES`).

## 1. Qurol shabloni (WeaponTemplate)

Maydonlar (kodda hammasi INI dan): asosiy zarar va radius, ikkilamchi zarar va radius (radius ichida — asosiy, tashqarida
ikkilamchi; **chiziqli pasayish yo'q**); zarba to'lqini (kuch, radius, so'nish); masofa, **minimal masofa**, yordam so'rash
masofasi, davom etish masofasi, nishonga to'g'rilanish burchagi; sochilish radiusi (+piyodaga qarshi qo'shimcha);
zarar turi, holat-zarari turi, o'lim turi; snaryad tezligi (standart cheksiz = darhol), snaryad obyekti, lazer;
otish va portlash effektlari (+har veteranlik darajasi uchun alohida); **magazin** (ClipSize, 0 = cheksiz), qayta yuklash
vaqti, o'qlar orasi (min–max tasodif), avto-yuklash turi (AUTO / NO / RETURN_TO_BASE — samolyotlar); uzluksiz otish
chegaralari (One/Two/Coast); otishdan oldingi kechikish (har o'q / har hujum / har magazin); nishon sinflari niqobi
(AntiGround, AntiAirborneVehicle/Infantry, AntiProjectile, AntiSmallMissile, AntiBallisticMissile, AntiMine, AntiParachute);
radius zarari kimga tegadi (SELF, ALLIES, ENEMIES, NEUTRALS, SUICIDE, NOT_SIMILAR, NOT_AIRBORNE); snaryad nimaga uriladi.

**Formulalar.** masofa = AttackRange × RANGE bonus × 1.05; o'qlar orasi = floor(delay / RATE_OF_FIRE); zarar × DAMAGE;
radius × RADIUS. Otish rad etiladi: masofa > range yoki masofa² < minRange² − 0.5. Snaryadsiz qurol: zarar masofa/tezlik
kadrdan keyin tushadi (<1 kadr → darhol). Radius zarari otuvchining o'ziga tegmaydi (SELF bo'lmasa); snaryad zarari
uchiruvchiga yoziladi (o'ldirish hisobi uchun).

**Otish oqimi.** READY → otish, o'q −1 → magazin bo'sh: AUTO_RELOAD → RELOADING (vaqt tugagach READY), aks holda
OUT_OF_AMMO; bo'sh emas → BETWEEN_SHOTS (now + delay). Samolyot: RETURN_TO_BASE qurollari bo'shasa qo'nadi, qayta yuklash
vaqti = max(ClipReloadTime × yetishmagan/magazin), pips chiziqli to'ladi.

**Uch qurol uyasi** PRIMARY/SECONDARY/TERTIARY; WeaponSet shartlari (VETERAN, ELITE, HERO, PLAYER_UPGRADE, CRATEUPGRADE,
VEHICLE_HIJACK, CARBOMB, MINE_CLEARING, RIDER1–8); `PreferredAgainst` KindOf (bu nishonga shu qurol 1e10 ustunlik).
Eng yaxshi qurol: niqob mos emas / pitch / o'q yo'q / 0 zarar — tashlanadi; tayyor qurol yuklanayotgandan ustun; keyin
PREFER_MOST_DAMAGE yoki LONGEST_RANGE. Nishon sinfi: SMALL_MISSILE > BALLISTIC > PROJECTILE > MINE > havo (mashina/piyoda/
parashut) > GROUND. **Havoga qarshi faqat shu niqob bilan hal qilinadi:** uchayotgan samolyot AIRBORNE_VEHICLE, qo'nganda GROUND.

**Uzluksiz otish (FiringTracker):** bir nishonga ketma-ket o'qlar sanaladi; > One → MEAN, > Two → FAST (zarar/tezlik
bonusi), to'xtagach Coast vaqtidan keyin soniyasiga bir pog'ona pasayadi.

**Bonus shartlari (WeaponBonusConditionType):** GARRISONED, HORDE, CONTINUOUS_FIRE_MEAN/FAST, NATIONALISM, PLAYER_UPGRADE,
DRONE_SPOTTING, ENTHUSIASTIC, VETERAN, ELITE, HERO, BATTLEPLAN ×3, SUBLIMINAL, SOLO_HUMAN/AI × EASY/NORMAL/HARD,
TARGET_FAERIE_FIRE, FANATICISM, FRENZY ×3. Maydonlar: DAMAGE, RADIUS, RANGE, RATE_OF_FIRE, PRE_ATTACK. GameData'da
`WeaponBonus = SHART MAYDON foiz`; **qo'shiluvchi**: jami = 1 + Σ(foiz − 1). Konteyner bonusni yo'lovchilarga uzatishi mumkin.
Hordeni `HordeUpdate` beradi (Count, Radius, RubOffRadius, AlliesOnly). Demak **veteranlik zarari/tezligi raqamlari INI da**,
kodda emas (bizda `VETERANCY.levels` — to'g'ri joy).

| Bizda | Holat |
| --- | --- |
| `UNIT_STATS[*]` cost/hp/damage/range/speed/minRange/splash; `ATTACK_INTERVAL_SECONDS` bitta; `DAMAGE_TYPES` tur → zarar turi | ✅ soddalashgan: bir birlik = bir qurol |
| `ANTI_AIR` ro'yxati (kim havoga ota oladi) = anti-niqobning 2 bitli varianti | ✅ |
| Ikki qurol uyasi (yer/havo), magazin va qayta yuklash (`JET.AMMO` faqat samolyotda) | 🟡 06-reja J-3 |
| Qo'shiluvchi bonus stacki (veteran × yaxshilash × garnizon) — bizda ko'paytma (`damage × ammunition × veteran`) | 🟡 J-4: formulani qonunda qotirish (ko'paytma qoladi, soddaroq) |
| Horde / uzluksiz otish / battle plan / frenzy | ✖ olinmaydi: fraksiyaga xos, 4 ta davlat uchun ortiqcha |

## 2. Zarar turi × zirh

- 38 zarar turi; bizga tegishli umumiylari: EXPLOSION, CRUSH, ARMOR_PIERCING, SMALL_ARMS, GATTLING, FLAME, SNIPER, POISON,
  HEALING, UNRESISTABLE, WATER, FALLING, MELEE, STATUS, SUBDUAL (EMP uslubi). Jonni o'zgartirmaydiganlar: STATUS, SUBDUAL,
  KILLPILOT, KILL_GARRISONED.
- Zirh: `Armor = Tur foiz`, standart 100%, natija = zarar × koeffitsiyent (≥0). UNRESISTABLE zirhni chetlab o'tadi. ArmorSet
  bayroqlari: VETERAN, ELITE, HERO, PLAYER_UPGRADE, WEAK_VERSUS_BASEDEFENSES, SECOND_LIFE, CRATE_UPGRADE.
- Jon holati: nisbat > 0.5 PRISTINE, > 0.1 DAMAGED, > 0 REALLYDAMAGED, 0 RUBBLE (bino vayrona balandligiga tushadi,
  to'qnashuv o'chadi). Kodda standart 0.5/0.1 — INI da boshqa bo'lishi mumkin.
- `attemptDamage` tartibi: buzilmas/o'lik → zirh → turga xos (HEALING; KILLPILOT: yurayotgan mashina o'ladi, turgan
  mashina egasiz neytral bo'ladi; KILL_GARRISONED n ta ichkaridagini o'ldiradi; STATUS holat qo'yadi; SUBDUAL to'planadi,
  ≥ maxHealth → DISABLED_SUBDUED) → ×damageScalar → jon → damage modullari → holat o'zgarishi → ≤0: o'ldirish hisobi
  (`scoreTheKill`) va o'lim. Davolash ham zirhdan o'tadi, yagona davolovchi (stack yo'q: tez yordam/propaganda/quruvchi).
- Tanalar: Active (oddiy), Structure (quruvchini eslaydi), Highlander (jon −1 gacha), Immortal (≥1), Undead (ikkinchi
  jon), Inactive (faqat UNRESISTABLE), Hive (zararni qullarga uzatadi).

| Bizda | Holat |
| --- | --- |
| `DAMAGE_TYPES` 6 tur (bullet, missile, armorPiercing, explosion, crush, …), `ARMOR_TABLE` 6 zirh sinfi (infantry, tank, lightVehicle, structure, hqStructure, defense), `ARMOR_MAX` | ✅ qonun 02-2 |
| `HEALTH_STATES` 0.7 / 0.35 (bizda 3 holat; Generals 0.5/0.1) — **ataylab yumshoqroq**, multfilm uslubi | ✅ farq qonunda yozilgan |
| Zarar tartibi: zirh → yaxshilash (`composite`) → veteran | ✅ |
| STATUS/SUBDUAL (EMP, muzlatish) — bizda `freeze` qobiliyati `effects.frozen` orqali | ✅ qisman |
| Davolash stack'ini cheklash (bir vaqtning o'zida bir manba) | 🟡 J-5 |

## 3. Tajriba (ExperienceTracker)

- Darajalar REGULAR / VETERAN / ELITE / HEROIC. Shablonda `ExperienceValue[4]` (qurbon darajasiga qarab beriladigan XP),
  `ExperienceRequired[4]` (chegaralar), `IsTrainable`, `SkillPointValue` (general ochkosi).
- Faqat **dushman** o'ldirilganda, qurilayotgan nishon hisoblanmaydi. XP = qurbon.ExperienceValue[qurbon darajasi].
  XP "sink" (Overlord minorasi yo'lovchiga beradi).
- Daraja oshganda: WeaponSet va ArmorSet bayrog'i, WeaponBonus sharti, maxHealth × HealthBonus[new]/HealthBonus[old]
  (nisbat saqlanadi), obyekt-yaxshilashi `Upgrade_Veterancy_<LEVEL>` (o'z-o'zini davolash shu orqali AutoHeal moduli).

| Bizda | Holat |
| --- | --- |
| `VETERANCY.levels` 4 daraja: threshold 0/2/3/6 o'ldirish, reward 1/1/2/3, damage ×1/1.1/1.2/1.3, rate, hp; `healDelay`, `healPerTick` (faqat 3-darajada) | ✅ qonun 02-5 (Generals'da XP qiymat, bizda o'ldirish soni — soddaroq, qonunda qayd) |
| Qurilayotgan binoni yo'q qilish XP bermaydi | ✅ |
| `training` yaxshilash: XP ×2 | ✅ (Generals: ProductionVeterancyLevel — tayyor chiqadi; bizniki farqli, qonun 03-3) |

## 4. Ko'rinmaslik va aniqlash

- `StealthUpdate`: StealthDelay (qayta yashirinish kechikishi), MoveThresholdSpeed, **taqiq shartlari**: ATTACKING, MOVING,
  USING_ABILITY, FIRING_*, TAKING_DAMAGE, RIDERS_ATTACKING, ONLY_WITH_BLACK_MARKET; do'stga shaffoflik 0.5–1.0; puls 30
  kadr; RevealDistanceFromTarget (nishonga shuncha yaqinlashsa ochiladi); OrderIdleEnemiesToAttackMeUponReveal; InnateStealth;
  GrantedBySpecialPower.
- `StealthDetectorUpdate`: DetectionRate, DetectionRange (0 = ko'rish masofasi), qo'shimcha KindOf shartlari; har Rate
  kadrda dushman+neytralni skanerlab DETECTED (Rate+1 kadr) qo'yadi; niqobni (disguise) yechadi.
- Hujum qonuniyligi: yashirin va aniqlanmagan nishonga hujum yo'q (IGNORING_STEALTH yoki niqoblanganga majburiy otish
  bundan mustasno).

| Bizda | Holat |
| --- | --- |
| `camouflage` qobiliyati → `effects.hidden`; otganda buziladi (`CAMOUFLAGE_BREAK.onFire`), `tower` aniqlovchi (`detectHidden`, 1 s) | ✅ 2026-12-20 |
| Qayta yashirinish kechikishi (StealthDelay), harakatda ochilish | 🟡 J-6 (qonun 02-10 ga "otgandan keyin N s yashirina olmaydi" bandi) |
| Niqoblanish (disguise), qora bozor sharti | ✖ fraksiyaga xos |

## 5. Ezish, konteynerlar, garnizon

- Ezish: `CrusherLevel` (0 = eza olmaydi) > `CrushableLevel`; ittifoqchi ezilmaydi; egasiz mashina eza olmaydi; birinchi
  tegishda 0-zarar CRUSH effekti, keyin FRONT/BACK/TOTAL nuqta, to'liq ezilsa HUGE zarar DEATH_CRUSHED. `SquishCollide`
  piyodani ezuvchi unga qarab yursa o'ldiradi. `DONT_AUTO_CRUSH_INFANTRY` bayrog'i.
- Konteynerlar: OpenContain (ContainMax, DamagePercentToUnits — o'lganda yo'lovchilarga, Allow/ForbidInsideKindOf,
  PassengersAllowedToFire, NumberOfExitPaths), **GarrisonContain** (max 10 joy; ichkaridagi GARRISONED bonus oladi, FIREPOINT
  nuqtalardan otadi; bino REALLYDAMAGED bo'lsa hamma chiqariladi; SUBDUED bo'lsa otolmaydi; IsEnclosingContainer bo'lsa
  ichkaridagi nishon bo'lmaydi; snaryadning GarrisonHitKillCount ichkaridagini o'ldiradi), Transport (Slots, ExitDelay,
  GoAggressiveOnExit), Tunnel (tarmoq; oxirgi tunnel o'lsa ichidagilar yo'q), Parachute, RiderChange, HealContain.

| Bizda | Holat |
| --- | --- |
| Ezish: tank piyodani ezadi (`crush` zarar turi, `ARMOR_TABLE` ustuni) | ✅ qonun 02-7 (darajalar soddalashgan: faqat tank/piyoda) |
| Garnizon (fuqaro binosiga piyoda kiritish) | ⏳ Q5 → 06-reja J-7 (GarrisonContain qoidalari bilan: 5 joy, REALLYDAMAGED chiqaradi) |
| Transport (CH-53 Germaniyada bor, umumiy transport Q5) | ⏳ Q5 |
| Tunnel, parashut, niqob | ✖ |

## 6. Holatlar va effektlar

- ObjectStatus (~45): UNDER_CONSTRUCTION, UNSELECTABLE, NO_ATTACK, AIRBORNE_TARGET, STEALTHED, DETECTED, CAN_STEALTH, SOLD,
  UNDERGOING_REPAIR, MASKED, IS_ATTACKING, IS_FIRING_WEAPON, IGNORING_STEALTH, IMMOBILE, DISGUISED, DEPLOYED, AFLAME, BURNED…
- Disabled turlari: HACKED, EMP, HELD, PARALYZED, UNMANNED, UNDERPOWERED, FREEFALL, SUBDUED, SCRIPT_DISABLED.
- EMP: mashina va binolar DisabledDuration; piyoda ta'sirlanmaydi; uchayotgan samolyot o'ladi (EMP_HARDENED bundan mustasno).
- Olov (`FlammableUpdate`): FlameDamageLimit 20 to'lsa AFLAME; AflameDamageAmount har AflameDamageDelay; BurnedDelay'dan
  keyin BURNED (qayta yonmaydi). Zahar: oxirgi zarar har interval takrorlanadi; davolash yo'qotadi.
- `FireWeaponWhenDamaged`, `SlowDeath` (vazn bilan tasodifiy), `FireWeaponWhenDead`, `CreateObjectDie` (vayrona).

| Bizda | Holat |
| --- | --- |
| `effects.frozen` (freeze = EMP analogi), `effects.hidden`, `effects.fortify`, `mobilize` | ✅ |
| Bomba strategik qurolining "yonib turgan zona"si (`world.fires`) = AFLAME zonasi | ✅ 2026-12-19 |
| EMP: samolyotni o'ldiradi, piyodaga ta'sir qilmaydi — bizda `freeze` hammaga | 🟡 J-8: qonun 03-5 da aniqlashtirish |

## 7. Mina va tuzoq

- `MinefieldBehavior`: DetonatedBy (ENEMIES|NEUTRAL), Regenerates, WorkersDetonate=false, NumVirtualMines, har portlash bir
  virtual mina, jon = qolgan/jami; zarar minalarni proporsional portlatadi, davolash tiklaydi; 0 → MASKED.
  Quruvchi va mina tozalovchi portlatmaydi. DemoTrap: yaqinlik/qo'lda rejim, do'st yaqin bo'lsa kutadi.
- Zarba to'lqini: taper = 1 − min(1, d/R) × (1 − TaperOff), gorizontal + teng vertikal kuch, stun.

| Bizda | Holat |
| --- | --- |
| `UPGRADES.mines` → bino burchaklariga `MINES.PER_BUILDING` 4 mina, TRIGGER 0.7, RADIUS 1.5, DAMAGE 160; faqat dushman portlatadi | ✅ qonun 02-11 |
| Quruvchi minani zararsizlantiradi (DISARM) | 🟡 J-9 |
| Zarba to'lqini (uloqtirish) | ✖ faqat ko'rinish effekti sifatida (zona) |

## 8. Havo kuchlari va snaryadlar

- `JetAIUpdate`: NeedsRunway, KeepsParkingSpaceWhenAirborne, TakeoffDistForMaxLift, MinHeight, ReturnToBaseIdleTime,
  OutOfAmmoDamagePerSecond (aerodromi yo'q bo'lsa aylanib jon yo'qotadi), holatlar: AwaitingRunway, Taxi, TakeoffOrLanding,
  ParkOrient, ReloadAmmo, ReturnForLanding, CirclingDeadAirfield. Vertolyot to'liq jon bo'lgach uchadi.
- Aerodrom (`ParkingPlaceBehavior`): NumRows×NumCols joy, HasRunways, HealAmountPerSecond; navbat joy band qiladi;
  PARKING_PLACES_FULL.
- Snaryad: `MissileAIUpdate` (FuelLifetime, IgnitionDelay, DistanceToTargetForLock, DetonateOnNoFuel, jammed bo'lsa
  sochiladi), `DumbProjectileBehavior` (Bezier yoy: FirstHeight, SecondHeight), `PointDefenseLaser` (ScanRate/Range,
  birlamchi/ikkilamchi KindOf — raketaga qarshi himoya), Countermeasures.

| Bizda | Holat |
| --- | --- |
| `JET` (AMMO 4, SHOTS_PER_PASS, FIRE_CONE, ORBIT, LAND), `JetFlight.js`, aerodrom `airfield` (Q4, 2026-12-19) | ✅ |
| Aerodrom joy soni (parking) va aerodrom yo'q bo'lsa jon yo'qotish | 🟡 J-10 |
| Snaryad yoyi (`Projectile.js` artilleriya) | ✅ ko'rinish |
| Raketaga qarshi lazer, countermeasures | ✖ |
