// International equipment available in Germany's custom game roster.
// Values are game balance parameters.
function vehicle(name, plant, cost, hp, damage, range, speed, buildTime, extra = {}) {
  return Object.freeze({
    name, plant, cost, hp, damage, range, speed, buildTime, archetype: 'vehicle',
    naval: plant === 'port', airborne: plant === 'techCenter',
    damageType: 'armorPiercing', ...extra,
  });
}
const tank = (name, ...stats) => vehicle(name, 'factory', ...stats, { heavyTank: true });
const aircraft = (name, ...stats) => vehicle(name, 'techCenter', ...stats, { damageType: 'missile', jet: true });
const submarine = (name, ...stats) => vehicle(name, 'port', ...stats, { submarine: true, damageType: 'missile' });

export const ARSENAL = Object.freeze({
  abrams: tank('M1A2 SEP v3 Abrams', 490, 760, 52, 6, 1.15, 20),
  leopard8: tank('Leopard 2A8', 550, 820, 58, 6, 1.2, 23),
  k2: tank('K2 Black Panther', 440, 590, 47, 6, 1.75, 18),
  armata: tank('T-14 Armata', 580, 680, 62, 7, 1.25, 25),
  himars: vehicle('M142 HIMARS', 'factory', 640, 280, 84, 12, 1.6, 26,
    { minRange: 3, projectiles: 6, splash: 1.6, damageType: 'explosion' }),

  ford: vehicle('USS Gerald R. Ford', 'port', 1550, 1700, 68, 12, 0.85, 48,
    { requires: Object.freeze(['techCenter']), damageType: 'missile' }),
  zumwalt: vehicle('USS Zumwalt', 'port', 910, 1050, 80, 11, 1.4, 34),
  type055: vehicle('Type 055', 'port', 870, 1180, 76, 10, 1.55, 33, { damageType: 'missile' }),
  virginia: submarine('Virginia Class', 740, 590, 64, 9, 1.9, 28),
  yasen: submarine('Yasen-M Class', 810, 700, 72, 9, 1.65, 31),

  f22: aircraft('F-22 Raptor', 840, 355, 81, 9, 4.6, 31),
  f35: aircraft('F-35 Lightning II', 760, 390, 74, 8, 3.9, 28),
  su57: aircraft('Su-57 Felon', 790, 420, 78, 8, 4.2, 30),
  j20: aircraft('Chengdu J-20', 820, 340, 76, 10, 4.1, 32),
  b21: vehicle('B-21 Raider', 'techCenter', 1150, 500, 115, 7, 2.9, 42,
    { splash: 2.4, damageType: 'explosion', jet: true }),
});

export const arsenalAt = plant => Object.keys(ARSENAL).filter(id => ARSENAL[id].plant === plant);
