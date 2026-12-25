// Run against a local server in a fresh browser profile. No gameplay hooks.
import test from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'

test('Autoplay earns the crown and only saves on request in an empty slot',{
 timeout:240000,skip:process.env.NODE_TEST_CONTEXT?'Run directly with node test/autoplay.mjs':false
},async()=>{
 const {default:puppeteer}=await import(process.env.PUPPETEER_CORE||'puppeteer-core')
 const browser=await puppeteer.launch({
   executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
   headless:true,args:['--enable-unsafe-swiftshader','--no-first-run','--no-default-browser-check']
 })
 try{
   const page=await browser.newPage(),errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
   const shot=async name=>{
     if(process.env.QA_SHOTS)await page.screenshot({path:join(process.env.QA_SHOTS,'auto-'+name+'.jpg')})
   }
   page.setDefaultTimeout(70000)
   await page.setViewport({width:1280,height:800})
   await page.goto(process.env.QA_GAME_URL||'http://127.0.0.1:'+(process.env.PORT||4173)+'/?low=1')
   const legacy=JSON.stringify({seals:1,tamed:[0],kills:3,house:1})
   await page.evaluate(value=>{
     localStorage.setItem('openape.mudtopia.1',value)
     localStorage.setItem('openape.slot','1')
   },legacy)
   await page.reload({waitUntil:'networkidle2'})
   const read=()=>page.evaluate(()=>[localStorage['openape.slot'],localStorage['openape.mudtopia.1'],localStorage.getItem('openape.mudtopia.slot.2')])
   await shot('title')
   await page.click('#autoplay')
   await page.waitForSelector('#titleScreen[hidden]')
   await page.click('#hold')
   await page.waitForSelector('#keep:not([hidden])')
   await shot('paused')
   await Promise.all([page.waitForNavigation(),page.keyboard.press('Escape')])
   await page.waitForSelector('#autoplay',{visible:true})
   assert.deepEqual(await read(),['1',legacy,null])
   await page.click('#dragonChoice [data-element="ice"]')
   await page.click('#autoplay')
   await page.waitForSelector('#titleScreen[hidden]')
   assert.match(await page.$eval('#goal',el=>el.textContent),/Rime/)
   await page.click('#rate')
   await page.click('#rate')
   assert.equal(await page.$eval('#rate',el=>el.textContent),'4×')
   await page.keyboard.press('Space')
   assert.equal(await page.$eval('#hold',el=>el.textContent),'Resume')
   await page.keyboard.press('Space')
   let last=''
   for(;;){
     const [heading,chapter,title]=await page.$$eval('#director b,#chapter,#director strong',els=>els.map(el=>el.textContent))
     if(last!==title){
       console.log(chapter,title)
       if(/complete|Owlwatch|Gravemaw|King Ape|interrupted/.test(title))await shot(title.replaceAll(' ','-'))
       last=title
     }
     if(heading!=='Autoplay'){
       assert.equal(heading,'Run complete',await page.$eval('#goal',el=>el.textContent))
       break
     }
     await new Promise(resolve=>setTimeout(resolve,250))
   }
   assert.deepEqual(await read(),['1',legacy,null])
   // Recheck a slot that was filled by another tab while the offer was open.
   await page.evaluate(value=>localStorage.setItem('openape.mudtopia.slot.2',value),legacy)
   await page.click('#keep')
   assert.deepEqual(await read(),['1',legacy,legacy])
   await Promise.all([page.waitForNavigation(),page.click('#keep')])
   await page.waitForSelector('#play',{visible:true})
   assert.deepEqual(await read(),['3',legacy,legacy])
   const save=await page.evaluate(()=>JSON.parse(localStorage['openape.mudtopia.slot.3']))
   assert.equal(save.dragon.element,'ice')
   assert.deepEqual(save.tamed,[0,1,2])
   assert.equal(save.house,3)
   assert.equal(save.seals,7)
   assert.equal(save.crowned,true)
   for(const skill of ['fishing','foraging','woodcutting','construction','magic']){
     assert.ok(save.skills[skill].xp>=50&&save.skills[skill].learned.includes(0),skill)
   }
   assert.match(await page.$eval('#play',el=>el.textContent),/Continue.*03/)
   await page.click('#play')
   await page.waitForSelector('#titleScreen[hidden]')
   assert.equal(await page.$('#director'),null)
   assert.equal(await page.evaluate(()=>JSON.parse(localStorage['openape.mudtopia.slot.3']).crowned),true)
   assert.deepEqual(errors,[])
 }finally{await browser.close()}
})
