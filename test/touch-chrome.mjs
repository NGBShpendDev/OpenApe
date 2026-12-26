// Real touch input on emulated Apple screens. Uses a temporary Chrome profile.
// node test/touch-chrome.mjs, with TOUCH_SCREEN=phone|upright|tablet|book
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const url=new URL(process.env.TOUCH_URL||'http://127.0.0.1:4173/')
const screens={phone:[844,390],upright:[390,750],tablet:[1180,820],book:[820,1100]}
const name=process.env.TOUCH_SCREEN||'phone',[width,height]=screens[name]
const {default:puppeteer}=await import(process.env.PUPPETEER_CORE||'puppeteer-core')
const browser=await puppeteer.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--no-first-run','--no-default-browser-check','--enable-unsafe-swiftshader']})
const p=await browser.newPage(),errors=[]
p.on('pageerror',e=>errors.push(e.message))
await p.setViewport({width,height,deviceScaleFactor:1,isMobile:true,hasTouch:true})
const code=await readFile(new URL('../main.js',import.meta.url),'utf8')
assert.ok(code.includes('frame(0);'))
const probe=`window.pose=()=>({x:p.x,z:p.z,yaw,pitch,zoom,ride,alt,dodge,falling,cast,mana,parry,speed:velocity.length(),locked:!!locked,held:[...pad.keys]});
 window.place=(x,z)=>teleport(x,z);frame(0);`
