// binolar3d.js — Germaniya binolarining to'liq 3D modellari (zona.buildingModel3D, CONTRACTS §9.4).
// three va Builder import qilinmaydi (§9 import qoidasi): ular yadrodan `kit` bo'lib keladi.
import { flag, badge, olive, steel, glass, gold, light, red, dark } from './texnika3d.js';

let THREE, Builder;

const concrete=0x929184, roof=0x484e49, rail=0xd0a548, blue=0x486169;
const sides=[-1,1];
function mast(b,x,y,z,h) {
  b.cyl(0.011,0.046,h,steel,x,y,z);
  for(let i=1;i<4;i++)b.box(0.35-i*0.06,0.024,0.024,light,x,y+i*h/4,z);
  b.cyl(0.021,0.021,0.048,red,x,y+h,z);
}
function dish(b,x,y,z,r) {
  b.cyl(0.051,0.115,0.296,dark,x,y,z);
  b.add(new THREE.SphereGeometry(r,18,8,0,Math.PI*2,0,1.28),light,{x,y:y+0.32,z,rx:-0.72,sy:0.36});
  b.pipe([x,y+0.32,z],[x,y+0.55,z+0.29],0.023,dark);
}
function fan(b,x,y,z,r) {
  b.cyl(r,r*1.12,0.125,steel,x,y,z,16);
  b.cyl(r*0.91,r*0.91,0.019,dark,x,y+0.125,z,16);
  for(let i=0;i<5;i++)b.box(r*1.65,0.014,r*0.176,0x616962,x,y+0.146,z,{ry:i*Math.PI/5});
  b.cyl(r*0.26,r*0.26,0.022,concrete,x,y+0.152,z);
}
function hall(b,x,z,w,d,h,base=0.09,c=concrete) {
  b.rbox(w,h,d,c,x,base,z,{radius:0.054,seg:1});
  b.box(w+0.035,0.093,d+0.035,dark,x,base+0.04,z);
  b.box(w+0.063,0.077,d+0.06,roof,x,base+h,z);
  b.box(w-0.062,0.028,d-0.062,steel,x,base+h+0.077,z);
  for(const s of sides) {
    b.box(w,0.063,0.043,olive,x,base+h-0.116,z+s*d/2);
    for(let i=0;i<Math.floor(d/0.31);i++){
      const p=z-d/2+0.19+0.305*i;
      b.box(0.026,0.19,0.211,glass,x+s*w/2,base+h-0.366,p);
      b.box(0.036,0.024,0.238,light,x+s*w/2,base+h-0.39,p);
    }
    for(const a of sides)b.box(0.078,h,0.096,roof,x+s*(w/2-0.068),base,z+a*d/2);
  }
  const n=Math.floor(w/0.29);
  for(let i=0;i<n;i++)b.box(w/n-0.057,0.181,0.028,glass,x-w/2+w*(i+0.5)/n,base+h-0.353,z+d/2);
}
function bay(b,x,z,w,h){
  b.box(w+0.118,h+0.09,0.104,dark,x,0.091,z);
  for(let i=0;i<8;i++)b.box(w,h/8-0.012,0.047,steel,x,0.095+i*h/8,z+0.066);
  b.box(0.02,h,0.053,dark,x,0.095,z+0.08);
  b.box(w+0.18,0.057,0.27,roof,x,h+0.17,z+0.06);
  for(const s of sides){
    b.box(0.082,0.031,0.06,0xffe2a2,x+s*w/2,h+0.141,z+0.144);
    b.cyl(0.028,0.032,0.25,rail,x+s*w*0.57,0.09,z+0.227);
  }
}
function cargo(b,x,z,y,c) {
  b.box(0.71,0.316,0.334,c,x,y,z);
  for(let i=0;i<8;i++)b.box(0.026,0.324,0.347,dark,x-0.318+i*0.091,y,z);
  b.box(0.72,0.02,0.358,steel,x,y+0.323,z);
  for(const s of sides)b.box(0.022,0.282,0.018,light,x+0.36,y+0.021,z+s*0.069);
}
function fence(b,x,z,len){
  for(let i=0;i<=6;i++)b.box(0.023,0.425,0.023,dark,x+len*i/6,0.09,z);
  for(const y of [0.164,0.31,0.48])b.box(len,0.014,0.015,steel,x+len/2,y,z);
}
function ladder(b,x,z,height){
  for(const s of sides)b.box(0.019,height,0.023,steel,x+s*0.105,0.08,z);
  for(let i=1;i<height/0.126;i++)b.box(0.226,0.018,0.019,rail,x,i*0.126,z);
}
function gantry(b,x,z,w,y) {
  for(const s of sides){
    b.box(0.122,y,0.152,steel,x+s*w/2,0.09,z);
    b.box(0.174,0.24,0.215,rail,x+s*w/2,0.09,z);
  }
  for(const d of [0.08,0.295])b.box(w+0.23,0.053,0.17,rail,x,y+d,z);
  for(let i=0;i<12;i++)b.box(0.033,Math.hypot(0.235,w/12),0.056,rail,x-w/2+(i+0.5)*w/12,y+0.032,z,{rz:(i%2?1:-1)*Math.atan2(w/12,0.235)});
  b.box(0.34,0.161,0.222,dark,x+w*0.18,y,z);
  for(const s of sides)b.pipe([x+w*0.18+s*0.076,y,z],[x+w*0.18,y-0.514,z],0.012,dark);
  b.box(0.19,0.091,0.12,rail,x+w*0.18,y-0.574,z);
}
/** (kit, tur, kenglik, chuqurlik, lod) → { body, height, emitters, ... } */
export function germanBuilding(kit,type,W,H,lod='hi'){
  ({ THREE, Builder } = kit);
  const b=new Builder(34,lod), t=new Builder(76,lod);
  const result={emitters:[],height:1.8};
  const front=H/2;
  b.box(W-0.01,0.084,H-0.01,roof,0,0,0);
  if(type!=='wall'){
    for(let i=0;i<W;i++)for(let j=0;j<H;j++)b.box(0.982,0.022,0.982,(i+j)%3?0x777970:0x808176,i-(W-1)/2,0.066,j-(H-1)/2);
    for(const s of sides) {
      b.box(0.027,0.006,0.66,light,s*0.473,0.089,front-0.345);
      for(let i=0;i<4;i++)b.box(0.077,0.01,0.152,i%2?gold:dark,s*(W/2-0.143-i*0.079),0.092,front-0.11,{ry:-0.34});
    }
  }
  switch(type) {
    case 'hq':
      hall(b,0,-0.22,3.51,2.41,0.85);
      hall(b,-0.16,-0.4,2.41,1.64,0.613,1.04,olive);
      hall(b,0.32,-0.46,1.25,0.93,0.467,1.756,roof);
      for(const s of sides){
        hall(b,s*1.37,0.86,0.704,0.868,1.177);
        fan(b,s*1.37,1.377,0.86,0.204);
        b.box(0.087,0.64,0.091,steel,s*0.52,0.09,1.49);
      }
      bay(b,0,1.014,0.83,0.564);
      b.box(1.25,0.087,0.751,olive,0,0.707,1.221);
      badge(b,0,0.799,1.238,0.466);
      dish(b,-0.91,1.765,-0.43,0.322);
      mast(b,1.4,1.05,-0.97,1.47);
      mast(b,-1.52,1.05,-0.99,1.19);
      flag(b,0.34,1.197,0.453,0.39);
      t.box(0.707,0.076,0.097,light,0,0.123,0);
      t.cyl(0.034,0.086,0.16,dark);
      result.spin=t.build();result.spinPos=[0.32,2.33,-0.46];result.height=2.65;
      break;
    case 'barracks':
      for(const s of sides){
        hall(b,s*0.64,-0.45,1.107,1.723,0.91);
        bay(b,s*0.64,0.427,0.36,0.48);
        for(let i=0;i<4;i++)b.box(0.803,0.033,0.256,blue,s*0.64,1.11,-0.961+0.318*i,{rx:0.16});
      }
      fence(b,-1.37,1.288,0.89);fence(b,0.49,1.288,0.89);
      b.cyl(0.015,0.022,1.39,light,-1.237,0.09,0.918);
      flag(b,-1.024,1.19,0.918,0.435);
      for(let i=0;i<3;i++)b.box(0.11,0.143,0.305,olive,0.63+i*0.197,0.092,0.94);
      result.height=1.47;
      break;
    case 'powerPlant':
      hall(b,-0.412,-0.18,0.913,2.03,0.81);
      for(const z of [-0.719,0.25])fan(b,-0.402,1.005,z,0.347);
      for(const z of [-0.606,0.32]){
        b.rbox(0.504,0.551,0.769,olive,0.506,0.089,z);
        for(let i=0;i<8;i++)b.box(0.59,0.033,0.789,steel,0.51,0.101+i*0.057,z);
        for(const s of sides)b.cyl(0.04,0.065,0.225,dark,0.51,0.644,z+s*0.21);
      }
      for(const x of [0.251,0.641]){
        b.cyl(0.104,0.154,1.688,steel,x,0.09,-1.145);
        for(const y of [1.3,1.565])b.cyl(0.125,0.13,0.102,red,x,y,-1.145);
        result.emitters.push([x,1.79,-1.145]);
        b.pipe([x,0.768,0.4],[x,0.768,0.978],0.038,rail);
        b.pipe([x,0.768,0.978],[x,0.096,0.978],0.038,rail);
      }
      fence(b,-0.871,1.21,1.69);
      break;
    case 'supplyCenter':
      hall(b,0,-0.73,2.552,1.151,1.062,0.09,olive);
      for(const x of [-0.598,0.598])bay(b,x,-0.137,0.891,0.749);
      for(let i=0;i<3;i++)cargo(b,-0.991,0.407+i*0.379,0.094,[blue,olive,red][i]);
      cargo(b,-0.991,0.425,0.442,0x916042);
      for(let i=0;i<2;i++)for(let j=0;j<2;j++)b.box(0.33,0.32,0.35,0x997c54,0.63+i*0.36,0.089,0.55+j*0.39);
      b.box(0.345,0.274,0.461,rail,0.084,0.1,0.769);
      b.box(0.297,0.256,0.211,glass,0.084,0.374,0.699);
      for(const s of sides)b.box(0.041,0.695,0.046,dark,0.084+s*0.122,0.09,0.998);
      result.height=1.32;
      break;
    case 'factory':
      hall(b,0,-0.39,3.58,1.96,1.296,0.09,olive);
      for(const s of sides){
        bay(b,s*0.822,0.589,1.26,0.981);
        fan(b,s*1.355,1.49,-0.83,0.249);
        for(let i=0;i<5;i++)b.box(0.068,0.1,1.72,roof,s*(i*0.217+0.139),1.482,-0.414);
      }
      ladder(b,-1.638,0.668,1.471);
      gantry(b,0,1.092,3.544,1.68);
      result.height=2.05;
      break;
    case 'techCenter':
      hall(b,0,-0.521,2.674,1.585,1.106,0.09,steel);
      for(const s of sides)b.box(1.484,0.085,1.84,roof,0.684*s,1.411,-0.512,{rz:-s*0.241});
      b.box(2.406,0.558,1.657,concrete,0,1.044,-0.533);
      bay(b,0,0.315,2.239,0.887);
      for(let i=0;i<6;i++)b.box(0.096,0.011,0.195,light,(i-2.5)*0.169,0.092,1.32);
      b.box(0.04,0.012,0.681,rail,0,0.091,0.816);
      dish(b,0.89,1.514,-0.755,0.236);
      b.barrel(0.16,0.58,olive,-1.31,0.272,0.945);
      result.height=2.062;
      break;
    case 'incomeBuilding':
      hall(b,-0.809,-0.171,0.99,2.19,0.832,0.09,blue);
      for(const z of [-0.801,0.24]){
        b.cyl(0.444,0.444,1.039,concrete,0.541,0.094,z,18);
        b.cyl(0.115,0.475,0.18,steel,0.541,1.133,z,18);
        for(const y of [0.21,0.936])b.cyl(0.454,0.454,0.057,olive,0.541,y,z,18);
      }
      ladder(b,0.53,0.705,1.126);
      b.pipe([-0.804,1.142,-0.796],[0.538,1.142,-0.796],0.069,rail);
      cargo(b,-0.801,1.189,0.092,0x825638);
      result.height=1.33;
      break;
    case 'port':
      hall(b,-0.338,-0.805,1.976,1.035,0.866,0.09,blue);
      bay(b,-0.439,-0.265,0.857,0.583);
      gantry(b,0,0.392,2.326,1.461);
      mast(b,1.144,0.088,-0.975,1.545);
      cargo(b,-0.929,0.017,0.095,olive);
      for(const s of sides){
        b.box(0.415,0.119,1.258,concrete,s*1.188,0.012,1.268);
        for(const z of [0.867,1.315,1.761]){
          b.cyl(0.066,0.048,0.124,dark,s*1.179,0.129,z);
          b.wheel(0.098,0.071,s*1.184,0.038,z+0.099);
        }
      }
      break;
    case 'tower':
      b.cyl(0.51,0.853,0.341,concrete,0,0.089,0,8);
      b.cyl(0.412,0.513,0.868,olive,0,0.43,0,8);
      b.cyl(0.626,0.592,0.198,glass,0,1.298,0,8);
      b.cyl(0.67,0.653,0.093,steel,0,1.496,0,8);
      ladder(b,0,0.551,1.513);
      t.cyl(0.266,0.368,0.245,olive,0,0,0,8);
      for(const z of [-0.117,0.117])t.barrel(0.041,0.819,dark,0,0.129,z);
      t.box(0.138,0.104,0.161,glass,0,0.241,0);
      result.turret=t.build();result.pivot=[0,1.594,0];result.muzzle=[0.819,0.129,0];result.height=1.958;
      break;
    case 'wall':
      b.box(1,0.531,0.463,concrete,0,0.086,0);
      b.box(1,0.084,0.537,steel,0,0.617,0);
      for(const s of sides)b.box(0.109,0.633,0.572,roof,s*0.431,0.09,0);
      b.box(0.631,0.056,0.467,olive,0,0.441,0);
      result.height=0.729;
      break;
    case 'superweapon':
      hall(b,0,-0.396,3.59,2.258,0.816,0.09,roof);
      hall(b,0,-0.861,1.861,0.94,0.602,1.01,steel);
      for(const s of sides){
        dish(b,1.329*s,1.014,-0.692,0.396);
        mast(b,1.52*s,0.092,1.302,1.766);
        hall(b,1.05*s,1.01,0.637,0.647,0.693);
      }
      bay(b,0,0.759,1.041,0.63);
      b.cyl(0.358,0.401,0.124,steel,0,1.718,-0.87);
      b.add(new THREE.SphereGeometry(0.343,16,10),light,{x:0,y:1.91,z:-0.87});
      badge(b,0,1.016,0.224,0.516);
      result.height=2.256;
      break;
    case 'airfield':
      // Aerodrom (#73): uchish yo'lagi, angar va dispetcher minorasi
      b.box(3.7,0.05,1.2,dark,0,0.09,0.95);
      for(let i=0;i<8;i++)b.box(0.24,0.012,0.05,light,(i-3.5)*0.44,0.14,0.95);
      hall(b,-0.75,-0.85,2.1,1.55,1.02,0.09,steel);
      for(const s of sides)b.box(1.1,0.085,1.66,roof,-0.75+0.52*s,1.2,-0.85,{rz:-s*0.2});
      bay(b,-0.75,-0.07,1.7,0.86);
      b.cyl(0.16,0.2,1.32,concrete,1.32,0.09,-1.15,10);
      b.cyl(0.3,0.25,0.28,glass,1.32,1.41,-1.15,10);
      mast(b,1.32,1.69,-1.15,0.5);
      badge(b,-0.75,0.62,0.05,0.3);
      result.height=2.2;
      break;
    default: throw Error(type);
  }
  return {...result,body:b.build()};
}
