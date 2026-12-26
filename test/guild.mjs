import test from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {readFile} from 'node:fs/promises'

test('River Guild, visible armor, set effects and presets',{
 timeout:150000,skip:process.env.NODE_TEST_CONTEXT?'Run with node test/guild.mjs':false
},async()=>{
 const {default:puppeteer}=await import(process.env.PUPPETEER_CORE||'puppeteer-core')
 const browser=await puppeteer.launch({headless:true,
   executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
   args:['--enable-unsafe-swiftshader','--no-first-run','--no-default-browser-check']})
 try{
  const page=await browser.newPage(),errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text())}})
  const main=await readFile(new URL('../main.js',import.meta.url),'utf8')
  const body=main.replace('frame(0);',`
    window.qa={save,hero,equipment,sites,action,fire(){
      const e=enemies.find(o=>o.name==='Fen Viper')
      e.hp=500
      damage(e,0)
      return [500-e.hp,attuned.get('pyre')>t]
    },maela(){teleport(-4.45,14.92)},home(){teleport(0,12)},measure(){
      const values=[],info=renderer.info
      const auto=info.autoReset
      info.autoReset=false
      try{
        for(const gear of [{weapon:'mire',outfit:'wanderer'},save.gear]){
          hero.equip(gear)
          hero.update(0,t,{crowned:false})
          draw(t,p)
          info.reset()
          draw(t,p)
          values.push([info.render.calls,info.render.triangles])
        }
      }finally{info.autoReset=auto;hero.equip(save.gear)}
      return values
    }}
    frame(0);`)
  await page.setRequestInterception(true)
  page.on('request',r=>r.url().endsWith('/main.js')?r.respond({contentType:'text/javascript',body}):r.continue())
  const view=(width,height)=>page.setViewport({width,height})
  const click=async s=>{await page.waitForSelector(s,{visible:true,timeout:5000});await page.click(s)}
  const press=k=>page.keyboard.press(k)
  const wait=ms=>new Promise(r=>setTimeout(r,ms))
  const shot=async name=>{
   if(!process.env.QA_SHOTS)return
   await wait(550)
   await page.screenshot({path:join(process.env.QA_SHOTS,'guild-'+name+'.jpg'),quality:95})
  }
  await view(1440,900)
  await page.goto('http://127.0.0.1:'+(process.env.PORT||4173)+'/?low='+(process.env.LOW||1),{waitUntil:'networkidle0'})
  await page.evaluate(()=>localStorage.setItem('openape.mudtopia.1',JSON.stringify({
    logs:5,herbs:3,gold:2500,skills:{magic:{xp:2050,learned:[]}},dragon:{hatched:true,bond:0,element:'fire'}
  })))
  await page.reload({waitUntil:'networkidle0'})
  await click('#play')
  await page.waitForFunction(()=>!document.querySelector('#overlay').hidden||!document.querySelector('#retry').hidden,{timeout:60000})
  assert.deepEqual(errors,[])
  await page.evaluate(()=>qa.maela())
  await page.waitForFunction(()=>document.querySelector('#prompt').textContent.includes('Maela'),{timeout:6000})
  await press('e')
  await page.waitForSelector('.exchange',{visible:true})
  await shot('travel')
  await press('Escape')
  await page.evaluate(()=>qa.home())
  await press('i');await click('.openMarket')
  await click('[data-stock="pyre-helmet"]')
  await shot('shop')
  const before=await page.evaluate(()=>qa.save.gold)
  const buy=async id=>{await click('[data-stock="'+id+'"]');await click('[data-trade]:enabled')}
  await buy('pyre-helmet')
  assert.equal(await page.evaluate(()=>qa.save.gold),before-86)
  await click('[data-mode="sell"]');await click('[data-stock="pyre-helmet"]')
  await click('[data-trade]');await click('[data-trade]')
  await click('[data-mode="recover"]');await click('[data-trade]:enabled')
  await click('[data-mode="supplies"]');await click('[data-stock="logs"]');await click('[data-trade]')
  assert.equal(await page.evaluate(()=>qa.save.logs),4)
  await click('[data-mode="buy"]')
  for(const slot of ['chest','gloves','boots','amulet','ring','weapon'])await buy('pyre-'+slot)
  await buy('rime-ring')
  await click('[data-look]')
  for(const slot of ['helmet','chest','gloves','boots','amulet','ring','weapon','ring2']){
    const id=slot==='ring2'?'rime-ring':'pyre-'+slot
    await click('[data-slot="'+slot+'"]')
    await click('[data-item="'+id+'"]')
    await click('[data-equip]:enabled')
    assert.equal(await page.evaluate(k=>qa.save.gear[k],slot),id)
  }
  await click('[data-slot="helmet"]')
  await shot('armor')
  await click('[data-view="piece"]')
  await shot('detail')
  await click('[data-view="front"]')
  await click('[data-item="rime-helmet"]')
  await shot('compare')
  await click('[data-try]')
  await shot('ice')
  assert.match(await page.$eval('.attunement',e=>e.textContent),/7 \/ 7 pieces/)
  assert(await page.$('[data-equip]:disabled'))
  for(const key of ['bloom','reed','eclipse']){
    await click('[data-item="'+key+'-helmet"]')
    await click('[data-try]')
    await shot(key)
  }
  await click('[data-item="pyre-helmet"]')
  for(const [w,h] of [[1280,720],[390,844]]){
    await view(w,h)
    await shot(w)
    assert(await page.$eval('#panel',p=>p.scrollWidth<=p.clientWidth+1))
  }
  await view(1440,900)
  await click('[data-manage]')
  await click('[data-store="0"]')
  assert.equal(await page.evaluate(()=>qa.equipment.presets[0].gloves),'pyre-gloves')
  await press('Escape')
  await shot('world')
  console.log('Same camera, starter and armored draws + triangles',await page.evaluate(()=>qa.measure()))
  assert.equal(await page.evaluate(()=>qa.hero.root.getObjectByName('pyre-helmet').parent.parent.name),'head')
  const hits=await page.evaluate(()=>[qa.fire(),qa.fire()])
  assert.equal(hits[0][0]-hits[1][0],24)
  assert.equal(hits[0][1],true)
  await shot('proc')
  await page.waitForFunction(()=>/Flare\d+s/.test(document.querySelector('#setPowers').textContent),{timeout:4000})
  await page.keyboard.down('w');await wait(580);await shot('run');await page.keyboard.up('w')
  const count=await page.evaluate(()=>{
    const stalls=qa.sites.filter(s=>s.type==='merchant')
    qa.action(stalls.find(s=>s.region===1))
    return stalls.length
  })
  assert.equal(count,5)
  await shot('local')
  assert.match(await page.$eval('[data-stock="pyre-helmet"]',el=>el.textContent),/Owned/)
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})
