// Rng.js — urug'li (seeded) tasodifiy sonlar generatori, mulberry32 algoritmi (egasi: Savron).
// Simulyatsiyada tasodif FAQAT shu yerdan (world.rng) olinadi. Bir xil urug' → bir xil ketma-ketlik.

export class Rng {
  /** @param {number} seed — butun son urug' */
  constructor(seed) {
    // Urug'ni 32-bitli musbat songa keltiramiz
    this.state = (Number(seed) >>> 0) || 1;
  }

  /** Keyingi son [0, 1) oralig'ida. */
  next() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** a dan b gacha (ikkalasi ham kiradi) butun son. */
  int(a, b) {
    return a + Math.floor(this.next() * (b - a + 1));
  }

  /** Massivdan tasodifiy element (bo'sh massivda undefined). */
  pick(arr) {
    if (arr.length === 0) return undefined;
    return arr[Math.floor(this.next() * arr.length)];
  }
}
