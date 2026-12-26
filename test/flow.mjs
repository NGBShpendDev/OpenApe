// Run directly on a local server. A fresh profile keeps the demo slot separate.
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import test from 'node:test'
import {flowReel} from './flow-reel.js'
test('Follow, shoulder cast and dodge',{
 skip:process.env.NODE_TEST_CONTEXT?'Run with node test/flow.mjs':false,timeout:240000
},async()=>{
 const {default:puppeteer}=await import(process.env.PUPPETEER_CORE||'puppeteer-core')
 const browser=await puppeteer.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--no-first-run','--no-default-browser-check','--enable-unsafe-swiftshader']})
 try{
 const page=await browser.newPage(),errors=[],low=!!Number(process.env.QA_LOW)
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)})
 page.on('console',e=>{if(e.type()==='error'){console.error(e.text().slice(-1400),e.stackTrace().slice(0,3));errors.push(e.text())}})
 await page.setViewport({width:1280,height:720})
 const shot=async name=>{
   if(process.env.QA_SHOTS)await page.screenshot({path:join(process.env.QA_SHOTS,(low?'low-':'')+name+'.jpg'),quality:95})
 }
 const main=(await readFile('main.js','utf8')).replace('draw(t,p)','renderer.info.autoReset=false;renderer.info.reset();draw(t,p);samples.push([now,renderer.info.render.calls,renderer.info.render.triangles]);if(samples.length>12)samples.shift()').replace('frame(0);',`
   const samples=[]
   window.checkFlow={
     kit(){return !!(hero.root.getObjectByName('Kingfisher')?.visible&&scene.getObjectByName('Lantern Mire procession')?.visible)},
     pose(){return {x:p.x,z:p.z,arm,fov:camera.fov,t,lock:!!locked,dodge,cast,hp:locked?.hp}},
     engage(){locked.stunned=0;locked.angry=20},
     stage(d=15){
       const e=enemies.find(o=>o.seal===1)
       teleport(e.x,e.z);resetEnemy(e);cool.fill(0);mana=stamina=100;e.hp=e.max=5000;e.stunned=t+60
       yaw=-Math.PI/6;pitch=.07;zoom=arm=5.6;save.worldTime=17.5*40
       // The former approach is now a swimmable pool. Aim and dodge need land.
       for(let i=0;i<24&&footing(e.x-d*sin(yaw),e.z+d*cos(yaw))<.25;i++)yaw+=Math.PI/12
       const x=e.x-d*sin(yaw),z=e.z+d*cos(yaw)
       p.set(x,floor(x,z),z);lock(e);hero.root.rotation.y=Math.PI-yaw
     },
     setTime(t){save.worldTime=t},
     sample(){return [scene.userData.night,scene.userData.rain,scene.getObjectByName('Passing front').visible,Math.round((samples.at(-1)[0]-samples[0][0])/(samples.length-1)),...samples.at(-1).slice(1)]},
     go(time,x,z,a=0,tilt=.124,d=5.6,front=false){
       save.worldTime=time;teleport(x,z);yaw=a;pitch=tilt;zoom=arm=d;hudDue=0
       hero.root.rotation.y=Math.PI-yaw+(front?Math.PI:0)
     }
   }
   frame(0);`)
 await page.setRequestInterception(true)
 page.on('request',r=>r.url().endsWith('/main.js')?r.respond({contentType:'text/javascript',body:main}):r.continue())
 await page.evaluateOnNewDocument(()=>{
   if(!localStorage.getItem('openape.mudtopia.1'))localStorage.setItem('openape.mudtopia.1',JSON.stringify({dragon:{hatched:true,element:'dark'}}))
 })
 const start=async()=>{
   await page.waitForFunction(()=>typeof document.querySelector('#play')?.onclick==='function')
   await page.click('#play')
   await page.waitForFunction(()=>(window.checkFlow&&document.querySelector('#titleScreen').hidden)||!document.querySelector('#retry').hidden)
   assert.deepEqual(errors,[])
 }
 await page.goto('http://127.0.0.1:'+(process.env.PORT||4173)+'/'+(low?'?low=1':''),{waitUntil:'domcontentloaded'})
 await start()
 const frames=async(n=16)=>page.evaluate(n=>new Promise(done=>{
   function tick(){if(--n<=0)done();else requestAnimationFrame(tick)}
   requestAnimationFrame(tick)
 }),n)
 const pose=()=>page.evaluate(()=>checkFlow.pose())
 const log=async label=>console.log(label,await pose(),await page.evaluate(()=>checkFlow.sample()))
 await frames(10);await shot('start')
 assert.ok(await page.evaluate(()=>checkFlow.kit()))
 await page.keyboard.press('Backquote')
 await page.evaluate(()=>checkFlow.go(17*40,0,156,Math.PI,.035))
 await frames();await log('arcade');await shot('gate')
 await page.keyboard.down('KeyW')
 await page.waitForFunction(()=>checkFlow.pose().z>164)
 await shot('walk')
 await page.keyboard.down('ShiftLeft')
 await page.waitForFunction(()=>checkFlow.pose().z>172)
 await log('sprint');await shot('sprint')
 await page.keyboard.up('ShiftLeft');await page.keyboard.up('KeyW')
 await page.evaluate(()=>checkFlow.go(21*40,0,168,Math.PI,-.105))
 await frames();await shot('night')
 await page.keyboard.press('Backquote')
 await page.evaluate(()=>checkFlow.stage())
 await frames(12);await shot('boss')
 await page.mouse.move(605,350)
 await page.mouse.down({button:'right'})
 await page.waitForFunction(()=>checkFlow.pose().fov<47)
 await frames(7);await log('aim');await shot('aim')
 assert.equal(await page.$eval('#spellSight',e=>e.hidden),false)
 assert.equal(await page.$eval('#overlay',e=>getComputedStyle(e,'::before').visibility),'hidden')
 await page.mouse.down({button:'left'});await page.mouse.up({button:'left'});await frames(6)
 await shot('cast')
 await page.keyboard.down('KeyD');await page.keyboard.press('KeyF')
 await page.waitForFunction(()=>checkFlow.pose().dodge>0&&checkFlow.pose().fov>53)
 await log('roll');await shot('roll')
 await page.keyboard.up('KeyD');await page.mouse.up({button:'right'})
 await page.waitForFunction(()=>!checkFlow.pose().dodge&&Math.abs(checkFlow.pose().fov-54)<.35);await frames(12);await log('release')
 assert.ok((await pose()).hp<5000)
 assert.equal((await pose()).lock,true)
 assert.ok(Math.abs((await pose()).fov-54)<.5)
 if(process.env.QA_REEL)await flowReel(page,process.env.QA_REEL)
 assert.deepEqual(errors,[])
 }finally{await browser.close()}
})
