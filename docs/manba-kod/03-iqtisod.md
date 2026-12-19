# 03 — Iqtisod, qurilish, ishlab chiqarish, energiya, texnologiya, g'alaba

Manba: `Source/Common/RTS/` (Money, Energy, Player, Science, SpecialPower, ResourceGatheringManager), `GameLogic/Object/Update/`
(DozerAIUpdate, SupplyTruckAIUpdate, SupplyWarehouseDockUpdate, SupplyCenterDockUpdate, ProductionUpdate, PowerPlantUpdate,
AutoDepositUpdate), `GameLogic/System/` (BuildAssistant, RankInfo, CrateSystem), `ScriptEngine/VictoryConditions.cpp`.
Qonun: [01-iqtisod](../qonun/01-iqtisod.md), [03-texnologiya](../qonun/03-texnologiya.md). Bizda: `src/sim/economy/`.

## 1. Pul va ta'minot

- `Money`: musbat butun son; yechish = min(x, bor) — hech qachon manfiy emas; o'yinchi o'lsa 0.
- **Ombor** (`SupplyWarehouseDockUpdate`): StartingBoxes, DeleteWhenEmpty; har dock harakatida **1 quti**; yuk mashinasi
  MaxBoxes; qiymat = qutilar × `ValuePerSupplyBox` (kodda 100). Ombor REALLYDAMAGED bo'lsa qabul qiladi, lekin kirgizmaydi.
- **Markaz** (`SupplyCenterDockUpdate`): hammasini birdan tushiradi; qiymat = quti × ValuePerSupplyBox + yaxshilash bonusi.
- **Yig'uvchi AI** (`SupplyTruckAIUpdate`): MaxBoxes, SupplyCenterActionDelay, SupplyWarehouseActionDelay,
  SupplyWarehouseScanDistance. Qoida: quti > 0 → eng yaxshi markaz, aks holda eng yaxshi ombor; yo'q → yig'ilish (markaz →
  shtab → istalgan do'st). Yuklash = MaxBoxes × WarehouseDelay, tushirish = 1 CenterDelay. `ResourceGatheringManager`:
  narx = masofa²; bo'sh/begona/yo'li yo'q = cheksiz; omborlar faqat skan masofasida, markazlar cheksiz. Dock navbati:
  NumberApproachPositions, bir vaqtda bitta faol.
- **Quduq** (`AutoDepositUpdate`): DepositTiming, DepositAmount, InitialCaptureBonus, UpgradedBoost; egallangan va qurilgan
  bo'lsa. **Bounty**: o'ldirilgan birlik narxining foizi. **Hacker**: Unpack/Pack, CashUpdateDelay, veteranlikka qarab pul.
  **Crate**lar: Money, Salvage (zirh → qurol → daraja → pul), Unit, Veterancy, Heal, Shroud, Sabotage.

| Bizda | Holat |
| --- | --- |
| `SUPPLY`: BOX_VALUE 20, BOXES big/pile/small 400/150/50, COLLECTOR_BOXES 4, BOX_LOAD 0.5 s, UNLOAD 2 s; `Workers.js` yig'uvchi; `SUPPLY_CENTER_GAP` | ✅ qonun 01-7…9 (quti 1 ta emas, 4 talik yuk — tezroq, qonunda qayd) |
| Yig'uvchi manba tanlashi: masofa² narxi, markaz cheksiz, ombor skan masofasi | 🟡 I-1: `WORKER_RETRIES` bor, "narx = masofa²" va bo'sh omborni tashlash — tekshirish |
| Quduq: `WELL_PAYOUT`/`WELL_PAYOUT_SECONDS`, `WELL_CAPTURE_BONUS`, `WELL_CAPTURE_RADIUS/SECONDS` | ✅ 01-10 |
| Daromad binosi `incomeBuilding` (`INCOME_BUILDING_INTERVAL/PAYOUT`) = hacker/qora bozor analogi | ⏳ Q4 (01-12) I-2 |
| Bounty, crate'lar | ✖ (crate — ixtiyoriy Q5+ g'oya, qonun-taklif) |

## 2. Qurilish (DozerAIUpdate, BuildAssistant)

