// Optional isolated story test. Travel between sites and end encounters quickly
// via a response override, keeping the actual E interaction, dialogue and save code.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'

test('Island guilds · all 8 errands, halls, merchants, relics and persistence',{
 skip:process.env.NODE_TEST_CONTEXT?'Run directly with node test/ports.mjs':false,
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
   if(!process.env.QA_SHOTS)return
   const clean=process.env.CLEAN_SHOTS&&/^(Village|Shipyard|GuildGate|HallEntry|HallIdol|Resident|Warden)/.test(name)
   const style=clean&&await page.addStyleTag({content:'body > :not(#view){visibility:hidden!important}'})
   await page.screenshot({path:join(process.env.QA_SHOTS,'open'+name+'.jpg'),quality:94})
   if(style)await style.evaluate(s=>s.remove())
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

      scene,combat,
      portrait(i){
        const s=sites.find(s=>s.kind==='port'&&s.port===i&&s.part==='chief')
        const a=i*Math.PI/4+(i===5?1.05:0)
        teleport(s.x-Math.sin(a)*2.85,s.z+Math.cos(a)*2.85)
        yaw=a-.58;pitch=.068;zoom=3.1
        const r=this.step(1.61,true);zoom=5.6;return r
      },
      crossGate(cx){
        teleport(cx,-40);yaw=0
        keys.add('KeyW');this.step(1.12);keys.clear()
        return p.z
      },
      go(i,part,j){
        const s=sites.find(s=>s.kind==='port'&&s.port===i&&s.part===part&&s.j===j&&!s.disabled)
        if(!s)throw Error('Missing '+part+' '+i)
        teleport(s.x,s.z+.95);near=findSite()
        if(near!==s)throw Error('Expected '+part+' got '+near?.label)
        handle('KeyE')
      },
      defeat(i,j){
        const e=enemies.find(e=>e.coast===i&&!e.dead&&(j==null?e.hall==null:e.hall===i&&e.guard===j))
        teleport(e.x,e.z+3);damage(e,0,1000)
        if(!e.dead)throw Error('Failed to defeat '+e.name)
      },
      look(x,z,a=0,tilt=.14){teleport(x,z);yaw=a;pitch=tilt;return this.step(.85,true)}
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
  const go=(i,part,j)=>page.evaluate((...a)=>qa.go(...a),i,part,j)
  const read=()=>page.evaluate(()=>qa.save)
  const act=id=>page.evaluate(id=>{
    const b=document.querySelector('#saga[open] [data-act="'+id+'"]:enabled')
    if(!b)throw Error('Choice missing '+id+document.querySelector('#saga').innerText)
    b.click()
  },id)
  const step=(s=.3,r=false)=>page.evaluate((s,r)=>qa.step(s,r),s,r)
  // Sample actual draws under the browser's animation clock, outside screenshots.
  const sample=async label=>{
    if(!process.env.QA_FRAMES)return
    console.log(label+' frame intervals (ms)',await page.evaluate(async()=>{
      const frames=[]
      let last=await new Promise(requestAnimationFrame)
      for(let n=0;n<16;n++){
        qa.step(1/30,true)
        const now=await new Promise(requestAnimationFrame)
        if(n>2)frames.push(Math.round(now-last))
        last=now
      }
      return frames
    }))
  }
  const key=code=>page.evaluate(k=>qa.handle(k),code)
  const defeat=(i,j)=>page.evaluate((i,j)=>qa.defeat(i,j),i,j)
  console.log('Mire',await step(.6,true))
  assert.equal(await page.evaluate(()=>performance.getEntriesByType('resource').some(r=>r.name.includes('/art/ports/')||r.name.includes('/art/islanders/'))),false)
  await page.evaluate(async()=>{
    window.towns=(await import('/ports.js')).ports
    window.shores=(await import('/shoals.js')).coasts
  })
  await key('KeyJ');await act('q10');await shot('Guilds');await act('isle0');await act(0)
  for(let i=0;i<8;i++){
    const d=await page.evaluate(i=>{
      qa.teleport(...shores[i].at(448));qa.step(.3)
      return towns[i]
    },i)
    console.log(d.village)
    await page.waitForFunction(name=>!!qa.scene.getObjectByName(name),{timeout:12000},d.village)
    if(i===0||i===5){
      console.log('Village',await page.evaluate(i=>qa.look(...shores[i].at(448,2),i*Math.PI/4,.09),i))
      await shot('Village'+i)
      if(i===5){
        await step(9)
        await page.evaluate(()=>qa.look(...shores[5].at(469,-3),5*Math.PI/4-1.45,-.12))
        await shot('Shipyard')
      }
      if(!i)await sample('Village')
      if(!i)console.log('Village warm CPU submission (ms)',await page.evaluate(()=>Array.from({length:5},()=>qa.step(.035,true).submitMs)))
    }
    const people=await page.evaluate(i=>qa.sites.filter(s=>s.kind==='port'&&s.port===i&&['chief','scout','trader'].includes(s.part)).map(s=>s.activity),i)
    assert.equal(people.filter(Boolean).length,3)
    if(!i){
      const moved=await page.evaluate(async()=>{
        const {portGoal}=await import('/ports.js')
        const old=qa.save.worldTime
        const c=qa.sites.find(s=>s.kind==='port'&&s.port===0&&s.part==='chief')
        const check=h=>{
          qa.save.worldTime=h*40;qa.step(6)
          const [,x,z]=portGoal(qa.save)
          return {activity:c.activity,tracking:x===c.x&&z===c.z,x:c.x,z:c.z}
        }
        const result=[check(7),check(23)]
        qa.save.worldTime=old;qa.step(6)
        return result
      })
      assert.ok(moved.every(v=>v.tracking))
      assert.notEqual(moved[0].activity,moved[1].activity)
      assert.ok(Math.hypot(moved[0].x-moved[1].x,moved[0].z-moved[1].z)>1)
    }
    if(process.env.QA_SHOTS){
      await page.evaluate(i=>qa.portrait(i),i)
      await shot('Resident'+i)
    }
    await go(i,'scout');await act(0)
    await go(i,'chief')
    await page.waitForSelector('#saga article aside img')
    if(!i)await shot('IslandVoice')
    await act(0)
    const [type,n]=d.job
    if(type==='hunt'||type==='signal')for(let k=0;k<n;k++)await defeat(i)
    if(type!=='hunt'&&type!=='give'){
      await go(i,'survey',0)
      if(type==='align'){await act(0);await go(i,'survey',0)}
      await act(type==='align'?3:0)
      if(type==='find'){await go(i,'survey',1);await act(0)}
    }
    await go(i,'chief');await act(0);await act(0)
    assert.ok((await read()).ports[i].helped)
    await go(i,'trader');await act(0)
    await page.evaluate(i=>{qa.teleport(...towns[i].gate);qa.step(.23)},i)

    if(i===0){
      await step(7)
      console.log('Gate',await page.evaluate(()=>qa.look(...shores[0].at(619,-84),0,-.09)))
      await shot('GuildGate')
    }
    await go(i,'door')
    assert.ok((await page.$eval('#saga',o=>o.innerText)).includes(d.warden.split(',')[0]))
    await act(0)
    await page.waitForFunction(cx=>Math.abs(qa.p.x-cx)<4,{timeout:4000},d.cx)
    await step()
    if(!i){
      console.log('Entry',await step(.3,true));await shot('HallEntry')
      console.log('Repeated entry',await step(.1,true))
      await key('KeyM');await shot('HallMap');await key('Escape')
    }
    const distant=await page.evaluate(i=>{
      const e=qa.enemies.find(e=>e.hall===i&&e.guard===2)
      return e.o.getObjectByName(e.form.toLowerCase()).geometry.index.count/3
    },i)
    assert.ok(distant<10000)
    assert.ok(await page.evaluate(cx=>qa.crossGate(cx),d.cx)>-42,'Grate blocks the central aisle')
    if(!i){
      // A bad order cannot open the grate. Leaving preserves the defeat
      // and re-entering must restore the remaining two guards exactly once.
      await defeat(i,1);await go(i,'seal',1);await act(0)
      assert.ok(!(await read()).ports[i].lit)
      await go(i,'exit');await step()
      await go(i,'door');await act(0)
      await page.waitForFunction(cx=>Math.abs(qa.p.x-cx)<4,{timeout:4000},d.cx)
      await step()
      assert.equal(await page.evaluate(()=>qa.enemies.filter(e=>e.hall===0).length),2)
    }
    for(const j of [d.first,1-d.first]){
      if(i||j!==1)await defeat(i,j)
      await go(i,'seal',j);await act(0)
    }
    await step(.85)
    assert.equal((await read()).ports[i].lit,3)
    assert.ok(await page.evaluate(cx=>qa.crossGate(cx),d.cx)<-43,'Grate clears the central aisle')
    if(!i){
      console.log('Guardian',await page.evaluate(cx=>qa.look(cx,-52,0,.05),d.cx));await shot('HallFight')
    }
    const pose=await page.evaluate(i=>{
      const e=qa.enemies.find(e=>e.hall===i&&e.guard===2)
      const body=e.o.getObjectByName(e.form.toLowerCase())
      const bone=body.skeleton.bones[1],before=bone.quaternion.clone()
      const metric=qa.look(e.pos.x-1.1,e.pos.z+5.3,-.29,-.098)
      return [body.isSkinnedMesh,before.angleTo(bone.quaternion),metric,body.geometry.index.count/3]
    },i)
    assert.ok(pose[0]&&pose[1]>0,'Live warden skeleton '+d.warden)
    assert.ok(pose[3]>28000&&pose[3]<33000)
    await shot('Warden'+i)
    if(!i)await sample('Warden')
    const tell=await page.evaluate(i=>{
      const e=qa.enemies.find(e=>e.hall===i&&e.guard===2)
      const move=qa.combat.plan({...e,turn:0},{x:e.x,z:e.z+3})
      return [move.name,move.zones.length]
    },i)
    assert.ok(tell[0]&&tell[1]>1)
    await defeat(i,2)
    if(!i){
      await step(11)
      console.log('Offering',await page.evaluate(cx=>qa.look(cx-4,-63,.27,-.09),d.cx))
      await shot('HallIdol')
    }
    await go(i,'loot')
    if(!i)await shot('HallRelic')
    await act(0);await step()
    await go(i,'exit');await step()
    assert.equal(await page.evaluate(()=>qa.enemies.some(e=>e.hall!=null)),false)
    assert.ok((await read()).ports[i].taken)
    await page.evaluate(i=>{qa.teleport(...shores[i].at(448));qa.step(.45)},i)
    await page.waitForFunction(name=>!!qa.scene.getObjectByName(name),{timeout:12000},d.village)
    await go(i,'scout')
    assert.ok((await page.$eval('#saga',o=>o.innerText)).includes(d.relic))
    await act(1)
    assert.equal(await page.evaluate(i=>qa.sites.find(s=>s.port===i&&s.part==='scout').label.split(' · ').length,i),2)
  }
  assert.ok(!(await read()).coast.guardian)
  await page.reload({waitUntil:'domcontentloaded'});await ready()
  await key('KeyI')
  assert.equal(await page.$$eval('.portCollection img',imgs=>imgs.length),8)
  await page.$eval('.portCollection',o=>o.scrollIntoView())
  await shot('GuildPack')
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})
