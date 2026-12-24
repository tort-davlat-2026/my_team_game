// GameScene.js — asosiy o'yin sahnasi (egasi: Savron).
// Simulyatsiyani accumulator bilan yurgizadi (x1/x2/x5/x10, pauza), ko'rinish modullarini yaratadi va yangilaydi.
import { advanceFrame } from './advanceFrame.js';
import Phaser from 'phaser';
import { Simulation } from '../sim/core/Simulation.js';
import { EVENTS } from '../sim/core/Events.js';
import { spawnStressArmy, spawnAirShow } from '../sim/core/debug.js';
import { COUNTRY_IDS, ONLINE, TICK_MS, VIEW, MAP_PX, TILE_SIZE, COLORS, BASE_SIZE } from '../sim/core/constants.js';
import { Replay } from '../sim/core/Replay.js';
import { saveReplay } from './replayStore.js';
import { createAI } from '../countries/createAI.js';
import { MapRenderer } from './MapRenderer.js';
import { CameraControl } from './CameraControl.js';
import { ArtCache } from './art/ArtCache.js';
import { BuildingRenderer } from './BuildingRenderer.js';
import { UnitRenderer } from './UnitRenderer.js';
import { CloudRenderer } from './CloudRenderer.js';
import { RelyefRenderer } from './RelyefRenderer.js';
import { FogRenderer } from './FogRenderer.js';
import { Selection } from './Selection.js';
import { BuildMenu, BUILDING_NAMES, COMMON_UNIT_NAMES } from './BuildMenu.js';
import { HUD } from './HUD.js';
import { Minimap } from './Minimap.js';
import { TouchControls } from './TouchControls.js';
import { StatsPanel } from './StatsPanel.js';
import { FRAME_W, FRAME_H } from './ui/germanCatalogue.js';
import { COMMAND_SHEET, commandLayout } from './ui/germanCommand.js';
import { GeneralPanel } from './ui/GeneralPanel.js';
import { Media, preloadMedia } from './media/Media.js';
import { Effects } from './media/Effects.js';
import { SoundDirector } from './media/Sound.js';
import { MIL, MIL_TEXT, gauge, tacticalBackdrop, stencil } from './ui/military.js';

const SEED_MAX = 999999;

/** URL dagi ?test= qiymati (masalan 'stress') yoki null. */
export function resolveTestMode() {
  return new URLSearchParams(window.location.search).get('test');
}

/** Urug': sahna ma'lumoti → URL dagi ?seed= → tasodifiy (view'da Math.random ruxsat). */
export function resolveSeed(dataSeed) {
  if (Number.isInteger(dataSeed)) return dataSeed;
  const fromUrl = parseInt(new URLSearchParams(window.location.search).get('seed'), 10);
  if (Number.isInteger(fromUrl)) return fromUrl;
  return 1 + Math.floor(Math.random() * SEED_MAX);
}

export class GameScene extends Phaser.Scene {
  constructor(renderers) {
    super('GameScene');
    this.renderers = renderers;
  }

  /**
   * @param {{mode?:'observe'|'play', countryId?:string, difficulty?:'easy'|'normal'|'hard', seed?:number}} data
   */
  init(data = {}) {
    this.selection = this.buildMenu = this.generalPanel = this.statsPanel = null;
    this.playback = data.replay ?? null;
    this.match = data.match ?? null;
    this.replay = null;
    if (this.playback) data = { mode: 'observe', seed: this.playback.seed, difficulty: this.playback.difficulty };
    this.mode = data.mode === 'play' ? 'play' : 'observe';
    this.countryId = this.mode === 'play' ? (COUNTRY_IDS.includes(data.countryId) ? data.countryId : COUNTRY_IDS[0]) : null;
    this.difficulty = data.difficulty ?? 'normal';
    this.seed = resolveSeed(data.seed);
    this.accumulator = 0;
    this.paused = false;
    this.speed = VIEW.SPEED_OPTIONS[0];
    this.resultTimer = null;
  }

