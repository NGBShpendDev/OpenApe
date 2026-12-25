import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
test('Road journal, dial choices, field guide, contracts, counter, recovery and camera',{
 timeout:150000,skip:process.env.NODE_TEST_CONTEXT?'Run directly in Chrome':false
},async()=>{
 const {default:puppeteer}=await import(process.env.PUPPETEER_CORE||'puppeteer-core')
 const browser=await puppeteer.launch({headless:true,executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage(),errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)})
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.setViewport({width:1440,height:900})
  const body=(await readFile('main.js','utf8')).replace('frame(0);',`
   const dials=sites.filter(s=>s.type==='dial')
   window.qa={save,p,handle,saga,chronicle,camera,renderer,teleport,dials,
    get time(){return t},
    visit(i){
     const s=i==='ivo'?sites.find(s=>s.kind==='guide'):i==='herb'?sites.find(s=>s.type==='foraging'):dials[i]
     teleport(s.x,s.z+(s.dial?1.3:0));near=findSite()
     if(near!==s)throw Error('Obstructed '+i+' by '+near?.label)
     handle('KeyE')
    },
    shot(i){
     const s=dials[i]
     teleport(s.x-1.65,s.z+3)
     yaw=0
     advance(.04)
     camera.position.set(s.x+1.5,s.dial.position.y+2.2,s.z+4.6)
     camera.lookAt(s.x,s.dial.position.y+1.3,s.z)
     draw(t,p)
     return {height:s.dial.position.y,near:world.solids.filter(o=>Math.hypot(o.x-s.x,o.z-s.z)<o.r+1.3).map(o=>[o.x,o.z,o.r]),calls:renderer.info.render.calls}
    },
    slay(name){damage(enemies.find(e=>e.name===name&&!e.dead),0,1000)},
    combat(){
     const e=enemies.find(e=>e.name==='Mire Widow'&&!e.dead)
     teleport(e.pos.x,e.pos.z+1)
     const incoming=()=>{combat.begin(e,p);if(!combat.threatened(e,p))throw Error('Expected attack')}
     incoming();handle('KeyF');resolveStrike(e)
     const result=[empower(20,1),empower(20,1)]
     hp=1;save.ward=iframe=dodge=hurt=0
     incoming();resolveStrike(e)
     if(!save.chronicle.loss)throw Error('No echo')
     teleport(save.chronicle.loss.x,save.chronicle.loss.z)
     advance(.01)
     return [...result,iframe]
    },
    compare(){
     const s=dials[0]
     teleport(0,12);advance(.04)
     const sample=visible=>{
      s.dial.visible=visible
      const start=performance.now()
      draw(t,p)
      const gl=renderer.getContext()
      gl.finish()
      return [renderer.info.render.calls,Math.round(performance.now()-start)]
     }
     return [sample(false),sample(true),sample(false),sample(true)]
    }
   }
   frame(0);`)
  await page.setRequestInterception(true)
  page.on('request',r=>r.url().endsWith('/main.js')?r.respond({contentType:'text/javascript',body}):r.continue())
  const press=key=>page.keyboard.press(key)
  const act=key=>page.evaluate(k=>{
   const b=document.querySelector('#saga[open] [data-act="'+k+'"]:enabled')
   if(!b)throw Error(k+' not available '+document.querySelector('#saga').innerText)
   b.click()
  },key)
  const shot=async name=>{
   if(process.env.QA_SHOTS)await page.screenshot({path:join(process.env.QA_SHOTS,'road-'+name+'.jpg'),quality:94})
  }
  const ready=async()=>{
   await page.click('#play')
   await page.waitForFunction(()=>window.qa&&document.querySelector('#titleScreen').hidden,{timeout:35000})
   assert.deepEqual(errors,[])
  }
  const url='http://127.0.0.1:'+(process.env.PORT||4173)+'/'+(process.env.FULL?'':'?low=1')
  await page.goto(url,{waitUntil:'networkidle0'})
  await ready()
  const visit=i=>page.evaluate(i=>qa.visit(i),i)
  const stats=()=>page.evaluate(()=>qa.save.chronicle)
  assert.equal((await stats()).focus,'first')
  console.log('Dial off/on, calls and CPU submission (ms)',await page.evaluate(()=>qa.compare()))
  await shot('intro');await visit('ivo');await page.waitForSelector('#saga img')
  await shot('ivo');await press('Escape')
  await visit('herb');await page.waitForFunction(()=>qa.save.chronicle.first===3)
  await page.evaluate(()=>qa.slay('Mire Widow'))
  assert.equal((await stats()).first,7)
  await press('j');await act('beasts');await act('item10')
  await page.waitForFunction(()=>document.querySelector('.roadText img').complete)
  await shot('bestiary')
  await act('races');await shot('contracts');await act('follow')
  await page.evaluate(()=>['Mire Widow','Fen Viper','Mire Widow'].forEach(qa.slay))
  assert.ok((await stats()).times[0])
  for(const [i,key] of [3,1,2,0,3].entries()){
   console.log(i,await page.evaluate(i=>{const info=qa.shot(i);qa.handle('KeyJ');return info},i))
   await press('Escape')
   await visit(i)
   if(!i){await act(0);assert.equal((await stats()).dials,0)}
   await act(key);if(!i)await shot('memory')
   await act(0)
  }
  await act(1)
  assert.equal((await stats()).gift,'road')
  assert.deepEqual(await page.evaluate(()=>qa.combat()),[30,20,3])
  assert.equal((await stats()).loss,null)
  await page.evaluate(()=>qa.teleport(1.7,8))
  await page.waitForFunction(()=>qa.camera.position.z>7)
  await shot('field')
  await press('F2')
  await page.waitForSelector('#lens:not([hidden])')
  const time=await page.evaluate(()=>qa.time)
  await page.select('#lens select','Amber')
  await page.click('#thirds');await shot('photo')
  assert.equal(time,await page.evaluate(()=>qa.time))
  await page.evaluate(()=>{
   HTMLAnchorElement.prototype.click=function(){window.captured=this.href}
   document.getElementById('expose').click()
  })
  await page.waitForFunction(()=>!!window.captured)
  assert.ok(await page.evaluate(async()=> (await (await fetch(captured)).blob()).size>10000))
  await press('Escape')
  await page.waitForFunction(time=>qa.time>time,{},time)
  await page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('openape.mudtopia.1'));s.kills=99;localStorage.setItem('openape.mudtopia.1.previous',JSON.stringify(s))})
  await page.reload({waitUntil:'networkidle0'})
  await page.click('#slots');await page.click('[data-restore="1"]')
  await page.click('#restoreSlot')
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('openape.mudtopia.1')).kills),99)
  await ready()
  assert.equal((await stats()).gift,'road')
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})
