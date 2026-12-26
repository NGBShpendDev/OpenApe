// Test the public title → game → title flow in a disposable Chrome profile.
import test from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'

test('Title, save isolation, menu navigation and settings', {
  timeout:120000,
  skip:process.env.NODE_TEST_CONTEXT?'Run directly with node test/menus.mjs':false
},async()=>{
  const {default:puppeteer}=await import(process.env.PUPPETEER_CORE||'puppeteer-core')
  const browser=await puppeteer.launch({
    executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless:true,args:['--enable-unsafe-swiftshader','--no-first-run','--no-default-browser-check']
  })
  try{
    const page=await browser.newPage(),errors=[]
    const click=selector=>page.click(selector),press=key=>page.keyboard.press(key)
    const shot=async name=>{
      if(process.env.QA_SHOTS)await page.screenshot({path:join(process.env.QA_SHOTS,'ui-'+name+'.jpg'),quality:94})
    }
    const visible=selector=>page.waitForSelector(selector,{visible:true,timeout:8000})
    const text=selector=>page.$eval(selector,el=>el.textContent)
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    await page.setViewport({width:1440,height:900})
    await page.goto('http://127.0.0.1:'+(process.env.PORT||4173)+'/?low=1',{waitUntil:'networkidle0'})
    await page.evaluate(()=>document.fonts.ready)
    assert.match(await text('#play'),/Begin Journey/)
    assert.equal(await page.evaluate(()=>performance.getEntriesByType('resource').some(e=>e.name.endsWith('.glb'))),false)
    await shot('title')
    await press('ArrowDown');await press('ArrowDown');await press('Enter')
    await visible('[data-slot="1"]')
    await press('Escape')
    await click('#guide');
    // Tabs differ between devices, so find Combat by name.
    await click(await page.evaluate(()=>'[data-topic="'+[...document.querySelectorAll('[data-topic]')].find(b=>b.textContent==='Combat').dataset.topic+'"]'))
    assert.match(await text('.guidePage'),/Fireburst/)
    await press('Escape')
    await click('#settings')
    for(const name of ['motion','compact','sound'])await click('[name="'+name+'"]')
    await press('Escape')
    const legacy=JSON.stringify({house:3,kills:27,spawn:[176,0]})
    await page.evaluate(data=>localStorage.setItem('openape.mudtopia.1',data),legacy)
    await page.reload({waitUntil:'networkidle0'})
    assert.match(await text('#play'),/Continue.*Frostveil/)
    assert(await page.evaluate(()=>document.body.matches('.compact.reduced')&&localStorage.getItem('openape.sound')==='off'))
    await click('#slots');await click('[data-slot="2"]')
    assert.match(await text('#play'),/Begin Journey.*02/)
    await click('#play');await visible('#loading')
    await shot('loading')
    await page.waitForFunction(()=>document.querySelector('#titleScreen').hidden||!document.querySelector('#retry').hidden,{timeout:60000})
    assert.deepEqual(errors,[])
    await visible('#overlay')
    await click('#actions [data-key="Pause"]')
    await shot('pause-intro')
    await click('#optionsButton');await click('[name="compact"]')
    await press('Escape');await click('#resume')
    await page.waitForFunction(()=>document.querySelector('#health + output').textContent==='100')
    assert(await page.evaluate(()=>{
      const bounds=id=>document.getElementById(id).getBoundingClientRect()
      const left=bounds('vitals'),right=bounds('abilities')
      return left.width>0 && left.right<innerWidth*.35 && right.width>0 && right.left>innerWidth*.65 &&
        left.top>innerHeight*.75 && right.top>innerHeight*.75
    }),'Health and abilities leave the center clear')
    await click('#radar')
    await visible('#panel[open] canvas')
    await click('#panel canvas')
    await press('Escape')
    await page.waitForFunction(()=>document.querySelector('#distance').textContent.includes('Waypoint'))
    await click('#provisions')
    await visible('#panel[open] .supplies')
    await page.waitForFunction(()=>[...document.querySelectorAll('.supplies img')].every(el=>el.naturalWidth))
    assert.deepEqual(await page.evaluate(()=>[...document.querySelectorAll('#provisions > span:not(#hudMint) b')].map(el=>el.textContent)),
      await page.evaluate(()=>[0,1,2,4].map(i=>document.querySelectorAll('.supplies b')[i].textContent)))
    await press('Escape')
    await page.hover('#bar button')
    await visible('#spellTip')
    assert.match(await text('#spellTip'),/Arc Bolt.*mana/)
    await shot('hud')
    await click('#actions [data-key="Pause"]')
    await visible('.pauseHero canvas')
    await shot('pause')
    for(const [width,height] of [[390,844],[844,390]]){
      await page.setViewport({width,height})
      assert(await page.$eval('#resume',button=>{
        const r=button.getBoundingClientRect()
        return r.top>=0 && r.bottom<=innerHeight && r.width>0
      }),'Resume stays reachable on compact screens')
      await shot('pause-'+width)
    }
    await page.setViewport({width:1440,height:900})
    await click('.pauseParty [data-route="KeyK"]')
    await visible('[data-school=magic][aria-pressed=true]')
    await click('[data-knot="0"]')
    await press('ArrowLeft')
    assert.equal(await page.$eval('[data-knot][aria-pressed=true]',b=>b.dataset.knot),'1')
    await click('[data-styles]')
    await press('Escape')
    await click('#quest')
    await visible('#saga[open]')
    for(const [key,panel] of [['KeyI','#panel'],['KeyK','#artBook'],['KeyH','#panel'],['KeyM','#panel'],['KeyJ','#saga']]){
      await click('dialog[open] .bookNav [data-key="'+key+'"]')
      await visible(panel+'[open] [aria-current][data-key="'+key+'"]')
      await shot(key)
      const overflow=await page.$eval(panel,el=>el.scrollWidth-el.clientWidth)
      assert(overflow<=1,'Horizontal overflow in '+panel)
    }
    await press('Escape');await press('Escape')
    await click('#leave');await click('#stay')
    await click('#leave')
    await Promise.all([page.waitForNavigation({waitUntil:'networkidle0'}),click('#confirmLeave')])
    assert.match(await text('#play'),/Continue.*Lantern Mire.*02/)
    assert.equal(await page.evaluate(()=>localStorage.getItem('openape.mudtopia.1')),legacy)
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('openape.mudtopia.slot.2')).kills),0)
    for(const [width,height] of [[1280,720],[1024,768],[844,390],[390,844],[2560,1080]]){
      await page.setViewport({width,height})
      await shot(width)
      assert(await page.evaluate(()=>[...document.querySelectorAll('#homeMenu button,.titleContent h1')].every(el=>{
        const r=el.getBoundingClientRect()
        return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight
      })),'Title outside viewport at '+width)
    }
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
})