  /** Dizayn kutubxonasi (rasm atlaslari, effektlar, ovozlar) — bir marta yuklanadi, keyingi o'yinlarda keshdan. */
  preload() {
    const { width, height } = this.scale;
    // Yuklanish: harbiy uslubdagi segmentli chiziq (ui/military.js)
    const back = tacticalBackdrop(this, width, height);
    const bar = this.add.graphics();
    const label = this.add.text(width / 2, height / 2 - 26, stencil('Operatsiyaga tayyorlanmoqda… 0%'), { ...MIL_TEXT.HEAD, fontSize: '18px' }).setOrigin(0.5);
    const barW = Math.min(420, width - 60);
    const drawBar = (p) => {
      bar.clear();
      gauge(bar, width / 2 - barW / 2, height / 2, barW, 14, p, MIL.AMBER, 20);
    };
    drawBar(0);
    this.load.on('progress', (p) => {
      label.setText(stencil(`Operatsiyaga tayyorlanmoqda… ${Math.round(p * 100)}%`));
      drawBar(p);
    });
    this.load.once('complete', () => {
      label.destroy();
      bar.destroy();
      back.destroy();
    });
    // Fayl yuklanmasa o'yin to'xtamaydi: kutubxonasiz eski rasmlar ishlaydi
    this.load.on('loaderror', (file) => console.warn(`Media yuklanmadi: ${file.key}`));
    if (this.countryId === 'germany' && !this.textures.exists(COMMAND_SHEET)) {
      this.load.spritesheet(COMMAND_SHEET, 'media/germany-command.png', { frameWidth: FRAME_W, frameHeight: FRAME_H });
    }
    if (this.countryId === 'germany' && !this.renderers && !this.textures.exists('de-directions')) {
      this.load.spritesheet('de-directions', 'media/germany-directions.png', { frameWidth: 112, frameHeight: 96 });
    }
    preloadMedia(this);
  }

