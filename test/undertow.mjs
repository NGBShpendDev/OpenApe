// Isolated Chrome. The helper below only shortens the journeys between conversations.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
test('A ferry passenger, an earlier reading, a council vote, a bell echo and the next morning',{
 timeout:200000,skip:!!process.env.NODE_TEST_CONTEXT
},async()=>{
 const {default:puppeteer}=await import(process.env.PUPPETEER_CORE||'puppeteer-core')
 const browser=await puppeteer.launch({headless:true,executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--enable-unsafe-swiftshader','--no-first-run','--no-default-browser-check']})
 try{
   const page=await browser.newPage(),errors=[]
   page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)})
   page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
   page.setDefaultTimeout(25000)
   const main=await readFile('main.js','utf8')
   const body=main.replace('frame(0);',`
    window.qa={save,scene,sites,p,renderer,look(id){
     const s=sites.find(s=>s.kind==='folio'&&s.id===id)
     teleport(s.x-1.55,s.z-1.25);yaw=-Math.PI+.2;pitch=.24;arm=4;hudDue=0
    },view(id){
     const s=sites.find(s=>s.kind==='folio'&&s.id===id||s.kind==='guide'&&id==='Ivo'||s.actor?.name===id)
     if(!s)throw Error('Missing '+id)
     teleport(s.x,s.z+1.15);yaw=0;pitch=.1;arm=5;hero.root.rotation.y=Math.PI
     near=findSite()
     if(near!==s)throw Error('Unreachable '+id+' '+near?.label)
    }}
    frame(0);`)
   await page.setRequestInterception(true)
   page.on('request',r=>r.url().endsWith('/main.js')?r.respond({contentType:'text/javascript',body}):r.continue())
   const press=k=>page.keyboard.press(k)
   const click=async s=>{await page.waitForSelector(s,{visible:true});await page.click(s)}
   const button=async label=>page.evaluate(label=>{
     const b=[...document.querySelectorAll('dialog[open] button:enabled')].find(b=>b.textContent.includes(label))
     if(!b)throw Error('Missing '+label+' in '+document.querySelector('dialog[open]')?.innerText)
     b.click()
   },label)
   const frames=async(n=5)=>page.evaluate(n=>new Promise(resolve=>{
     function next(){if(--n>0)requestAnimationFrame(next);else resolve()}
     next()
   }),n)
   const shot=async id=>{
     if(!process.env.QA_SHOTS)return
     await frames()
     await page.screenshot({path:join(process.env.QA_SHOTS,'tide-'+id+'.jpg'),quality:90})
   }
   const go=async id=>{
     await page.evaluate(id=>qa.view(id),id)
     await frames()
     await press('e')
     await page.waitForSelector('#saga[open]',{visible:true})
     console.log('Reached',id)
   }
   const ready=async()=>{
     await click('#play')
     await page.waitForFunction(()=>window.qa&&document.querySelector('#titleScreen').hidden&&!document.querySelector('#hatching'),{timeout:75000})
   }
   await page.setViewport({width:1440,height:900})
   await page.goto('http://127.0.0.1:'+(process.env.PORT||4173)+'/?low=1')
   await ready()
   await press('j');await click('[data-act=tides]');await shot('journal')
   await click('[data-act=riverfriends]');await shot('bonds')
   await click('[data-act=riverhouses]');await shot('orders')
   await page.setViewport({width:390,height:844})
   await click('[data-act=riverstory]');await shot('phone')
   assert.ok(await page.$eval('#saga',el=>el.scrollWidth<=el.clientWidth+1))
   await press('Escape')
   await page.setViewport({width:1440,height:900})
   await go('cost');await shot('book');await press('Escape')
   await page.evaluate(()=>qa.look('cost'));await frames(18);await shot('stand')
   console.log('Folio geometry',await page.evaluate(()=>[qa.scene.getObjectByName('Folio')?.visible,qa.renderer.info.render.calls,qa.renderer.info.render.triangles]))
   assert.ok(await page.evaluate(()=>qa.scene.getObjectByName('Folio')?.visible))
   await go('Ivo');await button('The passenger');await button('Take this lead')
   assert.equal(await page.evaluate(()=>qa.save.undertow.active.fare.step),1)
   await go('Olla');await button('The passenger');await shot('olla');await button('remember')
   await go('salt');await press('Escape')
   await go('Ivo');await button('The passenger');await button('Three long')
   assert.equal(await page.evaluate(()=>qa.save.undertow.active.fare.step),3)
   await button('Two quick');await shot('decision')
   await button('Why use your own name');assert.equal(await page.evaluate(()=>qa.save.undertow.active.fare.step),4)
   await button('Hide the captain');await button('Hear Sage')
   await frames(24);await shot('echo');await press('e');await frames(26);await shot('hero')
   for(let i=0;i<3;i++)await press('e')
   await page.waitForSelector('#saga[open] .tideDetail')
   await press('Escape');await frames(14);await shot('after')
   await page.reload({waitUntil:'domcontentloaded'});await ready()
   assert.equal(await page.evaluate(()=>qa.save.undertow.done.fare.order),'Fleet')
   assert.equal(await page.evaluate(()=>qa.save.undertow.rep.Fleet),3)
   await go('Bram');await button('A coat');await shot('bram');await button('Take this lead')
   await go('red');await press('Escape')
   await go('Tarn');await button('A coat');await button('remember')
   await page.evaluate(()=>{qa.save.herbs=1;qa.save.meals=1})
   await go('Bram');await button('A coat');await button('Bring 1 herb');await button('Employ him');await button('Invite Bram')
   await page.evaluate(()=>qa.look('cost'))
   await frames(26);await shot('crew')
   assert.equal(await page.evaluate(()=>qa.save.undertow.partner),'Bram')
   assert.ok(await page.evaluate(()=>{
     const b=qa.sites.find(s=>s.actor?.name==='Bram')
     return Math.hypot(qa.p.x-b.x,qa.p.z-b.z)<3
   }))
   await press('j');await click('[data-act=tides]');await click('[data-act=riverfriends]')
   await button('Bram');await button('Offer 1 meal');await button('Personal mission')
   await button('Speak with Bram');await shot('confession');await button('Take this lead')
   assert.equal(await page.evaluate(()=>qa.save.undertow.active.pardon.step),0)
   const ids=await page.evaluate(()=>qa.sites.filter(s=>s.kind==='folio').map(s=>s.id))
   assert.equal(ids.length,12)
   for(const id of ids)await page.evaluate(id=>qa.view(id),id)
   // Fixture for watching all six cuts in a completed Crown save with a follower.
   await page.evaluate(async()=>{
     const {campaign}=await import('/undertow-tales.js')
     qa.save.crowned=true
     qa.save.story.ending='share'
     for(const q of campaign){
       const option=q.third?2:1
       qa.save.undertow.done[q.id]??={option,order:(option===2?q.third:q.choices[option]).order}
     }
     qa.view('cost')
   })
   await frames()
   await press('j');await click('[data-act=tides]')
   for(let i=0;i<6;i++){
     await click('.tideList [data-act="pick'+i+'"]')
     await button('Replay bell echo')
     await page.waitForSelector('#court[open]')
     if(i===5)await shot('last')
     const count=Number((await page.$eval('#court footer span',s=>s.textContent)).split('/')[1])
     assert.ok(count>=3)
     for(let n=1;n<count;n++){await press('e');await frames(2)}
     if(i===5)await shot('promise')
     await press('Escape')
     await page.waitForSelector('#saga[open] .tideDetail')
   }
   assert.equal(await page.evaluate(()=>qa.save.story.ending),'share')
   assert.equal(await page.evaluate(()=>qa.save.undertow.partner),'Bram')
   assert.deepEqual(errors,[])
 }finally{await browser.close()}
})
