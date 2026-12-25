import test from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'

test('Skill atlas, Dragon Roost and older saves',{
 timeout:120000,skip:process.env.NODE_TEST_CONTEXT?'Run directly with node test/journal.mjs':false
},async()=>{
 const {default:puppeteer}=await import(process.env.PUPPETEER_CORE||'puppeteer-core')
 const browser=await puppeteer.launch({
   executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
   headless:true,args:['--enable-unsafe-swiftshader','--no-first-run','--no-default-browser-check']
 })
 try{
   const page=await browser.newPage(),errors=[]
   page.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
   page.on('console',msg=>{if(msg.type()==='error')console.log(msg.text().slice(0,160),msg.stackTrace().slice(0,4))})
   page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
   const shot=async name=>{
     await page.evaluate(()=>document.fonts.ready)
     if(process.env.QA_SHOTS)await page.screenshot({path:join(process.env.QA_SHOTS,'journal-'+name+'.jpg'),quality:90})
   }
   const wait=s=>page.waitForSelector(s,{visible:true,timeout:12000})
   const click=async s=>{await wait(s);await page.click(s)}
   const key=k=>page.keyboard.press(k)
   const save=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('openape.mudtopia.1')))
   await page.setViewport({width:1440,height:900})
   await page.goto('http://127.0.0.1:'+(process.env.PORT||4173)+'/?low=1',{waitUntil:'networkidle2'})
   await page.evaluate(()=>localStorage.setItem('openape.mudtopia.1',JSON.stringify({
     dragon:{element:'ice',hatched:true,bond:74},meals:4,seals:0,tamed:[],
     skills:{magic:{xp:990,learned:[0,1,2]},fishing:{xp:880,learned:[0,3,4,5]}}
   })))
   const enter=async()=>{
     await page.reload({waitUntil:'networkidle2'})
     await click('#play')
     await page.waitForFunction(()=>document.querySelector('#titleScreen').hidden||!document.querySelector('#retry').hidden)
     assert.deepEqual(errors,[])
     assert.equal(await page.$eval('#retry',el=>el.hidden),true,await page.$eval('#tip',el=>el.textContent))
   }
   await enter()
   await key('o');await wait('.roostPlate img')
   await page.evaluate(()=>document.querySelector('.roostPlate img').decode())
   await shot('roost')
   assert.match(await page.$eval('.roost',e=>e.textContent),/Rime/)
   await click('.assistMode')
   assert.equal((await save()).dragonManual,true)
   await click('.studyDragon')
   await wait('[data-art=dragon][aria-pressed=true]')
   assert.equal(await page.$$eval('#artBook [data-knot]',xs=>xs.length),20)
   await click('[data-learn]')
   assert.deepEqual((await save()).skills.dragon.learned,[0])
   await click('[data-knot="3"]')
   await shot('dragon')
   await click('[data-art=magic]')
   await shot('magic')
   await click('[data-art=fishing]')
   await click('[data-knot="6"]')
   await click('[data-learn]')
   await shot('fishing')
   assert.deepEqual((await save()).skills.fishing.learned,[0,3,4,5,6])
   for(const [width,height] of [[1280,720],[1024,768],[390,844]]){
     await page.setViewport({width,height})
     await shot('skills-'+width)
     assert(await page.$eval('#artBook',el=>el.scrollWidth<=el.clientWidth+1))
     await click('#artBook .bookNav [data-key=KeyO]')
     await wait('.roost')
     assert(await page.$eval('#panel',el=>el.scrollWidth<=el.clientWidth+1))
     await shot('roost-'+width)
     await click('.studyDragon')
   }
   await page.setViewport({width:1440,height:900})
   await click('[data-roost]')
   await click('[data-command=N]')
   assert.equal((await save()).meals,3)
   assert.equal((await save()).skills.dragon.xp,262)
   await enter()
   const restored=await save()
   assert.equal(restored.dragonManual,true)
   assert.equal(restored.skills.dragon.xp,262)
   assert.deepEqual(restored.skills.dragon.learned,[0])
   assert.deepEqual(restored.skills.magic.learned,[0,1,2])
   await key('i');await wait('.cinder')
   await shot('pack')
   await click('.cinder [data-dragon=O]')
   await wait('.roost')
   await key('Escape')
   assert.equal(await page.$('dialog[open]'),null)
   assert.deepEqual(errors,[])
 }finally{await browser.close()}
})
