// Optional isolated story test. Travel between sites and end encounters quickly
// via a response override, keeping the actual E interaction, dialogue and save code.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'

test('Unwritten Coast · roam, travel, navigation, trials and endings',{
 skip:process.env.NODE_TEST_CONTEXT?'Run directly with node test/coast.mjs':false,
 timeout:210000
},async()=>{
 const {default:puppeteer}=await import(process.env.PUPPETEER_CORE||'puppeteer-core')
 const browser=await puppeteer.launch({headless:true,executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--no-first-run','--no-default-browser-check','--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage(),errors=[]
  await page.setViewport({width:1280,height:800})
  page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
  page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());for(const arg of m.args())arg.evaluate(e=>e?.stack).then(console.log).catch(()=>{})}})
  const shot=async name=>{
   if(process.env.QA_SHOTS)await page.screenshot({path:join(process.env.QA_SHOTS,'open'+name+'.jpg'),quality:94})
  }
  const main=await readFile('main.js','utf8')
  const body=main.replace('requestAnimationFrame(frame)','').replace('frame(0);',`
    window.qa={save,sites,enemies,handle,p,world,teleport,
      step(seconds,paint=false){
        for(let i=0;i<Math.round(seconds*30);i++)advance(1/30)
        if(!paint)return
        renderer.info.autoReset=false
        renderer.info.reset()
        const start=performance.now()
        draw(t,p)
        renderer.info.autoReset=true
        return {triangles:renderer.info.render.triangles,calls:renderer.info.render.calls,submitMs:Math.round(performance.now()-start)}
      },

      go(part,i){
        const s=sites.find(s=>part==='guide'?s.kind==='guide':s.kind==='coast'&&s.part===part&&s.slot===i)
        teleport(s.x,s.z+(part==='guide'?.85:3));near=findSite()
        if(near!==s)throw Error('Wrong site '+near?.label)
        handle('KeyE')
      },
      encounter(i,rank,paint){
        const e=enemies.find(e=>e.coast===i&&e.rank===rank)
        teleport(e.x,e.z+(rank==='guardian'?10:7));yaw=0;pitch=.15
        const calls=this.step(1.6,paint)
        if(paint)console.log(e.name,e.attack?.name)
        return calls
      },
      defeat(i,rank){
        const e=enemies.find(e=>e.coast===i&&e.rank===rank)
        damage(e,0,1000)
        if(!e.dead)throw Error('Failed to defeat '+e.name)
      },
      face(a){yaw=a;hud.compass(yaw)},
      walk(){teleport(0,-369);keys.add('KeyW');this.step(8);keys.clear();return p.z}
    }
    frame(0);`)
  await page.setRequestInterception(true)
  page.on('request',r=>r.url().endsWith('/main.js')?r.respond({contentType:'text/javascript',body}):r.continue())
  const origin='http://127.0.0.1:'+(process.env.PORT||4173)
  await page.evaluateOnNewDocument(legacy=>{
   if(!localStorage.getItem('openape.mudtopia.1'))localStorage.setItem('openape.mudtopia.1',JSON.stringify(legacy))
  },{seals:0,crowned:false,hunt:2,house:3,logs:12,herbs:10,fish:10,meals:8,tamed:[]})
  const ready=async()=>{
    await page.waitForFunction(()=>typeof document.querySelector('#play')?.onclick==='function')
    await page.click('#play')
    await page.waitForFunction(()=>window.qa&&document.querySelector('#titleScreen').hidden||!document.querySelector('#retry')?.hidden,{timeout:70000})
    assert.deepEqual(errors,[])
    assert.ok(await page.evaluate(()=>!!window.qa),'Game did not initialise')
  }
  await page.goto(origin+(process.env.FULL?"/":"/?low=1"),{waitUntil:'domcontentloaded'});await ready()
  const go=(kind,n)=>page.evaluate((k,n)=>qa.go(k,n),kind,n)
  const read=()=>page.evaluate(()=>qa.save)
  const act=id=>page.evaluate(id=>{
    const b=document.querySelector('#saga[open] [data-act="'+id+'"]:enabled')
    if(!b)throw Error('Choice missing '+id+document.querySelector('#saga').innerText)
    b.click()
  },id)
  const click=id=>page.click('#'+id)
  const arrow=()=>page.$eval('#guideArrow',a=>[a.hidden,a.style.transform])
  const step=(seconds=.3,paint=false)=>page.evaluate((s,r)=>qa.step(s,r),seconds,paint)
  console.log('Mire',await step(.6,true))
  await shot('CoastOrigin')
  await click('guideToggle')
  assert.ok((await arrow())[0])
  await click('roamToggle')
  await go('camp',5);await act(1)
  assert.equal((await read()).coast.camps,32)
  await page.reload({waitUntil:'domcontentloaded'});await ready()
  await step()
  assert.equal((await read()).story.roam,true)
  assert.equal((await read()).story.arrow,false)
  assert.ok(await page.evaluate(()=>Math.hypot(qa.p.x,qa.p.z)>430))
  await click('roamToggle');await click('guideToggle')
  const [off,initial]=await arrow()
  assert.ok(!off)
  await page.evaluate(()=>qa.face(1.74))
  assert.notEqual((await arrow())[1],initial)
  await click('questJournal');await act('q9');await shot('CoastJournal')
  await act('route0')
  assert.equal((await read()).story.track,9)
  await click('roamToggle')
  await go('camp',5);await act(0)
  assert.equal((await read()).story.roam,false)
  assert.equal((await read()).coast.route,5)
  await click('questJournal');await act('q9');await act('route0')
  const z=await page.evaluate(()=>qa.walk())
  console.log('Crossed to',z);assert.ok(z< -391)
  console.log('Camp',await page.evaluate(()=>{qa.teleport(0,-450);qa.face(0);return qa.step(1.3,true)}))
  await shot('CoastRoad')
  await page.evaluate(()=>{qa.face(-.56);qa.step(.28,true)})
  await shot('CoastArrow')
  console.log('Camp warm frame CPU submission (ms)',await page.evaluate(()=>Array.from({length:5},()=>qa.step(.035,true).submitMs)))
  await click('roamToggle')
  await page.evaluate(()=>qa.handle('KeyM'))
  await shot('CoastRoam')
  await page.evaluate(()=>qa.handle('KeyM'))
  await click('roamToggle')
  await page.evaluate(()=>qa.handle('KeyM'))
  await shot('CoastAtlas')
  await page.evaluate(()=>qa.handle('KeyM'))
  for(const i of [3,6,1,2,5,7,4,0]){
    await go('camp',i);await act(2)
    if(i===1||i===6){
      await go('trial',i);await act(0)
      assert.ok(!((await read()).coast.keys&1<<i))
      await go('trial',i);await act(i===1?3:1)
    }else if(i===2||i===5){
      await go('trial',i);await act(0)
    }else{
      console.log('Hunt',i,await page.evaluate(i=>qa.encounter(i,'hunt',true),i))
      await shot('CoastHunt'+i)
      await page.evaluate(i=>qa.defeat(i,'hunt'),i)
    }
    assert.ok((await read()).coast.keys&1<<i)
    await go('spire',i);await act(0)
    assert.ok((await read()).coast.lit&1<<i)
    await step()
  }
  assert.equal((await read()).coast.lit,255)
  console.log('Crab',await page.evaluate(()=>qa.encounter(2,undefined,true)))
  await shot('CoastCrab')
  console.log('Guardian',await page.evaluate(()=>qa.encounter(0,'guardian',true)))
  await shot('CoastGuardian')
  for(const phase of [2,3]){
    assert.equal(await page.evaluate(phase=>{
      const e=qa.enemies.find(e=>e.rank==='guardian')
      e.hp=e.max*(phase===2?.6:.26)
      qa.step(.96,true)
      return e.phase
    },phase),phase)
  }
  await page.evaluate(()=>qa.defeat(0,'guardian'))
  await go('guide');await act(process.env.FULL?1:0)
  assert.equal((await read()).coast.ending,process.env.FULL?'veil':'open')
  await step(8)
  await click('questJournal');await act('q9');await act('sail2')
  assert.ok(await page.evaluate(()=>qa.p.x>451))
  await click('questJournal');await act('beasts')
  const select=async name=>page.evaluate(name=>{
    const b=[...document.querySelectorAll('.roadIndex button')].find(x=>x.textContent.startsWith(name))
    if(!b)throw Error('Missing journal entry '+name)
    b.click()
  },name)
  await select('Sun stag')
  await page.$eval('.roadText img',img=>img.decode())
  await shot('CoastBestiary')
  await act('follow')
  await step()
  assert.equal((await read()).chronicle.focus,'hunt:Sun stag')
  await click('questJournal');await act('races');await select('The eight shores');await act('follow')
  for(let i=0;i<8;i++){
    await page.evaluate(i=>{qa.encounter(i);qa.defeat(i)},i)
  }
  assert.ok(Object.values((await read()).chronicle.times).length)
  await click('questJournal');await act('letters')
  assert.match(await page.$eval('.roadText',e=>e.textContent),/The Unwritten Coast/)
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})
