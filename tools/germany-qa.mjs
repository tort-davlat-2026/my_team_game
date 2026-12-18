// Run after npm run build. Temporary isolated Chrome profile, localhost only.
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { Buffer } from 'node:buffer';
import { existsSync, readFileSync, writeFileSync, mkdtempSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import process from 'node:process';
const { WebSocket, console, URL, fetch }=globalThis;

const profile=mkdtempSync(path.join(tmpdir(),'de-game-'));
const out='reports/germany';
mkdirSync(out,{recursive:true});
const server=createServer((req,res)=>{
  const name=new URL(req.url,'http://localhost').pathname;
  const f=path.resolve('dist',name==='/'?'index.html':name.slice(1));
  if(!f.startsWith(path.resolve('dist')+path.sep)||!existsSync(f))return res.writeHead(404).end();
  res.setHeader('Content-Type',({'.js':'text/javascript','.html':'text/html','.png':'image/png','.json':'application/json','.ogg':'audio/ogg','.mp3':'audio/mpeg'})[path.extname(f)]??'application/octet-stream');
  res.end(readFileSync(f));
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const chrome=spawn(process.env.CHROME_PATH??'C:/Program Files/Google/Chrome/Application/chrome.exe',
  ['--headless','--no-first-run','--disable-background-networking','--enable-unsafe-swiftshader','--user-data-dir='+profile,'--remote-debugging-port=0','about:blank'],
  {windowsHide:true,stdio:'ignore'});
const errors=[];
let ws;
try {
  const portFile=path.join(profile,'DevToolsActivePort');
  for(let i=0;i<120&&!existsSync(portFile);i++)await wait(100);
  const port=Number(readFileSync(portFile,'utf8').split('\n')[0]);
  const tabs=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
  ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);
  await new Promise(r=>ws.onopen=r);
  let seq=0;
  const pending=new Map();
  ws.onmessage=e=>{
    const m=JSON.parse(e.data);
    if(m.id && pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id);}
    if(m.method==='Runtime.exceptionThrown'||m.method==='Runtime.consoleAPICalled'&&m.params.type==='error'){
      const error=JSON.stringify(m.params).slice(0,560);
      errors.push(error);console.log(error);
    }
  };
  const call=async(method,params={})=>{
    const id=++seq;
    const result=new Promise(r=>pending.set(id,r));
    ws.send(JSON.stringify({method,params,id}));
    const m=await result;
    if(m.error)throw Error(m.error.message);
    return m.result;
  };
  const run=async expression=>{
    const r=await call('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});
    if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description??r.exceptionDetails.text);
    return r.result.value;
  };
  const ready=async expr=>{
    for(let i=0;i<200;i++){
      if(errors.length)throw Error(errors[0]);
      if(await run(expr))return;
      await wait(150);
    }
    throw Error(expr);
  };
  const size=async(width,height)=>call('Emulation.setDeviceMetricsOverride',{width,height,mobile:false,deviceScaleFactor:1});
  const shot=async name=>{
    const {data}=await call('Page.captureScreenshot',{format:'png',fromSurface:true});
    writeFileSync(out+'/'+name+'.png',Buffer.from(data,'base64'));
    console.log(name);
  };
  await call('Runtime.enable');
  await call('Page.enable');
  await size(1366,768);
  await call('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+'/'});
  await ready('window.__game?.scene.isActive("MenuScene")');
  await run('window.g=__game.scene.getScene("GameScene"); __game.scene.getScene("MenuScene").start({mode:"play",countryId:"germany",seed:42});true');
  await ready('g.buildMenu?.preview?.tex && g.sim.tick>1');
  await run('g.cameraControl.edgeScroll=false;g.setPaused(true);true');
  const frame='new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))';
  await run(frame);
  await shot('start');
  console.log(await run(`(()=>{
    const m=g.buildMenu,s=g.selection,w=g.sim.world;
    const press=(kind,type)=>{const b=m.buttons.find(b=>b.kind===kind&&(!type||b.type===type)&&!b.hidden);if(!b)throw Error(kind);m.pointerDown({x:b.x+b.w/2,y:b.y+b.h/2,rightButtonDown:()=>false});m.update()};
    press('build','powerPlant');if(m.mode?.type!=='powerPlant')throw Error('placement');
    m.cancelMode();press('toggle');if(!m.showResearch)throw Error('research');press('toggle');
    for(const p of m.buttons.filter(b=>b.kind==='page')){m.pressButton(p,false);m.update();if(m.arsenalPage!==p.page)throw Error('page')}
    const hq=w.buildingsOf('germany').find(b=>b.type==='hq');
    const builder=w.unitsOf('germany')[0];
    const tile=hq.x/(hq.tx+hq.w/2);
    const add=(base,type,dx,dy,fields={})=>{
      const x=hq.x+dx*tile,y=hq.y+dy*tile;
      const e=w.addEntity({...base,type,x,y,prevX:x,prevY:y,...fields});
      return e;
    };
    for(const [type,dx,dy,bw,bh] of [['powerPlant',-4,0,2,3],['barracks',-3,4,3,3],['factory',4,1,4,3],['techCenter',4,-3,3,3],['tower',2,5,2,2],['supplyCenter',-3,-4,3,3]]){
      add(hq,type,dx,dy,{tx:hq.tx+2+dx-bw/2,ty:hq.ty+2+dy-bh/2,w:bw,h:bh,queue:[]});
    }
    const tank=add(builder,'leopard8',0,3,{hp:702,maxHp:820,crusher:2});
    add(builder,'gepard',1.28,3);add(builder,'special',0,4.2);
    for(let i=0;i<6;i++)add(builder,i%3?'infantry':'rocket',-1.3+(i%3)*0.4,5+Math.floor(i/3)*0.41,{archetype:'infantry'});
    s.setSelection([tank.id],false);g.cameraControl.jumpTo(hq.x,hq.y+tile*3);m.update();
    return [g.view3d,g.cameraControl.zoom,m.preview.sheet?.width];
  })()`));
  const results=[];
  for(const [width,height] of [[1280,720],[1366,768],[1920,1080],[2560,1440],[3840,2160]]){
    await size(width,height);
    await ready('g.scale.width==='+width+'&&g.buildMenu.preview.tex.width==='+width);
    await run(frame);
    const info=await run(`(()=>{
      const m=g.buildMenu,r=m.rect;
      const canvas=g.s3.renderer.domElement;
      if(canvas.clientWidth!==g.scale.width||canvas.clientHeight!==g.scale.height)throw Error('3D canvas size');
      const list=m.buttons.filter(b=>!b.hidden);
      const overlap=list.some((b,i)=>list.slice(i+1).some(a=>a.x<b.x+b.w&&a.y<b.y+b.h&&b.x<a.x+a.w&&b.y<a.y+a.h));
      const clipped=list.some(b=>b.x<r.x||b.x+b.w>g.scale.width||b.y<r.y||b.y+b.h>g.scale.height);
      return {width:g.scale.width,height:g.scale.height,panel:r.h,overlap,clipped,draws:g.s3.renderer.info.render.calls,triangles:g.s3.renderer.info.render.triangles};
    })()`);
    results.push(info);
    if(info.overlap||info.clipped)throw Error(JSON.stringify(info));
    await shot(width+'x'+height);
    if(process.env.QUICK)break;
  }
  await size(1366,768);await ready('g.scale.width===1366');
  await run('g.buildMenu.showResearch=true;g.buildMenu.update();true');await run(frame);await shot('research');
  const perf=await run(`(async()=>{
    g.buildMenu.showResearch=false;g.buildMenu.update();
    const m=g.buildMenu,at=performance.now();
    for(let i=0;i<50;i++){m.preview.last=null;m.update()}
    const ms=(performance.now()-at)/50;
    const start=performance.now();
    for(let i=0;i<12;i++)await new Promise(r=>requestAnimationFrame(r));
    return {panelMs:ms,headlessFps:12000/(performance.now()-start)};
  })()`);
  await call('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+'/?view=2d'});
  await wait(600);
  await ready('window.__game?.scene.isActive("MenuScene")');
  await run('window.g=__game.scene.getScene("GameScene"); __game.scene.getScene("MenuScene").start({mode:"play",countryId:"germany",seed:42});true');
  await ready('g.buildMenu?.preview?.tex && g.sim.tick>1 && !g.view3d');
  await run(frame);
  await shot('fallback');
  if(errors.length)throw Error(errors[0]);
  console.log(JSON.stringify({results,perf,errors}));
  writeFileSync(out+'/checks.json',JSON.stringify({results,perf,errors},null,2));
} finally {
  ws?.close();chrome.kill();server.close();
}
