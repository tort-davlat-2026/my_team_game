// AIController.js — AI raqib (egasi: Fozil).

export class AIController {
  /**
   * @param {string} countryId
   * @param {{aggression:number, expandPriority:number, preferredUnits:string[], attackWhenArmyValue:number}} personality
   * @param {'easy'|'normal'|'hard'} [difficulty='normal']
   */
  constructor(countryId, personality, difficulty = 'normal') {
    this.countryId = countryId;
    this.personality = personality;
    this.difficulty = difficulty;
  }

  /**
   * Har tik chaqiriladi. Tasodif kerak bo'lsa — faqat urug'li Rng (Math.random taqiqlangan).
   * @param {object} view — sim.getView(countryId)
   * @returns {object[]} buyruqlar (CONTRACTS.md, "Buyruqlar")
   */
  onTick(view) {
    // STUB: Fozil almashtiradi
    void view;
    return [];
  }
}
