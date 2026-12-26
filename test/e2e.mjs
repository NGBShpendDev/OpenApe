// Optional, isolated browser playthrough. Start OpenApe with "node serve.js".
// Run "node test/e2e.mjs" with puppeteer-core installed, or set PUPPETEER_CORE
// to the absolute path of its JS entry point. Set CHROME_PATH to a Chromium
// executable outside macOS. PORT defaults to 4173. Set QA_SHOTS to an existing
// directory to keep screenshots of the test. No changes to a real save profile.
// QA_COMBAT=1 also battles the four regional bosses after saving the crown.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'

test('Mudtopia playthrough and save reload', {
  timeout:120000,
  skip:process.env.NODE_TEST_CONTEXT ? 'Run directly with node test/e2e.mjs' : false
}, async()=>{
  const {default:puppeteer}=await import(process.env.PUPPETEER_CORE || 'puppeteer-core')
  const browser=await puppeteer.launch({
    headless:true,
    executablePath:process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    args:['--no-first-run','--no-default-browser-check','--enable-unsafe-swiftshader']
  })
  try{
    const page=await browser.newPage(),errors=[]
    page.on('pageerror',error=>errors.push(error.message))
    page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
    page.on('response',res=>{if(res.status()>=400)errors.push(res.status()+' '+res.url())})
    await page.setViewport({width:1280,height:800})
    const capture=async name=>{
      if(!process.env.QA_SHOTS)return
      if(name.startsWith('telegraph-')){
        // Let notifications from the previous simulated battle fade away.
        await page.waitForFunction(()=>!document.getElementById('toast').textContent&&!document.getElementById('reveal').textContent)
      }
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
      await page.screenshot({path:join(process.env.QA_SHOTS,'mudtopia-'+name+'.jpg'),quality:92})
    }
    // Expose controls in the intercepted response only. Fast-forward the same
    // update loop, excluding extra draws and animation callbacks. Teleport
    // between sites to keep this a smoke test of gameplay, not travel time.
    const main=await readFile(new URL('../main.js',import.meta.url),'utf8')
    const injected=main.replace('frame(0);',`
      let forced=false
      window.qa={
        p,realm,skills,spell,handle,save,keys,paused:false,
        get combo(){return combo},get lock(){return locked},
        get ride(){return ride},get hp(){return hp},
        warp(x,z,a=0){p.set(x,floor(x,z),z);yaw=a;motion(.016)},
        step(n){
          const previous=last
          forced=true
          try{for(let i=0;i<n;i++)frame(last+50)}
          finally{last=previous;forced=false}
        },
        use(x,z){this.warp(x,z);this.handle('KeyE');this.step(72)},
        fight(e){
          this.warp(0,32);this.step(120);this.handle('KeyG');this.step(12)
          this.warp(e.x,e.z+(e.seal?11:9))
          for(let i=0;i<27&&!e.dead;i++){
            if(i%8===2)spell(1)
            else if(i%13===6&&hp<80)spell(2)
            else spell(0)
            if(hp<64)handle('KeyQ')
            this.step(12)
          }
          if(!e.dead)throw Error('Failed to defeat '+e.name)
        }
      }
      frame(0);`).replace('draw(t,p)','if(!forced)draw(t,p)')
        .replace('requestAnimationFrame(frame)','if(!forced){requestAnimationFrame(frame);if(window.qa.paused){draw(t,p);return}}')
    assert(injected.includes('window.qa=')&&injected.includes('if(!forced)draw(t,p)'),'Update QA instrumentation for changed game loop')
    await page.setRequestInterception(true)
    page.on('request',req=>req.url().endsWith('/main.js')
      ? req.respond({contentType:'text/javascript',body:injected})
      : req.continue())
    const ready=async()=>{
      if(await page.$('#play'))await page.click('#play')
      await page.waitForFunction(()=>!document.querySelector('#titleScreen:not([hidden])')||document.querySelector('#retry:not([hidden])'))
      await page.waitForFunction(()=>window.qa || document.getElementById('status')?.textContent.includes('Error'))
        .catch(error=>{throw errors.length?new Error(errors.join('\n')):error})
      assert.deepEqual(errors,[])
      assert(await page.evaluate(()=>!!window.qa),'Game did not start')
    }
    await page.goto('http://127.0.0.1:'+(process.env.PORT||4173)+'/?low=1',{waitUntil:'networkidle0'})
    await ready()
    assert(await page.evaluate(()=>document.getElementById('target').hidden),'No enemy target on spawn')
    await capture('start')

    assert.equal(await page.evaluate(()=>{
      qa.use(-3,9);qa.use(-5,2)
      qa.handle('KeyR');qa.step(8)
      return qa.ride
    }),0,'Mosshorn tame and summon')
    await capture('ride')
    await page.evaluate(()=>{
      const {save,handle,step,warp,keys}=qa
      handle('KeyR')
      for(let i=0;i<3;i++)qa.use(9,7)
      qa.use(-6,10);qa.use(-7,6);qa.use(-8,14);qa.use(0,32)
      if(save.house!==1)throw Error('First build')
      for(let tier=1;tier<=4;tier++){
        for(const [x,z] of [[7,14],[-5,27],[6,26],[-6,35],[7,36]])qa.use(x,z)
        qa.use(0,32)
      }
      if(save.house!==3 || save.ward!==2 || save.skills.construction.xp<=240)throw Error('Lookout and repeatable wards')
      warp(0,32);keys.add('KeyS');step(28);keys.clear()
      if(qa.p.z>33)throw Error('Walked through lodge')
      step(20)
      warp(0,29,Math.PI);step(24)
    })
    await capture('lodge')
    await page.evaluate(()=>{
      qa.use(17,6)
      for(let i=0;i<2;i++){qa.use(9,7);qa.use(-6,10)}
      qa.use(76,55)
      qa.handle('KeyR');qa.keys.add('Space');qa.step(40);qa.keys.clear()
      if(qa.ride!==2 || qa.p.y<14 || qa.save.tamed.length!==3)throw Error('Flight or taming')
    })
    await capture('flight')
    await page.evaluate(()=>{
      const {warp,step,save,handle,keys}=qa
      keys.add('KeyW');step(180);keys.clear();step(24)
      if(save.skills.taming.xp<=225)throw Error('Missing riding XP')
      keys.add('KeyC');step(50);keys.clear();handle('KeyR')
      warp(0,-70);handle('KeyE')
      if(save.crowned)throw Error('Crowned before breaking seals')
      for(const id of [1,2,4])qa.fight(qa.realm.enemies.find(e=>e.seal===id))
      warp(0,-70);step(3);handle('KeyE');step(10)
      if(!save.crowned||save.seals!==7)throw Error('Coronation')
    })
    await capture('victory')
    await page.evaluate(()=>{
      const names=['Fellwater Hydra','Ash Matron','Tarnished Giant','Reef Lurker','Star Widow']
      const previous=qa.save.skills.fishing.xp
      names.forEach((name,i)=>{
        qa.fight(qa.realm.enemies.find(e=>e.name===name))
        if(qa.save.hunt!==i+1)throw Error('Bounty not claimed for '+name)
      })
      if(qa.save.skills.fishing.xp!==previous+100)throw Error('Missing trade XP bonus')
    })
    await page.keyboard.press('k')
    await page.click('#artBook [data-learn]')
    await capture('skills')
    await page.reload({waitUntil:'networkidle0'})
    await ready()
    const saved=await page.evaluate(()=>qa.save)
    assert.equal(saved.crowned,true)
    assert.equal(saved.hunt,5)
    assert.equal(saved.seals,7)
    assert.equal(saved.house,3)
    assert.deepEqual(saved.tamed,[0,1,2])
    assert.deepEqual(saved.skills.magic.learned,[0])
    for(const [art,state] of Object.entries(saved.skills))assert(state.xp>0,art+' XP')
    if(process.env.QA_COMBAT==='1'){
      await page.evaluate(()=>{
        qa.paused=true
        const e=qa.realm.enemies.find(e=>e.boss===4)
        qa.warp(e.x,e.z+14);qa.spell(0);qa.step(24)
        if(e.hp!==e.max||e.chasing)throw Error('Final boss should be sealed')
      })
      for(const boss of [1,2,3,4]){
        await page.evaluate(id=>{
          const e=qa.realm.enemies.find(e=>e.boss===id)
          qa.warp(0,32);qa.step(210);qa.handle('KeyG')
          qa.warp(e.x,e.z+14);qa.handle('KeyT');qa.step(12)
          if(qa.lock!==e)throw Error('Could not lock '+e.name)
          for(let i=0;i<85&&!(e.wind>0&&e.wind<.7);i++)qa.step(1)
          if(!e.telegraph||!e.attack||!e.wind)throw Error('Missing attack warning for '+e.name)
        },boss)
        await capture('telegraph-'+boss)
        await page.evaluate(id=>{
          const e=qa.lock
          for(let i=0;i<60&&e.wind>.19;i++)qa.step(1)
          qa.handle('KeyX');qa.step(10)
          if(!(e.hp<e.max))throw Error('Parry did not reflect damage against '+e.name)
          qa.spell(3);qa.step(13)
          if(!(e.frozen>0))throw Error('Glacial Lock failed')
          const previous=e.hp
          qa.spell(1);qa.step(13)
          if(e.frozen||previous-e.hp<150)throw Error('Shatter failed')
          qa.spell(0);qa.step(13)
          if(qa.combo!==3)throw Error('Missing combo charge')
          const beforeStorm=e.hp
          qa.spell(4);qa.step(12)
          if(qa.combo!==0||beforeStorm-e.hp<145)throw Error('Stormcall failed')
          for(let i=0;i<800&&!e.dead;i++){
            if(e.wind>0&&e.wind<.23)qa.handle('KeyX')
            else if(i%12===0)qa.spell(0)
            if(qa.hp<60)qa.handle('KeyQ')
            qa.step(1)
          }
          if(e.dead!==Infinity||!(qa.save.bosses&(1<<(id-1))))throw Error('Boss not defeated '+e.name)
        },boss)
      }
      await page.reload({waitUntil:'networkidle0'})
      await ready()
      assert(await page.evaluate(()=>qa.save.bosses===15&&qa.realm.enemies.filter(e=>e.boss).every(e=>e.dead===Infinity)),'Boss persistence')
    }
    // Exercise the tree separately, after the natural-play save checks.
    // Feed XP through the public skill API to avoid grinding every level.
    await page.evaluate(()=>{
      const {skills,save}=qa
      skills.toggle()
      // The atlas includes separate combat schools. Keep their existing
      // contribution while mastering the nine skills, including Construction.
      const count=()=>parseInt(document.querySelector('#artBook .treeHead span').textContent,10)
      const schools=count()-Object.values(save.skills).reduce((sum,s)=>sum+s.learned.length,0)
      for(const art of Object.keys(save.skills)){
        skills.award(art,6000)
        document.querySelector('#artBook [data-art="'+art+'"]').click()
        for(const index of [0,3,4,5,1,2,6,7,8,9,10,11,12,13,14,15,16,17,18,19]){
          if(save.skills[art].learned.includes(index))continue
          document.querySelector('#artBook [data-knot="'+index+'"]').click()
          const button=document.querySelector('#artBook [data-learn]')
          if(button.disabled)throw Error('Cannot learn '+art+' talent '+index)
          button.click()
        }
        // 6000 XP passes level 21. Account for the earned speed honours
        // and mastery ranks as well as each tree's own passive budget.
        const level=skills.level(art),honours=[25,50,75,99].filter(n=>level>=n).length
        const speed=(['magic','vitality','dragon'].includes(art)?1.5:1.65)+honours*.05
        const power=(art==='magic'?1.95:['taming','vitality'].includes(art)?2.3:2.15)+.005*(level-21)
        if(level<21||skills.points(art)!==0||!skills.has(art)||Math.abs(skills.speed(art)-speed)>1e-6||!(skills.power(art)>=power-1e-6))
          throw Error('Talent bonuses for '+art)
      }
      if(count()!==schools+180)throw Error('Talent total')
    })
    assert.deepEqual(errors,[])
  }finally{
    await browser.close()
  }
})
