// Sound.js — ovoz rejissyori (egasi: o'qituvchi, yadro ko'rinishi). Qoidalar: .claude/skills/oyin-dizayni (Ovoz).
// Hodisalarni tinglaydi va ovoz chaladi: joyga bog'liq (kameradan uzoqlashsa pasayadi, chap/o'ng), bir vaqtda
// cheklangan son, ketma-ket oraliq; e'lonchi — ustuvorlik navbati (qonun 04, 8-band). Simulyatsiyani o'zgartirmaydi.
// M — ovozni o'chirish/yoqish (brauzerda eslab qolinadi).
import { EVENTS } from '../../sim/core/Events.js';
import { COMMANDS, REJECT } from '../../sim/core/Commands.js';
import { SOUNDS, SOUND_BUS } from './library.js';
import { soundKey } from './Media.js';

const STORAGE_KEY = 'tort-davlat-ovoz';

/** Joyga bog'liq ovoz: ekran markazidan shuncha "ekran yarmi"dan keyin eshitilmaydi. */
const HEAR_RANGE = 1.6;
const PAN_MAX = 0.75;
/** Kuzatuvchi rejimida jang ovozi pastroq (xarita to'liq ko'rinadi — shovqin ko'p). */
const OBSERVE_COMBAT = 0.55;

/**
 * Sof funksiya (test qilinadi): ovoz chalinsinmi va qanday balandlikda/tomonda.
 * @param {object} def — SOUNDS dagi ta'rif
 * @param {{x:number,y:number,width:number,height:number}|null} view — kamera ko'rayotgan dunyo to'rtburchagi
 * @param {number|undefined} x  @param {number|undefined} y — ovoz manbai (joyga bog'liq bo'lmasa — yo'q)
 * @returns {{volume:number, pan:number}|null} null — eshitilmaydi
 */
export function spatialize(def, view, x, y) {
  if (!def.positional || x === undefined || y === undefined || !view) return { volume: 1, pan: 0 };
  const hw = view.width / 2;
  const hh = view.height / 2;
  const dx = (x - (view.x + hw)) / hw;
  const dy = (y - (view.y + hh)) / hh;
  const d = Math.max(Math.abs(dx), Math.abs(dy));
  if (d > HEAR_RANGE) return null;
  // Ekran ichida — to'liq; chetdan tashqarida — chiziqli pasayadi
  const volume = d <= 1 ? 1 : 1 - (d - 1) / (HEAR_RANGE - 1);
  const pan = Math.max(-PAN_MAX, Math.min(PAN_MAX, dx * PAN_MAX));
  return { volume, pan };
}

/**
 * Sof funksiya (test qilinadi): e'lonchi navbatidan keyingisi. Eskirganlar tashlanadi, eng yuqori ustuvorlik birinchi
 * (teng bo'lsa — avval kelgani).
 * @param {{name:string, priority:number, at:number}[]} queue  @param {number} now (ms)
 */
export function nextAnnouncement(queue, now) {
  const fresh = queue.filter((a) => now - a.at <= (SOUNDS[a.name]?.expireMs ?? 0));
  fresh.sort((a, b) => b.priority - a.priority || a.at - b.at);
  return { next: fresh[0] ?? null, rest: fresh.slice(1) };
}

