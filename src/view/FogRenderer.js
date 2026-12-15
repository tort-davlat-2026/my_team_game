// FogRenderer.js — tumanni chizish (egasi: o'qituvchi, xarita qismi).
// O'yinchi davlati uchun: hali ko'rilmagan joy — qora, ilgari ko'rilgan joy — qorong'i, hozir ko'rinadigan — ochiq.
// Kuzatuvchi rejimida (countryId = null) yoki tuman o'chiq bo'lsa (xarita.js: fogOfWar: false) — hech narsa chizmaydi.
// Usul: har plitka = 1 piksel bo'lgan kichik tekstura, TILE_SIZE marta kattalashtiriladi — chetlari yumshoq chiqadi.
import { TILE_SIZE, FOG, SKY } from '../sim/core/constants.js';

const TEXTURE_KEY = 'fog';
const ALPHA_MAX = 255;

export class FogRenderer {
  constructor(scene, ctx) {
    this.scene = scene;
    this.ctx = ctx;
    this.world = ctx.world;
    this.viewerId = ctx.countryId;
    this.image = null;
    this.lastTick = -1;

    if (!this.viewerId || !this.world.vision?.[this.viewerId]) return;

    const { width, height } = this.world.grid;
    if (scene.textures.exists(TEXTURE_KEY)) scene.textures.remove(TEXTURE_KEY);
    this.texture = scene.textures.createCanvas(TEXTURE_KEY, width, height);
    this.imageData = this.texture.context.createImageData(width, height);
    // Tuman rangi har pikselda bir xil, faqat shaffofligi o'zgaradi
    const r = (SKY.FOG_COLOR >> 16) & 0xff;
    const g = (SKY.FOG_COLOR >> 8) & 0xff;
    const b = SKY.FOG_COLOR & 0xff;
    const data = this.imageData.data;
    for (let i = 0; i < width * height; i++) {
      data[i * 4] = r;
      data[i * 4 + 1] = g;
      data[i * 4 + 2] = b;
    }
    this.alphaByState = {
      [FOG.HIDDEN]: Math.round(SKY.FOG_HIDDEN_ALPHA * ALPHA_MAX),
      [FOG.EXPLORED]: Math.round(SKY.FOG_EXPLORED_ALPHA * ALPHA_MAX),
      [FOG.VISIBLE]: 0,
    };
    this.image = scene.add.image(0, 0, TEXTURE_KEY).setOrigin(0, 0).setScale(TILE_SIZE);
    ctx.worldLayer.add(this.image);
    this.redraw();
  }

  /** Tuman massivini teksturaga ko'chiradi. */
  redraw() {
    const map = this.world.vision[this.viewerId];
    const data = this.imageData.data;
    for (let i = 0; i < map.length; i++) data[i * 4 + 3] = this.alphaByState[map[i]];
    this.texture.context.putImageData(this.imageData, 0, 0);
    this.texture.refresh();
  }

  /** Har kadr: yangi tik bo'lgandagina qayta chizadi (tuman tik oxirida o'zgaradi). */
  update() {
    if (!this.image || !this.world.vision) return;
    if (this.world.tick === this.lastTick) return;
    this.lastTick = this.world.tick;
    this.redraw();
  }

  destroy() {
    if (this.image) this.image.destroy();
    if (this.texture && this.scene.textures.exists(TEXTURE_KEY)) this.scene.textures.remove(TEXTURE_KEY);
  }
}
