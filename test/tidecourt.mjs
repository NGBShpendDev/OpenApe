// Run directly with a local server and PUPPETEER_CORE pointing to Puppeteer.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
test('Tidecourt drills, apexes and campaign attacks in a private save',{
 timeout:420000,skip:process.env.NODE_TEST_CONTEXT&&!process.env.TIDE_QA?'Run directly with node test/tidecourt.mjs':false
},async()=>{
 const {default:puppeteer}=await import(process.env.PUPPETEER_CORE||'puppeteer-core')
 const browser=await puppeteer.launch({headless:true,executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--enable-unsafe-swiftshader']})
 try{
 const body=(await readFile('main.js','utf8')).replace('requestAnimationFrame(frame)','').replace('frame(0);',`

   const go=(n=1)=>{
     while(n-->0)advance(.04)
     renderer.info.autoReset=false;renderer.info.reset()
     const before=performance.now();draw(t,p)
     const stats=[renderer.info.render.calls,roundTime(performance.now()-before)]
     renderer.info.autoReset=true
     return stats
   }
   const roundTime=n=>Math.round(n*10)/10
   window.kqa={go,save,p,training,
     info:()=>[training.active,save.style,p.toArray(),fighting.action?.m.route],
     open(id){training.book(id)},
     drills(){
       const tap=(key,n)=>{training.input(key);training.input(key,true);steps(n)}
       const steps=n=>{for(let i=0;i<n;i++)advance(.04)}
       const next=()=>{tap('KeyN',0);tap('KeyR',0)}
       next();tap('Comma',8);tap('Comma',8);training.input('KeyA');tap('Period',9);training.input('KeyA',true)
       next();tap('Comma',8);tap('Period',11);tap('Comma',7);tap('Period',9)
       next();training.input('Period');steps(17);training.input('Period',true);steps(10)
       next();tap('Comma',8);tap('Comma',7)
       next();steps(50);training.input('KeyX');steps(31)
       next();steps(74);tap('KeyX',8)
       next();steps(76);tap('KeyF',13);tap('Comma',10)
       return save.disciplines.magic
     },
     concord(){
       const e=locked
       dragon.skip()
       save.skills.dragon.learned.push(18);save.skills.dragon.ultimate=18
       for(let i=0;i<4;i++)dragon.focus()
       dragon.link('staff')
       save.concordXP={['staff-'+dragon.kind]:6}
       dragon.castUltimate(e)
       const ritual=dragon.concordCast
       for(let i=0;i<65;i++){
         e.pos.copy(p).addScaledVector(aim,2);e.frozen=t+2
         advance(.04)
       }
       return [ritual?.score?.rank,ritual?.next,ritual?.beats?.length,ritual?.finale]
     },
     combat(){
       const e=enemies.find(e=>!e.dead&&!blocked(e)&&!e.boss&&!e.seal)
       e.pos.copy(p).addScaledVector(aim,2)
       e.hp=e.max=10000;locked=e;iframe=20
       fighting.duel.input('L');go(6)
       return [e.hp,fighting.action?.m.route,save.proficiency]
     }}
   frame(0);`)
 for(const low of [0,1]){
   const context=await browser.createBrowserContext(),page=await context.newPage(),errors=[]
   page.on('console',m=>{if(m.type()==='error')console.error(m.text())})
   page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
   page.on('response',r=>{if(r.status()>=400){errors.push(r.url());console.error(r.url())}})
   await page.setViewport({width:1366,height:820})
   await page.setRequestInterception(true)
   page.on('request',r=>r.url().endsWith('/main.js')?r.respond({contentType:'text/javascript',body}):r.continue())
   const boot=async()=>{
     console.log('Starting graphics mode',low)
     await page.goto('http://127.0.0.1:'+(process.env.PORT||4173)+'/?low='+low,{waitUntil:'domcontentloaded'})
     await page.waitForFunction(()=>typeof document.querySelector('#play')?.onclick==='function')
     await page.click('#play')
     await page.waitForFunction(()=>window.kqa&&document.querySelector('#titleScreen').hidden,{timeout:90000})
   }
   await boot()
   const call=(k,...args)=>page.evaluate((k,args)=>kqa[k](...args),k,args)

   const shot=async name=>{
     if(process.env.QA_SHOTS)await page.screenshot({path:join(process.env.QA_SHOTS,'tide-'+low+'-'+name+'.jpg'),quality:94})
   }
   const key=async(code,n=1)=>{await page.keyboard.press(code);await call('go',n)}
   console.log('world',await call('go',5))
   const before=await call('info')
   await page.keyboard.press('k')
   await page.waitForSelector('[data-training]',{visible:true,timeout:3000})
   await page.click('[data-training]')
   await shot('book')
   for(const pageId of [1,2,3,0])await page.click('#duelBook [data-page="'+pageId+'"]')
   await page.click('#duelBook [data-mouse]')
   for(const id of ['magic','staff','sky','elements','warden']){
     if(id!=='magic')await call('open',id)
     await page.click('[data-enter]')
     await page.waitForFunction(()=>kqa.training.active,{timeout:8000}).catch(async err=>{
       console.log(await page.evaluate(()=>document.querySelector('#duelBook output')?.textContent));throw err})
     console.log(id,await call('go',4))
     if(id==='magic'){
       await shot('court')
       await page.mouse.click(710,450)
       await call('go',6)
       assert.match(await page.$eval('#tidePractice header span',e=>e.innerText),/1 hits/)
       await key('r')
       for(let j=0;j<3;j++)await key(',',8)
       console.log('results',await page.$eval('#tidePractice',e=>e.innerText))
       assert.ok(await page.evaluate(()=>kqa.save.disciplines.magic.drills.includes('LLL')))
       const progress=await call('drills')
       console.log('drills',progress)
       assert.equal(progress.drills.length,8)
       await key('r',1)
       await page.keyboard.down('.');await call('go',17)
       assert.match(await page.$eval('#tidePractice footer',e=>e.innerText),/Release now/)
       await page.keyboard.up('.');await call('go',18)
     }
     await key('z',16)
     if(!low||id==='magic')await shot(id)
     await call('go',28)
     await key('v');await key('z',20)
     if(!low)await shot(id+'-crown')
     await call('go',28)
     await key(';',10);await call('go',14)
     await page.keyboard.press('Escape')
     assert.deepEqual(await call('info'),before)
   }
   await page.keyboard.down('Shift')
   await page.mouse.move(710,450);await page.mouse.down()
   await call('go',18)
   await page.mouse.up();await page.keyboard.up('Shift')
   assert.equal((await call('info'))[3],'perfect')
   await call('go',22)
   const [hp,route,xp]=await call('combat')
   console.log('campaign',hp,route,xp)
   assert.ok(hp<10000&&route==='L')
   const linked=await call('concord')
   console.log('Concord',linked)
   assert.equal(linked[0],3)
   assert.equal(linked[1],linked[2])
   assert.equal(linked[3],true)
   assert.deepEqual(errors,[])
   await context.close()
 }
 }finally{await browser.close()}
})
