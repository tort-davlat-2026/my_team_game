import { BUILDING_TYPES, UNIT_TYPES } from '../../sim/core/constants.js';

export const COMMAND_SHEET = 'de-command';
export const RADAR_SIZE = 144;
const frames = [...BUILDING_TYPES, ...UNIT_TYPES];

export function commandLayout(width, height, research) {
  const preview = width >= 760 ? Math.min(208, Math.floor(width * 0.19)) : 0;
  const left = RADAR_SIZE + 23;
  const h = RADAR_SIZE + 36 + (research ? 42 : 0);
  return { x: left, y: height - h, w: width - left - preview, h, preview };
}

export function steelFrame(g, x, y, w, h, head = 22) {
  for (const [i, color] of [0x120f10, 0xb5aea0, 0x625d55, 0x34312e, 0x101114].entries()) {
    g.fillStyle(color, 1);
    g.fillRect(x+i, y+i, w-2*i, h-2*i);
  }
  g.fillStyle(0x660a10, 1);
  g.fillRect(x+5,y+4,w-10,head-5);
  g.fillStyle(0xaa151c, 1);
  g.fillRect(x+5,y+4,w-10,Math.floor(head/3));
  g.lineStyle(1,0xff8d68,0.85);
  g.lineBetween(x+5,y+4,x+w-5,y+4);
  for (const px of [x+8,x+w-8]) {
    g.fillStyle(0x29252a,1);
    g.fillCircle(px,y+head/2,3);
    g.fillStyle(0xe3d8be,1);
    g.fillCircle(px,y+head/2-1,1.5);
  }
}

export function commandKey(g, b, state) {
  const { x,y,w,h } = b;
  const hot = state === 'active' || state === 'hover';
  g.fillStyle(hot ? 0xffca73 : 0x726e67,1);
  g.fillRect(x,y,w,h);
  g.fillStyle(hot ? 0x97131c : b.kind === 'page' ? 0x580c12 : 0x252328,1);
  g.fillRect(x+1,y+1,w-2,h-2);
  if (b.icon) {
    g.fillStyle(b.enabled ? 0xd6c7a8 : 0x777674,1);
    g.fillRect(x+2,y+2,w-4,h-17);
    g.fillStyle(0x201c19,0.2);
    g.fillRect(x+2,y+h-23,w-4,8);
    b.icon.setVisible(true).setPosition(x+w/2,y+(h-13)/2)
      .setScale(Math.min((w-5)/160,(h-17)/104)).setAlpha(b.enabled ? 1 : 0.57);
  }
}

export class CommandPreview {
  constructor(scene, ctx) {
    this.scene = scene;
    this.ctx = ctx;
    this.ready = scene.textures.exists(COMMAND_SHEET);
    this.picture = this.icon('hq');
    this.caption = scene.add.text(0,0,'', { fontFamily: 'Arial', fontStyle: 'bold', fontSize: '11px', color: '#fff2dc' }).setOrigin(0.5);
    ctx.uiLayer.add(this.caption);
    this.text = scene.add.text(0,0,'',{ fontFamily: 'Arial', fontSize:'12px', color:'#ffedcc', align:'center' }).setOrigin(0.5);
    ctx.uiLayer.add(this.text);
  }

  icon(type) {
    const frame = frames.indexOf(type);
    if (!this.ready || frame < 0) return null;
    const image = this.scene.add.image(0,0,COMMAND_SHEET,frame).setVisible(false);
    this.ctx.uiLayer.add(image);
    return image;
  }

  draw(g, r, button, me) {
    this.picture?.setVisible(false);
    this.text.setVisible(false);
    this.caption.setVisible(false);
    if (!r.preview || !me.alive) return;
    const x = r.x+r.w, w = r.preview, cx = x+w/2;
    steelFrame(g,x,r.y,w,r.h);
    const selection = this.scene.selection;
    const selected = this.ctx.world.getEntity(selection?.selectedIds?.[0]);
    const type = button?.icon ? button.type : selected?.type ?? 'hq';
    const name = me.config.unitNames?.[type] ?? (type === 'special' ? me.config.special.name : null);
    this.caption.setVisible(true).setPosition(cx,r.y+11).setText(button?.icon ? 'BUYRUQ' : selected ? 'TANLANGAN' : 'SHTAB');
    const label = button?.icon ? button.description : (selected ? (name ?? type) + '\nHP ' + Math.ceil(selected.hp) + ' / ' + selected.maxHp : 'GERMANIYA\nShtab');
    g.fillStyle(0xc9b995,1);
    g.fillRect(x+9,r.y+28,w-18,94);
    for (let i=0; i<94; i+=4) {
      g.fillStyle(0x352b21,0.08);
      g.fillRect(x+9,r.y+28+i,w-18,1);
    }
    this.picture?.setFrame(Math.max(0,frames.indexOf(type))).setPosition(cx,r.y+75)
      .setScale(Math.min((w-20)/160,0.88)).setVisible(true);
    this.text.setText(label).setVisible(true).setPosition(cx,r.y+148);
    this.text.setScale(Math.min(1,(w-12)/Math.max(1,this.text.width)));
  }

  destroy() {
    this.caption.destroy();
    this.picture?.destroy();
    this.text.destroy();
  }
}