- Quruvchi vazifalari: BUILD / REPAIR / FORTIFY; RepairHealthPercentPerSecond; BoredTime/Range (bekor turgan quruvchi
  yaqindagi shikastlangan binoni o'zi tuzatadi).
- Joylashda **to'liq narx** yechiladi; bino UNDER_CONSTRUCTION, jon 1, foiz 0, relyef tekislanadi. Dock nuqtasida har kadr
  +100/calcTimeToBuild foiz, jon += max/kadrlar; tugagach energiya qo'shiladi. **Bitta quruvchi** (ikkinchisi chiqib
  ketadi). Bekor → to'liq qaytim. Ta'mir bepul, bir davolovchi, to'lganda to'xtaydi.
- Narx = BuildCost × (1 + shablon%) × KindOf% (CostModifierUpgrade) × handicap. Vaqt = BuildTime × 30 × handicap × (1 + %) ×
  **energiya jarimasi** × ko'p-zavod omili.
- **Joylash qonuniyligi** (`isLocationLegalToBuild`) tartibi va kodlari: xarita chegarasi → tuman to'liq ochiq (SHROUD) →
  obyekt ustma-ust (OBJECTS_IN_THE_WAY; daraxt, mina, inert, aniqlanmagan yashirin e'tiborga olinmaydi; band ittifoqchi,
  qimirlamas, dushman to'sadi; zavod oldida chiqish to'rtburchagi FactoryExitWidth; AI +3 katak) → ta'minot chegarasi
  (TOO_CLOSE_TO_SUPPLIES, CANNOT_BUILD_NEAR_SUPPLIES bayrog'i, SupplyBuildBorder) → yo'l ochiqligi (NO_CLEAR_PATH) → relyef
  (RESTRICTED_TERRAIN: suv/jar/taqiq plitka; NOT_FLAT_ENOUGH: balandlik farqi > AllowedHeightVariationForBuilding).
- `canMakeUnit` kodlari: OK, NO_PREREQ, NO_MONEY, FACTORY_IS_DISABLED, QUEUE_FULL, PARKING_PLACES_FULL, MAXED_OUT_FOR_PLAYER.
- **Sotish**: 1.5 s "iskala" kutish, keyin foiz 100/(3 s × 30) har kadr pasayadi; ≤ −50% da qaytim = RefundValue yoki
  narx × SellPercentage; navbat bekor+qaytim; ichkaridagilar chiqariladi.

| Bizda | Holat |
| --- | --- |
| `builder` birligi, `BUILDER_REACH`, `BUILD_TIME_DIVISOR`, bitta quruvchi, to'liq narx oldindan, `CANCEL_REFUND_RATIO`, `REPAIR_RATE/REACH` bepul | ✅ 01-2…6, 01-16 |
| Rad sabablari `commandRejected.reason`: outOfBounds, blocked, notExplored, nearSupply, noPath, notShore, noBuilder, noHq, notEnoughMoney, notUnlocked… = LegalBuildCode + CanMakeType | ✅ (CONTRACTS §6) — tartib Generals'dek: chegara → tuman → to'siq → ta'minot → yo'l → relyef |
| Zavod oldida chiqish joyi bo'sh bo'lishi (FactoryExitWidth) | 🟡 I-3 |
| Bekor quruvchi yaqindagi binoni o'zi tuzatadi (Bored) | 🟡 I-4 (AI uchun foydali) |
| Sotish: `SELL_SECONDS`, `SELL_REFUND_RATIO`; AI sotishi | ✅ / ⏳ (AI sotish — 06 bob) |

## 3. Ishlab chiqarish (ProductionUpdate)

- MaxQueueEntries **9**; QuantityModifier (bir narxga N dona); eshik animatsiyasi; narx navbatga qo'yishda; o'yinchi
  yaxshilashi istalgan binoda bir marta; bekor → to'liq qaytim; bino o'lsa/sotilsa hammasi bekor+qaytim.
  foiz = kadr / calcTimeToBuild har kadr qayta hisoblanadi (energiya o'zgarishi darhol ta'sir qiladi). Chiqish eshik orqali,
  bo'sh bo'lmasa kutadi. Ruxsat yo'qolsa navbatdagi bekor (quruvchi bundan mustasno).
- **Kam energiya**: ratio = min(1, prod/cons); penalty = 1 − (1 − ratio) × LowEnergyPenaltyModifier; [Min, Max] oralig'iga
  qisiladi; buildTime /= penalty. Ko'p zavod omili (har qo'shimcha zavod). Yaxshilash vaqti jarimasiz.
