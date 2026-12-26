// Optional isolated story test. Travel between sites and end encounters quickly
// via a response override, keeping the actual E interaction, dialogue and save code.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'

test('The Fifth Ferry · trades, signals, crew, captains and Tidecall',{
 skip:process.env.NODE_TEST_CONTEXT?'Run directly with node test/crossing.mjs':false,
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
        return {calls:renderer.info.render.calls,submitMs:Math.round(performance.now()-start)}
      },
      go(kind,slot){
        const s=sites.find(s=>s.kind===kind&&(slot==null||s.slot===slot))
        teleport(s.x,s.z)
        near=findSite()
        if(near!==s)throw Error('Cannot reach '+s.label+' at '+s.x+','+s.z+'; found '+near?.label)
        handle('KeyE')
      },
      view(){
        const s=sites.find(s=>s.kind==='ferry'&&s.slot<0)
        teleport(s.x-2,s.z+6)
        yaw=.32;pitch=.16
        return this.step(1,true)
      },
      trade(type,mode){
        const s=sites.find(s=>s.type===type&&s.ready<=t)
        teleport(s.x,s.z+1.85);yaw=0;pitch=.23
        this.step(.45)
        action(s)
        if(!work)throw Error('No action '+type)
        const duration=work.duration
        if(mode==='early')handle('KeyE')
        // Building uses three separate hammer beats instead of the trade band.
        this.step(duration*(type==='construction'?.54:.67))
        handle('KeyE')
        if(mode==='cancel')handle('Escape')
        return this.step(duration*.13,true)
      },
      slayOne(){
        damage(enemies.find(e=>e.ferry&&!e.dead),0,1000)
      },
      slay(){
        const targets=enemies.filter(e=>e.ferry&&!e.dead)
        for(const e of targets)damage(e,0,1000)
        this.step(1.67)
        return targets.length
      },
      phase(){
        const e=enemies.find(e=>e.captain&&!e.dead)
        e.hp=e.max*.3
        this.step(.83)
        return [e.phase,e.attack?.beat]
      },
      charge(){
        fighting.reset();hp=35
        for(let i=0;i<3;i++)fighting.credit(save.style,true)
        this.step(.15,true)
        return [hp,fighting.charge]
      }
    }
    frame(0);`)
  await page.setRequestInterception(true)
  page.on('request',r=>r.url().endsWith('/main.js')?r.respond({contentType:'text/javascript',body}):r.continue())
  const origin='http://127.0.0.1:'+(process.env.PORT||4173)
  await page.evaluateOnNewDocument(legacy=>{
   if(!localStorage.getItem('openape.mudtopia.1'))localStorage.setItem('openape.mudtopia.1',JSON.stringify(legacy))
  },{seals:7,crowned:true,hunt:2,house:3,logs:12,herbs:10,fish:10,meals:8,tamed:[]})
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
  const jobs=['fishing','woodcutting','construction','foraging','cooking','taming','fishing','fishing']
  for(const [index,type] of jobs.entries()){
    const n=(await read()).pearls||0
    const mode=index<6?'gold':index===6?'early':'cancel'
    const calls=await page.evaluate((k,m)=>qa.trade(k,m),type,mode)
    console.log(type,mode,calls)
    if(n<6)await shot('-trade-'+type)
    await page.evaluate(()=>qa.step(1.2))
    assert.equal((await read()).pearls,mode==='gold'?n+1:n)
  }
  await go('guide');await act(1);await act(0)
  await page.evaluate(()=>qa.handle('KeyJ'));await shot('-ferry-journal')
  await page.evaluate(()=>qa.handle('KeyJ'))
  const {signal}=await import('../crossing.js')
  for(let i=0;i<4;i++){
    await go('ferry',-1);await act(i===1?1:0);await act(1)
    console.log('lamp',i,await page.evaluate(()=>qa.view()))
    await shot('-ferry-'+i)
    const code=signal((await read()).ferry)
    await go('ferry',(code[0]+1)%3)
    assert.equal((await read()).ferry.key,0)
    for(const slot of code)await go('ferry',slot)
    await page.evaluate(()=>qa.step(.1))
    if(i===2){
      await page.evaluate(()=>qa.slayOne())
      assert.ok((await read()).ferry.down)
      await page.reload({waitUntil:'domcontentloaded'});await ready()
      await page.evaluate(()=>qa.view())
    }
    assert.equal(await page.evaluate(()=>qa.slay()),i===2?1:2)
    await page.evaluate(()=>qa.step(1.45,true))
    assert.equal((await read()).ferry.stage,'captain')
    await shot('-captain-'+i)
    assert.deepEqual(await page.evaluate(()=>qa.phase()),[3,1])
    assert.equal(await page.evaluate(()=>qa.slay()),1)
    await go('ferry',-1);await act(0)
    assert.equal((await read()).ferry.leg,i+1)
    if(!i){
      await page.reload({waitUntil:'domcontentloaded'});await ready()
      await page.evaluate(()=>qa.handle('KeyJ'));await act('memories')
      assert.match(await page.$eval('#saga',box=>box.textContent),/kitchen door/)
      await act(0);await page.evaluate(()=>qa.handle('KeyJ'))
    }
  }
  assert.equal((await read()).bosses,0)
  await go('guide');await act(process.env.FULL?1:0);await act(0)
  assert.equal((await read()).tide,process.env.FULL?'storm':'harbor')
  const [hp,charge]=await page.evaluate(()=>qa.charge())
  if(process.env.FULL)assert.equal(charge,100)
  else assert.ok(hp>=55)
  await go('guide');await act(1);await act(0)
  assert.equal((await read()).ferry.run,1)
  assert.deepEqual(errors,[])
 }catch(err){console.error(err);throw err}finally{await browser.close()}
})
