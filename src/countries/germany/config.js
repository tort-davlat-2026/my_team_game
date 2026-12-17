export default {
  id: 'germany',
  superweapon: 'zalp',
  name: 'Germaniya',
  colors: { primary: '#ffb020', secondary: '#303944' },
  emblem: 'circle',
  extraProduction: { barracks: ['builder'], supplyCenter: ['builder'], factory: ['collector'] },
  modifiers: {
    infantry: { hp: 0, damage: 0, speed: 0, range: 0, cost: 0 },
    tank: { hp: 15, damage: 0, speed: -10, range: 0, cost: 10 },
    artillery: { hp: 0, damage: 15, speed: 0, range: 0, cost: 10 },
  },
  special: {
    name: 'Blitz-7', archetype: 'vehicle', producedAt: 'factory',
    hp: 520, damage: 38, range: 6, speed: 1.1, buildTime: 16,
    vsInfantry: 0.65, vsVehicle: 1.45, vsBuilding: 1,
  },
  ability: { type: 'fortify', repair: 35, armor: 30 },
  aiPersonality: {
    aggression: 0.4, expandPriority: 0.65,
    preferredUnits: ['artillery', 'special', 'tank'], attackWhenArmyValue: 1350,
  },
};
