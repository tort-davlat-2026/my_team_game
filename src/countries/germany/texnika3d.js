// texnika3d.js — Germaniya texnikasining to'liq 3D modellari (zona.unitModel3D, CONTRACTS §9.4).
// Lokal o'qlar: +X oldinga, Y yuqoriga, Z o'ngga. Simulyatsiya importi va tasodif yo'q.
// three va Builder import qilinmaydi (§9 import qoidasi): ular yadrodan `kit` bo'lib keladi.
let THREE, Builder, unitModel;

/** Yadro bergan 3D asboblarini shu modul ichida ishlatishga tayyorlaydi. */
export function useKit(kit) {
  ({ THREE, Builder, unitModel } = kit);
}

export const olive = 0x596047, dark = 0x292f2c, steel = 0x777d75, glass = 0x284553;
export const light = 0xe8e4d2, gold = 0xb5a16b, red = 0xa51d24;
const rubber = 0x191d1e, grey = 0x89949a;
const sides = [-1, 1];

export function badge(b,x,y,z,s) {
  for (const [w,c,h] of [[1,light,0],[0.83,0x171b1b,0.004]]) {
    for (let i=0;i<4;i++) {
      const a=i*Math.PI/2;
      const d=s*w*0.25;
      b.box(s*w*0.34,0.006,d*2,c,x+Math.sin(a)*d,y+h,z+Math.cos(a)*d,{ry:a});
    }
  }
}
export function flag(b,x,y,z,w) {
  for (const [i,c] of [0xd3a32f,0xa51d24,0x161819].entries()) b.box(w,w/5,0.012,c,x,y+i*w/5,z);
}