- Chiqish turlari: Default (UnitCreatePoint, NaturalRallyPoint), Queue (ExitDelay, InitialBurst), SpawnPoint (bone),
  SupplyCenter. **Tur chegarasi** `MaxSimultaneousOfType` (tirik + navbatdagi), **global birlik chegarasi YO'Q**.
- Aerodrom: NumRows×NumCols joy, navbat joy band qiladi; PARKING_PLACES_FULL.

| Bizda | Holat |
| --- | --- |
| `PRODUCTION_QUEUE_MAX`, `queueUnit/cancelUnit`, to'liq qaytim, `UNIT_STATS[*].requires` | ✅ 01-14, 03-2 |
| `POWER.MIN_RATE 0.5 / MAX_RATE 0.8` — bizning jarima formulasi soddaroq (Generals: chiziqli modifikator bilan) | ✅ 01-13 |
| Yig'ilish nuqtasi (rally point) | ⏳ I-5 (CONTRACTS §6 `SET_RALLY`) |
| `UNIT_CAP 60` global chegara — Generals'da yo'q, bizda unumdorlik uchun ataylab (qonun 01-17) | ✅ farq qayd |
| Turga chegara (strategik qurol 1 ta, maxsus birlik) | ✅ 03-9 |

## 4. Energiya (Energy, PowerPlantUpdate)

- Shablon EnergyProduction ± → ishlab chiqarish / iste'mol; faqat qurilgan bino hisobga; o'chirilgan ishlab chiqaruvchi
  hisoblanmaydi, iste'molchi hisoblanadi. Yetarli = prod ≥ cons.
- **Brownout**: radar o'chadi; har KINDOF_POWERED obyekt DISABLED_UNDERPOWERED (maxsus kuch taymeri to'xtaydi, update
  modullari to'xtaydi, zavod ishlamaydi, minora otmaydi); ishlab chiqarish jarimasi. PowerPlantUpgrade / Overcharge
  EnergyBonus qo'shadi; overcharge jon yo'qotadi (HealthPercentToDrainPerSecond).

| Bizda | Holat |
| --- | --- |
| `powerPlant`, `BUILDING_STATS[*].power` ±, `powerChanged` hodisasi, kam energiya → qurilish sekin, minora otmaydi (`noPower`) | ✅ 01-13 |
| Kam energiyada strategik qurol taymeri to'xtaydi, radar (minimap) o'chadi | 🟡 I-6 |
| `boost` yaxshilashi = PowerPlantUpgrade (+5) | ✅ |

## 5. Yaxshilash, fan, unvon (Upgrade, Science, RankInfo)

- Upgrade: Type PLAYER/OBJECT, BuildTime, BuildCost; modullar TriggeredBy / ConflictsWith / RemovesUpgrades; 21 modul turi
  (Armor, CostModifier, ExperienceScalar, GrantScience, LocomotorSet, MaxHealth, PowerPlant, Radar, StatusBits, Stealth,
  WeaponBonus, WeaponSet, ReplaceObject, CommandSet…). Veteranlik darajalari — ichki obyekt-yaxshilash.
- Science: PrerequisiteSciences, SciencePurchasePointCost, IsGrantable; sotib olish sharti: yo'q + shartlar bor + narx ≤
  ochko; fan olinishi bilan mos maxsus kuch darhol READY.
- Rank: har daraja RankName, SkillPointsNeeded, SciencesGranted, SciencePurchasePointsGranted; 1-darajadan boshlanadi;
  ochko o'ldirish (SkillPointValue), qobiliyat ishlatish (SkillPointsForTriggering), skript, boshlang'ich bonusdan;
  rankLevelLimit chegara. Interfeys: 1/3/8 darajali tugma to'plamlari.

