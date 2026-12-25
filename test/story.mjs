// Optional isolated story test. Travel between sites and end encounters quickly
// via a response override, keeping the actual E interaction, dialogue and save code.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'

test('The borrowed sun · legacy save, village choices, two endings and travel',{
 skip:process.env.NODE_TEST_CONTEXT?'Run directly with node test/story.mjs':false,
 timeout:120000
},async()=>{
 const {default:puppeteer}=await import(process.env.PUPPETEER_CORE||'puppeteer-core')
 const browser=await puppeteer.launch({headless:true,executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--no-first-run','--no-default-browser-check','--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage(),errors=[]
  await page.setViewport({width:1280,height:800})
  page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  const shot=async name=>{
   if(process.env.QA_SHOTS)await page.screenshot({path:join(process.env.QA_SHOTS,'open'+name+'.jpg'),quality:94})
  }
  const main=await readFile('main.js','utf8')
  const body=main.replace('frame(0);',`
    window.qa={save,p,skills,scene,handle,go(kind,number){
      const site=sites.find(a=>a.kind===kind&&(number==null||a.number===number))
      teleport(site.x,site.z)
      near=findSite()
      if(near!==site)throw Error('Not accessible '+kind)
      handle('KeyE')
    },slay(id){
      const e=enemies.find(a=>a.id===id&&!a.dead)
      damage(e,0,1000)
      return e.hp
    }}
    frame(0);`)
  await page.setRequestInterception(true)
  page.on('request',r=>r.url().endsWith('/main.js')?r.respond({contentType:'text/javascript',body}):r.continue())
  const origin='http://127.0.0.1:'+(process.env.PORT||4173)
  await page.evaluateOnNewDocument(legacy=>{
   if(!localStorage.getItem('openape.mudtopia.1'))localStorage.setItem('openape.mudtopia.1',JSON.stringify(legacy))
  },{seals:7,crowned:true,hunt:2,house:3,logs:6,tamed:[0,2]})
  const ready=async()=>{
    await page.waitForFunction(()=>typeof document.querySelector('#play')?.onclick==='function')
    await page.click('#play')
    await page.waitForFunction(()=>window.qa&&document.querySelector('#titleScreen').hidden||!document.querySelector('#retry')?.hidden)
    assert.deepEqual(errors,[])
    assert.ok(await page.evaluate(()=>!!window.qa),'Game did not initialise')
  }
  await page.goto(origin+'/?low=1',{waitUntil:'domcontentloaded'});await ready()
  const go=(kind,n)=>page.evaluate((k,n)=>qa.go(k,n),kind,n)
  const read=()=>page.evaluate(()=>qa.save)
  const act=id=>page.evaluate(id=>{
    const b=document.querySelector('#saga[open] [data-act="'+id+'"]:enabled')
    if(!b)throw Error('Choice missing '+id+document.querySelector('#saga').innerText)
    b.click()
  },id)
  const slay=id=>page.evaluate(id=>qa.slay(id),id)
  const branch=async data=>{
    // Restore on navigation so a late pickup on the old page cannot overwrite the fixture.
    const restore=await page.evaluateOnNewDocument(data=>localStorage.setItem('openape.mudtopia.1',JSON.stringify(data)),data)
    await page.reload({waitUntil:'domcontentloaded'})
    await page.removeScriptToEvaluateOnNewDocument(restore.identifier)
    await ready()
  }
  await go('guide');await act(0);await act('q2');await shot('journal')
  await act('track')
  assert.equal((await read()).story.track,2)
  await page.keyboard.press('m')
  await page.waitForSelector('#panel[open] canvas')
  await shot('atlas')
  await page.click('#sheet canvas',{offset:{x:190,y:190}})
  await page.click('.cartography button')
  await shot('zoom')
  assert.equal(await page.$eval('.cartography button:last-child',b=>b.disabled),false)
  await page.keyboard.press('Escape')
  assert.ok(await slay('eclipse')>0,'Final boss shield')
  await go('keeper',0);await act(0)
  const west=await read()
  await go('kiln');await act(1)
  assert.equal((await read()).logs,3)
  await branch(west)
  await slay('ashknight');await go('kiln');await act(0)
  assert.equal((await read()).story.kiln,'iron')
  await slay('pyreking');await go('keeper',0);await act(0)
  await go('keeper',1);await act(0)
  await go('chime',2);await go('chime',1)
  assert.equal((await read()).story.chimes,0)
  for(const i of [2,0,1])await go('chime',i)
  await slay('rimewing');await go('keeper',1);await act(0)
  await go('keeper',2);await act(0)
  await slay('thorncaller')
  const south=await read()
  await go('cradle');await act(0)
  assert.equal((await read()).meals,south.meals+6)
  await branch(south)
  await go('cradle');await act(1)
  assert.equal((await read()).ward,south.ward+3)
  await slay('sporeheart');await go('keeper',2);await act(0)
  await go('keeper',3);await act(0)
  await slay('eclipse')
  const final=await read()
  assert.equal(final.story.complete,7);assert.equal(final.bosses,15)
  await go('altar');await shot('choice');await act(1)
  assert.equal((await read()).story.ending,'bind')
  await branch(final)
  await go('altar');await act(0)
  await page.reload({waitUntil:'domcontentloaded'});await ready()
  assert.equal(await page.evaluate(()=>qa.scene.userData.dawn),true)
  await page.keyboard.press('j');await act('w2')
  assert.deepEqual((await read()).spawn,[176,0])
  await page.reload({waitUntil:'domcontentloaded'});await ready()
  assert.equal(await page.evaluate(()=>Math.round(qa.p.x)),176)
  const done=await read()
  assert.equal(done.story.complete,15);assert.equal(done.story.ending,'share')
  assert.equal(done.hunt,2);assert.equal(done.house,3);assert.deepEqual(done.tamed,[0,2])
  await page.keyboard.press('j');await act('q6');await act('track')
  for(const n of [3,0,2,1]){await go('wreck',n);await act(0)}
  assert.equal((await read()).story.pages,15)
  const meals=(await read()).meals
  await go('wreck',1);await act(0)
  assert.equal((await read()).meals,meals,'A log cannot award food twice')
  await go('guide');await act(0)
  await page.reload({waitUntil:'domcontentloaded'});await ready()
  assert.equal((await read()).story.moth,true)
  await shot('moth')
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})