// Loft rings along the hull, sharing the cross-section between adjacent stations.
function loft(b, rings, color, round=false) {
  const v=[];
  const shape=round ? Array.from({length:b.lo?8:16},(_,i)=>{
    const a=i*2*Math.PI/(b.lo?8:16);
    return [Math.cos(a),Math.sin(a)];
  }) : [[-1,-0.6],[-0.72,-1],[0.72,-1],[1,-0.6],[1,0.42],[0.72,1],[-0.72,1],[-1,0.42]];
  const rows=rings.map(([x,y,w,h])=>shape.map(([z,t])=>[x,y+t*h,z*w]));
  function face(a,c,d) {v.push(...a,...c,...d);}
  for (let i=0;i<rows.length;i++) {
    const r=rows[i],p=rows[i-1];
    for(let j=0;j<r.length;j++) {
      const k=(j+1)%r.length;
      if(p){face(p[j],r[j],r[k]);face(p[j],r[k],p[k]);}
      if(!i) face([rings[i][0],rings[i][1],0],r[j],r[k]);
      if(i===rows.length-1) face([rings[i][0],rings[i][1],0],r[k],r[j]);
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(v,3));
  geo.computeVertexNormals();
  b.add(geo,color);
}
function foil(b,points,y,c,thickness=0.034) {
  const shape=new THREE.Shape(points.map(([x,z])=>new THREE.Vector2(x,-z)));
  const geo=new THREE.ExtrudeGeometry(shape,{depth:thickness,bevelEnabled:false});
  geo.rotateX(-Math.PI/2);
  b.add(geo,c,{y});
}
function globe(b,x,y,z,sx,sy,sz,c) {
  b.add(new THREE.SphereGeometry(1,b.lo?7:14,b.lo?5:9),c,{x,y,z,sx,sy,sz});
}

// Deterministic three-colour paint, applied to painted panels, leaving tyres and optics intact.
function fleck(geo) {
  const {color:c,position:p}=geo.attributes;
  const brown=new THREE.Color(0x584735), carbon=new THREE.Color(0x282e29);
  for(let i=0;i<c.count;i++) {
    if(c.getY(i)<0.07 || c.getY(i)>0.19 || c.getZ(i)>c.getX(i)*0.94) continue;
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const n=Math.sin(x*15+Math.cos(z*11)+y*9)+Math.cos(z*16-y*10+x*3);
    const shade=n>0.9 ? brown : n< -0.66 ? carbon : null;
    if(shade) c.setXYZ(i,shade.r,shade.g,shade.b);
  }
}
function finish(h,t,pivot,height,muzzle,paint=false) {
  const hull=h.build(), turret=t?.build() ?? null;
  if(paint){fleck(hull);if(turret) fleck(turret);}
  return {hull,turret,pivot,height,muzzle};
}

const armour={
  tank:[1.31,0.59,7,0.71,0.23],leopard8:[1.39,0.64,7,0.75,0.26],
  special:[1.18,0.54,6,0.46,0.155],boxer:[1.32,0.53,4,0.28,0.135],
  artillery:[1.42,0.6,7,1.03,0.285],gepard:[1.28,0.56,7,0.61,0.21],
  abrams:[1.41,0.63,7,0.7,0.245],armata:[1.48,0.61,7,0.84,0.16],k2:[1.32,0.58,6,0.77,0.22],
};
function tracked(type,h,t) {
  const [length,width,n,gun,tw]=armour[type];
  const l=length/2,w=width/2, wheeled=type==='boxer', spg=type==='artillery', aa=type==='gepard';
  const roof=wheeled?0.45:spg?0.39:0.325, ty=spg?0.31:aa?0.26:0.18;
  const pivot=[spg?-0.29:wheeled?-0.12:-0.05,roof,0];
  loft(h,[[-l,roof*0.63,w*0.8,roof*0.31],[-l*0.82,roof*0.62,w,roof*0.38],[l*0.53,roof*0.62,w,roof*0.38],[l,roof*0.59,w*0.88,0.058]],olive);
  for(const side of sides){
    const z=side*(w-0.063);
    if(!wheeled) h.rbox(length*0.95,0.22,0.139,rubber,0,0.01,z,{radius:0.067,seg:1});
    for(let i=0;i<n;i++){
      const x=(i/(n-1)-0.5)*length*0.8, r=wheeled?0.127:0.082;
      h.wheel(r,0.14,x,r+0.012,z);
      h.pipe([x,r+0.012,z],[x,r+0.012,side*(w+0.018)],r*0.7,0x474d40);
      if(!h.lo) h.pipe([x,r+0.012,side*w],[x,r+0.012,side*(w+0.023)],r*0.32,steel);
    }
    for(let i=0;i<6;i++) h.box(length*0.143,0.125,0.045,i%3===0?0x454c39:olive,(i-2.5)*length*0.15,roof-0.14,side*w,{rx:side*0.14});
    h.box(0.048,0.038,0.08,light,l-0.02,roof*0.67,side*w*0.62);
    h.box(0.036,0.029,0.07,red,-l,roof*0.66,side*w*0.62);
    h.box(0.26,0.028,0.085,dark,-l*0.68,roof-0.01,side*w*0.45);
    if(!h.lo) for(let i=0;i<7;i++)h.box(0.012,0.02,0.08,steel,-l*0.84+i*0.033,roof+0.014,side*w*0.45);
  }
  const back=spg?-0.33:aa?-0.21:type==='abrams'?-0.49:-0.37;
  loft(t,[[back,ty/2,tw*0.82,ty*0.43],[back+0.08,ty/2,tw,ty/2],[tw*0.62,ty/2,tw,ty/2],[tw*1.32,ty*0.46,tw*0.55,ty*0.21]],olive);
  for(const side of sides) {
    t.box(0.33,ty*0.61,0.055,dark,back+0.17,0.03,tw*side);
    if(type==='leopard8'||type==='tank'||type==='k2') t.box(0.35,ty*0.72,0.08,olive,0.117,0.019,side*tw*0.84,{ry:side*0.45,rx:0.19*side});
    if(type==='leopard8')t.box(0.126,0.084,0.07,steel,-0.13,ty,side*tw*0.8);
    if(type==='special') t.box(0.22,0.105,0.09,0x414433,-0.01,0.09,side*0.18);
    t.pipe([back+0.04,ty,side*tw*0.64],[back-0.025,ty+0.27,side*tw*0.64],0.007,rubber,5);
  }
  t.cyl(0.073,0.078,0.032,dark,-0.11,ty,0.054);
  t.cyl(0.063,0.064,0.016,olive,-0.11,ty+0.03,0.054);
  t.box(0.093,0.075,0.08,dark,0.045,ty,-0.067);
  t.box(0.023,0.04,0.065,0x61918e,0.094,ty+0.02,-0.067);
  if(aa){
    t.pipe([-0.23,0.16,0],[-0.27,0.47,0],0.024,dark);
    t.rbox(0.055,0.23,0.39,steel,-0.27,0.31,0,{rz:0.25,radius:0.025});
    globe(t,0.18,0.24,0,0.108,0.105,0.1,olive);
  }
  if(type==='armata')t.box(0.21,0.13,0.22,dark,-0.15,ty,0);
  const tilt=spg?0.21:aa?0.24:0.04;
  for(const offset of aa?[-0.24,0.24]:[0]) {
    const r=aa||type==='special'||wheeled?0.019:0.032;
    t.barrel(r,gun,dark,0.1,ty*0.6,offset,10,tilt);
    t.barrel(r*1.43,gun*0.42,olive,0.1,ty*0.6,offset,10,tilt);
    t.barrel(r*1.28,0.079,steel,0.1+Math.cos(tilt)*(gun-0.079),ty*0.6+Math.sin(tilt)*(gun-0.079),offset,10,tilt);
  }
  badge(h,0.275,roof+0.002,0,0.12);
  return finish(h,t,pivot,roof+ty+(aa?0.27:0.1),[0.1+gun*Math.cos(tilt),ty*0.6+gun*Math.sin(tilt),0],true);
}

const fleet={
  ship:[2.14,0.41,0.32,1],sachsen:[2.94,0.49,0.48,2],f125:[3.15,0.53,0.44,2],
  f123:[2.73,0.45,0.37,2],type055:[3.29,0.52,0.49,2],zumwalt:[3.32,0.57,0.53,1],
};
function frigate(type,h,t) {
  const [length,beam,mast,count]=fleet[type],l=length/2,w=beam/2;
  const stealth=type==='zumwalt', twin=type==='f125';
  const coat=stealth?0x657479:0x969e9d;
  loft(h,[[-l,0.038,w*0.81,0.118],[-l*0.72,0.04,w,0.12],[l*0.48,0.055,w,0.14],[l*0.83,0.071,w*0.59,0.15],[l,0.085,0.012,0.156]],coat);
  foil(h,[[-l,-w*0.82],[-l*0.65,-w*0.94],[l*0.45,-w*0.94],[l*0.86,-w*0.51],[l,0],[l*0.86,w*0.51],[l*0.45,w*0.94],[-l*0.65,w*0.94],[-l,w*0.82]],0.169,0x454f51);
  const aft=-l*0.74;
  h.add(new THREE.RingGeometry(w*0.65,w*0.71,28),light,{x:aft,y:0.206,rx:-Math.PI/2});
  for(const s of sides)h.box(0.14,0.006,0.016,light,aft,0.207,s*0.04);
  h.box(0.015,0.006,0.08,light,aft,0.207,0);
  for(const s of sides){
    h.pipe([-l*0.97,0.249,s*w*0.81],[l*0.48,0.255,s*w*0.89],0.006,steel);
    if(!h.lo)for(let i=0;i<16;i++)h.box(0.009,0.053,0.009,steel,l*(i*0.095-0.97),0.2,s*w*(0.81+i*0.005));
    h.box(0.38,0.058,0.058,dark,-0.19,0.24,s*w*0.85);
    h.barrel(0.034,0.27,0xc77637,-0.33,0.312,s*w*0.79);
  }
  loft(h,[[-l*0.5,0.286,w*0.8,0.12],[-l*0.34,0.29,w*0.88,0.12],[l*0.26,0.31,w*0.77,0.145],[l*0.41,0.26,w*0.61,0.08]],coat);
  const bridge=l*0.235;
  if(stealth){
    for(let i=0;i<8;i++)h.box(1.24-i*0.09,0.061,0.43-i*0.027,coat,-0.085,0.36+i*0.057,0);
  } else {
    h.box(0.33,0.078,beam*0.85,glass,bridge,0.436,0);
    h.box(0.37,0.031,beam*0.94,coat,bridge,0.514,0);
    for(let i=-3;i<=3;i++)h.box(0.015,0.081,0.012,coat,bridge+0.166,0.436,i*beam/7.3);
    for(let i=0;i<count;i++){
      const x=i===0?bridge-0.15:-l*0.32;
      const y=i===0?0.54:0.4;
      const rise=i===0||twin?mast:mast*0.67;
      h.cyl(0.047,0.126,rise,coat,x,y,0,4,{ry:Math.PI/4});
      if(type==='sachsen'&&!i)h.box(0.155,0.17,0.155,0x555e60,x,y+rise-0.145,0,{ry:0.79});
      if(type==='f123')for(const s of sides)h.pipe([x,y+rise,0],[x,y,s*0.15],0.011,steel);
      h.cyl(0.009,0.014,0.17,dark,x,y+rise,0);
      h.box(0.025,0.037,0.29,dark,x,y+rise+0.054,0);
      h.box(0.053,0.045,0.112,light,x,y+rise+0.09,0);
    }
    for(const s of sides)globe(h,-0.14,0.445,s*w*0.64,0.058,0.078,0.058,light);
    h.box(0.105,0.15,0.19,dark,-0.26,0.396,0,{rz:0.13});
  }
  for(let i=0;i<(type==='type055'?8:4);i++)h.box(0.026,0.018,0.2,steel,0.405*l+i*0.028,0.221,0);
  t.cyl(0.071,0.116,0.12,coat,0,0,0,8);
  t.barrel(0.013,0.23,dark,0,0.081,0,8,0.11);
  flag(h,-l+0.04,0.295,0,0.135);
  h.cyl(0.006,0.008,0.21,steel,-l,0.2,0);
  return finish(h,t,[l*0.68,0.224,0],mast+0.63,[0.23,0.11,0]);
}
function submarine(type,h){
  const l=type==='u212'?0.86:type==='yasen'?1.34:1.23;
  loft(h,[[-l,0,0.01,0.01],[-l*0.68,0,0.136,0.122],[-l*0.36,0,0.185,0.166],[l*0.63,0,0.185,0.17],[l*0.89,0,0.144,0.136],[l,0,0.034,0.035]],0x313c41,true);
  const x=type==='yasen'?0.44:0.2;
  h.rbox(0.335,0.225,0.121,0x263134,x,0.122,0,{radius:0.059});
  for(const dx of [-0.04,0.029,0.074])h.cyl(0.008,0.009,0.21-dx,steel,x+dx,0.31,0);
  for(const s of sides)h.box(0.174,0.027,0.57,0x424b4d,-l*0.78,0.005,0,{rx:s*(type==='u212'?0.79:0.48)});
  h.box(0.13,0.024,0.49,steel,x,0.232,0);
  badge(h,-0.16,0.168,0,0.089);
  return finish(h,null,[0,0,0],0.52,[l,0.04,0]);
}

function jet(type,h){
  const canard=type==='typhoon'||type==='j20';
  const single=type==='typhoon'||type==='tornado';
  const coat=({typhoon:0x929fa5,tornado:0x727e78,j20:0x616d74,f22:0x74828c,f35:0x535f66,su57:0x8297a4})[type];
  const l=({j20:1.15,su57:1.09,f35:0.81,tornado:0.9})[type]??0.97;
  const w=type==='tornado'?0.57:type==='f22'?0.82:0.694;
  loft(h,[[-l*0.86,0.16,0.135,0.09],[-l*0.52,0.16,0.188,0.123],[0.14,0.16,0.146,0.11],[l*0.52,0.175,0.084,0.084],[l*0.82,0.161,0.054,0.06],[l,0.153,0.002,0.003]],coat,true);
  globe(h,l*0.39,0.257,0,0.251,0.096,0.082,glass);
  h.box(0.018,0.01,0.155,steel,l*0.4,0.342,0);
  for(const s of sides){
    const delta=canard?0.38:0.19;
    const tip=type==='tornado'?-0.7:canard?-0.49:-0.29;
    foil(h,[[delta,0.083*s],[tip,w*s],[tip-0.14,w*s],[-0.62,0.09*s]],0.15,coat);
    if(canard)foil(h,[[0.52,s*0.063],[0.314,s*0.369],[0.253,s*0.363],[0.28,s*0.073]],0.206,coat);
    else foil(h,[[-0.4,s*0.106],[-0.77,s*0.435],[-0.902,s*0.41],[-0.81,s*0.071]],0.161,coat);
    if(type!=='f35')h.barrel(0.079,0.42,dark,-l*0.94,0.156,s*0.088,12);
    h.rbox(0.59,0.127,0.111,coat,-0.185,0.082,s*0.133,{radius:0.032,seg:1});
    h.box(0.018,0.091,0.096,dark,0.116,0.098,s*0.134,{rz:0.32});
    if(single||s===1)h.barrel(0.018,0.302,light,tip-0.204,0.161,s*w);
    if(!single||s===1){
      const z=single?0:s*0.162;
      h.box(0.235,single?0.394:0.294,0.03,coat,-l*0.64,0.19,z,{rz:0.51,rx:single?0:s*0.42});
    }
    if(type==='typhoon'||type==='tornado')badge(h,tip+0.046,0.186,s*w*0.71,0.112);
    if(type==='su57')foil(h,[[0.14,0.09*s],[-0.341,0.5*s],[-0.22,0.18*s]],0.186,0x4e6476,0.006);
  }
  if(type==='f35')h.barrel(0.105,0.35,dark,-0.796,0.155,0,12);
  if(single)flag(h,-l*0.7,0.462,0.018,0.112);
  return finish(h,null,[0,0,0],0.59,[l,0.15,0]);
}
function rotorcraft(type,h,t){
  const heavy=type==='ch53',w=heavy?0.244:0.135;
  loft(h,[[-1.33,0.49,0.036,0.043],[-0.56,0.37,0.094,0.103],[-0.352,0.29,w,0.195],[0.348,0.281,w,0.201],[0.644,0.247,w*0.76,0.137],[0.756,0.217,0.056,0.054]],olive,true);
  globe(h,0.478,0.368,0,0.235,0.142,w*0.88,glass);
  if(!heavy)globe(h,0.174,0.446,0,0.211,0.13,0.117,glass);
  h.box(0.126,0.37,0.054,olive,-1.322,0.434,0,{rz:0.35});
  for(const s of sides){
    h.barrel(0.081,0.537,dark,-0.444,0.451,s*w*0.77);
    h.barrel(0.092,0.413,olive,-0.299,0.456,s*w*0.77);
    h.pipe([0.46,0.18,s*w*0.5],[0.46,0.074,s*w],0.013,steel);
    for(const x of [-0.34,0.46])h.wheel(0.064,0.046,x,0.064,s*w);
    if(heavy){
      h.rbox(0.64,0.149,0.14,olive,-0.126,0.093,s*w,{radius:0.061});
      for(let i=0;i<5;i++)h.box(0.069,0.079,0.022,glass,-0.24+i*0.115,0.296,s*w*0.96);
    }else{
      h.box(0.18,0.044,0.394,olive,-0.092,0.296,s*0.264);
      h.barrel(0.057,0.28,dark,-0.201,0.243,s*0.416);
    }
    h.box(0.033,0.435,0.019,steel,-1.347,0.457,0.057,{rz:s*0.78});
  }
  h.cyl(0.026,0.045,0.156,dark,0,0.496,0);
  t.cyl(0.076,0.078,0.05,steel,0,0,0);
  const n=heavy?6:4;
  for(let i=0;i<n;i++){
    const a=i*Math.PI*2/n;
    t.box(1.194,0.018,0.068,dark,0.63*Math.cos(a),0.016,-0.63*Math.sin(a),{ry:a});
    t.box(0.072,0.019,0.068,gold,1.19*Math.cos(a),0.016,-1.19*Math.sin(a),{ry:a});
  }
  flag(h,-1.314,0.583,0.032,0.117);
  return finish(h,t,[0,0.65,0],0.79,[0,-0.41,0],true);
}


function atlas(h){
  loft(h,[[-1.47,0.52,0.052,0.055],[-0.69,0.34,0.223,0.205],[0.76,0.32,0.239,0.246],[1.12,0.269,0.194,0.177],[1.27,0.233,0.09,0.088],[1.3,0.23,0.03,0.041]],grey,true);
  globe(h,1.062,0.391,0,0.14,0.072,0.155,glass);
  h.box(0.37,0.664,0.042,grey,-1.188,0.461,0,{rz:0.442});
  flag(h,-1.243,0.92,0.022,0.157);
  for(const s of sides){
    foil(h,[[0.42,0],[-0.16,s*1.58],[-0.37,s*1.58],[-0.24,0]],0.486,grey,0.068);
    foil(h,[[-1.09,0],[-1.42,s*0.62],[-1.556,s*0.62],[-1.469,0]],1.028,grey);
    for(const z of [0.512,1.019]){
      const x=0.46-z*0.317;
      h.barrel(0.108,0.515,steel,x-0.513,0.394,s*z);
      for(let i=0;i<4;i++)h.box(0.016,0.564,0.029,dark,x,0.112,s*z,{rx:i*Math.PI/4});
      h.barrel(0.041,0.088,light,x,0.394,s*z);
    }
    badge(h,-0.194,0.556,s*1.32,0.16);
    for(const x of [-0.41,-0.235,-0.06,0.905]) h.wheel(0.078,0.065,x,0.079,s*0.162);
  }
  return finish(h,null,[0,0,0],1.15,[1.25,0.3,0]);
}
function infantry(type,h,lod) {
  const rocket=type==='rocket',legs=[];
  for(const s of sides){
    const leg=new Builder(23,lod);
    leg.pipe([0,0,0],[0.021,-0.133,0],0.04,olive);
    leg.pipe([0.021,-0.126,0],[-0.014,-0.26,0],0.034,0x474d38);
    leg.rbox(0.105,0.062,0.068,rubber,0.011,-0.299,0,{seg:1});
    leg.box(0.037,0.057,0.068,dark,0.042,-0.161,0);
    legs.push({geo:leg.build(),pivot:[0,0.303,s*0.046]});
    h.pipe([-0.024,0.493,s*0.089],[0.014,0.395,s*0.124],0.038,olive);
    h.pipe([0.014,0.395,s*0.124],[s===1?0.138:0.22,0.45,0.044],0.031,olive);
    globe(h,s===1?0.138:0.22,0.45,0.044,0.039,0.035,0.031,dark);
    h.box(0.042,0.096,0.078,0x665e45,0.087,0.316,s*0.045);
  }
  h.cyl(0.11,0.084,0.232,olive,0,0.29,0,9,{sx:0.82});
  h.rbox(0.094,0.218,0.176,0x424936,-0.104,0.317,0,{seg:1});
  h.box(0.03,0.097,0.135,0x665c40,-0.156,0.349,0);
  h.pipe([-0.112,0.46,0.074],[-0.142,0.705,0.074],0.005,rubber);
  globe(h,0.023,0.563,0,0.069,0.084,0.061,0xb18e6e);
  globe(h,0.012,0.606,0,0.086,0.072,0.078,olive);
  h.box(0.042,0.038,0.116,glass,0.074,0.557,0);
  h.box(0.053,0.058,0.152,dark,0.005,0.542,0);
  h.barrel(rocket?0.047:0.015,rocket?0.615:0.418,dark,rocket?-0.273:0.03,rocket?0.545:0.471,0.079);
  if(rocket)h.barrel(0.054,0.294,olive,-0.156,0.545,0.079);
  else h.box(0.186,0.06,0.042,dark,0.144,0.433,0.076);
  flag(h,0.015,0.46,0.132,0.047);
  return {...finish(h,null,[0,0,0],0.688,[0.394,0.5,0.076],true),legs};
}

// Hamma davlatga ochilgan havo kuchlari va zenit (#73) Germaniyada o'z ko'rinishiga o'xshash shakl bilan chiziladi.
const commonLook={fighter:'f35',attackJet:'tornado',helicopter:'tiger',zenit:'gepard',submarine:'u212'};
/** (kit, tur, lod, yuklangan) → { hull, turret, pivot, muzzle, height, legs? } */
export function germanUnit(kit,type,lod='hi',loaded=false) {
  useKit(kit);
  type=commonLook[type]??type;
  const h=new Builder(72,lod),t=new Builder(41,lod);
  if(armour[type])return tracked(type,h,t);
  if(fleet[type])return frigate(type,h,t);
  if(['virginia','yasen','u212'].includes(type))return submarine(type,h);
  if(['typhoon','tornado','f22','f35','su57','j20'].includes(type))return jet(type,h);
  if(['ch53','tiger'].includes(type))return rotorcraft(type,h,t);
  if(type==='atlas')return atlas(h);
  if(type==='infantry'||type==='rocket')return infantry(type,h,lod);
  if(type==='b21'){
    const coat=0x485463;
    for(const sign of sides){
      const wing=pts=>pts.map(([x,z])=>[x,sign*z]);
      foil(h,wing([[0.75,0],[-0.49,1.48],[-0.62,1.46],[-0.31,0.58],[-0.46,0.38],[-0.32,0.24],[-0.46,0]]),0.135,coat);
      foil(h,wing([[-0.54,1.32],[-0.31,0.58],[-0.24,0.53],[-0.45,1.15]]),0.169,0x374250,0.007);
      globe(h,0.026,0.17,sign*0.236,0.325,0.048,0.097,coat);
      h.box(0.061,0.027,0.133,dark,0.256,0.191,sign*0.235,{ry:sign*0.34});
    }
    loft(h,[[-0.45,0.147,0.035,0.025],[-0.08,0.174,0.246,0.071],[0.385,0.193,0.14,0.102],[0.749,0.151,0.009,0.015]],coat,true);
    globe(h,0.428,0.251,0,0.119,0.043,0.114,glass);
    badge(h,-0.23,0.176,0.773,0.122);
    return finish(h,null,[0,0,0],0.31,[0.62,0.14,0]);
  }
  if(type==='ford'){
    const coat=0x899398;
    loft(h,[[-1.39,0.124,0.29,0.12],[-1.05,0.14,0.429,0.14],[0.8,0.15,0.42,0.14],[1.29,0.154,0.19,0.135],[1.46,0.2,0.02,0.082]],coat);
    foil(h,[[-1.46,-0.35],[-0.47,-0.56],[0.36,-0.56],[0.57,-0.37],[1.38,-0.29],[1.48,-0.16],[1.48,0.24],[0.57,0.39],[0.33,0.512],[-1.36,0.512],[-1.46,0.37]],0.277,0x444e58,0.046);
    for(const s of sides){
      h.box(1.86,0.008,0.012,light,-0.51,0.326,-0.179+s*0.135,{ry:0.154});
      h.box(1.28,0.008,0.015,steel,0.79,0.327,s*0.155);
      for(let j=0;j<11;j++)h.box(0.06,0.009,0.013,gold,-1.33+j*0.16,0.33,-0.047-j*0.025,{ry:0.154});
    }
    for(let i=0;i<3;i++){
      const x=-1.16+i*0.88;
      h.box(0.28,0.044,0.144,steel,x,0.271,0.481);
      foil(h,[[x+0.165,0.237],[x-0.109,0.113],[x-0.058,0.237],[x-0.109,0.361]],0.331,coat);
      globe(h,x,0.353,0.237,0.165,0.029,0.034,light);
    }
    for(let i=0;i<3;i++){
      h.box(0.404-i*0.036,0.093,0.175,coat,-0.687,0.323+i*0.109,0.363);
      h.box(0.419-i*0.036,0.029,0.187,glass,-0.687,0.416+i*0.109,0.363);
    }
    h.cyl(0.023,0.081,0.197,coat,-0.71,0.658,0.363,5);
    h.box(0.056,0.084,0.229,dark,-0.71,0.82,0.363);
    globe(h,-0.558,0.693,0.363,0.063,0.064,0.063,light);
    return finish(h,null,[0,0,0],0.94,[1.39,0.31,0]);
  }
  const m=unitModel(type,'standart',{team:gold,camo:olive,detail:(id,b)=>{
    for(const s of sides){
      b.box(0.071,0.047,0.089,light,0.47,0.177,s*0.141);
      b.box(0.083,0.071,0.035,steel,0.286,0.276,s*0.244);
    }
    b.box(0.31,0.034,0.38,dark,0.291,0.371,0);
    badge(b,0.284,0.406,0,0.131);
    if(id==='builder')b.cyl(0.031,0.037,0.064,0xd79834,0.39,0.399,0.139);
  }},loaded,lod);
  fleck(m.hull);
  return m;
}
