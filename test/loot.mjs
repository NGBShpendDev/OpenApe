// Chrome-only fixture. Move live enemies into camera range, then use the
// game's normal damage, pickup, menu and save paths in a temporary profile.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'

test('Enemy loot, rare pickup, armory gates and combat bonuses',{
 timeout:150000,skip:process.env.NODE_TEST_CONTEXT?'Run directly with node test/loot.mjs':false
},async()=>{
 const {default:puppeteer}=await import(process.env.PUPPETEER_CORE||'puppeteer-core')
 const browser=await puppeteer.launch({headless:true,
   executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
   args:['--enable-unsafe-swiftshader','--no-first-run','--no-default-browser-check']})
 try{
  const page=await browser.newPage(),errors=[]
  await page.evaluateOnNewDocument(()=>{
    const log=console.error
    console.error=(error,...args)=>log(error?.stack||error,...args)
  })
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text())}})
  const main=await readFile(new URL('../main.js',import.meta.url),'utf8')
  const body=main.replace('frame(0);',`
    window.qa={save,skills,equipment,maxHp,
      kill(type){
        const e=enemies.find(a=>type==='mob'?a.name==='Mire Widow':type==='boss'?a.boss===1:a.seal===1)
        e.pos.set(p.x+.55,p.y,p.z-4.8)
        damage(e,0,200)
        return equipment.pending.slice()
      },
      strike(){
        const e=enemies.find(a=>a.name==='Fen Viper')
        const before=e.hp
        damage(e,0)
        return before-e.hp
      },
      clear(){drops.tick(8);drops.tick(1)}
    }
    frame(0);`)
  await page.setRequestInterception(true)
  page.on('request',r=>r.url().endsWith('/main.js')?r.respond({contentType:'text/javascript',body}):r.continue())
  await page.setViewport({width:1440,height:900})
  const click=s=>page.click(s),press=s=>page.keyboard.press(s)
  const wait=t=>new Promise(r=>setTimeout(r,t))
  const shot=async name=>{
    if(process.env.QA_SHOTS){
      await wait(400)
      await page.screenshot({path:join(process.env.QA_SHOTS,'loot-'+name+'.jpg'),quality:94})
    }
  }
  const ready=async()=>{
    await click('#play')
    await page.waitForFunction(()=>!document.querySelector('#overlay').hidden||!document.querySelector('#retry').hidden,{timeout:60000})
    assert.deepEqual(errors,[])
    await page.waitForFunction(()=>!document.querySelector('#hatching'))
  }
  await page.goto('http://127.0.0.1:'+(process.env.PORT||4173)+'/?low='+(process.env.LOW||1),{waitUntil:'networkidle0'})
  await ready()
  await press('BracketRight')
  assert.equal(await page.evaluate(()=>qa.save.gear.weapon),'mire')
  await press('u')
  await click('[data-item="ember"]')
  assert(await page.$('.atelier [data-equip]:disabled'))
  await press('Enter')
  assert.equal(await page.evaluate(()=>qa.save.gear.weapon),'mire')
  await shot('locked')
  await press('Escape')
  // A collected Legendary should still be inaccessible to a new hero.
  await page.evaluate(()=>{
    const id=qa.equipment.roll({boss:4})
    qa.equipment.collect(id)
  })
  await press('u')
  await click('[data-item="orrery"]')
  assert.match(await page.$eval('[data-equip]:disabled',el=>el.textContent),/Requires level 10/)
  await press('Enter')
  await press('Escape')
  await press('BracketRight')
  assert.equal(await page.evaluate(()=>qa.save.gear.weapon),'mire')
  assert.deepEqual(await page.evaluate(()=>qa.kill('mob')),['lotus'])
  await page.waitForFunction(()=>qa.equipment.canWear('lotus'),{timeout:45000})
  await click('#spoils')
  assert(await page.$('[data-item="lotus"][aria-pressed=true]'))
  await click('.atelier [data-equip]')
  await press('Escape')
  assert.equal(await page.evaluate(()=>qa.strike()),31)
  await page.evaluate(()=>qa.clear())
  const boss=await page.evaluate(()=>qa.kill('boss'))
  assert.equal(boss[0],'ember')
  assert.match(boss[1],/^pyre-/)
  await wait(850)
  await shot('drop')
  await page.waitForFunction(()=>!document.querySelector('#spoils').hidden&&document.querySelector('#spoils').textContent.includes('Cinderhook'),{timeout:45000})
  await shot('pickup')
  await press('u')
  assert(await page.$('[data-item="ember"][aria-pressed=true]'))
  await shot('comparison')
  assert(await page.$('.statTable .gain'))
  assert(await page.$('.statTable .loss'))
  const locked=await page.evaluate(()=>qa.equipment.level()<6)
  assert.equal(await page.$eval('.atelier [data-equip]',el=>el.disabled),locked)
  await press('Escape')
  if(locked){
    await press('BracketRight')
    assert.notEqual(await page.evaluate(()=>qa.save.gear.weapon),'ember')
    await page.evaluate(()=>qa.skills.award('fishing',700))
  }
  await press('u')
  await click('[data-item="ember"]')
  await click('.atelier [data-equip]')
  await press('Escape')
  assert.equal(await page.evaluate(()=>qa.save.gear.weapon),'ember')
  const guardian=await page.evaluate(()=>qa.kill('guardian'))
  assert.equal(guardian[0],'silk')
  assert.match(guardian[1],/^reed-/)
  await page.reload({waitUntil:'networkidle0'})
  await ready()
  await page.waitForFunction(()=>qa.equipment.canWear('silk'))
  assert(await page.evaluate(id=>Object.hasOwn(qa.equipment.owned,id),guardian[1]))
  const before=await page.evaluate(()=>qa.maxHp())
  await page.keyboard.down('Shift')
  await press('BracketRight')
  await page.keyboard.up('Shift')
  const after=await page.evaluate(()=>[qa.maxHp(),qa.save.gear,qa.equipment.stats])
  assert.equal(Math.round(after[0]-before),12)
  assert.deepEqual(after[1],{weapon:'ember',outfit:'silk'})
  assert.deepEqual(after[2],{damage:26,mana:-2,guard:5,stamina:8,health:12})
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})
