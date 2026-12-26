// Uses a temporary Chromium profile. No existing slot is read or written.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'

test('A working estate from a legacy save',{timeout:280000,skip:!!process.env.NODE_TEST_CONTEXT},async()=>{
 const {default:puppeteer}=await import(process.env.PUPPETEER_CORE||'puppeteer-core')
 const browser=await puppeteer.launch({headless:true,executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--enable-unsafe-swiftshader','--no-first-run']})
 try{
  const page=await browser.newPage(),errors=[]
  page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
  page.on('console',m=>{if(m.type()==='error'){console.error(m.text());errors.push(m.text())}})
  const dev=await page.createCDPSession()
  await dev.send('Runtime.enable')
  dev.on('Runtime.exceptionThrown',({exceptionDetails:e})=>console.log('Error at',e.url,e.lineNumber,e.columnNumber))
  const base='http://127.0.0.1:'+(process.env.PORT||4173)+'/'
  const main=(await readFile(new URL('../main.js',import.meta.url),'utf8')).replace('frame(0);',`
    window.qa={save,keys,keep,p,life,estate,sites,action,persist,handle,designer,findSite,
      warp(x,z){teleport(x,z);yaw=Math.PI;this.step(8)},
      step(n){for(let i=0;i<n;i++)advance(.04)},
      measure(){
       const prev=renderer.info.autoReset;renderer.info.autoReset=false
       try{
        draw(t,p);renderer.info.reset()
        const start=performance.now();draw(t,p)
        return [renderer.info.render.calls,renderer.info.render.triangles,performance.now()-start]
       }finally{renderer.info.autoReset=prev}
      }}
    frame(0);`)
  await page.setRequestInterception(true)
  page.on('request',r=>r.url()===base+'main.js'?r.respond({contentType:'text/javascript',body:main}):r.continue())
  const click=sel=>page.click(sel)
  const tab=k=>click('[data-townpage="'+k+'"]')
  const act=async name=>page.evaluate(name=>{
   const b=[...document.querySelectorAll('.town [data-act]:enabled')].find(o=>o.textContent.startsWith(name))
   if(!b)throw Error('Cannot '+name+' · '+document.querySelector('#system').innerText)
   b.click()
  },name)
  const shot=async name=>{
    if(!process.env.QA_SHOTS)return
    const world=name!=='residents'
    if(world)await page.evaluate(()=>document.querySelector('#overlay').style.visibility='hidden')
    await new Promise(r=>setTimeout(r,400))
    await page.screenshot({path:join(process.env.QA_SHOTS,'settlers-'+name+'.jpg'),quality:93})
    if(world)await page.evaluate(()=>document.querySelector('#overlay').style.visibility='')
  }
  const load=async low=>{
   await page.goto(base+'?low='+low)
   await click('#play')
   await page.waitForFunction(()=>!!window.qa&&document.querySelector('#titleScreen').hidden||!document.querySelector('#retry').hidden,{timeout:90000})
   assert.ok(await page.evaluate(()=>!!window.qa),await page.evaluate(()=>document.body.innerText.slice(-400)))
   await page.evaluate(()=>qa.warp(0,31))
  }
  const key=k=>page.keyboard.press(k)
  await page.setViewport({width:1320,height:840})
  await page.goto(base)
  await page.evaluate(()=>localStorage.setItem('openape.mudtopia.1',JSON.stringify({house:3,worldTime:520,gold:260,logs:25,meals:15,herbs:24,
    homestead:{built:['Kitchen'],layout:[{key:'copyOld',type:'Chair',x:-2,z:41,y:.05,a:.36,level:0}]}})))
  await load(0)
  console.log('Baseline',await page.evaluate(()=>qa.measure()))
  const fixture=await page.evaluate(()=>{
   for(const [type,x,z,a=0,y=0] of [
    ['Croft',-10,41],['Smithhall',-11,50],['Moonspire',11,44],['Citadel',11,51],['Manor',-3,51],
    ['Allotment',9,37.9],['Rosewalk',9,39.6],['Bazaar',-10,35],['Span',-14,37],['Footing',-11,37],
    ['Wardwall',-14,31],['Eyrie',15,34],['Loom',2.7,43,1.57,.05],['Strongbox',-3,44,0,.05],
    ['Tea',-7,37.2,0,.05],['Inglenook',3,45,0,.05],['Alembic',-15,44,0,.05],
    ['Runestone',12,37,0,.05],['Sunset',-3,46.45,0,1.2],['Showcase',-1.5,46,0,.05],['Firefly',1.5,46,0,.05]
   ])qa.save.homestead.layout.push({key:'copy'+type,type,x,y,z,a,level:0})
   qa.estate.refresh();qa.step(8)
   return [qa.keep.layout.filter(o=>o.stored).map(o=>o.type),qa.keep.facilities,qa.keep.roosts,qa.measure()]
  })
  console.log('Built',fixture)
  assert.deepEqual(fixture[0],[])
  assert.equal(fixture[2].length,1)
  await page.evaluate(()=>qa.designer.open())
  await click('#decorator [data-op=build]')
  await click('[data-kind=Footing]')
  await click('#decorator [data-op=quarter]')
  await click('#decorator [data-op=save]')
  await key('Home');await click('[data-town]')
  await act('Welcome');await page.select('[data-worker="0"]','Grower')
  await tab('Farm');await act('Till soil');await act('Plant');await act('Water')
  await key('Escape');await key('Escape');await page.evaluate(()=>{qa.save.worldTime+=135;qa.warp(10.48,35.1);qa.step(80)})
  await shot('garden')
  await page.evaluate(()=>{qa.warp(0,31);qa.estate.survey();qa.step(42)})
  await shot('rise')
  await key('Home');await click('[data-town]');await shot('residents')
  await tab('Farm');await act('Harvest')
  await tab('Craft');await click('[data-profession=Cooking]');await act('Craft')
  await tab('Stores');await act('Store');await act('Take')
  await tab('Equipment');await act('Upgrade')
  await tab('Trade');await click('[data-goods="In stock"]');await page.evaluate(()=>[...document.querySelectorAll('.town .orders>div')].find(el=>el.textContent.includes('Barley loaf')).querySelector('button:last-child').click())
  await tab('Hall');await act('Host')
  await page.setViewport({width:390,height:844})
  for(const t of ['Stores','Farm','Residents','Trade','Equipment','Craft','Hall']){
   await tab(t)
   assert.ok(await page.$eval('#system',b=>b.scrollWidth<=b.clientWidth+1),t+' overflow')
  }
  await page.setViewport({width:1320,height:840})
  await key('Escape');await key('Escape')
  const crossing=await page.evaluate(()=>{
    qa.warp(-16.3,37);qa.keys.add('KeyA');qa.step(25);qa.keys.clear();qa.step(4)
    return qa.p.x
  })
  assert.ok(crossing>-12,'Walk through bridge · '+crossing)
  await page.evaluate(()=>{qa.warp(11,44)})
  for(const i of [1,2,0]){
    await key('e');await click('[data-stop="'+i+'"]')
    assert.equal(await page.evaluate(()=>{qa.step(60);return qa.keep.level}),i)
  }
  await page.evaluate(()=>{const n=qa.sites.find(o=>o.vein==='ore0');qa.warp(n.x,n.z);qa.action(n);qa.step(65)})
  assert.ok(await page.evaluate(()=>qa.save.settlement.stock.ore>0))
  await key('i')
  await click('.openMarket')
  await click('.regionalGoods')
  assert.ok(await page.$('[data-townpage="Trade"][aria-pressed=true]'))
  await key('Escape')
  await load(1)
  const result=await page.evaluate(()=>[qa.save.settlement.workers,qa.save.settlement.stock.bread,qa.save.equipment.owned.mire,qa.keep.position('copyOld').a,qa.measure()])
  console.log('Low after reload',result)
  assert.deepEqual(result.slice(0,4),[['Grower'],2,1,.36])
  // Cross a full year using the actual pause menu. Pass time grows the field
  // without exhausting rations or triggering extra wages and market restocks.
  const waitUntil=async i=>{
    await key('Escape');await click('#waitUntil');await click('[data-wait="'+i+'"]')
  }
  const economy=()=>page.evaluate(()=>{
    const a=qa.save.settlement
    return [a.treasury,a.stock.provisions,a.clock,a.shipments]
  })
  const beforeRest=await economy()
  for(const name of ['Summer','Autumn','Winter','Spring']){
    await waitUntil(3)
    await key('Home');await click('[data-town]');await tab('Farm')
    assert.match(await page.$eval('.townTop',b=>b.innerText),new RegExp(name,'i'))
    await act('Till soil');await act('Plant');await act('Water')
    await key('Escape');await key('Escape')
    await waitUntil(0)
    await key('Home');await click('[data-town]');await tab('Farm')
    await act('Harvest')
    await tab('Craft');await click('[data-profession=Cooking]');await act('Craft')
    await tab('Trade');await click('[data-goods="In stock"]')
    await page.evaluate(()=>[...document.querySelectorAll('.town .orders>div')].find(el=>el.textContent.includes('Barley loaf')).querySelector('button:last-child').click())
    console.log(name,await page.evaluate(()=>({loaves:qa.save.settlement.stock.bread,gold:qa.save.gold,clock:qa.save.settlement.clock})))
    await key('Escape');await key('Escape')
  }
  assert.deepEqual(await economy(),beforeRest)
  assert.equal(await page.evaluate(()=>qa.save.settlement.stock.bread),10)
  await load(1)
  assert.deepEqual(await economy(),beforeRest)
  assert.equal(await page.evaluate(()=>qa.save.settlement.stock.bread),10)
  // Use a second resident and a paid route. Batch 16 minutes of active time,
  // then check that the actual treasury includes the exported loaves.
  await key('Home');await click('[data-town]')
  await act('Welcome');await page.select('[data-worker="1"]','Merchant')
  await tab('Craft');await click('[data-profession=Woodworking]');await act('Craft')
  await tab('Trade');await click('[data-region="1"]');await act('Charter')
  await click('.town summary');await page.select('[data-export]','bread')
  await key('Escape');await key('Escape')
  const account=await page.evaluate(()=>{
    const s=qa.save,a=s.settlement,food=a.stock.provisions
    s.worldTime+=960;s.played+=960;qa.step(4)
    return {food,stock:a.stock.provisions,loaves:a.stock.bread,sold:a.shipments,due:a.treasury,gold:s.gold}
  })
  console.log('Merchant season',account)
  assert.equal(account.stock,account.food)
  assert.ok(account.sold>0&&account.sold<=8)
  assert.equal(account.loaves+account.sold,10)
  assert.ok(account.due>=24+4*account.sold)
  await key('Home');await click('[data-town]');await act('Collect')
  assert.equal(await page.evaluate(()=>qa.save.gold),account.gold+account.due)
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})