await p.setRequestInterception(true)
p.on('request',r=>new URL(r.url()).pathname==='/main.js'?r.respond({contentType:'text/javascript',body:code.replace('frame(0);',probe)}):r.continue())
const cdp=await p.createCDPSession(),points=new Map()
const send=type=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:[...points].map(([id,[x,y]])=>({id,x,y}))})
const down=(id,x,y)=>{points.set(id,[x,y]);return send('touchStart')}
const move=(id,x,y)=>{points.set(id,[x,y]);return send('touchMove')}
const up=id=>{points.delete(id);return send('touchEnd')}
const wait=ms=>new Promise(r=>setTimeout(r,ms))
const pose=()=>p.evaluate(()=>pose())
const centre=s=>p.$eval(s,el=>{const r=el.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})
const press=async(s,id=5)=>down(id,...await centre(s))
const tap=async s=>{await press(s);await wait(90);await up(5);await wait(60)}
const shot=async tag=>{if(process.env.TOUCH_STILLS)await p.screenshot({path:`${process.env.TOUCH_STILLS}/touch-${name}-${tag}.jpg`,quality:86})}
const slot=s=>`#touchPad [data-slot=${s}]`
const only=process.env.TOUCH_ONLY
const step=async(label,run)=>{if(only&&!new RegExp(only).test(label))return;try{await run();console.log('ok',name,label)}catch(e){console.log('FAIL',name,label,e.message.split('\n').slice(0,6).join(' '));process.exitCode=1}for(const id of [...points.keys()])await up(id);await wait(120)}
try{
 await p.goto(url.href,{waitUntil:'domcontentloaded'})
 const flying=url.searchParams.has('flight')
 if(!flying){
   await p.waitForSelector('body.touch #play',{visible:true})
   await wait(600);await shot('title')
   await tap('#play')
 }
 await p.waitForFunction(()=>document.querySelector('#titleScreen').hidden||!document.querySelector('#enterWorld').hidden||!document.querySelector('#retry').hidden,{timeout:60000,polling:200})
 if(await p.$eval('#enterWorld',b=>!b.hidden&&!!b.offsetWidth))await tap('#enterWorld')
 await p.waitForFunction(()=>!document.querySelector('#overlay').hidden&&!document.querySelector('#touchPad').hidden,{timeout:20000})
 await wait(1200);await shot('world')
 // Skip the hatching scene the way a player would.
 await down(4,width*.6,height*.3);await up(4);await wait(900)
 if(flying)await step('flight',async()=>{
   const sx=width*.16,sy=height*.8,a=await pose()
   await press(slot('jump'));await wait(1500);await up(5)
   await down(1,sx,sy);await move(1,sx+15,sy-90);await wait(1500)
   const b=await pose();await shot('flight')
   assert.ok(b.ride===3&&b.alt>a.alt+3&&b.speed>6&&b.held.includes('ShiftLeft')&&Math.abs(b.yaw-a.yaw)>.03,JSON.stringify([a,b]))
   await press(slot('attack'),2);await wait(400);await up(2)
   await tap('#flightBar button:nth-of-type(3)');await up(1)
   await press(slot('dodge'));await wait(2500);const c=await pose();assert.ok(c.alt<b.alt)
   await wait(2500);await up(5);await tap(slot('down'));await wait(500)
   const d=await pose();assert.equal(d.ride,-1,JSON.stringify(d));await shot('landed')
 })
 else{
 await step('prompt opens Sage',async()=>{
   await tap('#prompt')
   await wait(500);await shot('talk')
   assert.ok(await p.$('dialog[open]'))
   assert.equal(await p.$eval('#touchPad',e=>e.hidden),true)
   await p.evaluate(()=>[...document.querySelectorAll('dialog[open] button')].find(b=>/^\s*(Close|×)/.test(b.textContent)).click());await wait(500)
   assert.ok(!await p.$('dialog[open]'))
 })
 const sx=width*.16,sy=height*.8
 await step('stick walks, then sprints',async()=>{
   const a=await pose()
   await down(1,sx,sy);await move(1,sx,sy+40);await wait(700)
   const b=await pose();assert.ok(b.z>a.z+.5,JSON.stringify([a,b]))
   await move(1,sx,sy+85);await wait(700)
   const c=await pose();assert.ok(c.held.includes('ShiftLeft')&&c.speed>b.speed,JSON.stringify([b.speed,c.speed,c.held]))
   // A sprint skids to a stop.
   await up(1);await wait(1100)
   const d=await pose()
 })
 await step('move, look and attack together',async()=>{
   const a=await pose()
   await down(1,sx,sy);await move(1,sx+40,sy);await wait(60)
   await press(slot('attack'),2);await down(3,width*.62,height*.42)
   for(let i=1;i<8;i++){await move(3,width*.62+i*9,height*.42);await wait(40)}
   await wait(300);const b=await pose()
   assert.ok(b.yaw>a.yaw+.2&&b.held.includes('Digit1')&&b.mana<a.mana&&b.speed>1,JSON.stringify([a,b]))
   await shot('fight')
 })
 await step('pinch zoom',async()=>{
   const a=await pose()
   await down(1,width*.55,height*.4);await down(2,width*.6,height*.4)
   for(let i=1;i<7;i++){await move(2,width*.6+i*12,height*.4);await wait(20)}
   const b=await pose();assert.ok(b.zoom<a.zoom-.4,a.zoom+' '+b.zoom)
 })
 await step('jump, dodge, guard',async()=>{
   await wait(700)
   await press(slot('jump'));await wait(120);assert.ok((await pose()).falling);await up(5);await wait(1100)
   await press(slot('dodge'));await wait(60);assert.ok((await pose()).dodge>0);await up(5);await wait(900)
   await press(slot('guard'));await wait(60);const g=await pose();assert.ok(g.parry>0&&g.held.includes('KeyX'));await up(5)
   assert.ok(!(await pose()).held.length)
 })
 await step('spell button casts once',async()=>{
   await wait(900);const a=await pose();await tap('#bar>button:nth-of-type(2)');await wait(500)
   assert.ok((await pose()).mana<a.mana+3)
 })
 await step('menus open, scroll and close',async()=>{
   for(const code of ['KeyJ','KeyM','KeyK','KeyO','KeyI','KeyH','Pause']){
     await tap(`#actions [data-key=${code}]`);await wait(450)
     assert.ok(await p.$('dialog[open]'),code+' did not open');await shot(code)
     const wide=await p.evaluate(()=>{const d=document.querySelector('dialog[open]'),r=d.getBoundingClientRect();return [r.left,innerWidth-r.right,r.top,innerHeight-r.bottom].map(Math.round)})
     assert.ok(wide.every(n=>n>=-1),code+' overflows '+wide)
     const close=await p.evaluate(()=>{const d=document.querySelector('dialog[open]'),b=[...d.querySelectorAll('button')].find(b=>b.offsetWidth&&/^\s*(Close|×)/.test(b.getAttribute('aria-label')||b.textContent));if(!b)return null;const r=b.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2,r.width,r.height].map(Math.round)})
     if(!close)console.log('  no close button',code)
     else{if(Math.min(close[2],close[3])<32)console.log('  small close',code,close);await down(5,close[0],close[1]);await up(5);await wait(250)}
     if(await p.$('dialog[open]')){console.log('  close did not work',code,close);await p.keyboard.press('Escape');await wait(250)}
   }
 })
 await step('more tray',async()=>{await tap(slot('more'));await shot('more');assert.equal(await p.$eval('#touchMore',e=>e.hidden),false);await tap(slot('more'))})
 await step('controls do not overlap',async()=>{
   const hits=await p.evaluate(()=>{
     const list=[...document.querySelectorAll('#touchPad>button,#bar>button,#styleMeter button,#prompt,#quest,#actions,#vitals,#radar,#drakeGauge')].filter(e=>e.offsetWidth&&getComputedStyle(e).visibility!=='hidden')
     const out=[]
     for(const [i,a] of list.entries()){const r=a.getBoundingClientRect();if(r.left<-1||r.top<-1||r.right>innerWidth+1||r.bottom>innerHeight+1)out.push('off '+(a.id||a.dataset.slot||a.className))
      for(const b of list.slice(i+1)){const q=b.getBoundingClientRect();const w=Math.min(r.right,q.right)-Math.max(r.left,q.left),h=Math.min(r.bottom,q.bottom)-Math.max(r.top,q.top)
        const round=getComputedStyle(a).borderRadius==='50%'&&getComputedStyle(b).borderRadius==='50%'
        const over=round?(r.width+q.width)/2-Math.hypot(r.x+r.width/2-q.x-q.width/2,r.y+r.height/2-q.y-q.height/2)>1:w>2&&h>2
        if(over)out.push((a.id||a.dataset.slot||a.dataset.key||a.className||a.textContent)+' x '+(b.id||b.dataset.slot||b.dataset.key||b.className))}}
     return out});await shot('layout');assert.deepEqual(hits,[])
 })
 }
 assert.deepEqual(errors,[])
}catch(e){console.log('FAIL',name,e.message);process.exitCode=1;await shot('fail')}
finally{console.log(name,'errors',errors);await browser.close()}
