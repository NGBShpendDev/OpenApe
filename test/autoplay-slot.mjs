import test from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'

test('Start, pause, take over and restart Autoplay inside a saved journey',{
 timeout:200000,skip:process.env.NODE_TEST_CONTEXT?'Run directly with node test/autoplay-slot.mjs':false
},async()=>{
 const {default:puppeteer}=await import(process.env.PUPPETEER_CORE||'puppeteer-core')
 const browser=await puppeteer.launch({
   executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
   headless:true,args:['--enable-unsafe-swiftshader','--no-first-run','--no-default-browser-check']
 })
 try{
   const page=await browser.newPage(),errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   page.on('console',m=>{if(m.text().includes('Autoplay stopped'))errors.push(m.text())})
   page.setDefaultTimeout(45000)
   const press=k=>page.keyboard.press(k),click=s=>page.click(s)
   const shot=async name=>{
     if(process.env.QA_SHOTS)await page.screenshot({path:join(process.env.QA_SHOTS,'slot-'+name+'.jpg'),quality:93})
   }
   await page.setViewport({width:1280,height:800})
   await page.goto('http://127.0.0.1:'+(process.env.PORT||4173)+'/?low=1')
   const other=JSON.stringify({kills:62,house:2})
   await page.evaluate(old=>{
     localStorage.setItem('openape.slot','2')
     localStorage.setItem('openape.mudtopia.1',old)
     localStorage.setItem('openape.mudtopia.slot.2',JSON.stringify({
       house:1,tamed:[0],seals:1,kills:10,meals:0,dragon:{hatched:true,element:'ice',bond:44}
     }))
   },other)
   const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('openape.mudtopia.slot.2')))
   await page.reload()
   await click('#play')
   await page.waitForSelector('#overlay',{visible:true})
   let reloads=0
   page.on('framenavigated',f=>{if(f===page.mainFrame())reloads++})
   const menu=async()=>{
     await click('#actions [data-key="Pause"]')
     await page.waitForSelector('#startAutoplay',{visible:true})
   }
   const start=async()=>{
     await click('#startAutoplay')
     await page.waitForSelector('#director.liveRun',{visible:true})
     await click('#rate');await click('#rate')
     assert.equal(await page.$('#keep'),null)
   }
   const manual=async()=>{
     await page.waitForSelector('#director',{hidden:true,timeout:90000})
     assert.ok(await page.evaluate(()=>!document.body.classList.contains('watching')&&!document.querySelector('#overlay').inert&&!document.querySelector('#view').inert))
     assert.equal(reloads,0)
     assert.deepEqual(errors,[])
   }
   await press('Escape')
   await page.waitForSelector('#startAutoplay')
   await shot('pause')
   await start()
   await page.waitForFunction(()=>JSON.parse(localStorage['openape.mudtopia.slot.2']).fish>0)
   await press('Space')
   assert.equal(await page.$eval('#hold',el=>el.textContent),'Resume')
   await shot('playing')
   await press('Escape')
   await manual()
   assert.ok((await read()).fish>0)
   await press('i')
   await page.waitForSelector('#panel[open]')
   await press('Escape')
   await menu()
   await start()
   await page.waitForFunction(()=>JSON.parse(localStorage['openape.mudtopia.slot.2']).tamed.includes(1))
   await click('#stop')
   await manual()
   await menu()
   await start()
   await manual()
   const save=await read()
   assert.deepEqual(save.tamed,[0,1,2])
   assert.equal(save.house,3)
   assert.equal(save.seals,7)
   assert.ok(save.crowned)
   assert.equal(save.dragon.element,'ice')
   assert.equal(save.skills.construction.learned.length,0)
   await menu()
   await start()
   await page.waitForFunction(()=>{
     const [speed,alt]=document.querySelectorAll('.ridingDragon #flightBar b')
     return Number(speed?.textContent)>12&&Number(alt?.textContent)>6
   })
   await shot('airborne')
   await page.waitForSelector('.ridingDragon #flightBar [data-skill="KeyL"]:disabled')
   await shot('attack')
   await page.waitForFunction(()=>JSON.parse(localStorage['openape.mudtopia.slot.2']).hunt>=1)
   await click('#stop')
   await manual()
   assert.deepEqual(await page.evaluate(()=>[localStorage['openape.slot'],localStorage['openape.mudtopia.1'],localStorage.getItem('openape.mudtopia.slot.3')]),['2',other,null])
 }finally{await browser.close()}
})
