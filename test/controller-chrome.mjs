// Temporary Chrome profile, standard gamepad fixture. The local probe reads state
// for assertions only. Production checks use visible UI and no game instrumentation.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const url=new URL(process.env.PAD_URL||'http://127.0.0.1:4727/?low=1')
const local=['127.0.0.1','localhost'].includes(url.hostname)
test('DualSense layout in Chrome',{skip:!!process.env.NODE_TEST_CONTEXT,timeout:240000},async()=>{
 const {default:puppeteer}=await import(process.env.PUPPETEER_CORE||'puppeteer-core')
 const browser=await puppeteer.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--enable-unsafe-swiftshader','--no-first-run','--no-default-browser-check']})
 const p=await browser.newPage(),errors=[]
 p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
 p.setDefaultTimeout(10000)
 await p.setViewport({width:1360,height:840})
 if(local){
   const code=await readFile(new URL('../main.js',import.meta.url),'utf8')
   assert.ok(code.includes('frame(0);'))
   const probe='window.pose=()=>({x:p.x,z:p.z,yaw,pitch,ride,alt,cast,dodge,speed:velocity.length(),mana,falling,parry,stamina,t});frame(0);'
   await p.setRequestInterception(true)
   p.on('request',r=>new URL(r.url()).pathname==='/main.js'?r.respond({contentType:'text/javascript',body:code.replace('frame(0);',probe)}):r.continue())
 }
 await p.evaluateOnNewDocument(()=>{
   const fixture={index:1,id:'Simulated DualSense',mapping:'standard',connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({value:0,pressed:false}))}
   window.stick=(x,y,u,v)=>{fixture.axes=[x,y,u,v]}
   window.setButtons=ids=>fixture.buttons.forEach((b,i)=>{b.pressed=ids.includes(i);b.value=+b.pressed})
   window.connect=v=>{fixture.connected=v}
   Object.defineProperty(navigator,'getGamepads',{value:()=>[null,fixture.connected?fixture:null]})
 })
 const frames=(n=3)=>p.evaluate(n=>new Promise(resolve=>{
   function tick(){if(!--n)resolve();else requestAnimationFrame(tick)}
   requestAnimationFrame(tick)
 }),n)
 const buttons=async(...ids)=>{await p.evaluate(ids=>setButtons(ids),ids);await frames(2)}
 const press=async(...ids)=>{await buttons(...ids);await buttons()}
 const axes=(x=0,y=0,u=0,v=0)=>p.evaluate(args=>stick(...args),[x,y,u,v])
 const shot=async name=>{if(process.env.PAD_STILLS)await p.screenshot({path:process.env.PAD_STILLS+'/mudtopia-pad-'+name+'.jpg',quality:86})}
 const ready=async()=>{
   await p.waitForFunction(()=>document.querySelector('#titleScreen').hidden&&!document.querySelector('#overlay').hidden,{timeout:100000})
   await frames()
 }
 try{
   await p.goto(url.href,{waitUntil:'domcontentloaded',timeout:80000})
   await p.waitForSelector('body.usingPad #play',{visible:true})
   await frames()
   assert.equal(await p.evaluate(()=>document.activeElement.id),'play')
   await press(5)
   assert.equal(await p.$eval('#dragonChoice [aria-pressed=true]',b=>b.dataset.element),'ice')
   await press(13);assert.equal(await p.evaluate(()=>document.activeElement.id),'slots')
   await press(12);await press(0)
   await ready()
   console.log('Dragon selected, entered world')
   await p.waitForSelector('body.usingPad #bar button')
   assert.equal(await p.$eval('#bar kbd',k=>k.textContent),'R2')
   if(local){
     const start=await p.evaluate(()=>pose())
     await axes(0,-.52,.64,.46);await frames(12)
     const slow=await p.evaluate(()=>pose())
     assert.ok(slow.speed>.3&&slow.speed<4&&slow.z<start.z&&slow.yaw>start.yaw&&slow.pitch>start.pitch)
     await axes(0,-1);await press(10);await frames(10)
     assert.ok((await p.evaluate(()=>pose())).speed>slow.speed)
     await axes();await frames(9)
     await press(0);await p.waitForFunction(()=>pose().falling)
     await p.waitForFunction(()=>!pose().falling)
     await press(1);await p.waitForFunction(()=>pose().dodge>0)
     await p.waitForFunction(()=>!pose().dodge)
     await press(4);await p.waitForFunction(()=>pose().parry>0)
     await p.waitForFunction(()=>!pose().parry)
     await buttons(7);await p.waitForFunction(()=>pose().cast>0||pose().mana<99)
     await buttons();await frames(9)
     console.log('Analog speed, sprint, camera, jump, evade, guard and casting passed')
   }
   await shot('hud')
   await press(9)
   await p.waitForSelector('#system[open] #resume')
   await press(13);assert.notEqual(await p.evaluate(()=>document.activeElement.id),'resume')
   await press(1)
   await p.waitForSelector('#system[open]',{hidden:true})
   await press(15)
   await p.waitForSelector('#artBook[open]')
   await press(1)
   await p.waitForSelector('#artBook[open]',{hidden:true})
   await axes(0,-1);await frames(5)
   await p.evaluate(()=>connect(false));await frames(14)
   assert.equal(await p.$eval('#bar kbd',k=>k.textContent),'1')
   if(local)assert.ok((await p.evaluate(()=>pose())).speed<.35)
   await axes();await p.evaluate(()=>connect(true));await frames(3)
   await p.keyboard.press('Escape')
   await p.waitForSelector('#system[open]')
   await press(1)
   console.log('Pause, skills, disconnect and keyboard fallback passed')
   const sky=new URL(url);sky.searchParams.set('flight','ice')
   await p.goto(sky.href,{waitUntil:'domcontentloaded',timeout:80000})
   await ready()
   await p.waitForSelector('#overlay.ridingDragon')
   await buttons(0)
   await p.waitForFunction(()=>parseInt(document.querySelectorAll('.flightNumber b')[1].textContent)>36)
   await axes(.55,-.8);await buttons();await frames(12)
   if(local){const state=await p.evaluate(()=>pose());assert.ok(state.ride===3&&state.alt>5&&state.speed>1)}
   await shot('flight')
   await axes(0,1);await buttons(1)
   await p.waitForFunction(()=>parseInt(document.querySelectorAll('.flightNumber b')[1].textContent)===0)
   await frames(8);await axes();await buttons();await press(3)
   await p.waitForSelector('#overlay.ridingDragon',{hidden:true})
   console.log('Dragon climb, bank, descent and dismount passed')
   assert.deepEqual(errors,[])
 }catch(e){
   console.error(await p.evaluate(()=>[document.activeElement?.id,document.querySelector('dialog[open]')?.id,document.querySelector('#toast')?.innerText,window.pose?.()]))
   await shot('error');throw e
 }finally{await browser.close()}
})
