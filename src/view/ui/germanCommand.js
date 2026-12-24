import { TACTICS, ARMOR_MAX, BUILDING_STATS, TICKS_PER_SECOND, UPGRADES, unitCapOf } from '../../sim/core/constants.js';
import { getUnitStats } from '../../sim/units/unitTypes.js';
import { activeAbility } from '../../sim/economy/Abilities.js';
import { COLS, FRAME_H, FRAME_W, sheetFrame, exhibitTypes, germanNames } from './germanCatalogue.js';
import { PortraitSheet } from '../three/portraits.js';

export const COMMAND_SHEET = 'de-command-v2';
const bg='#101310', panel='#1B201C', metal='#292E2B', olive='#4B5438', border='#62685C';
const red='#A51D24', hot='#E63946', ink='#E5E7E2', dim='#92988D', gold='#B5A16B';
export function commandLayout(width,height){
  const h=Math.max(144,Math.round(height*0.217));
  const preview=Math.round(width*0.214);
  const x=h-14;
  const u=Math.min(width/1280,height/720);
  return {x,y:height-h,w:width-x-preview,h,preview,u,head:Math.round(h*0.165),radar:h-36};
}
export function placeOrders(menu,width,height,columns) {
  const r=commandLayout(width,height);
  const gap=Math.max(2,Math.round(2.5*r.u));
  const pitch=(r.h-r.head-2*gap)/3;
  for(const b of menu.buttons) {
    b.hidden = b.row===2 ? !menu.showResearch : b.row===3 && (menu.showResearch || (b.plant && b.page!==menu.arsenalPage));
    const row=b.row>=2?2:b.row;
    const span=b.span ?? (b.kind==='research'?2:1);
    const count=b.row===3 ? 11 : b.row===1 ? 10 : b.row===2 ? 2*Object.keys(UPGRADES).length : columns;
    const step=(r.w-4*gap)/count;
    b.x=Math.round(r.x+2*gap+b.col*step);
    b.y=Math.round(r.y+r.head+gap+row*pitch);
    b.w=Math.round(step*span)-gap;
    b.h=Math.floor(pitch-gap);
    if(b.kind==='tool'){
      b.w=Math.floor((r.preview-5*gap)/2);
      b.h=Math.round(r.h*0.169);
      b.x=r.x+r.w+2*gap+b.row*(b.w+gap);
      b.y=height-b.h-2*gap;
    }
  }
  return r;
}

function bevel(c,x,y,w,h,cut,fill,stroke) {
  c.beginPath();c.moveTo(x+cut,y);c.lineTo(x+w-cut,y);c.lineTo(x+w,y+cut);
  c.lineTo(x+w,y+h-cut);c.lineTo(x+w-cut,y+h);c.lineTo(x+cut,y+h);
  c.lineTo(x,y+h-cut);c.lineTo(x,y+cut);c.closePath();
  c.fillStyle=fill;c.fill();
  if(stroke){c.strokeStyle=stroke;c.stroke();}
}
function label(c,str,x,y,px,color,w,align='left') {
  c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';
  c.font='bold '+Math.max(9,Math.round(px))+'px "Arial Narrow", Arial, sans-serif';
  c.fillText(str,x,y,Math.max(1,w));
}
function cross(c,cx,cy,r) {
  c.save();c.translate(cx,cy);
  for(const [s,color] of [[1,ink],[0.78,bg]]){
    c.fillStyle=color;
    for(let i=0;i<4;i++){
      c.beginPath();c.moveTo(0,0);c.lineTo(-r*0.16,-r*0.17);
      c.lineTo(-r*0.4*s,-r*s);c.lineTo(r*0.4*s,-r*s);c.lineTo(r*0.16,-r*0.17);
      c.closePath();c.fill();c.rotate(Math.PI/2);
    }
  }
  c.fillStyle=bg;c.fillRect(-0.18*r,-0.18*r,0.36*r,0.36*r);
  c.restore();
}
function emblem(c,x,y,r){
  c.save();c.translate(x,y);c.scale(r,r);
  for(const [k,color] of [[1,border],[0.96,bg],[0.89,gold],[0.86,panel]]) {
    c.beginPath();c.moveTo(-k,-k);c.lineTo(k,-k);c.lineTo(k,0);
    c.quadraticCurveTo(k,0.65,0,k*1.15);c.quadraticCurveTo(-k,0.65,-k,0);
    c.closePath();c.fillStyle=color;c.fill();
  }
  for(const [i,color] of ['#080a09',red,'#dbad47'].entries()){
    c.fillStyle=color;c.fillRect(-0.81,-0.81+i*0.078,1.62,0.08);
  }
  cross(c,0,0.065,0.616);c.restore();
}
function meter(c,x,y,w,h,ratio,color) {
  c.fillStyle='#080a09';c.fillRect(x,y,w,h);
  c.fillStyle=color;c.fillRect(x,y,w*Math.max(0,Math.min(1,ratio)),h);
  c.fillStyle='#101310aa';for(let i=1;i<12;i++)c.fillRect(x+i*w/12,y,1,h);
}

