// Instrument only the isolated browser response. Run directly with the
// same PORT, PUPPETEER_CORE and optional QA_SHOTS as test/ultimates.mjs.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
import {concords} from '../concord.js'

test('Each starter answers all five style ultimates, then clears its effects',{
 timeout:240000,skip:process.env.NODE_TEST_CONTEXT?'Run directly with node test/concord.mjs':false
},async()=>{
 const {default:puppeteer}=await import(process.env.PUPPETEER_CORE||'puppeteer-core')
 const browser=await puppeteer.launch({headless:true,
   executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
   args:['--enable-unsafe-swiftshader','--no-first-run','--no-default-browser-check']})
 try{
   const page=await browser.newPage(),errors=[]
   page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
   page.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,900));errors.push(m.text())}})
   await page.setViewport({width:1280,height:800})
   const main=await readFile(new URL('../main.js',import.meta.url),'utf8')
   const body=main.replace('requestAnimationFrame(frame)','').replace('frame(0);',`
     const stepConcord=n=>{for(let i=0;i<n;i++)advance(.025)}
     const batches=()=>scene.children.filter(o=>o.visible&&o.name.startsWith('Concord '))
     window.qa={
       setup(id,n){
         const e=enemies.find(e=>e.seal===1)
         teleport(e.x,e.z);resetEnemy(e)
         e.hp=e.max=10000;e.cd=100;e.stunned=t+60
         yaw=0;p.set(e.x,floor(e.x,e.z+3),e.z+3);lock(e)
         hp=80;quiet=100;mana=stamina=100
         save.dragonManual=true
         save.skills.dragon.learned=[18,19]
         save.skills.dragon.ultimate=n
         fighting.equip(id)
         stepConcord(24)
         for(let i=0;i<3;i++)damage(e,8,1,{amount:1,color:starter.tint})
         for(let i=0;i<5;i++)fighting.credit(id)
         handle('KeyZ')
         stepConcord(92)
         if(!dragon.concord||dragon.charge!==100)throw Error('Failed opener '+id+' '+dragon.charge)
         if(id==='staff')fighting.equip('magic')
         p.set(e.x,floor(e.x,e.z+6),e.z+6)
         e.burn=null;e.cd=100;e.stunned=t+60
         stepConcord(15)
         handle('Digit6')
         const c=dragon.concordCast
         if(!c)throw Error('failed to cast '+id)
         stepConcord(12)
         if(c.hit||!batches().length)throw Error('invalid anticipation')
         draw(t,p)
         return [c.combo.name,c.variant]
       },
       strike(){
         const c=dragon.concordCast
         let i=0
         while(!c.hit&&i++<60)stepConcord(1)
         if(!c.hit||!c.beats.length)throw Error('missing impact')
         const hp=c.e.hp
         while(!c.next&&i++<90)stepConcord(1)
         const parts=batches()
         if(parts.length!==1||parts[0].count>9||!parts[0].instanceMatrix.array.every(Number.isFinite))throw Error('invalid batch')
         renderer.info.autoReset=false
         // Measure the same paused scene with and without the extra strokes.
         const render=visible=>{
           parts[0].visible=visible
           renderer.info.reset()
           const start=performance.now()
           draw(t,p)
           return [renderer.info.render.calls,performance.now()-start]
         }
         // First draw updates the water reflection in quality mode.
         render(true)
         const [baseline,before]=render(false),[calls,ms]=render(true)
         renderer.info.autoReset=true
         if(calls!==baseline+1)throw Error('unexpected trail cost '+baseline+' to '+calls)
         return [parts[0].name,hp-c.e.hp,baseline,calls,Math.round(before),Math.round(ms)]
       },
       settle(){
         const c=dragon.concordCast
         stepConcord(45)
         return [c.next,c.beats.length,dragon.charge,dragon.casting,batches().length]
       }
     }
     frame(0);`)
   await page.setRequestInterception(true)
   page.on('request',r=>r.url().endsWith('/main.js')?r.respond({contentType:'text/javascript',body}):r.continue())
   const shot=async name=>{
     if(process.env.QA_SHOTS)await page.screenshot({path:join(process.env.QA_SHOTS,name+'.jpg'),quality:93})
   }
   for(const kind of ['fire','ice','dark']){
     await page.goto('http://127.0.0.1:'+(process.env.PORT||4173)+'/?low='+(kind==='ice'?0:1),{waitUntil:'networkidle2'})
     await page.click('[data-element='+kind+']');await page.click('#play')
     await page.waitForFunction(()=>window.qa&&document.querySelector('#titleScreen').hidden||!document.querySelector('#retry').hidden,{timeout:55000})
     assert.deepEqual(errors,[])
     await page.keyboard.press('o')
     await page.click('.concordOpen')
     for(const k of ['fire','ice','dark']){
       await page.click('[data-preview='+k+']')
       assert.deepEqual(await page.$$eval('#concordBook strong',a=>a.map(e=>e.textContent)),Object.values(concords).map(row=>row[k].name))
     }
     if(kind==='fire'){
       await page.waitForFunction(()=>document.querySelector('.roostPlate img').complete)
       await shot('concord-guide')
       await page.setViewport({width:412,height:850})
       assert(await page.$eval('#panel',p=>p.scrollWidth<=p.clientWidth+1))
       await shot('concord-narrow')
       await page.$eval('.concordBack',button=>button.scrollIntoView({block:'center'}))
       assert(await page.$eval('.concordBack',b=>{
         const r=b.getBoundingClientRect()
         return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===b
       }))
       await page.setViewport({width:1280,height:800})
     }
     await page.click('.concordBack')
     assert.equal(await page.$eval('.roostPlate img',img=>img.alt.toLowerCase()),kind+' dragon')
     await page.keyboard.press('Escape')
     for(const [i,id] of Object.keys(concords).entries()){
       const n=18+i%2
       const actual=await page.evaluate((id,n)=>qa.setup(id,n),id,n)
       assert.deepEqual(actual,[concords[id][kind].name,n])
       const stats=await page.evaluate(()=>qa.strike())
       console.log(kind,id,actual[0],...stats)
       assert(stats[1]>0,actual[0]+' did not connect')
       await shot('pair-'+kind+'-'+id)
       const [count,total,...rest]=await page.evaluate(()=>qa.settle())
       assert.equal(count,total)
       assert.deepEqual(rest,[0,false,0])
     }
   }
   assert.deepEqual(errors,[])
 }finally{await browser.close()}
})
