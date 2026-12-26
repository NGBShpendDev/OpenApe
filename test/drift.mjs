import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
import test from 'node:test'
import assert from 'node:assert/strict'
import {isles,shrines} from '../wilds/regions.js'

test('Unmarked crossings, hidden seals, cloud bridges and streaming',{
 skip:process.env.NODE_TEST_CONTEXT?'Run directly with node test/drift.mjs':false,timeout:240000
},async()=>{
 const {default:puppeteer}=await import(process.env.PUPPETEER_CORE||'puppeteer-core')
 const browser=await puppeteer.launch({headless:true,executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--enable-unsafe-swiftshader','--no-first-run','--no-default-browser-check']})
 try{
   const page=await browser.newPage(),errors=[]
   page.on('response',r=>{if(r.status()>=400)console.log(r.status(),r.url())})
   page.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)})
   page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text())}})
   const shot=async name=>{if(process.env.QA_SHOTS)await page.screenshot({path:join(process.env.QA_SHOTS,name+'.jpg'),quality:93})}
   const body=(await readFile('main.js','utf8')).replace('requestAnimationFrame(frame)','').replace('frame(0);',`
   window.dq={save,p,sites,scene,teleport,handle,saga,keys,swim,key,
     root:()=>scene.getObjectByName('Drift islands and caravan roads'),
     step(n=6,render=false){
       for(let j=0;j<n;j++)advance(1/30)
       if(!render)return
       renderer.info.autoReset=false;renderer.info.reset()
       const start=performance.now()
       draw(t,p)
       renderer.info.autoReset=true
       return [renderer.info.render.calls,renderer.info.render.triangles,Math.round(performance.now()-start)]
     },
     visit(x,z,a=0,y){
       teleport(x,z);if(y!=null)p.y=y
       yaw=a;pitch=-.085;arm=zoom=5.6;hudDue=0
       this.step(16)
     },
     use(i,part,j){
       const s=sites.find(s=>s.kind==='drift'&&s.i===i&&s.part===part&&s.j===j)
       this.visit(s.x,s.z+1.88,0,s.y)
       near=findSite()
       if(near!==s)throw Error('Missing '+part+' at '+i+' '+JSON.stringify(p)+' got '+near?.label)
       handle('KeyE')
     }
   }
   frame(0);`)
   await page.setRequestInterception(true)
   page.on('request',r=>r.url().endsWith('/main.js')?r.respond({contentType:'text/javascript',body}):r.continue())
   await page.setViewport({width:1000,height:600})
   await page.goto('http://127.0.0.1:'+(process.env.PORT||4173)+'/'+(process.env.FULL?'':'?low=1'),{waitUntil:'domcontentloaded'})
   await page.waitForFunction(()=>typeof document.querySelector('#play')?.onclick==='function')
   await page.click('#play')
   await page.waitForFunction(()=>window.dq&&document.querySelector('#titleScreen').hidden||!document.querySelector('#retry').hidden,{timeout:90000})
   assert.deepEqual(errors,[])
   await page.evaluate(()=>{dq.step(10,true);dq.save.worldTime=560;dq.visit(7,-452,Math.PI)})
   await page.waitForFunction(()=>{dq.step(1);return !!dq.root().getObjectByName('Inn')})
   await page.evaluate(()=>dq.step(8,true));await shot('tide')
   await page.evaluate(()=>dq.use(0,'trip'))
   await page.click('.saga-choice')
   await page.waitForFunction(()=>{dq.step(1);return !!dq.root().getObjectByName('Cloud')})
   assert.equal(await page.evaluate(()=>Math.round(dq.p.x)),isles[0].x)
   if(process.env.CLEAN)await page.addStyleTag({content:'#overlay{visibility:hidden}'})
   if(!process.env.FAST)for(const [i,x,z,y,angle,name] of [[0,0,54,null,0,'reach'],[0,0,9,32,0,'cloud'],[4,-20,-32,null,0,'under'],[7,22,-5,null,0,'falls'],[5,-7,24,null,0,'crown'],[1,0,27,null,0,'rime'],[3,4,30,null,0,'sirocco'],[2,6,74,null,Math.PI,'breakers']]){
     const a=isles[i]
     const stats=await page.evaluate(({x,z,y,angle})=>{
       dq.save.worldTime=x>300&&z>300?840:560
       dq.visit(x,z,angle,y);dq.step(4,true)
       const g=dq.root()
       g.visible=false;const before=dq.step(0,true);g.visible=true
       return [before,dq.step(0,true),dq.p]
     },{x:a.x+x,z:a.z+z,y,angle})
     console.log(name,stats)
     await shot(name)
   }
   assert.deepEqual(errors,[])
   const result=await page.evaluate(isles=>{
     for(const a of isles){
       for(const j of a.order){
         dq.use(a.i,'seal',j)
         if(dq.saga.open)dq.saga.close()
       }
       dq.use(a.i,'cache')
       if(dq.saga.open)dq.saga.close()
     }
     const gold=dq.save.gold
     dq.use(0,'cache');dq.saga.close()
     if(gold!==dq.save.gold)throw Error('Repeated coffer payout')
     dq.use(0,'lift')
     dq.keys.add('KeyW');dq.step(176);dq.keys.clear()
     return [dq.save.drift.opened,dq.p.y,dq.p.z,dq.root().children.length]
   },isles)
   console.log(result)
   assert.equal(result[0],255);assert.equal(result[1],32)
   assert.ok(result[2]<isles[0].z-24);assert.equal(result[3],1)
   const events=await page.evaluate(()=>{
     dq.visit(0,-426)
     const site=dq.sites.find(s=>s.kind==='drift'&&s.part==='event'&&s.id===0)
     const seen=[]
     for(let turn=0;turn<6;turn++){
       dq.save.worldTime=turn*160+1
       dq.step(80);seen.push(site.label)
       if(site.disabled)throw Error('Missing event '+turn)
     }
     dq.save.herbs=3
     dq.visit(site.x,site.z)
     dq.saga.interact(site)
     document.querySelector('.saga-choice').click()
     dq.step(1)
     if(!site.disabled||dq.save.herbs!==2)throw Error('Merchant failed')
     dq.save.worldTime=961
     dq.step(4)
     seen.push(site.label)
     dq.use(0,'market')
     document.querySelector('.saga-choice').click()
     if(!dq.save.drift.bucket)throw Error('No rescue bucket')
     dq.visit(site.x,site.z);dq.saga.interact(site)
     document.querySelector('.saga-choice').click()
     dq.step(2)
     if(!site.disabled||dq.save.drift.bucket)throw Error('Fire was not put out')
     dq.visit(0,12)
     if(dq.root().children.length)throw Error('Unreleased tile')
     return seen
   })
   assert.equal(new Set(events).size,7)
   const drawn=await page.evaluate(shrines=>{
     for(const s of shrines){
       dq.save.worldTime=[706,840,560,20][s.j]
       dq.use(s.i,'shrine')
       document.querySelector('.saga-choice').click()
       if(dq.saga.open)dq.saga.close()
     }
     return dq.save.drift.shrines
   },shrines)
   assert.equal(drawn,15)
   const landings=await page.evaluate(isles=>{
     for(const a of isles){
       dq.visit(a.x,a.z+a.pier+5)
       if(Math.abs(dq.p.y-.615)>.02||dq.swim.active)throw Error('Wet pier '+a.name)
       dq.use(a.i,'dock')
       document.querySelector('.saga-choice').click()
       if(Math.abs(Math.hypot(dq.p.x,dq.p.z)-444)>.2)throw Error('Return sail '+a.name)
       dq.use(a.i,'trip')
       document.querySelector('.saga-choice').click()
       if(Math.abs(dq.p.z-a.z-54)>.2)throw Error('Outward sail '+a.name)
     }
     return JSON.parse(localStorage.getItem(dq.key)).drift
   },isles)
   assert.equal(landings.opened,255)
   assert.equal(landings.shrines,15)
   assert.equal(landings.paid[0],6)
   await page.reload({waitUntil:'domcontentloaded'})
   await page.waitForFunction(()=>typeof document.querySelector('#play')?.onclick==='function')
   await page.click('#play')
   await page.waitForFunction(()=>window.dq&&document.querySelector('#titleScreen').hidden,{timeout:60000})
   assert.deepEqual(await page.evaluate(()=>dq.save.drift),landings)
   assert.deepEqual(errors,[])
 }finally{await browser.close()}
})
