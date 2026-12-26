// Exercise the live skill atlas and combat in an isolated Chrome profile.
// The temporary bindings below never ship in the client.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'

test('Train, save, retrain, and trigger each style echo in Mudtopia',{
 timeout:210000,skip:!!process.env.NODE_TEST_CONTEXT
},async()=>{
 const {default:puppeteer}=await import(process.env.PUPPETEER_CORE||'puppeteer-core')
 const browser=await puppeteer.launch({headless:true,
   executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
   args:['--enable-unsafe-swiftshader','--no-first-run','--no-default-browser-check']})
 try{
   const page=await browser.newPage(),errors=[]
   page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)})
   page.on('console',m=>{if(m.type()==='error')console.error(m.text())})
   const source=await readFile(new URL('../main.js',import.meta.url),'utf8')
   const body=source.replace('requestAnimationFrame(frame)','')
     .replace('hit(at,move.name,','qa.echo.push(move.name);hit(at,move.name,')
     .replace('frame(0);',`
     window.qa={skills,save,book,echo:[],growth,
       kill(id){
         const e=enemies.find(e=>!e.dead&&!e.seal&&!e.boss&&!e.trial&&!e.dungeon&&!blocked(e))
         const record=id==='dragon'?save.skills.dragon:book.data[id]
         const before=record.xp,magic=save.skills.magic.xp
         damage(e,id==='dragon'?8:7,1,{school:id,amount:100000,color:'#ffd787'})
         return [record.xp>before,save.skills.magic.xp===magic]
       },
       fight(id){
         const e=enemies.find(e=>e.seal===1)
         teleport(e.x,e.z)
         resetEnemy(e);e.hp=e.max=5000;e.cd=100;e.stunned=t+60
         yaw=0;p.set(e.x,floor(e.x,e.z+2),e.z+2);lock(e)
         save.dragonManual=true
         const tick=n=>{for(let i=0;i<n;i++)advance(.025)}
         fighting.reset()
         fighting.equip(id)
         if(book.level(id)<3)book.earn(id,125)
         tick(24)
         for(let i=0;i<3;i++){
           mana=stamina=100
           handle('Digit1')
           tick(58)
         }
         return [id,5000-e.hp,qa.echo.slice(),fighting.hint()]
       }}
     frame(0);`)
   await page.setRequestInterception(true)
   page.on('request',r=>r.url().endsWith('/main.js')?r.respond({contentType:'text/javascript',body}):r.continue())
   const shot=async id=>{
     await page.evaluate(()=>document.querySelector('.skillPlate img').decode())
     if(process.env.QA_SHOTS)await page.screenshot({path:join(process.env.QA_SHOTS,'skill-route-'+id+'.jpg'),quality:94})
   }
   const click=selector=>page.click('#artBook '+selector)
   const open=async()=>{
     await page.waitForSelector('#play',{visible:true})
     await page.click('#play')
     await page.waitForSelector('#overlay',{visible:true,timeout:90000})
     await page.waitForFunction(()=>!!window.qa)
   }
   await page.setViewport({width:1440,height:900})
   await page.goto('http://127.0.0.1:'+(process.env.PORT||4173)+'/?low='+(process.env.LOW||1),{waitUntil:'networkidle0'})
   await open()
   console.log('Fresh save loaded')
   await page.evaluate(()=>qa.skills.focus('magic'))
   await click('[data-jump="18"]')
   assert.match(await page.$eval('[data-plan]',b=>b.textContent),/350 XP/)
   await page.evaluate(()=>{
     qa.skills.close()
     qa.skills.award('magic',350)
     qa.growth.check()
     qa.skills.focus('magic')
   })
   await click('[data-jump="18"]')
   await shot('magic')
   await click('[data-plan]')
   assert.equal(await page.evaluate(()=>qa.book.moveFor('magic',5).name),'Sun Burial')
   await page.evaluate(()=>qa.skills.close())
   await page.reload({waitUntil:'networkidle0'})
   await open()
   assert.deepEqual(await page.evaluate(()=>qa.save.skills.magic),{xp:350,learned:[0,1,10,18],ultimate:18})
   await page.evaluate(()=>qa.skills.focus('magic'))
   await click('[data-refund]')
   assert.equal(await page.evaluate(()=>qa.skills.points('magic')),0)
   await click('[data-refund]')
   assert.equal(await page.evaluate(()=>qa.skills.points('magic')),4)
   await click('[data-jump="19"]')
   await click('[data-plan]')
   assert.equal(await page.evaluate(()=>qa.book.moveFor('magic',5).name),'Moon Prison')
   await page.evaluate(()=>qa.book.earn('staff',320))
   await click('[data-styles]')
   await click('[data-school="staff"]')
   await click('[data-jump="18"]')
   await page.setViewport({width:390,height:844})
   await shot('phone')
   assert.ok(await page.$eval('#artBook',el=>el.scrollWidth<=el.clientWidth+1))
   await click('[data-plan]')
   assert.equal(await page.evaluate(()=>qa.book.moveFor('staff',5).name),'Reed Cyclone')
   await page.setViewport({width:1280,height:720})
   await click('[data-jump="19"]')
   await shot('staff')
   await page.evaluate(()=>qa.skills.close())
   console.log('Save and route checks passed')
   for(const id of ['magic','staff','elements','warden','sky']){
     console.log(await page.evaluate(id=>qa.fight(id),id))
   }
   assert.deepEqual(await page.evaluate(()=>qa.echo),['Starshower','Reed Quake','Hailburst','Dawn Ward','Thunderwing'])
   for(const id of ['staff','dragon']){
     assert.deepEqual(await page.evaluate(id=>qa.kill(id),id),[true,true])
   }
   await page.evaluate(()=>{
     qa.skills.award('magic',999999)
     qa.growth.check()
     qa.skills.focus('magic')
   })
   await page.setViewport({width:1440,height:900})
   await click('[data-mastery]')
   assert.match(await page.$eval('[data-plan]',b=>b.textContent),/5 pts/)
   await click('[data-plan]')
   assert.match(await page.$eval('[data-plan]',b=>b.textContent),/Mastery active/)
   assert.equal(await page.evaluate(()=>qa.save.skills.magic.ultimate),19)
   assert.equal(await page.evaluate(()=>qa.save.skills.magic.learned.length),9)
   await click('[data-jump="18"]')
   await page.mouse.move(1,1)
   await shot('branches')
   await click('.trainingSteps summary')
   assert.match(await page.$eval('.treeRank',el=>el.innerText),/99/)
   assert.equal(await page.$$eval('.trainingSteps .done',rows=>rows.length),10)
   assert.deepEqual(errors,[])
 }finally{await browser.close()}
})