// The minimap and defeat view use Phaser graphics instead of the command canvas.
export function steelFrame(g,x,y,w,h,head=22) {
  for(const [i,color] of [0x101310,0x92988d,0x292e2b,0x62685c,0x101310].entries()){
    g.fillStyle(color,1);g.fillRect(x+i,y+i,w-2*i,h-2*i);
  }
  g.fillStyle(0x292e2b,1);g.fillRect(x+5,y+4,w-10,head-4);
  g.fillStyle(0xb5a16b,1);g.fillRect(x+6,y+head-2,w-12,1);
}
export function commandKey(g,b,state) {
  g.fillStyle(state==='active'?0xa51d24:0x292e2b,1);g.fillRect(b.x,b.y,b.w,b.h);
}

function studio(c,x,y,w,h,focus) {
  const gradient=c.createRadialGradient(x+w*0.5,y+h*0.49,1,x+w*0.5,y+h*0.49,w*0.62);
  gradient.addColorStop(0,focus?'#777962':'#5c6359');
  gradient.addColorStop(1,'#1b201c');
  c.fillStyle=gradient;c.fillRect(x,y,w,h);
  c.fillStyle='#ffffff0a';
  for(let i=3;i<h;i+=4)c.fillRect(x,y+i,w,1);
  c.fillStyle='#080a0999';c.beginPath();c.ellipse(x+w/2,y+h*0.81,w*0.29,h*0.091,0,0,Math.PI*2);c.fill();
}
// art — {sheet, portraits}: Germaniyada rasm varag'i, qolgan davlatlarda (va varaqda yo'q turlarda) 3D modeldan portret (#74, #79)
function thumbnail(c,art,type,x,y,w,h,enabled=true){
  const frame=art.sheet?sheetFrame(type):-1;
  const img=frame>=0?null:art.portraits?.get(type);
  if(frame<0&&!img)return;
  const scale=Math.min(h/FRAME_H,w/FRAME_W);
  const tw=FRAME_W*scale,th=FRAME_H*scale;
  c.globalAlpha=enabled?1:0.76;
  if(frame>=0)c.drawImage(art.sheet,frame%COLS*FRAME_W,Math.floor(frame/COLS)*FRAME_H,FRAME_W,FRAME_H,x+(w-tw)/2,y+(h-th)/2,tw,th);
  else c.drawImage(img,0,0,img.width,img.height,x+(w-tw)/2,y+(h-th)/2,tw,th);
  c.globalAlpha=1;
}
/** Davlat emblemi kanvasda (MapRenderer.drawEmblem bilan bir xil shakllar; Britaniyada toj — #79, 3-band). */
function countryEmblem(c,kind,x,y,r,color){
  c.save();c.fillStyle=bg;c.beginPath();c.arc(x,y,r*1.15,0,Math.PI*2);c.fill();
  c.strokeStyle=gold;c.lineWidth=Math.max(1,r*0.06);c.stroke();
  c.fillStyle=color;c.beginPath();
  if(kind==='star'){
    for(let i=0;i<10;i++){const rad=i%2===0?r*0.8:r*0.34,a=-Math.PI/2+i*Math.PI/5;c.lineTo(x+Math.cos(a)*rad,y+Math.sin(a)*rad);}
  }else if(kind==='shield'){
    c.moveTo(x-r*0.6,y-r*0.7);c.lineTo(x+r*0.6,y-r*0.7);c.lineTo(x+r*0.6,y+r*0.05);c.lineTo(x,y+r*0.75);c.lineTo(x-r*0.6,y+r*0.05);
  }else if(kind==='crown'){
    c.moveTo(x-r*0.75,y+r*0.45);c.lineTo(x-r*0.75,y-r*0.45);c.lineTo(x-r*0.38,y-r*0.05);c.lineTo(x,y-r*0.65);
    c.lineTo(x+r*0.38,y-r*0.05);c.lineTo(x+r*0.75,y-r*0.45);c.lineTo(x+r*0.75,y+r*0.45);
  }else if(kind==='cotton'){
    c.fillStyle='#ffffff';
    for(let i=0;i<5;i++){const a=-Math.PI/2+i*2*Math.PI/5;c.moveTo(x+Math.cos(a)*r*0.42+r*0.3,y+Math.sin(a)*r*0.42);c.arc(x+Math.cos(a)*r*0.42,y+Math.sin(a)*r*0.42,r*0.3,0,Math.PI*2);}
    c.fill();c.fillStyle=color;c.beginPath();c.arc(x,y,r*0.22,0,Math.PI*2);
  }else c.arc(x,y,r*0.62,0,Math.PI*2);
  c.closePath();c.fill();c.restore();
}
function strip(c,x,y,w,h,u){
  bevel(c,x+1,y+1,w-2,h-2,7*u,panel,border);
  bevel(c,x+4*u,y+3*u,w-8*u,h-6*u,5*u,metal,'#080a09');
  c.fillStyle='#a8ac9466';c.fillRect(x+8*u,y+3*u,w-16*u,u);
  c.fillStyle=gold;c.fillRect(x+9*u,y+h-3*u,w-18*u,u*0.75);
  for(const px of [x+8*u,x+w-8*u]){
    c.fillStyle=bg;c.beginPath();c.arc(px,y+h/2,2.8*u,0,Math.PI*2);c.fill();
    c.fillStyle=border;c.fillRect(px-u*1.6,y+h/2-u,3*u,u);
  }
}