  create() {
    // 1) Simulyatsiya: o'yinchi davlatini odam boshqaradi (null), qolganlarini AI
    const humans = this.playback?.humans ?? this.match?.humans ?? (this.countryId ? [this.countryId] : []);
    const difficulty = this.match ? ONLINE.AI_DIFFICULTY : this.difficulty;
    const controllers = Object.fromEntries(COUNTRY_IDS.map(id => [id, humans.includes(id) ? null : createAI(id, difficulty)]));
    this.sim = new Simulation({ seed: this.seed, controllers });
    this.sim.speed = this.speed;
    // ?test=stress — 240 birlik bilan unumdorlik sinovi (Sardor, Fozil uchun)
    this.match?.attach(this.sim);
    this.testMode = this.match || this.playback ? null : resolveTestMode();
    if (!this.testMode) {
      this.replay = new Replay({ seed: this.seed, humans, difficulty }, this.playback);
      this.replay.attach(this.sim);
    }
    if (this.testMode === 'stress') spawnStressArmy(this.sim.world);
    if (this.testMode === 'havo') spawnAirShow(this.sim.world); // reaktiv samolyotlar sinovi

    // 2) Qatlamlar: dunyo (asosiy kamera, zoom bilan) va interfeys (alohida kamera, zoomsiz)
    this.worldLayer = this.add.layer();
    this.uiLayer = this.add.layer();
    this.uiCamera = this.cameras.add(0, 0, this.scale.width, this.scale.height);
    this.cameras.main.ignore(this.uiLayer);
    this.uiCamera.ignore(this.worldLayer);

    // 3) Modullar uchun umumiy kontekst (CONTRACTS.md, "Ko'rinish modullari")
    this.ctx = {
      scene: this,
      sim: this.sim,
      world: this.sim.world,
      mode: this.mode,
      countryId: this.countryId,
      worldLayer: this.worldLayer,
      uiLayer: this.uiLayer,
      camera: null,
      isPointerOverUI: (pointer) => this.isPointerOverUI(pointer),
    };

    // Dizayn kutubxonasi (skill: oyin-dizayni): davlat terisi, tayyor rasmlar. Ovoz va effektlar — hodisalardan
    this.ctx.media = new Media(this, this.sim.world);
    this.ctx.sound = new SoundDirector(this, this.ctx);
    this.view3d = Boolean(this.renderers);
    if (this.view3d) this.create3D();
    else this.create2D();

    this.uiModules = [];
    // Sensorli ekran (qonun 04, 16-band): birinchi yaratiladi — uning 'pointerdown' tinglovchisi boshqalardan oldin
    // ishlaydi (nishon/rejim holatini ular o'zgartirmasdan ko'radi). Kuzatuvchida ham: kamerani barmoq bilan surish
    this.touchControls = new TouchControls(this, this.ctx);
    this.ctx.touch = this.touchControls;
    if (this.countryId) {
      this.selection = new Selection(this, this.ctx);
      this.buildMenu = new BuildMenu(this, this.ctx);
      this.generalPanel = new GeneralPanel(this, this.ctx); // general kuchlari menyusi (Z), qonun 03, 5-band
      this.uiModules.push(this.selection, this.buildMenu, this.generalPanel);
    }
    this.hud = new HUD(this, this.ctx);
    this.minimap = new Minimap(this, this.ctx);
    this.uiModules.push(this.hud, this.minimap, this.touchControls);
    if (this.mode === 'observe') {
      this.statsPanel = new StatsPanel(this, this.ctx);
      this.uiModules.push(this.statsPanel);
    }

    // 5) Urug' ekranning chap-past burchagida
    this.seedText = this.add.text(8, 0, `URUG' ${this.seed}`, {
      fontFamily: MIL.FONT_MONO, fontSize: '11px', color: MIL.TEXT_DIM, backgroundColor: '#12150fcc', padding: { x: 5, y: 2 },
    }).setOrigin(0, 1);
    this.uiLayer.add(this.seedText);
    // FPS va birliklar soni (faqat ?test= rejimida)
    this.fpsText = null;
    if (this.testMode) {
      this.fpsText = this.add.text(0, 8, '', {
        fontFamily: MIL.FONT_MONO, fontSize: '12px', color: MIL.TEXT_AMBER, backgroundColor: '#12150fcc', padding: { x: 5, y: 2 },
      }).setOrigin(0, 1); // chap-pastda, urug' ustida (o'ng-tepa — razvedka paneli)
      this.uiLayer.add(this.fpsText);
    }
    this.layoutUI(this.scale.width, this.scale.height);

    if (this.overlay3d) this.uiModules.push(this.overlay3d);
    // 3D bo'lishi kerak edi, lekin brauzer WebGL bermadi — sababini ekranda aytamiz (aks holda "3D yo'q" deb o'ylanadi)
    if (!this.view3d && new URLSearchParams(window.location.search).get('view') !== '2d') this.showNo3DNotice();

    // 6) Kamera boshlang'ich joyi
    if (this.countryId) {
      const o = this.sim.world.grid.baseOrigin(this.countryId);
      this.cameraControl.jumpTo((o.tx + BASE_SIZE / 2) * TILE_SIZE, (o.ty + BASE_SIZE / 2) * TILE_SIZE);
    } else {
      if (this.view3d) this.cameraControl.zoom = VIEW.ZOOM_MIN;
      else this.cameras.main.setZoom(VIEW.ZOOM_MIN);
      this.cameraControl.jumpTo(MAP_PX / 2, MAP_PX / 2);
    }

    // 7) Klaviatura: Space — pauza, vergul/nuqta — tezlikni pasaytirish/oshirish
    this.input.keyboard.on('keydown-SPACE', (event) => !event.repeat && this.togglePause());
    this.input.keyboard.on('keydown-COMMA', (event) => !event.repeat && this.changeSpeed(-1));
    this.input.keyboard.on('keydown-PERIOD', (event) => !event.repeat && this.changeSpeed(1));

    if (this.playback) {
      this.seedText.setText('JANG YOZUVI  ·  Menyuga qaytish  [Esc]');
      this.input.keyboard.on('keydown-ESC', () => this.scene.start('MenuScene'));
      this.seedText.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.scene.start('MenuScene'));
    }
    // 8) O'yin tugashi → natija sahnasi
    this.sim.events.on(EVENTS.GAME_OVER, (e) => {
      const replay = this.replay?.data;
      const saved = replay && !this.playback ? saveReplay(replay) : true;
      this.resultTimer = this.time.delayedCall(VIEW.RESULT_DELAY_MS, () => {
        this.scene.start('ResultScene', { ...e, replay, saved, errorTick: this.replay?.errorTick, online: Boolean(this.match), seed: this.seed, mode: this.mode, countryId: this.countryId, difficulty: this.difficulty });
      });
    });