| Bizda | Holat |
| --- | --- |
| `UPGRADES` 6 ta (capture, boost, ammunition, training, composite, mines): bino, narx, vaqt, effekt; `RESEARCH` buyrug'i, `country.upgrades` | ✅ 03-3 (ConflictsWith yo'q — kerak emas) |
| General unvoni (`country.rank`, ochko o'ldirishdan), kuchlar menyusi (`BUY_POWER`, `USE_POWER`, `GENERAL_POWERS`) | ⏳ Q4 → 06-reja T-1 (eng katta yadro vazifasi) |
| Hozirgi `config.ability` (Q tugmasi) = 1-daraja kuchi | ✅ |

## 6. Maxsus kuchlar va strategik qurol (SpecialPower)

- Shablon: ReloadTime, RequiredScience, PublicTimer, DetectionTime, SharedSyncedTimer, ViewObjectDuration/Range,
  RadiusCursorRadius, ShortcutPower. Modul: StartsPaused, ScriptedOnly. Sinflar: OCLSpecialPower (obyekt yaratish:
  EDGE_NEAR_SOURCE/TARGET/AT/ABOVE/FARTHEST), CashHack, SpyVision, Defector, CashBounty, CleanupArea, FireWeaponPower
  (MaxShots), Demoralize, SpecialAbility (+SpecialAbilityUpdate: masofa, tayyorlanish/yig'ilish, FlipOwnerAfter = egallash).
- Superqurol modullari: ParticleUplinkCannon (fazalar tayyor kadrdan orqaga rejalashtiriladi, DamagePerSecond,
  TotalFiringTime), MissileLauncherBuilding (eshik tayyor − DoorOpenTime da ochiladi), SpectreGunship, NeutronMissile.
- Taymer: ready = now + ReloadTime; yangi bino qurilishi bitgach boshlanadi; o'chirilganda foiz saqlanib pauza;
  SharedSyncedTimer — bir o'yinchi bir shablon uchun bitta tayyor kadr; shortcut eng tayyor binoni tanlaydi.
  **PublicTimer** binolari HAMMA o'yinchiga nom + mm:ss ko'rsatiladi, tayyor bo'lsa yonib-o'chadi, EVA o'z/ittifoq/dushman.

| Bizda | Holat |
| --- | --- |
| `SUPERWEAPONS` (nur / zalp / bomba), `world.superweapons`, `superweaponBuilt/Ready/Fired` hodisalari, ochiq taymer HUD'da, `SUPERWEAPON_REVEAL`, `SUPERWEAPON_KILLS_SUPERWEAPON`, bomba olovi | ✅ 03-7, 03-8, 04-11 |
| `ABILITY_TEMPLATES` 5 tur (airStrike, freeze, camouflage, mobilize, fortify), `ABILITY_MIN_COOLDOWN_SECONDS`, `useAbility` | ✅ |
| Kuchlar menyusi: bir necha kuch, unvon bilan ochiladi, umumiy "shared" taymer | ⏳ T-1 |
| Kam energiyada taymer pauza | 🟡 I-6 |

## 7. G'alaba, mag'lubiyat, egallash

- `VictoryConditions`: NOBUILDINGS|NOUNITS standart → tirik obyekt qolmasa mag'lub (snaryad, INERT, mina hisobga olinmaydi);
  faqat NOBUILDINGS → MP_COUNT_FOR_VICTORY binolar yo'q bo'lsa. Mag'lubiyatda xarita ochiladi, `killPlayer` (hamma obyekt
  o'ladi, pul 0), texno-binolar neytralga. G'alaba — qolganlar o'zaro ittifoqchi bo'lsa. **Vaqt chegarasi yo'q.**
- Egallash (`ActionManager::canCapture`): nishon qurilmayotgan, sotilmayotgan, tumanda emas, aniqlanmagan yashirin emas;
  dushman yoki CAPTURABLE; ichida ko'rinadigan garnizon bo'lsa to'sadi; piyoda `SpecialAbilityUpdate` orqali. Texno-binolar
  o'lganda neytralga qaytadi: neft (AutoDeposit), shifoxona (AutoHeal radius), ta'mirxona (RepairDock), kuch maydoni (OCL taymer).

| Bizda | Holat |
| --- | --- |
| `countryEliminated` (shtab + binolar yo'q), `gameOver`, `MAX_GAME_SECONDS` vaqt chegarasi + `WELL_SCORE` ochko — **bizning qo'shimcha** (turnir uchun) | ✅ 03-10, 03-11 |
| Quduq egallash `CAPTURE` (`capture` yaxshilashi, `CAPTURE_RESEARCH`) | ✅ 02-9 qisman |
| Dushman binosini egallash | ⏳ Q5 → J-11 (canCapture shartlari bilan) |
| Neytral shifoxona / ta'mirxona | ⏳ Q5 (05-6) |
