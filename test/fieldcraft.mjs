// Opt-in, disposable gameplay response. Reuse the actual renderer, E key,
// combat resolution and journal. No player controls are exposed in production.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
test('Reed runners, rescue patrols, formations, guard breaks and repeatable trials',{
 timeout:130000,skip:process.env.NODE_TEST_CONTEXT?'Run directly with node test/fieldcraft.mjs':false
},async()=>{
 const {default:puppeteer}=await import(process.env.PUPPETEER_CORE||'puppeteer-core')
 const browser=await puppeteer.launch({headless:true,executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--enable-unsafe-swiftshader']})
 try{
 const main=await readFile('main.js','utf8')
 const body=main.replace('requestAnimationFrame(frame)','').replace('frame(0);',`
   function testFrames(n=1){
    while(n-->0)advance(.04)
    draw(t,p)
   }
   const boss=enemies.find(e=>e.boss===1),imp=sites.find(s=>s.type==='runner')
   window.field={save,boss,p,testFrames,handle,
    runner(){
     teleport(imp.x,imp.z+7.5);yaw=0;zoom=4.5;pitch=.08
     testFrames(20)
     const o=scene.getObjectByName('Reed runner')
     const measure=visible=>{
      o.visible=visible
      renderer.info.autoReset=false;renderer.info.reset()
      const a=performance.now()
      draw(t,p)
      renderer.info.autoReset=true
      return [renderer.info.render.calls,Math.round(100*(performance.now()-a))/100]
     }
     if(!o.visible)throw Error('Runner missing')
     return [measure(false),measure(true),measure(false),measure(true)]
    },
    closeUp(){
     const o=scene.getObjectByName('Reed runner')
     document.getElementById('overlay').classList.add('scenic')
     camera.position.set(o.position.x+.59,o.position.y+.97,o.position.z+2.6)
     camera.lookAt(o.position.x,o.position.y+.62,o.position.z)
     draw(t,p)
    },
    catch(){
     document.getElementById('overlay').classList.remove('scenic')
     teleport(imp.x,imp.z+1.15);testFrames(1)
     const old=save.gold
     near=findSite();handle('KeyE');handle('KeyE');testFrames(1)
     return [imp.disabled,save.gold-old]
    },
    rescue(){
     const g=ecology.groups[0],a=g.members[0]
     teleport(a.pos.x,a.pos.z+9);yaw=0;iframe=20;testFrames(20)
     if(!runners.mission)throw Error('No rescue')
     const m=runners.mission
     camera.position.set(m.x+.8,floor(m.x,m.z)+2.8,m.z+6.5)
     camera.lookAt(m.x,floor(m.x,m.z)+1.2,m.z)
     draw(t,p)
     return runners.mission.members.length
    },
    fight(){
     const group=runners.mission.members
     const [a,b]=group
     b.hp=b.max*.34
     ecology.signal(b,t,p);testFrames(3)
     if(!a.rally)throw Error('No rally')
     damage(a,0,.05)
     if(a.rally)throw Error('Rally still casting')
     damage(a,0,1e4)
     testFrames(2)
     if(group.includes(a)||a.snare||!a.roam.pack.members.includes(a))throw Error('Rescue progress lost')
     a.dead=.01;testFrames(2)
     if(a.dead||group.includes(a))throw Error('Respawn reset the rescue')
     for(const e of group)damage(e,0,1e4)
     const old=save.gold
     testFrames(3)
     return [save.gold-old,!!runners.mission,save.runners.total]
    },
    inspect(){
     teleport(boss.x,boss.z+10);yaw=0;zoom=6;iframe=12
     resetEnemy(boss);boss.cd=10;lock(boss);testFrames(12)
     boss.turn=2;boss.cd=0
     testFrames(14)
     return boss.telegraph
    },
    break(){
     combat.cancel(boss)
     boss.cd=6
     for(let i=0;i<12&&!(boss.brokenUntil>t);i++){
      damage(boss,i%2,.02);testFrames(7)
     }
     return boss.brokenUntil>t
    },
    kill(){
     damage(boss,0,1e4);teleport(0,12);quiet=0;testFrames(4)
     return [save.kills,save.bosses,save.gold]
    },
    duel(){
     if(!duels.active)throw Error('Trial not active')
     testFrames(20);damage(boss,1,1e4);testFrames(38)
     return [save.kills,save.bosses,save.gold,save.trials.pyreking[0].wins,duels.active,boss.o.visible,boss.max]
    },
    records(){return JSON.parse(localStorage.getItem(key)).trials.pyreking.map(r=>r.wins)},
    retreat(){teleport(0,12);return [duels.active,boss.o.visible,boss.max]},
    get trial(){return boss.trial?.name},
    get haven(){return scene.userData.haven},
    guard(){
     const s=sites.find(s=>s.kind==='villager'&&s.actor.job==='watch'&&s.actor.region===0)
     teleport(s.x,s.z+2);yaw=0;testFrames(10)
     return [scene.userData.haven,s.actor.lines.at(-1)]
    }
   }
   frame(0);`)
 for(const low of [1,0]){
  const context=await browser.createBrowserContext()
  const page=await context.newPage(),errors=[]
  page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  await page.setViewport({width:1440,height:900})
  await page.setRequestInterception(true)
  page.on('request',r=>r.url().endsWith('/main.js')?r.respond({contentType:'text/javascript',body}):r.continue())
  await page.goto('http://127.0.0.1:'+(process.env.PORT||4173)+'/?low='+low,{waitUntil:'networkidle0'})
  await page.click('#play')
  await page.waitForFunction(()=>window.field&&document.querySelector('#titleScreen').hidden,{timeout:40000})
  const shot=async n=>{if(process.env.QA_SHOTS)await page.screenshot({path:join(process.env.QA_SHOTS,'field-'+low+'-'+n+'.jpg'),quality:94})}
  const run=k=>page.evaluate(k=>field[k](),k)
  const act=k=>page.evaluate(k=>{
   const btn=document.querySelector('#saga[open] [data-act="'+k+'"]:enabled')
   if(!btn)throw Error('No '+k+' · '+document.querySelector('#saga').innerText)
   btn.click()
  },k)
  console.log('Runner hidden/visible · calls, CPU ms',low,await run('runner'))
  await shot('runner');await run('closeUp');await shot('close')
  assert.deepEqual(await run('catch'),[true,12])
  assert.ok(await run('rescue')>=2);await shot('rescue')
  assert.deepEqual(await run('fight'),[35,false,2])
  assert.equal(await run('inspect'),'Forge rails')
  await shot('forge')
  assert.ok(await run('break'));await shot('break')
  const [kills,bits,gold]=await run('kill')
  async function challenge(rank,pageName='beasts'){
   await page.keyboard.press('j');await act(pageName)
   const id=await page.evaluate(()=>[...document.querySelectorAll('.roadIndex button')].find(b=>b.innerText.includes('Vulkran')).dataset.act)
   await act(id);await page.waitForFunction(()=>document.querySelector('.roadText img')?.complete);await shot(pageName);await act('follow');await shot('trial');await act(rank)
  }
  await challenge(0)
  assert.deepEqual(await run('duel'),[kills,bits,gold+30,1,false,false,1320])
  await challenge(0)
  assert.deepEqual(await run('duel'),[kills,bits,gold+30,2,false,false,1320])
  await page.setViewport({width:390,height:844})
  await page.keyboard.press('j');await act('trials')
  for(let n=0;n<7;n++){
    await act('item'+n)
    assert.ok(await page.$eval('#saga',b=>b.scrollWidth-b.clientWidth<=1))
  }
  await page.keyboard.press('Escape')
  await page.setViewport({width:1440,height:900})
  await challenge(1,'trials')
  assert.equal(await page.evaluate(()=>field.trial),'Silver')
  assert.deepEqual(await run('duel'),[kills,bits,gold+95,2,false,false,1320])
  await challenge(2,'trials')
  assert.equal(await page.evaluate(()=>field.trial),'Gold')
  assert.deepEqual(await run('duel'),[kills,bits,gold+205,2,false,false,1320])
  assert.deepEqual(await run('records'),[2,1,1])
  await challenge(2,'trials')
  assert.deepEqual(await run('retreat'),[false,false,1320])
  assert.ok((await run('guard'))[0]);await shot('haven')
  assert.deepEqual(errors,[])
  await context.close()
 }
 }catch(e){console.error(e);throw e}finally{await browser.close()}
})