export class SoundDirector {
  /** @param {Phaser.Scene} scene  @param {object} ctx — GameScene.ctx */
  constructor(scene, ctx) {
    this.scene = scene;
    this.ctx = ctx;
    this.enabled = !scene.sound.noAudio;
    this.settings = this.loadSettings();
    this.voices = new Map(); // nom → chalinayotgan ovozlar
    this.lastAt = new Map(); // nom → oxirgi chalingan vaqt (ms)
    this.queue = []; // e'lonchi navbati
    this.speaking = null; // hozir gapirayotgan e'lon
    this.lastSelection = '';
    this.buildingHp = new Map(); // o'z binolari jon (hujum bilinishi uchun)
    this.toast = null;
    this.player = ctx.countryId;

    const ev = ctx.sim.events;
    const mine = (id) => this.player && id === this.player;
    this.offs = [
      ev.on(EVENTS.BUILDING_PLACED, (e) => mine(e.owner) && this.play('ui-joylash')),
      ev.on(EVENTS.BUILDING_COMPLETED, (e) => mine(e.owner) && this.play('bino-tayyor')),
      ev.on(EVENTS.UNIT_CREATED, (e) => mine(e.owner) && this.play('ui-tayyor')),
      ev.on(EVENTS.BUILDING_SOLD, (e) => mine(e.owner) && this.play('ui-pul')),
      ev.on(EVENTS.WELL_CAPTURED, (e) => mine(e.owner) && this.play('quduq-olindi')),
      ev.on(EVENTS.BUILDING_DESTROYED, (e) => mine(e.owner) && e.type !== 'wall' && this.announce('ogoh-bino-yoqotildi')),
      ev.on(EVENTS.COMMAND_REJECTED, (e) => {
        if (!mine(e.countryId)) return;
        if (e.reason === REJECT.NOT_ENOUGH_MONEY) this.announce('ogoh-pul-yetmaydi');
        else this.play('ui-xato');
      }),
      ev.on(EVENTS.POWER_CHANGED, (e) => mine(e.countryId) && e.used > e.produced && this.announce('ogoh-energiya-kam')),
      ev.on(EVENTS.SUPERWEAPON_BUILT, e => !mine(e.owner) && this.announce('ogoh-strategik')),
      ev.on(EVENTS.SUPERWEAPON_READY, e => mine(e.owner) ? this.play('ui-tayyor') : this.announce('ogoh-strategik')),
      ev.on(EVENTS.SUPERWEAPON_FIRED, e => mine(e.owner) ? this.play('ui-buyruq') : this.announce('ogoh-strategik')),
      ev.on(EVENTS.ABILITY_USED, (e) => {
        if (this.player === e.owner) return;
        if (e.ability === 'airStrike') this.announce('ogoh-havo');
        else if (this.player) this.announce('ogoh-strategik');
      }),
      ev.on(EVENTS.GAME_OVER, (e) => {
        const won = !this.player || e.winner === this.player;
        this.announce(won ? 'galaba' : 'maglubiyat');
      }),
    ];

    // O'yinchi buyruqlari: qabul qilinishi bilan "tasdiq" ovozi (sim o'zgarmaydi — faqat kuzatamiz)
    this.originalIssue = null;
    if (this.player) {
      const sim = ctx.sim;
      this.originalIssue = sim.issueCommand;
      sim.issueCommand = (countryId, cmd) => {
        if (countryId === this.player) this.onPlayerCommand(cmd);
        return this.originalIssue.call(sim, countryId, cmd);
      };
    }

    this.onKeyM = () => this.toggleMute();
    scene.input.keyboard?.on('keydown-M', this.onKeyM);
  }

