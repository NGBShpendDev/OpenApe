import test from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
test('Workshop crafts with inventory, compares gear, switches pairs and persists',{
 timeout:130000,skip:process.env.NODE_TEST_CONTEXT?'Run with node test/workshop.mjs':false
},async()=>{
 const {default:puppeteer}=await import(process.env.PUPPETEER_CORE||'puppeteer-core')
 const browser=await puppeteer.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--enable-unsafe-swiftshader','--no-first-run','--no-default-browser-check']})
 try{
 const page=await browser.newPage(),errors=[]
 page.on('pageerror',err=>{errors.push(err.message);console.error(err.message)})
 page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
 const shot=async name=>{
   if(process.env.QA_SHOTS)await page.screenshot({path:join(process.env.QA_SHOTS,'riders-'+name+'.jpg'),quality:96})
 }
 const view=(width,height)=>page.setViewport({width,height})
 const click=async s=>{await page.waitForSelector(s,{visible:true,timeout:6000});await page.click(s)}
 const key=k=>page.keyboard.press(k)
 const read=()=>page.evaluate(()=>JSON.parse(localStorage['openape.mudtopia.1']))
 const wait=ms=>new Promise(r=>setTimeout(r,ms))
 await view(1400,890)
 const url='http://127.0.0.1:'+(process.env.PORT||4173)+'/'
 await page.goto(url)
 await page.evaluate(()=>localStorage.setItem('openape.mudtopia.1',JSON.stringify({
   logs:20,herbs:22,fish:5,ward:3,meals:5,skills:{magic:{xp:1300,learned:[]}},dragon:{hatched:true,bond:100,element:'ice'}
 })))
 await page.reload()
 await click('#play')
 await page.waitForSelector('#titleScreen[hidden]',{timeout:45000})
 await key('i');await click('.openWorkshop')
 await click('[data-store="0"]')
 for(const id of ['tideglass','dusk','stormbell']){
   await click('[data-piece="'+id+'"]')
   await click('[data-rank="0"]:enabled')
   await click('[data-put]:enabled')
   if(id==='dusk'){
     await key('Escape');await wait(800);await shot('glaive')
     await key('i');await click('.openWorkshop')
   }
 }
 await click('[data-rank="1"]:enabled')
 await click('[data-store="1"]')
 assert.match(await page.$eval('.pattern',e=>e.textContent),/Thunderhead/)
 await wait(450)
 await shot('workshop')
 await click('[data-wear="0"]')
 assert.equal((await read()).gear.weapon,'mire')
 await click('[data-wear="1"]')
 assert.deepEqual((await read()).gear,{weapon:'stormbell',outfit:'dusk'})
 await click('[data-inspect]')
 await page.waitForSelector('.model canvas')
 await wait(400);await shot('armory')
 await click('[data-manage]')
 await click('[data-filter="owned"]')
 assert.equal((await page.$$('[data-piece]')).length,5)
 await key('Escape');await wait(650);await shot('hammer')
 await page.goto(url+'?low=1')
 await click('#play')
 await page.waitForSelector('#titleScreen[hidden]',{timeout:45000})
 await wait(450);await shot('low')
 await key('i');await click('.openWorkshop')
 await click('[data-filter="craft"]')
 await view(390,844);await wait(250);await shot('compact')
 assert.ok(await page.$eval('#panel',el=>el.scrollWidth<=el.clientWidth+1))
 const save=await read()
 assert.equal(save.equipment.owned.stormbell,1)
 assert.equal(save.equipment.presets[1].outfit,'dusk')
 assert.equal(save.logs,7)
 assert.deepEqual(errors,[])
 }finally{await browser.close()}
})
