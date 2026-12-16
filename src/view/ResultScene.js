// ResultScene.js — natija sahnasi: g'olib, ochkolar, qayta o'ynash (egasi: Fozil).
import Phaser from 'phaser';

export class ResultScene extends Phaser.Scene {
  constructor() {
    super('ResultScene');
  }

  /** @param {{winner:string|null, reason:'conquest'|'timeout', scores:object, tick:number, seed:number, mode:string, countryId:string|null}} data */
  create(data) {
    // STUB: Fozil almashtiradi
    const lines = [`G'olib: ${data.winner ?? '-'} (${data.reason})`, ''];
    for (const [id, s] of Object.entries(data.scores ?? {})) lines.push(`${id}: ${s}`);
    lines.push('', 'Bosing — menyuga qaytish');
    this.add.text(this.scale.width / 2, this.scale.height / 2, lines.join('\n'), {
      fontFamily: 'sans-serif', fontSize: '22px', color: '#e5e7eb', align: 'center',
    }).setOrigin(0.5);
    this.input.once('pointerdown', () => this.scene.start('MenuScene'));
  }
}
