import {vaultCenter} from '../biomes.js'
// Run directly on a local server. A fresh profile keeps the demo slot separate.
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import test from 'node:test'
import {hour} from '../calendar.js'
test('Clock, weather, rain, village light and sheltered interiors',{
 skip:process.env.NODE_TEST_CONTEXT?'Run with node test/weather.mjs':false,timeout:160000
},async()=>{
 const {default:puppeteer}=await import(process.env.PUPPETEER_CORE||'puppeteer-core')
 const browser=await puppeteer.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--no-first-run','--no-default-browser-check','--enable-unsafe-swiftshader']})
 try{
 const page=await browser.newPage(),errors=[],low=!!Number(process.env.QA_LOW)
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)})
 page.on('console',e=>{if(e.type()==='error'){console.error(e.text().slice(-1400),e.stackTrace().slice(0,3));errors.push(e.text())}})
 await page.setViewport({width:1440,height:900})
 const shot=async name=>{
   if(process.env.QA_SHOTS)await page.screenshot({path:join(process.env.QA_SHOTS,(low?'low-':'')+name+'.jpg'),quality:95})
 }
 const main=(await readFile('main.js','utf8')).replace('draw(t,p)','renderer.info.autoReset=false;renderer.info.reset();draw(t,p);samples.push([now,renderer.info.render.calls,renderer.info.render.triangles]);if(samples.length>12)samples.shift()').replace('frame(0);',`
   const samples=[]
   window.checkSky={
     get clock(){return save.worldTime},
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
   await page.waitForFunction(()=>(window.checkSky&&document.querySelector('#titleScreen').hidden)||!document.querySelector('#retry').hidden)
   assert.deepEqual(errors,[])
 }
 await page.goto('http://127.0.0.1:'+(process.env.PORT||4173)+'/'+(low?'?low=1':''),{waitUntil:'domcontentloaded'})
 await start()
 const frames=async(n=16)=>page.evaluate(n=>new Promise(done=>{
   function tick(){if(--n<=0)done();else requestAnimationFrame(tick)}
   requestAnimationFrame(tick)
 }),n)
 const clock=()=>page.evaluate(()=>checkSky.clock)
 await frames();const before=await clock();await frames();assert.ok(await clock()>before)
 for(const [name,h,...args] of [
  ['golden',16.5,0,12],['front',16.5,0,12,0,.08,3.4,true],['trail',12.8,0,12,0,.42],
  ['sill',16.5,0,12,0,.035],['moon',22.75,0,9,-1.72,-.17,4.6],['forge',16.5,-172,1,-Math.PI/2],['snowtown',13,172,0,Math.PI/2],['grove',.9,0,172,Math.PI],['watch',.95,0,-172],
  ['dusk',17.8,0,9,0,-.045],['mist',5.5,0,12],['storm',20.7,0,12],['night',.9,0,9,0,-.065],
  ['rain',9,0,11],['snow',21,172,0,Math.PI/2],['ash',21,-172,1,-Math.PI/2],['vault',21,vaultCenter(0),-10],['noon',13,0,12]
 ]){
   await page.evaluate(args=>checkSky.go(...args),[h*hour,...args])
   await frames()
   const data=await page.evaluate(()=>checkSky.sample())
   console.log(name,await page.$eval('#almanac',e=>e.textContent),...data)
   assert.deepEqual(errors,[])
   if(name==='storm')assert.ok(data[1]>.9&&data[2])
   if(name==='vault')assert.ok(!data[0]&&!data[1]&&!data[2])
   if(name==='night')assert.ok(data[0]>.99)
   await shot(name)
 }
 await page.keyboard.press('Escape');await page.waitForSelector('#waitUntil')
 const paused=await clock();await frames(6);assert.equal(await clock(),paused)
 await page.click('#waitUntil');await shot('wait')
 await page.click('[data-wait="3"]');await frames()
 assert.ok(Math.abs((await clock())-24*hour)<3)
 await page.reload({waitUntil:'domcontentloaded'});await start()
 assert.ok(Math.abs((await clock())-24*hour)<3)
 if(process.env.QA_REEL)await (await import("./sky-reel.js")).skyReel(page,process.env.QA_REEL)
 assert.deepEqual(errors,[])
 }finally{await browser.close()}
})
