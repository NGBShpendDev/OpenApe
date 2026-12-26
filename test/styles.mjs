// Run like test/magic.mjs. The harness controls simulation time in an isolated
// profile and uses the real menu, input, animation, damage and rendering paths.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'

test('Five disciplines, trees, chains, counters, charge and finishers',{
 timeout:120000,skip:process.env.NODE_TEST_CONTEXT?'Run directly with node test/styles.mjs':false
},async()=>{
 const {default:puppeteer}=await import(process.env.PUPPETEER_CORE||'puppeteer-core')
 const browser=await puppeteer.launch({
   executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
   headless:true,args:['--enable-unsafe-swiftshader','--no-first-run','--no-default-browser-check']
 })
 try{
   const page=await browser.newPage(),errors=[]
   page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
   page.on('pageerror',e=>{console.log(e);errors.push(e.message)})
   page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
   await page.setViewport({width:1366,height:820})
   const main=await readFile(new URL('../main.js',import.meta.url),'utf8')
   const body=main.replace('requestAnimationFrame(frame)','')
    .replace('draw(t,p)','if(paint)draw(t,p)')
    .replace('frame(0);',`
     let paint=true
     const e=enemies.find(e=>e.seal===1)
     window.qa={
       prepare(id,d,angle=-30){
         teleport(e.x,e.z)
         resetEnemy(e)
         e.hp=e.max=5000;e.cd=100;e.stunned=t+60
         yaw=angle*PI/180
         const x=e.x-d*sin(yaw),z=e.z+d*cos(yaw)
         p.set(x,floor(x,z),z);lock(e)
         hp=60;quiet=100;mana=stamina=100
         fighting.equip(id)
         this.step(660)
       },
       strike(){
         combat.begin(e,p)
         if(!combat.threatened(e,p))throw Error('No threat')
         resolveStrike(e)
       },
       charge(){for(let i=0;i<5;i++)fighting.credit(save.style)},
       step(ms,k){
         if(k)handle(typeof k==='number'?'Digit'+k:'Key'+k)
         for(let i=0;i<ms;i+=20){paint=i+20>=ms;frame(last+20)}
         return {d:dist(e.pos),hp,harm:5000-e.hp,falling,hint:fighting.hint(),
           charge:fighting.charge,id:save.style,form:fighting.action?.m.form,
           xp:save.schools[save.style]?.xp,wet:e.soaked>t,frozen:e.frozen>t,marked:e.charged>t,
           calls:renderer.info.render.calls,geometry:renderer.info.memory.geometries}
       }
     }
     frame(0);`)
   await page.setRequestInterception(true)
   page.on('request',req=>req.url().endsWith('/main.js')?
     req.respond({contentType:'text/javascript',body}):req.continue())
   await page.goto('http://127.0.0.1:'+(process.env.PORT||4173)+'/?low=1',{waitUntil:'networkidle0'})
   await page.click('#play')
   await page.waitForFunction(()=>window.qa&&document.querySelector('#titleScreen').hidden,{timeout:50000})
   const step=(ms,k)=>page.evaluate((ms,k)=>qa.step(ms,k),ms,k)
   const prepare=(id,d)=>page.evaluate((id,d)=>qa.prepare(id,d),id,d)
   const shot=async name=>{
     if(process.env.QA_SHOTS)await page.screenshot({path:join(process.env.QA_SHOTS,name+'.jpg'),quality:92})
   }
   assert.equal((await step(100,'B')).id,'staff')
   await prepare('staff',8)
   assert.equal((await step(20,'Z')).form,undefined)
   let st=await step(600,2)
   assert.ok(st.d<3.5,JSON.stringify(st))
   await step(440,1)
   st=await step(440,1)
   assert.match(st.hint,/Thresh/)
   await shot('staff')
   st=await step(720,3)
   assert.equal(st.harm,35+22*2+92)
   assert.equal(st.charge,20+12+12+28)
   assert.equal(st.xp,69)
   await page.keyboard.press('k')
   await page.click('[data-styles]')
   await page.click('[data-learn]')
   for(const id of ['sky','magic','warden','elements','staff']){
     await page.click('[data-school="'+id+'"]')
     assert.equal(await page.$$eval('.techniques .move',x=>x.length),6)
     assert.equal(await page.$$eval('[data-knot]',x=>x.length),20)
     if(id==='elements')await page.click('[data-equip]')
   }
   await page.click('[data-knot="2"]')
   await page.mouse.move(0,0)
   await shot('style-tree')
   for(const [width,height] of [[1280,720],[820,768],[412,850],[1366,820]]){
     await page.setViewport({width,height})
     assert.ok(await page.$eval('#artBook',el=>el.scrollWidth-el.clientWidth<=1))
   }
   await page.keyboard.press('k')
   const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('openape.mudtopia.1')))
   assert.deepEqual(saved.schools.staff.learned,[0])
   assert.equal(saved.style,'elements')
   assert.equal((await step(100,'B')).charge,0)
   await prepare('elements',12)
   assert.ok((await step(540,1)).wet)
   assert.ok((await step(760,3)).frozen)
   st=await step(820,4)
   // Water followed by ice triggers Permafrost on hit two. Shatter
   // consumes that setup and must not receive the multiplier again.
   assert.equal(st.harm,21+Math.round(36*1.22)+122)
   assert.ok(!st.wet&&!st.frozen)
   await prepare('warden',4)
   await step(440,2)
   await page.evaluate(()=>qa.strike())
   st=await step(100)
   assert.equal(st.hp,60)
   assert.match(st.hint,/Riposte/)
   assert.equal((await step(660,3)).harm,138)
   assert.equal((await step(780,4)).hp,76)
   await prepare('sky',4)
   for(const k of [2,1,3])assert.ok((await step(500,k)).falling)
   st=await step(940,4)
   assert.equal(st.falling,false)
   assert.equal(st.harm,31+36+39+110)
   // Cover the secondary attacks and verify that multi-hit attacks grant
   // one charge per input. Grip was learned earlier in this profile.
   for(const [id,k,expected] of [
     ['staff',4,68],['staff',5,94],['elements',2,44],['elements',5,68],
     ['warden',1,25],['warden',5,56],['sky',5,56]
   ]){
     await prepare(id,3)
     const result=await step(950,k)
     assert.equal(result.harm,expected,id+' '+k)
     assert.equal(result.charge,k===1?12:20)
   }
   for(const [id,d] of [['magic',14],['staff',3],['elements',11],['warden',4],['sky',6]]){
     await prepare(id,d)
     await page.evaluate(()=>qa.charge())
     const before=await step(100)
     assert.equal(before.charge,100)
     st=await step(id==='elements'?1060:660,'Z')
     assert.ok(st.form)
     assert.equal(st.charge,0)
     console.log(id,st.form,'draw calls',before.calls,st.calls)
     await shot('ult-'+id)
     st=await step(1700)
     assert.ok(st.harm>=180,JSON.stringify(st))
     assert.ok(!st.falling)
     if(id==='magic')assert.ok(st.marked)
   }
   await page.reload({waitUntil:'networkidle0'})
   await page.click('#play')
   await page.waitForFunction(()=>window.qa&&document.querySelector('#titleScreen').hidden,{timeout:50000})
   assert.equal((await step(100)).id,'sky')
   await page.keyboard.press('k')
   await page.click('[data-styles]')
   await page.click('[data-school="staff"]')
   assert.ok(await page.$('[data-knot="0"].learned'))
   assert.deepEqual(errors,[])
 }finally{await browser.close()}
})
