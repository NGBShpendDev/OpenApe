// Controlled simulation in a private Chrome context, with real quest dialogs and saves.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
import {trails} from '../pilgrimage.js'
test('Four journeys, gallery gates, field tasks, dragon passages and reload',{
 timeout:360000,skip:process.env.NODE_TEST_CONTEXT?'Run directly with node test/trails.mjs':false
},async()=>{
 const {default:puppeteer}=await import(process.env.PUPPETEER_CORE||'puppeteer-core')
 const browser=await puppeteer.launch({headless:true,executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--enable-unsafe-swiftshader']})
 try{
 const body=(await readFile('main.js','utf8')).replace('requestAnimationFrame(frame)','').replace('frame(0);',`
   const stepsForTrail=(n=1)=>{while(n-->0)advance(.04);draw(t,p)}
   window.trailQA={save,p,stepsForTrail,
     visit(kind,i,j,angle=0){
       const a=sites.find(s=>s.kind===kind&&(kind==='guide'||kind==='villager'&&s.actor.name===j||s.district===i&&(s.j??0)===j||s.vault===i&&(s.index??0)===j))
       if(!a)throw Error('Missing '+kind+' '+i+' '+j)
       teleport(a.x,a.z+(kind==='guardian'?-2:kind==='archive'?-1:kind==='villager'||kind==='guide'?.4:2))
       yaw=angle;pitch=.04;quiet=0;iframe=20;hudDue=0;stepsForTrail(3)
       near=findSite()
       if(a!==near)throw Error('Got '+near?.label+' for '+kind+' '+i+' '+j+' at '+[p.x,p.z])
       handle('KeyE')
     },
     slay(i,j){damage(enemies.find(e=>e.vault===i&&e.guard===j),0,1000)},
     ready(){quiet=0;stepsForTrail(36)},
     hasDragon(i){return !!scene.getObjectByName('Gallery guardian '+i)},
     approach(i){
       const a=sites.find(s=>s.kind==='archive'&&s.district===i)
       teleport(a.x+1.1,a.z-2);yaw=Math.PI;hero.root.rotation.y=0
       pitch=.03;arm=4;stepsForTrail(15)
     },
     walk(i){
       const a=sites.find(s=>s.kind==='archive'&&s.district===i)
       teleport(a.x,a.z-1.7);yaw=Math.PI;iframe=8
       keys.add('KeyW');stepsForTrail(32);keys.delete('KeyW')
       return p.z-(a.z+1)
     },
     glimpse(kind,i){
       const a=sites.find(s=>s.kind===kind&&s.district===i)
       const inside=kind==='guardian'
       teleport(a.x,a.z+(inside?-8.5:13.8));yaw=inside?Math.PI:0
       pitch=.1;quiet=0;iframe=20;stepsForTrail(10)
       const y=floor(a.x,a.z)
       camera.position.set(a.x-.57,y+(inside?2.67:3.1),a.z+(inside?-6.7:10.8))
       camera.lookAt(a.x,y+(inside?2.2:3),a.z)
       const o=inside?scene.getObjectByName('Gallery guardian '+i):scene.getObjectByName(['Kiln mouth','Cradle','Mother tree','Sunset lens'][i])
       if(inside&&!o)throw Error('Missing dragon')
       const stats=[]
       for(const flag of [false,true,false,true]){
         if(o)o.visible=flag
         renderer.info.autoReset=false;renderer.info.reset()
         const now=performance.now();draw(t,p)
         stats.push([renderer.info.render.calls,Math.round((performance.now()-now)*10)/10])
         renderer.info.autoReset=true
       }
       return stats
     },
     timer(){t+=25;saga.update(.04,t)},
     missed(){p.x+=1;stepsForTrail(1)},
     blocked(i){const a=sites.find(s=>s.kind==='archive'&&s.district===i);return world.solids.some(o=>o.x===a.x&&o.z===a.z+1&&o.w===6)}
   }
   frame(0);`)
 for(const low of [0,1]){
   const context=await browser.createBrowserContext(),page=await context.newPage(),errors=[]
   page.on('console',m=>{if(m.type()==='error')console.error(m.text())})
   page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
   page.on('response',r=>{if(r.status()>=400){errors.push(r.url());console.error(r.url())}})
   await page.setViewport({width:1440,height:900})
   await page.setRequestInterception(true)
   page.on('request',r=>r.url().endsWith('/main.js')?r.respond({contentType:'text/javascript',body}):r.continue())
   const boot=async()=>{
     console.log('Starting graphics mode',low)
     await page.goto('http://127.0.0.1:'+(process.env.PORT||4173)+'/?low='+low,{waitUntil:'domcontentloaded'})
     await page.waitForFunction(()=>typeof document.querySelector('#play')?.onclick==='function')
     await page.click('#play')
     await page.waitForFunction(()=>window.trailQA&&document.querySelector('#titleScreen').hidden,{timeout:75000})
   }
   await boot()
   const call=(k,...args)=>page.evaluate((k,args)=>trailQA[k](...args),k,args)
   const visit=(...a)=>call('visit',...a)
   const state=i=>page.evaluate(i=>trailQA.save.depths[i].witness,i)
   const money=()=>page.evaluate(()=>trailQA.save.gold)
   const shot=async name=>{
     if(!process.env.QA_SHOTS)return
     const scenic=/^(mark|chamber)/.test(name)
     if(scenic)await page.$eval('#overlay',n=>n.classList.add('scenic'))
     await page.screenshot({path:join(process.env.QA_SHOTS,'trail-'+low+'-'+name+'.jpg'),quality:93})
     if(scenic)await page.$eval('#overlay',n=>n.classList.remove('scenic'))
   }
   const act=id=>page.evaluate(id=>{
     const b=[...document.querySelectorAll('#saga[open] [data-act]:enabled')].find(b=>b.dataset.act===String(id)||typeof id==='string'&&b.innerText.toLowerCase().includes(String(id).toLowerCase()))
     if(!b)throw Error('No choice '+id+' '+document.querySelector('#saga').innerText)
     b.click()
   },id)
   await page.keyboard.press('j');await act('trails');await shot('book')
   await page.setViewport({width:390,height:844})
   for(let n=0;n<5;n++){
     await act('item'+n)
     assert.ok(await page.$eval('#saga',e=>e.scrollWidth<=e.clientWidth+1))
   }
   await page.keyboard.press('Escape');await page.setViewport({width:1440,height:900})
   for(const [i,d] of trails.entries()){
     const side=i%2
     await visit('villager',i,d.voice);await act(d.name);await act(0)
     console.log(d.name,'surface',await call('glimpse','trace',i));await shot('mark'+i)
     if(!i){
       await visit('trace',0,0);await call('timer')
       assert.equal((await state(i)).marks,1)
     }
     if(i===1){await visit('trace',1,0);await call('missed');assert.equal((await state(i)).marks,0)}
     if(i===3){await visit('trace',3,0);assert.equal((await state(i)).marks,0)}
     for(const j of i===2?[0,2,0,1]:[0,1,2]){
       await visit('trace',i,j,(j-1)*Math.PI/2)
       if(i===1)await call('stepsForTrail',80)
     }
     assert.equal((await state(i)).marks,7)
     await visit('vaultDoor',i,0);await act(0)
     await visit('archive',i,0);assert.ok(await call('blocked',i))
     assert.ok(await call('walk',i)<0,'Walking through closed gate')
     await call('slay',i,side);await visit('shrine',i,side)
     await visit('archive',i,0);await call('ready')
     assert.ok((await state(i)).open);assert.equal(await call('blocked',i),false)
     assert.ok(await call('walk',i)>0,'Passage blocked after opening')
     await page.keyboard.press('m');await shot('atlas'+i);await page.keyboard.press('Escape')
     await page.waitForFunction(i=>trailQA.hasDragon(i),{},i)
     await call('approach',i);await shot('play'+i)
     console.log(d.name,low,await call('glimpse','guardian',i));await shot('chamber'+i)
     await visit('guardian',i,0);await shot('puzzle'+i)
     await act('Hint');await act('Reset')
     for(const key of [[0,1,2],[2,0,1],[0,2],[1,1,0]][i])await act(key)
     assert.ok((await state(i)).solved);await act(0);await act(0)
     assert.ok(await page.evaluate(()=>trailQA.p.x<800))
     const start=await money()
     await visit('villager',i,d.voice);await act(d.name);await act(0)
     assert.ok((await state(i)).done)
     assert.equal(await money(),start+85)
     await visit('trace',i,0);await act(0);assert.ok(await page.evaluate(()=>trailQA.p.x>800))
   }
   await visit('guide',0,0);await shot('finale');await act(low)
   await boot()
   for(let i=0;i<4;i++)assert.ok((await state(i)).done)
   assert.equal(await page.evaluate(()=>trailQA.save.legacy),low?'table':'roads')
   assert.deepEqual(errors,[])
   await context.close()
 }
 }finally{await browser.close()}
})
