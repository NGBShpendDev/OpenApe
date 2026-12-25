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
    window.plotTest={save,p,keep:realm.estate.keep,keys,handle,warp(x,z){teleport(x,z);yaw=Math.PI;this.step(8)},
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
   const at=async n=>{
     await page.keyboard.press('e')
     await page.click('[data-stop="'+n+'"]')
     assert.equal(await page.evaluate(()=>{plotTest.step(66);return plotTest.keep.level}),n)
   }
   const edit=async()=>{
     await page.keyboard.down('Shift')
     await page.keyboard.press('i')
     await page.keyboard.up('Shift')
     await page.waitForSelector('#decorator[open]')
   }
   const tap=op=>page.click('#decorator [data-op="'+op+'"]')
   await page.evaluate(()=>plotTest.warp(0,41.68))
   // Start each route on the disk and walk through the furnished room using
   // normal player movement. Standing at a tower's center alone misses blocked paths.
   const walkTowers=async()=>assert.deepEqual(await page.evaluate(()=>{
     const q=plotTest,visited=[]
     function walk(keys,n){
       for(const key of keys)q.keys.add('Key'+key)
       q.step(n);q.keys.clear();q.step(6)
     }
     function start(){q.p.x=0;q.p.z=41.68;q.step(5)}
     for(const rear of [false,true])for(const side of ['D','A']){
       start()
       if(q.keep.level===2){walk(side,20);walk(rear?'W':'S',rear?22:14)}
       else if(rear){walk('W',4);walk('W'+side,25)}
       else{walk('S',14);walk(side,21)}
       visited.push(q.keep.location(q.p).split(' · ')[0])
     }
     start()
     return visited
   }),['West tower','East tower','West watch tower','East watch tower'])
   await at(2)
   await walkTowers()
   await at(1)
   await walkTowers()
   await edit()
   await page.click('#decorator [data-kind="Guardian"]')
   await tap('turn')
   await tap('undo');await tap('redo')
   await tap('carry')
   await page.click('[data-carry="2"]')
   await tap('save')
   const guardian=()=>page.evaluate(()=>plotTest.save.homestead.layout?.find(o=>o.key.startsWith('copy')&&o.type==='Guardian'))
   const figure=await guardian()
   assert.equal(figure.level,2)
   assert.ok(Math.abs(figure.a-Math.PI/12)<.0001)
   await edit()
   await tap('placed')
   await page.click('#decorator [data-kind="Kitchen"]')
   await tap('carry')
   await page.click('[data-carry="1"]')
   await tap('save')
   const kitchen=await page.evaluate(()=>{plotTest.step(5);const {x,z,level}=plotTest.keep.position('Kitchen');return {x,z,level}})
   assert.equal(kitchen.level,1)
   await at(2)
   await edit()
   await page.click('#decorator [data-kind="Lantern"]')
   await tap('cancel')
   assert.deepEqual(await guardian(),figure)
   await at(0)
   await load()
   assert.deepEqual(await guardian(),figure)
   assert.equal(await page.evaluate(()=>plotTest.keep.position('Kitchen').level),1)
   await edit()
   await tap('design')
   const finish=(k,v)=>page.click('[data-finish="'+k+'"][data-value="'+v+'"]')
   await finish('walls',2);await finish('windows',1);await finish('roof',2);await finish('floor',2)
   await tap('undo');await tap('redo')
   await tap('build')
   await page.click('[data-kind="Parlor"]')
   await tap('west');await tap('done')
   await page.click('[data-kind="Belfry"]')
   await tap('save')
   const look=()=>page.evaluate(()=>plotTest.save.homestead.style)
   const chosen=await look()
   assert.deepEqual([chosen.walls,chosen.windows,chosen.roof,chosen.floor],[2,1,2,2])
   await edit();await tap('design');await tap('resetDesign');await tap('cancel')
   assert.deepEqual(await look(),chosen)
   await load()
   assert.deepEqual(await look(),chosen)
   const wing=await page.evaluate(()=>{
     const q=plotTest
     q.warp(-3.7,42.5);q.keys.add('KeyD');q.step(16);q.keys.clear();q.step(8)
     return q.keep.here(q.p)?.type
   })
   assert.equal(wing,'Parlor')
   const tower=await page.evaluate(()=>{
     const q=plotTest
     const spire=[...q.keep.wings.values()].find(w=>w.o.type==='Belfry').o
     q.warp(spire.x,spire.z)
     return spire.key
   })
   await at(2)
   assert.equal(await page.evaluate(()=>plotTest.keep.tower.key),tower)
   await at(0)
   assert.equal(await page.evaluate(()=>plotTest.keep.tower),null)
   // Workshop inventory, upgrades and plans survive a real save round trip.
   await page.evaluate(()=>plotTest.warp(0,31))
   const guild=await page.evaluate(()=>{
     const q=plotTest,c=q.save.construction
     const click=selector=>document.querySelector(selector).click()
     q.handle('Home');click('[data-room="Guild"]');click('[data-trade="Joinery"]')
     click('[data-room="Workshop"]');click('[data-batch="3"]');click('[data-key="planks"]')
     q.step(100)
     q.handle('Home');click('[data-key="fittings"]');q.step(100)
     q.handle('Home');click('[data-section="Orders"]');click('[data-job="order"]');q.step(100)
     q.handle('Home');click('[data-section="Upgrades"]');click('[data-key="Garden"]');q.step(100)
     return [c.trade,c.upgrades.Garden,c.orders]
   })
   assert.deepEqual(guild,['Joinery',1,1])
   await edit();await tap('slots');await page.click('[data-write="0"]')
   await tap('design');await tap('resetDesign');await tap('save')
   await load()
   assert.equal(await page.evaluate(()=>plotTest.save.construction.upgrades.Garden),1)
   await edit();await tap('slots');await page.click('[data-read="0"]');await tap('save')
   assert.deepEqual(await look(),chosen)
   assert.deepEqual(errors,[])
 }finally{await browser.close()}
})
