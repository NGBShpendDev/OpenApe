import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
import test from 'node:test'
import assert from 'node:assert/strict'
import {stones,marches} from '../outlands.js'
import {radius} from '../biomes.js'

test('High road · routes, physical crossings, surveys, combat, passage and reload',{
 skip:process.env.NODE_TEST_CONTEXT?'Run directly with node test/outlands.mjs':false,timeout:160000
},async()=>{
 const {default:puppeteer}=await import(process.env.PUPPETEER_CORE||'puppeteer-core')
 const browser=await puppeteer.launch({headless:true,executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--enable-unsafe-swiftshader','--no-first-run','--no-default-browser-check']})
 try{
   const page=await browser.newPage(),errors=[]
   page.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)})
   page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text())}})
   const view=(width,height)=>page.setViewport({width,height})
   const shot=async name=>{if(process.env.QA_SHOTS)await page.screenshot({path:join(process.env.QA_SHOTS,name+'.jpg'),quality:94})}
   const click=s=>page.click(s),press=k=>page.keyboard.press(k)
   await page.evaluateOnNewDocument(()=>performance.setResourceTimingBufferSize(3600))
   const body=(await readFile('main.js','utf8')).replace('requestAnimationFrame(frame)','').replace('frame(0);',`
   window.travelQA={save,p,sites,enemies,scene,teleport,handle,
     step(n=6,render=false){
       for(let j=0;j<n;j++)advance(1/30)
       if(!render)return
       renderer.info.autoReset=false;renderer.info.reset()
       const start=performance.now()
       draw(t,p)
       renderer.info.autoReset=true
       return [renderer.info.render.calls,renderer.info.render.triangles,Math.round(performance.now()-start)]
     },
     walk(x,z,angle){
       teleport(x,z);yaw=angle;keys.add('KeyW');this.step(170);keys.clear()
       return [p.x,p.y,p.z]
     },
     visit({x,z,i},distance=3){
       const a=i*Math.PI/4
       teleport(x-distance*sin(a),z+distance*cos(a))
       yaw=a;pitch=-.065;arm=zoom=5.6;hudDue=0
       return this.step(16,true)
     },
     read(){near=findSite();if(near?.kind!=='waystone')throw Error('Missing site '+near?.label);handle('KeyE')}
   }
   frame(0);`)
   await page.setRequestInterception(true)
   page.on('request',r=>r.url().endsWith('/main.js')?r.respond({contentType:'text/javascript',body}):r.continue())
   const step=(n=6,draw=false)=>page.evaluate((n,draw)=>travelQA.step(n,draw),n,draw)
   const ready=async()=>{
     await page.waitForFunction(()=>typeof document.querySelector('#play')?.onclick==='function')
     await click('#play')
     await page.waitForFunction(()=>window.travelQA&&document.querySelector('#titleScreen').hidden||!document.querySelector('#retry').hidden,{timeout:60000})
     assert.deepEqual(errors,[])
     await step(10,true)
   }
   await view(1440,900)
   await page.goto('http://127.0.0.1:'+(process.env.PORT||4173)+'/'+(process.env.FULL?'':'?low=1'),{waitUntil:'domcontentloaded'})
   console.log('Title')
   await ready()
   assert.ok(!await page.evaluate(()=>travelQA.save.story.roam))
   await click('#roamToggle')
   assert.ok(await page.evaluate(()=>travelQA.save.story.roam))
   assert.equal(await page.evaluate(()=>performance.getEntriesByType('resource').some(r=>/outlands.glb|high-road.webp/.test(r.name))),false)
   await step(150,true);await shot('field');console.log('Entering atlas')
   await page.hover('#radar')
   await page.mouse.wheel({deltaY:130})
   await page.waitForFunction(()=>travelQA.save.radarScale===2,{timeout:3000})
   await step(6,true)
   assert.match(await page.$eval('#radarRange',e=>e.textContent),/107/)
   await click('#questMap')
   await page.waitForSelector('.worldMap',{visible:true,timeout:3000})
   await page.evaluate(()=>{const image=new Image();image.src='art/high-road.webp';return image.decode()})
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
   await shot('atlas')
   const field='.worldMap input'
   await page.type(field,'moonwake')
   assert.equal(await page.$$eval('.mapList button',nodes=>nodes.length),3)
   await press('Enter')
   await click('[data-tool=add]');await click('.mapList button:nth-child(2)');await click('.mapList button:nth-child(3)')
   await click('[data-tool=minus]')
   await shot('route')
   assert.equal(await page.evaluate(()=>travelQA.save.waypoints.length),3)
   await click('[data-tool=undo]')
   await click('.routeStops div:first-child button:last-child')
   assert.equal(await page.evaluate(()=>travelQA.save.waypoints.length),1)
   await click('[data-tool=undo]')
   await click('[data-tool=home]')
   const rect=await page.$eval('.worldMap canvas',e=>e.getBoundingClientRect().toJSON())
   await page.mouse.move(rect.x+rect.width/2,rect.y+rect.height/2);await page.mouse.wheel({deltaY:-230})
   await page.mouse.down();await page.mouse.move(rect.x+rect.width*.64,rect.y+rect.height*.44,{steps:6});await page.mouse.up()
   assert.equal(await page.evaluate(()=>travelQA.save.waypoints.length),2)
   for(const [w,h] of [[390,844],[844,390],[1024,768]]){
     await view(w,h)
     assert.ok(await page.$eval('#panel',o=>o.scrollWidth<=o.clientWidth+1),'Atlas overflow '+w)
     await shot('map'+w)
   }
   await view(1440,900);await press('Escape');await step(6,true)
   assert.ok(await page.$eval('#guideArrow',a=>!a.hidden&&a.classList.contains('teal')))
   await press('j')
   await click('#saga [data-act=q9]');await click('#saga [data-act=preview]')
   await page.waitForSelector('.chapterView:not([hidden])')
   await shot('preview')
   await click('[data-tool=journal]')
   assert.ok(await page.$('#saga[open] [data-act=q9][aria-pressed=true]'))
   await press('Escape')
   assert.ok(await page.evaluate(()=>travelQA.save.story.roam&&travelQA.save.waypoints.length===2))
   await press('h');await page.type('.guideSearch','waypoint')
   assert.match(await page.$eval('.guidePage',a=>a.textContent),/waypoint/)
   await press('Escape')
   await press('m');await click('[data-tool=clear]');await press('Escape');await step()
   assert.equal(await page.$eval('#guideToggle',b=>b.textContent),'Scout')
   await click('#guideToggle')
   assert.equal(await page.evaluate(()=>travelQA.save.waypoints.length),1)
   await press('m');await page.type(field,'moonwake')
   await click('.mapList button');await click('[data-tool=add]');await click('.mapList button:nth-child(2)')
   await press('Escape')
   const walk=await page.evaluate(()=>travelQA.walk(770,0,Math.PI/2))
   console.log('Old edge',walk)
   assert.ok(walk[0]>781&&walk[1]>0)
   const edge=await page.evaluate(r=>travelQA.walk(r-4,0,Math.PI/2),radius)
   assert.ok(Math.abs(edge[0]-radius)<.1)
   const visit=(a,d)=>page.evaluate((a,d)=>travelQA.visit(a,d),a,d)
   await visit(stones[0],16)
   await page.waitForFunction(()=>{travelQA.step(1);return travelQA.sites.some(a=>a.kind==='waystone')},{timeout:10000})
   for(const a of stones){
     if([0,1,2,6,10,14,18,22].includes(a.id)){
       const cold=await visit(a,12)
       await step(12,true);await shot('road'+a.id)
       if(!a.id){
         const times=await page.evaluate(async()=>{
           const samples=[]
           let last=await new Promise(requestAnimationFrame)
           for(let i=0;i<18;i++){
             travelQA.step(1,true)
             const now=await new Promise(requestAnimationFrame)
             if(i>=3)samples.push(Math.round(now-last))
             last=now
           }
           return samples
         })
         console.log('Orrery frame intervals',times)
       }
       if(!a.id)console.log('Orrery cold, warm',cold,await step(2,true))
     }
     await visit(a,3)
     await page.evaluate(()=>travelQA.read())
     assert.equal(await page.$eval('#saga h2',e=>e.textContent),a.name)
     if(!a.id)await shot('survey')
     await press('Escape')
     if(!a.id)assert.equal(await page.evaluate(()=>travelQA.save.waypoints.length),1)
   }
   const progress=()=>page.evaluate(()=>[travelQA.save.surveyed,travelQA.save.gold,travelQA.save.ward])
   const completed=await progress()
   assert.equal(completed[0],2**24-1)
   await page.evaluate(()=>travelQA.read());await press('Escape')
   assert.deepEqual(await progress(),completed)
   await page.evaluate(()=>{
     const e=travelQA.enemies.find(e=>e.rank==='wild')
     travelQA.visit({x:e.x,z:e.z,i:0},8);travelQA.step(14,true)
   })
   await shot('combat')
   const travel=async name=>{
     await press('m');await click('.mapTabs button:last-child')
     await page.type(field,name);await click('.mapList button')
     await click('.mapStatus button')
   }
   await travel('Lantern Mire')
   assert.match(await page.$eval('.mapStatus',e=>e.textContent),/combat/)
   await press('Escape');await visit(stones[0],11);await step(200)
   await travel('Pearl Banks')
   assert.equal(await page.$eval('#panel',el=>el.open),false)
   assert.deepEqual(await page.evaluate(()=>travelQA.save.spawn),marches[2].landing)
   await page.reload();await ready()
   assert.equal((await progress())[0],completed[0])
   assert.ok(await page.evaluate(()=>travelQA.save.story.roam))
   assert.equal(await page.evaluate(()=>travelQA.save.radarScale),2)
   await click('#roamToggle');assert.equal(await page.evaluate(()=>travelQA.save.story.roam),false)
   assert.deepEqual(errors,[])
 }finally{await browser.close()}
})