const ORDER_NAMES={MOVE:'Yurish',ATTACK:'Hujum',ATTACK_MOVE:'Yo‘lda hujum',BUILD:'Qurish',GUARD:'Qo‘riqlash',STOP:'To‘xtash',REPAIR:'Ta’mir'};
function orderName(type){return 'Buyruq: '+(ORDER_NAMES[String(type).toUpperCase()]??String(type).toLowerCase());}
/** Bir nechta tanlanganda tur bo'yicha sonlar (Sardor #74, 5-band). */
function mixOf(world,ids,menu){
  const count=new Map();
  for(const id of ids){const e=world.getEntity(id);if(e)count.set(e.type,(count.get(e.type)??0)+1);}
  return [...count].map(([t,n])=>(menu.nameOf?.(t)??t)+' ×'+n).join(', ');
}

export class CommandPreview {
  constructor(scene,ctx){
    this.scene=scene;this.ctx=ctx;this.index=-1;
    const german=ctx.countryId==='germany';
    this.german=german;
    this.art={
      sheet:german&&scene.textures.exists(COMMAND_SHEET)?scene.textures.get(COMMAND_SHEET).getSourceImage():null,
      portraits:new PortraitSheet(scene,ctx.countryId),
    };
    this.key='de-dock';
    this.hotkeys=[];
  }
  resize(r) {
    const w=this.scene.scale.width;
    if(this.tex && this.tex.width===w && this.tex.height===r.h)return;
    this.destroy();
    this.tex=this.scene.textures.createCanvas(this.key,w,r.h);
    this.image=this.scene.add.image(0,r.y,this.key).setOrigin(0);
    this.ctx.uiLayer.add(this.image);
    this.ctx.uiLayer.sendToBack(this.image);
    this.last=null;
  }
  press(x,y,right){
    const key=this.hotkeys.find(k=>x>=k.x&&x<k.x+k.w&&y>=k.y&&y<k.y+k.h);
    if(!key)return false;
    // Guruhni saqlash: o'ng tugma yoki sensorli ekranda "Navbat" yoqilgan holda bosish (qonun 04, 16-band)
    if(key.group){this.scene.selection?.groupKey(key.group,right||Boolean(this.ctx.touch?.mods.has('SHIFT')));this.last=null;return true;}
    if(key.gallery){
      const n=exhibitTypes.length+1;
      this.index=(this.index+1+(right?n-1:1))%n-1;
    }else if(!right)key.action();
    this.last=null;
    return true;
  }
  draw(menu,me,pointer) {
    if(!me.alive){this.image?.setVisible(false);return;}
    const r=menu.rect;
    this.resize(r);this.image.setVisible(true).setPosition(0,r.y);
    const world=this.ctx.world, sel=this.scene.selection;
    const obj=world.getEntity(sel?.selectedIds?.[0] ?? sel?.inspectBuilding);
    const focus=menu.buttonAt(pointer.x,pointer.y);
    const buttons=menu.buttons.filter(b=>!b.hidden);
    const tick=Math.floor(world.tick/(TICKS_PER_SECOND/5));
    const signature=[r.y,r.w,me.money,tick,focus?.type,focus?.mode,focus?.label,focus?.kind,obj?.id,obj?.hp,obj?.passengers?.length,
      this.index,menu.mode?.type,menu.mode?.kind,Boolean(this.ctx.touch?.visible),menu.showResearch,menu.arsenalPage,this.scene.speed,this.scene.paused,
      ...buttons.map(b=>b.state+b.description),...[...(this.scene.selection?.groups?.values()??[])].map(g=>g.length),sel?.selectedIds?.length].join('|');
    if(this.last===signature)return;
    this.last=signature;
    const c=this.tex.context;
    c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
    const {x,w,u,head,h}=r;
    c.clearRect(0,0,this.tex.width,h);
    c.fillStyle=bg;c.fillRect(x-1,0,this.tex.width-x+1,h);
    c.lineWidth=Math.max(1,u);
    this.hotkeys=[];
    strip(c,x,0,w,head,u);
    const seconds=Math.floor(world.tick/TICKS_PER_SECOND);
    const clock=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
    const power=me.power, ab=activeAbility(world,me.id);
    const hasHQ=this.ctx.world.buildingsOf(me.id).some(b=>b.type==='hq'&&b.completed&&b.hp>0);
    const ready=!hasHQ?'Shtab yo‘q':me.abilityCooldown>0?Math.ceil(me.abilityCooldown/TICKS_PER_SECOND)+' s':'Tayyor';
    const keys=this.scene.hud?.buttons??[];
    const keyW=29*u;
    const fields=[
      ['$ '+(me.unlimitedMoney?'∞':Math.floor(me.money)),gold],['Energiya '+power.produced+'/'+power.used,power.produced<power.used?hot:ink],
      ['Birlik '+world.unitsOf(me.id).length+'/'+(unitCapOf(me.id,!me.controller)===Infinity?'∞':unitCapOf(me.id,!me.controller)),ink],['Quduq '+me.wells,ink],['Ochko '+me.score,ink],
      ['Q  '+(ab.name??'Mudofaa')+'  '+ready,gold],[this.scene.match?'Onlayn '+clock:clock,ink],
    ];
    const shares=[0.12,0.17,0.14,0.11,0.11,0.25,0.1];
    let left=x+15*u;
    for(const [i,[str,color]] of fields.entries()){
      const space=(w-32*u-keys.length*keyW)*shares[i];
      label(c,str,left+space/2,head/2,11.8*u,color,space-7*u,'center');
      left+=space;c.fillStyle=border;c.fillRect(left,head*0.3,1,head*0.4);
    }
    for(const key of keys){
      this.hotkeys.push({x:left,y:r.y,w:keyW,h:head,action:key.action});
      bevel(c,left+2*u,5*u,keyW-3*u,head-10*u,2*u,key.active()?red:bg,border);
      label(c,key.label==='II'&&this.scene.paused?'Davom':key.label,left+keyW/2,head/2,10*u,ink,keyW-6*u,'center');
      left+=keyW;
    }
    for(const b of buttons)this.button(c,b,r,focus===b);
    this.preview(c,r,focus,obj,me,menu);
    this.tex.refresh();
  }
  button(c,b,r,hover){
    const {x,w,h}=b,y=b.y-r.y,u=r.u;
    const active=b.state==='active', icon=b.kind==='unit'||b.kind==='build';
    const tone=active?hot:hover?gold:border;
    bevel(c,x+0.5,y+0.5,w-1,h-1,3*u,active?red:b.kind==='page'?olive:metal,tone);
    if (active && b.kind==='page') {
      c.fillStyle=hot;c.fillRect(x+5*u,y+1,w-10*u,u);
      c.fillStyle='#6a141a';c.fillRect(x+5*u,y+h-5*u,w-10*u,2*u);
    }
    const name=(this.german?germanNames[b.type]:null)??b.description.split('\n')[0];
    if(icon) {
      const bar=Math.round(12*u);
      studio(c,x+2,y+2,w-4,h-bar-2,hover);
      thumbnail(c,this.art,b.type,x+1,y,w-2,h-bar+1,b.enabled);
      c.fillStyle=active?red:hover?olive:bg;c.fillRect(x+2,y+h-bar,w-4,bar-1);
      label(c,name,x+w/2,y+h-bar/2,10.7*u,b.enabled||hover?ink:'#b1b6aa',w-6*u,'center');
      c.fillStyle='#92988d77';c.fillRect(x+3,y+1,w-6,1);
      const price=String(b.cost);
      const pw=(price.length*5.8+6)*u;
      c.fillStyle='#080b09df';c.fillRect(x+2,y+2,pw,11*u);
      label(c,price,x+4*u,y+7*u,9.5*u,b.enabled?gold:dim,pw-3*u);
      if(b.queued){
        c.fillStyle=red;c.fillRect(x+w-17*u,y+2,15*u,13*u);
        label(c,b.queued,x+w-9*u,y+8*u,10*u,ink,13*u,'center');
      }
      if(b.progress!==undefined)meter(c,x+2,y+h-bar-3*u,w-4,3*u,b.progress,gold);
    }else{
      const lines=b.description.replace("Ta'mir",'Ta’mir').split('\n');
      const font=b.kind==='page'?12:11;
      lines.forEach((str,i)=>label(c,str,x+w/2,y+h/2+(i-(lines.length-1)/2)*13*u,font*u,b.enabled?ink:dim,w-8*u,'center'));
      if(active||hover){c.fillStyle=active?hot:gold;c.fillRect(x+4,y+h-3*u,w-8,2*u);}
    }
  }
  preview(c,r,focus,obj,me,menu){
    const world=this.ctx.world, sel=this.scene.selection;
    const x=r.x+r.w,w=r.preview,u=r.u,h=r.h,head=r.head;
    const inspecting=focus?.kind==='build'||focus?.kind==='unit';
    const type=inspecting?focus.type:obj?.type??(this.german?exhibitTypes[this.index]:undefined);
    const gallery=type&&!inspecting&&!obj;
    const title=type?((this.german?germanNames[type]:null)??menu.nameOf?.(type)??type):me.config.name;
    strip(c,x,0,w,head,u);
    // Sarlavha belgisi: Germaniyada uch rangli tasma, boshqalarda davlat ranglari (haqiqiy bayroq emas)
    const stripes=this.german?['#050705',red,'#d8ab4b']:[me.config.colors.secondary??bg,me.config.colors.primary,me.config.colors.secondary??bg];
    for(const [i,color] of stripes.entries()){
      c.fillStyle=color;c.fillRect(x+14*u,head/2+(i-1.5)*3.4*u,19*u,3.4*u);
    }
    label(c,title,x+41*u,head/2,12*u,ink,w-56*u);
    const pw=w*0.444,ph=h*0.45; // ostida 1…0 guruh tugmalari (#74)
    const py=head+4*u;
    bevel(c,x+5*u,py,pw,ph,5*u,panel,border);
    if(type){
      studio(c,x+7*u,py+2*u,pw-4*u,ph-4*u,true);
      thumbnail(c,this.art,type,x+7*u,py+2*u,pw-4*u,ph-4*u);
    }else if(this.german)emblem(c,x+pw/2+5*u,py+ph*0.48,ph*0.368);
    else countryEmblem(c,me.config.emblem,x+pw/2+5*u,py+ph*0.5,ph*0.34,me.config.colors.primary);
    const right=x+pw+13*u,space=w-pw-20*u;
    const line=(text,i,color=ink)=>label(c,text,right,py+ph*(0.14+i*0.237),11.1*u,color,space);
    if(inspecting){
      line('Narxi   $ '+focus.cost,0,gold);
      line(focus.description.split('\n')[1]??'',1);
      const stats=BUILDING_STATS[type]??getUnitStats(this.ctx.world,me.id,type);
      line('Jon   '+stats.hp,2);
      line(focus.queued?'Navbat   '+focus.queued:focus.enabled?'Buyruq tayyor':(focus.reason??'Hozir yopiq'),3,focus.enabled?gold:dim);
    }else if(obj){
      line('Jon  '+Math.ceil(obj.hp)+' / '+obj.maxHp,0);
      meter(c,right,py+ph*0.253,space,4*u,obj.hp/obj.maxHp,obj.hp<obj.maxHp*0.35?hot:obj.hp<obj.maxHp*0.7?'#e0b43c':'#97ad72'); // yashil → sariq → qizil (qonun 04)
      const armor=obj.kind==='building'?Math.min(ARMOR_MAX,(obj.armor??0)+(obj.effects?.armor?.bonus??0)):
        obj.archetype==='vehicle'&&me.upgrades.has('composite')?1-UPGRADES.composite.damageTaken:0;
      line('Zirh  '+Math.round(armor*100)+'%',1);
      line(obj.kind==='building'?'Navbat  '+obj.queue.length:'Zarar '+Math.round(obj.damage??0)+' · Masofa '+(obj.range??0)+' · Daraja '+obj.veterancy,2,gold);
      const many=obj.kind==='unit'&&(sel?.selectedIds?.length??0)>1?mixOf(world,sel.selectedIds,menu):null;
      if (obj.type === 'collector' && !many) {
        const n = obj.passengers?.length ?? 0;
        line(n ? 'Piyoda '+n+'/'+TACTICS.SEATS+' · '+(this.ctx.touch?.visible?'Tushir':'U — tushir') :
          obj.order?.type === 'loading' ? 'Piyoda kutilmoqda' : 'Yuk va piyoda tashish',3,gold);
      } else if (!this.ctx.touch?.visible && obj.kind === 'unit' && ['infantry','rocket'].includes(obj.type) && !many && !obj.order) {
        line("O‘ng · mashinaga minish",3,gold);
      } else line(many??(!obj.completed&&obj.kind==='building'?'Qurilish  '+Math.round(100*obj.buildProgress)+'%':obj.queue?.length?'Ishlab chiqarilmoqda':obj.order?.type?orderName(obj.order.type):me.config.name),3,dim);
    }else{
      line(gallery?'Ko‘rgazma':'Qo‘mondonlik',0,gold);
      const touch=Boolean(this.ctx.touch?.visible); // sensorli ekranda klaviatura yozuvlari o'rniga tugmalar haqida
      line(gallery?'Faqat ko‘rish':touch?'Tugmalar  ·  chap tepada':'V  ·  Ta’sir doirasi',1);
      line(gallery?(this.index+1)+' / '+exhibitTypes.length:touch?'Bosib turish  ·  ramka':'Y  ·  Egallash',2);
      if(this.german){
        line('Texnika albomi  ›',3,ink);
        this.hotkeys.push({gallery:true,x,y:r.y+head,w,h:ph+4*u});
      }else line(touch?'Navbat + 1…0 · guruh':'Shift+1…0 · guruh',3,dim);
    }
    // Guruh tugmalari 1…0 (Sardor #74): chap tugma — tanlash, o'ng — tanlanganlarni guruhga saqlash
    const groups=this.scene.selection?.groups;
    const gy=py+ph+4*u,gh=Math.max(10*u,h*0.11),gw=(w-10*u)/10;
    for(let i=0;i<10;i++){
      const n=i+1,gx=x+5*u+i*gw,size=groups?.get(n)?.length??0;
      bevel(c,gx+0.5,gy,gw-2*u,gh,2*u,size?olive:metal,border);
      label(c,String(n%10),gx+(gw-2*u)/2,gy+gh/2,10*u,size?ink:dim,gw-4*u,'center');
      this.hotkeys.push({group:n,x:gx,y:r.y+gy,w:gw,h:gh});
    }
    if(menu.mode){
      const hint=menu.mode.kind==='place'?'Joyni tanlang':menu.mode.kind==='boost'?'Stansiyani tanlang':'Binoni tanlang';
      c.fillStyle=red;c.fillRect(x+5*u,py+ph-16*u,w-10*u,16*u);
      label(c,hint+(this.ctx.touch?.visible?'':'   /   Esc'),x+w/2,py+ph-8*u,11*u,ink,w-12*u,'center');
    }
  }
  destroy(){
    this.image?.destroy();
    if(this.tex)this.scene.textures.remove(this.key);
    this.tex=null;
  }
}