  loadSettings() {
    try {
      const s = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}');
      return { muted: !!s.muted, volume: Number.isFinite(s.volume) ? Math.max(0, Math.min(1, s.volume)) : 0.8 };
    } catch {
      return { muted: false, volume: 0.8 };
    }
  }

  saveSettings() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.settings));
    } catch {
      // Brauzer saqlashga ruxsat bermasa — faqat shu o'yinda
    }
  }

  toggleMute() {
    this.settings.muted = !this.settings.muted;
    this.saveSettings();
    if (this.settings.muted) {
      this.queue.length = 0;
      this.scene.sound.stopAll();
    }
    this.showToast(this.settings.muted ? 'Ovoz: o\'chiq (M)' : 'Ovoz: yoqiq (M)');
  }

  showToast(text) {
    this.toast?.destroy();
    this.toast = this.scene.add.text(this.scene.scale.width / 2, 56, text, {
      fontFamily: 'monospace', fontSize: '14px', color: '#e5e7eb', backgroundColor: '#000000aa', padding: { x: 8, y: 4 },
    }).setOrigin(0.5, 0);
    this.ctx.uiLayer.add(this.toast);
    const t = this.toast;
    this.scene.time.delayedCall(1400, () => t.destroy());
  }

  onPlayerCommand(cmd) {
    switch (cmd?.type) {
      case COMMANDS.MOVE: this.play('ui-buyruq'); break;
      case COMMANDS.ATTACK:
      case COMMANDS.ATTACK_MOVE: this.play('ui-hujum'); break;
      case COMMANDS.PRODUCE:
      case COMMANDS.CANCEL:
      case COMMANDS.STOP:
      case COMMANDS.REPAIR: this.play('ui-tugma'); break;
      case COMMANDS.SELL: this.play('ui-ochish'); break;
      default: break;
    }
  }

  /** Bus balandligi (kuzatuvchida jang pastroq). */
  busVolume(bus) {
    const base = SOUND_BUS[bus] ?? 1;
    return bus === 'combat' && !this.player ? base * OBSERVE_COMBAT : base;
  }

  /**
   * Ovoz chalish. x, y — joyga bog'liq ovoz uchun (dunyo px). Cheklovlar: maxVoices, gapMs, eshitilish masofasi.
   * @returns {boolean} chalindimi
   */
  play(name, x, y) {
    const def = SOUNDS[name];
    if (!def || !this.enabled || this.settings.muted) return false;
    const now = this.scene.time.now;
    if (now - (this.lastAt.get(name) ?? -1e9) < (def.gapMs ?? 0)) return false;
    const list = (this.voices.get(name) ?? []).filter((s) => s.isPlaying);
    if (list.length >= (def.maxVoices ?? 1)) return false;
    const sp = spatialize(def, this.ctx.camera?.getViewRect?.() ?? this.scene.cameras.main.worldView, x, y);
    if (!sp) return false;
    const files = def.files.filter((file) => this.scene.cache.audio.exists(soundKey(file)));
    if (!files.length) return false;
    const file = files[Math.floor(Math.random() * files.length)];
    const key = soundKey(file);
    const volume = def.volume * this.busVolume(def.bus) * this.settings.volume * sp.volume;
    if (volume <= 0.01) return false;
    const detune = def.detune ? Math.round((Math.random() * 2 - 1) * def.detune) : 0;
    const snd = this.scene.sound.add(key, { volume, detune });
    if (sp.pan && 'pan' in snd) snd.pan = sp.pan;
    snd.once('complete', () => snd.destroy());
    snd.once('stop', () => snd.destroy());
    snd.play();
    list.push(snd);
    this.voices.set(name, list);
    this.lastAt.set(name, now);
    return true;
  }

  /** E'lonchi: ustuvorlik bo'yicha navbat; bir xil e'lon repeatMs dan oldin takrorlanmaydi. */
  announce(name) {
    const def = SOUNDS[name];
    if (!def || !this.enabled || this.settings.muted) return;
    const now = this.scene.time.now;
    if (def.repeatMs && now - (this.lastAt.get(name) ?? -1e9) < def.repeatMs) return;
    if (this.queue.some((a) => a.name === name)) return;
    this.queue.push({ name, priority: def.priority ?? 1, at: now });
  }

  /** Har kadr: e'lonchi, tanlov ovozi, baza hujumda. */
  update() {
    if (!this.enabled) return;
    const now = this.scene.time.now;
    // 1) E'lonchi: bittasi tugamaguncha keyingisi kutadi
    if (!this.speaking || !this.speaking.isPlaying) {
      this.speaking = null;
      const { next, rest } = nextAnnouncement(this.queue, now);
      this.queue = rest;
      if (next) {
        this.lastAt.delete(next.name); // gapMs e'longa taalluqli emas
        if (this.play(next.name)) {
          const list = this.voices.get(next.name);
          this.speaking = list[list.length - 1];
        }
        this.lastAt.set(next.name, now);
      }
    }
    if (!this.player) return;
    // 2) Tanlov o'zgarsa — qisqa "tanlandi" ovozi
    const ids = this.scene.selection?.selectedIds ?? [];
    const sig = ids.length ? `${ids.length}:${ids[0]}` : '';
    if (sig && sig !== this.lastSelection) this.play('ui-tanlash');
    this.lastSelection = sig;
    // 3) O'z binosi jon yo'qotsa — "bazamiz hujumda" (qonun 04, 8-band: ustuvorlik 7)
    let hit = false;
    const seen = new Set();
    for (const b of this.ctx.world.buildingsOf(this.player)) {
      seen.add(b.id);
      const prev = this.buildingHp.get(b.id);
      if (prev !== undefined && b.hp < prev && b.completed) hit = true;
      this.buildingHp.set(b.id, b.hp);
    }
    for (const id of this.buildingHp.keys()) if (!seen.has(id)) this.buildingHp.delete(id);
    if (hit) this.announce('ogoh-baza-hujumda');
  }

  destroy() {
    for (const off of this.offs) off();
    if (this.originalIssue) this.ctx.sim.issueCommand = this.originalIssue;
    this.scene.input.keyboard?.off('keydown-M', this.onKeyM);
    this.toast?.destroy();
    for (const list of this.voices.values()) for (const s of list) if (!s.pendingRemove) s.destroy();
    this.voices.clear();
  }
}