    this.onResize = (size) => this.layoutUI(size.width, size.height);
    this.scale.on('resize', this.onResize);
    this.events.once('shutdown', () => this.cleanup());
    if (!this.view3d) this.cameras.main.setBackgroundColor(COLORS.BACKGROUND);
  }

  /** WebGL yo'q: 2D da ishlayapti, 3D uchun nima qilish kerakligi — 12 s ko'rinadi. */
  showNo3DNotice() {
    const text = this.add.text(this.scale.width / 2, 70,
      "3D yuklanmadi. O'yin 2D rejimida davom etadi.\nWebGL 2 va internet aloqasini tekshiring.",
      { fontFamily: MIL.FONT_TEXT, fontSize: '14px', color: MIL.TEXT_AMBER, backgroundColor: '#12150fee', align: 'center', padding: { x: 14, y: 9 } })
      .setOrigin(0.5, 0).setDepth(1000);
    this.uiLayer.add(text);
    this.time.delayedCall(12000, () => text.destroy());
  }

  /** 2D ko'rinish (Phaser rasmlari) — zaxira: ?view=2d yoki WebGL yo'q bo'lsa. */
  create2D() {
    this.ctx.fx = new Effects(this, this.ctx);
    // 4) Modullar (tartib = chizish tartibi)
    this.mapRenderer = new MapRenderer(this, this.ctx);
    // Xarita qismi (o'qituvchi): tepalik qoyasi va xarobalar, binolar ostida
    this.relyefRenderer = new RelyefRenderer(this, this.ctx);
    // Soxta 3D rasmlar (texnika va binolar): bitta umumiy qatlam, har kadr y bo'yicha tartiblanadi —
    // pastroqdagi narsa oldinda. Rasmlar bir marta chiziladi (ArtCache).
    this.ctx.art = new ArtCache(this);
    // Yerdagi izlar (kuygan texnika, xaroba) va birliklar soyasi — narsalar ostida
    this.ctx.decalLayer = this.add.container(0, 0);
    this.ctx.shadowLayer = this.add.container(0, 0);
    this.ctx.objectLayer = this.add.container(0, 0);
    this.worldLayer.add([this.ctx.decalLayer, this.ctx.shadowLayer, this.ctx.objectLayer]);
    this.buildingRenderer = new BuildingRenderer(this, this.ctx);
    this.unitRenderer = new UnitRenderer(this, this.ctx);
    // Xarita qismi (o'qituvchi): bulutlar birliklar ustida, tuman eng ustida
    this.cloudRenderer = new CloudRenderer(this, this.ctx);
    this.fogRenderer = new FogRenderer(this, this.ctx);
    this.cameraControl = new CameraControl(this, this.ctx);
    this.ctx.camera = this.cameraControl;

    this.worldModules = [this.mapRenderer, this.relyefRenderer, this.buildingRenderer, this.unitRenderer, this.ctx.fx, this.cloudRenderer, this.fogRenderer, this.ctx.sound];
  }

  /**
   * 3D ko'rinish (Three.js): dunyo pastdagi kanvasda, Phaser kanvasi (interfeys) shaffof va ustida.
   * Phaser asosiy kamerasi yashiriladi — dunyo qatlamini 3D chizadi; interfeys kamerasi ishlayveradi.
   */
  create3D() {
    const { Scene3D, Camera3D, Terrain3D, Buildings3D, Units3D, Effects3D, Overlay3D, Inspect3D } = this.renderers;
    const ctx = this.ctx;
    this.cameras.main.setVisible(false);
    ctx.art = new ArtCache(this);
    ctx.decalLayer = this.add.container(0, 0);
    ctx.shadowLayer = this.add.container(0, 0);
    ctx.objectLayer = this.add.container(0, 0);
    this.worldLayer.add([ctx.decalLayer, ctx.shadowLayer, ctx.objectLayer]);
    this.s3 = new Scene3D(this, ctx);
    this.cameraControl = new Camera3D(this, ctx, this.s3);
    ctx.camera = this.cameraControl;
    ctx.fx = new Effects3D(this, ctx, this.s3);
    this.terrain3d = new Terrain3D(this, ctx, this.s3);
    this.buildings3d = new Buildings3D(this, ctx, this.s3);
    this.units3d = new Units3D(this, ctx, this.s3);
    this.overlay3d = new Overlay3D(this, ctx, this.s3, this.units3d, this.buildings3d);
    // V — tanlangan bino/texnikani katta oynada ko'rish (Inspect3D)
    this.inspect3d = new Inspect3D(this, { units: COMMON_UNIT_NAMES, buildings: BUILDING_NAMES });
    this.input.keyboard.on('keydown-V', (event) => !event.repeat && this.inspect3d.toggle());
    this.worldModules = [this.terrain3d, this.buildings3d, this.units3d, ctx.fx, ctx.sound];
  }

  /** Oyna o'lchami o'zgarganda. */
  layoutUI(width, height) {
    this.uiCamera.setSize(width, height);
    // Sensorli ekranda chap tomonda tugmalar turadi — urug' yozuvi yashiriladi (onlaynda u holat satri — qoladi)
    this.seedText.setVisible(!(this.touchControls?.seenTouch && this.countryId && !this.match));
    this.seedText.setPosition(8, height - 8 - (this.countryId ? commandLayout(width, height).h : 0));
    if (this.fpsText) this.fpsText.setPosition(8, height - 30);
  }

  /** Sichqoncha interfeys ustidami (Selection va kamera dunyo bosishlarini e'tiborsiz qoldirishi uchun). */
  isPointerOverUI(pointer) {
    return this.uiModules.some((m) => m !== this.selection && typeof m.containsPoint === 'function' && m.containsPoint(pointer.x, pointer.y));
  }

  /** Tezlikni o'rnatish: faqat VIEW.SPEED_OPTIONS dagi qiymatlar (1, 2, 5, 10). */
  setSpeed(speed) {
    if (this.match) return;
    if (!VIEW.SPEED_OPTIONS.includes(speed)) return;
    this.speed = speed;
    this.sim.speed = speed;
  }

  /** Tezlikni bir pog'ona o'zgartirish (+1 yoki −1). */
  changeSpeed(dir) {
    const opts = VIEW.SPEED_OPTIONS;
    const i = Math.min(opts.length - 1, Math.max(0, opts.indexOf(this.speed) + dir));
    this.setSpeed(opts[i]);
  }

  /** Pauza yoqish/o'chirish. */
  togglePause() {
    this.setPaused(!this.paused);
  }

  setPaused(paused) {
    if (this.match) return;
    this.paused = paused;
  }

  update(_time, delta) {
    this.cameraControl.update(delta);

    // Accumulator: HAQIQIY vaqt × tezlik → qat'iy 100 ms li tiklar.
    // Phaser'ning delta'si sekin kadrlarda kesiladi, shuning uchun rawDelta (kesilmagan) olinadi.
    if (this.match) {
      this.seedText.setText(this.match.status);
      this.accumulator = this.match.update(this.accumulator, delta);
    } else if (!this.paused && !this.sim.isOver) {
      const realDelta = this.game.loop.rawDelta ?? delta;
      this.accumulator = advanceFrame(this.sim, this.accumulator + realDelta * this.speed);
      if (this.replay?.errorTick != null) {
        this.seedText.setText('Yozuv mos kelmadi · Esc — menyu');
        this.setPaused(true);
      }
    }
    // Interpolyatsiya koeffitsienti: 0 — oldingi tik, 1 — joriy tik
    const alpha = this.sim.isOver ? 1 : Math.min(1, this.accumulator / TICK_MS);

    if (this.fpsText) {
      let units = 0;
      for (const e of this.sim.world.entities.values()) if (e.kind === 'unit') units += 1;
      this.fpsText.setText(`FPS ${Math.round(this.game.loop.actualFps)} · birlik ${units}`);
    }
    for (const m of this.worldModules) m.update(alpha, delta);
    if (!this.view3d) this.ctx.objectLayer.sort('depth');
    for (const m of this.uiModules) m.update(alpha, delta);
    if (this.s3) this.s3.render();
  }

  cleanup() {
    this.match?.close();
    this.inspect3d?.destroy();
    this.scale.off('resize', this.onResize);
    for (const m of [...this.worldModules, ...this.uiModules, this.cameraControl]) {
      if (m && typeof m.destroy === 'function') m.destroy();
    }
    this.ctx.art.destroy();
    this.ctx.media.destroy();
    if (this.s3) this.s3.destroy();
    this.sim.destroy();
  }
}
