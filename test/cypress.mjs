// Optional browser acceptance check. Uses the same PORT, CHROME_PATH and
// PUPPETEER_CORE options as e2e.mjs. Only the isolated test page sees the clock.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {plans} from '../homestead.js'

test('Cypress Rise builds, stores, trains and restores a furnished home',{
 timeout:150000,skip:process.env.NODE_TEST_CONTEXT?'Run directly with node test/cypress.mjs':false
},async()=>{
 const {default:puppeteer}=await import(process.env.PUPPETEER_CORE||'puppeteer-core')
 const browser=await puppeteer.launch({
   headless:true,executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
   args:['--enable-unsafe-swiftshader','--no-first-run','--no-default-browser-check']
 })
 try{
   const page=await browser.newPage(),errors=[]
   page.on('pageerror',err=>errors.push(err.message))
   page.on('response',res=>{if(res.status()>=400)errors.push(res.url())})
   const base='http://127.0.0.1:'+(process.env.PORT||4173)+'/'
   const source=(await readFile(new URL('../main.js',import.meta.url),'utf8')).replace('frame(0);',`
    window.plotTest={save,p,keys,handle,warp(x,z){teleport(x,z);yaw=Math.PI;this.step(8)},
      step(n){for(let i=0;i<n;i++)advance(.04)},get working(){return !!work}}
    frame(0);`)
   await page.setRequestInterception(true)
   page.on('request',req=>req.url()===base+'main.js'?req.respond({contentType:'text/javascript',body:source}):req.continue())
   await page.goto(base)
   await page.evaluate(()=>localStorage.setItem('openape.mudtopia.1',JSON.stringify({
     house:0,seals:7,crowned:true,logs:200,herbs:80,pearls:30,fish:40,meals:50,
     dragon:{element:'ice',hatched:true,bond:90}
   })))
   const load=async()=>{
     await page.goto(base+'?low=1')
     await page.click('#play')
     await page.waitForFunction(()=>!!window.plotTest&&document.querySelector('#titleScreen').hidden)
   }
   await load()
   await page.evaluate(()=>plotTest.warp(0,31))
   await page.keyboard.press('e')
   await page.keyboard.press('Escape')
   assert.deepEqual(await page.evaluate(()=>[plotTest.save.house,plotTest.save.logs]),[0,200])
   for(let tier=1;tier<=3;tier++){
     await page.keyboard.press('e')
     assert.equal(await page.evaluate(()=>{plotTest.step(100);return plotTest.save.house}),tier)
   }
   // Drive every project through the catalog and check each committed save.
   for(const [index,{id,tab}] of plans.entries()){
     const built=await page.evaluate(({id,tab})=>{
       plotTest.handle('Home')
       document.querySelector('[data-room="'+tab+'"]').click()
       document.querySelector('[data-project="'+id+'"]').click()
       if(!plotTest.working)throw Error('Unable to start '+id)
       plotTest.step(100)
       return JSON.parse(localStorage.getItem('openape.mudtopia.1')).homestead.built
     },{id,tab})
     assert.equal(built[index],id)
   }
   await page.keyboard.press('Home')
   await page.click('[data-room="Rooms"]')
   await page.click('[data-project="Arcade"]')
   await page.keyboard.press('Escape')
   assert.deepEqual(await page.evaluate(()=>plotTest.save.homestead.hidden),['Arcade'])
   assert.ok(await page.evaluate(()=>{
     const q=plotTest
     q.warp(-.86,31.4);q.keys.add('KeyW');q.step(42);q.keys.clear();q.step(16)
     return q.p.z>38
   }),'Clear entrance')
   await page.evaluate(()=>plotTest.warp(7,42))
   await page.keyboard.press('e')
   await page.click('[data-drill="fetch"]')
   assert.ok(await page.evaluate(()=>{plotTest.step(110);return plotTest.save.homestead.ready.fetch>plotTest.save.worldTime}))
   await page.evaluate(()=>plotTest.warp(0,43.2))
   await page.keyboard.press('e')
   await page.click('[data-bind]')
   await load()
   const state=await page.evaluate(()=>[plotTest.save.homestead.built.length,plotTest.save.homestead.hidden,plotTest.p.z])
   assert.deepEqual(state,[plans.length,['Arcade'],30])
   assert.deepEqual(errors,[])
 }finally{await browser.close()}
})
