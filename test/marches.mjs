// Optional isolated story test. Travel between sites and end encounters quickly
// via a response override, keeping the actual E interaction, dialogue and save code.
import {districts} from '../marches.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'

test('High road settlements, errands, inscriptions, charms and persistence',{
 skip:process.env.NODE_TEST_CONTEXT?'Run directly with node test/marches.mjs':false,
 timeout:210000
},async()=>{
 const {default:puppeteer}=await import(process.env.PUPPETEER_CORE||'puppeteer-core')
 const browser=await puppeteer.launch({headless:true,executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--no-first-run','--no-default-browser-check','--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage(),errors=[]
  await page.setViewport({width:1280,height:800})
  page.on('response',r=>{if(r.status()>=400)console.error(r.status(),r.url())})
  page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
  page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());for(const arg of m.args())arg.evaluate(e=>e?.stack).then(console.log).catch(()=>{})}})
  const shot=async name=>{
   if(!process.env.QA_SHOTS)return
   const clean=process.env.CLEAN_SHOTS&&/^(Village|Shipyard|GuildGate|HallEntry|HallIdol|Resident|Warden|Close|Wild)/.test(name)
   const style=clean&&await page.addStyleTag({content:'body > :not(#view){visibility:hidden!important}'})
   await page.screenshot({path:join(process.env.QA_SHOTS,'open'+name+'.jpg'),quality:94})
   if(style)await style.evaluate(s=>s.remove())
  }
  const main=await readFile('main.js','utf8')
  const body=main.replace('requestAnimationFrame(frame)','').replace('frame(0);',`
    window.qa={save,sites,enemies,handle,p,world,teleport,skills,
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
      exercise(i){
        const e=enemies.find(o=>o.district===i&&o.guard===2)
        combat.cancel(e)
        const previous=[mana,stamina,iframe]
        mana=stamina=10;iframe=1
        e.phase=3;e.turn=2;e.beat=0
        const wing=e.o.getObjectByName('ArmL')
        const initial=wing.quaternion.clone()
        const beats=[]
        for(let n=0;n<3;n++){
          const a=combat.plan(e,p)
          combat.begin(e,p,a)
          if(!a.zones.length)throw Error('Missing warning')
          let moved=false
          for(let j=0;j<64;j++){
            const release=combat.advance(e,1/30)
            e.o.animate('special',1/30)
            moved ||= initial.angleTo(wing.quaternion)>.05
            if(release){resolveStrike(e);break}
          }
          if(!moved||e.attack)throw Error('Incomplete animation '+a.name)
          beats.push(a.beat)
        }
        if(Math.abs(e.openUntil-t-(i===7?2.6:1.6))>.001)throw Error('Incorrect recovery')
        if(i===2||i===6){
          // Resolve a deliberately missed cast at close range in this isolated slot.
          e.pos.copy(p);e.pos.z-=5
          combat.begin(e,p,combat.plan(e,p))
          e.attack.zones=[]
          mana=stamina=10;resolveStrike(e)
          if(i===2?mana!==22:stamina!==28)throw Error('Missing lesson benefit')
        }
        ;[mana,stamina,iframe]=previous
        return beats
      },
      portrait(obj,reach,y,angle){
        const x=obj.x,z=obj.z,bottom=obj.y??floor(x,z)
        const saved=camera.clone(),vis=[hero.root.visible,dragon.root.visible]
        hero.root.visible=dragon.root.visible=false
        camera.position.set(x-reach*Math.sin(angle),bottom+y+.13,z+reach*Math.cos(angle))
        camera.lookAt(x,bottom+y,z)
        draw(t,p)
        camera.copy(saved)
        ;[hero.root.visible,dragon.root.visible]=vis
      },
      stone(i,j){
        const a=sites.find(s=>s.kind==='waystone'&&s.i===i&&s.j===j)
        teleport(a.x-3*Math.sin(i*Math.PI/4),a.z+3*Math.cos(i*Math.PI/4))
        this.step(.1);near=findSite()
        if(near!==a)throw Error('Expected waystone got '+near?.label)
        handle('KeyE')
      },
      crossGate(cx){
        teleport(cx,-40);yaw=0
        keys.add('KeyW');this.step(1.12);keys.clear()
        return p.z
      },
      go(i,part,j){
        const s=sites.find(s=>s.kind==='march'&&s.district===i&&s.part===part&&s.j===j&&!s.disabled)
        if(!s)throw Error('Missing '+part+' '+i)
        teleport(s.x,s.z+.95);near=findSite()
        if(near!==s)throw Error('Expected '+part+' got '+near?.label)
        handle('KeyE')
      },
      defeat(i,j){
        const e=enemies.find(e=>e.district===i&&!e.dead&&(j==null?e.hall==null&&Math.hypot(e.x-p.x,e.z-p.z)<25:e.hall===i&&e.guard===j))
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
  assert.equal(await page.evaluate(()=>performance.getEntriesByType('resource').some(r=>r.name.includes('/art/highborn/')||r.name.includes('/art/marches/'))),false)
  const visit=async pos=>page.evaluate(([x,z])=>{qa.teleport(x,z);qa.step(.25)},pos)
  const waitTown=async d=>{
    await visit(d.home)
    await page.waitForFunction(i=>{qa.step(.05);return qa.sites.some(a=>a.kind==='march'&&a.district===i&&a.part==='chief')},{timeout:15000},d.i)
  }
  const stone=async(d,j)=>{
    await visit(j===1?d.gate:d.light)
    await page.evaluate((i,j)=>qa.stone(i,j),d.i,j)
  }
  await key('KeyJ');await act('q11');await shot('Journal');await act('march0');await act(0)
  for(const d of districts){
    const {i,cx}=d
    await waitTown(d)
    const draw=await page.evaluate(({home:[x,z],i})=>{
      const a=i*Math.PI/4
      return qa.look(x-13*Math.sin(a),z+13*Math.cos(a),a,-.067)
    },d)
    await step(.42,true)
    console.log(d.village,draw)
    await shot('Village'+i)
    if([0,2,4,5].includes(i)){
      await page.evaluate(({home:[x,z],i})=>{
        const a=i*Math.PI/4,side=i%2?1:-1
        qa.look(x+side*3*Math.cos(a)-5*Math.sin(a),z+side*3*Math.sin(a)+5*Math.cos(a),a+side*.76,-.04)
      },d)
      await shot('VillageWorkshop'+i)
    }
    if(!i){
      await sample('Village')
      const activity=await page.evaluate(()=>{
        const start=qa.save.worldTime,site=qa.sites.find(a=>a.kind==='march'&&a.part==='chief')
        const places=new Set()
        for(const hour of [7,13,19,23]){
          qa.save.worldTime=hour*40;qa.step(6)
          places.add(site.activity+Math.round(site.z))
        }
        qa.save.worldTime=start;qa.step(6)
        return places.size
      })
      assert.equal(activity,4)
    }
    if(i===0||i===4||process.env.QA_CAST){
      await page.evaluate(i=>{
        const s=qa.sites.find(s=>s.kind==='march'&&s.part==='chief')
        const a=i*Math.PI/4
        qa.look(s.x-2.7*Math.sin(a),s.z+2.7*Math.cos(a),a-.3,.06)
      },i)
      await shot('Resident'+i)
      if(process.env.QA_CAST){
        await page.evaluate(i=>{
          const s=qa.sites.find(s=>s.kind==='march'&&s.part==='scout'),a=i*Math.PI/4
          qa.look(s.x-2.7*Math.sin(a),s.z+2.7*Math.cos(a),a-.3,.06)
        },i)
        await shot('ResidentScout'+i)
      }
    }
    if(process.env.QA_DETAIL){
      for(const part of ['chief','scout']){
        await page.evaluate(({i,part})=>{
          const site=qa.sites.find(a=>a.kind==='march'&&a.part===part)
          const a=i*Math.PI/4
          qa.look(site.x-2.4*Math.sin(a),site.z+2.4*Math.cos(a),a)
          qa.step(.93)
          qa.portrait(site,2.26,1.22,a-.31)
        },{i,part})
        await shot('Close'+part+i)
      }
      await visit(d.nests[0])
      await page.waitForFunction(i=>qa.enemies.some(e=>e.district===i&&!e.dungeon&&e.o.getObjectByProperty('isSkinnedMesh',true)),{},i)
      await page.evaluate(i=>{
        const e=qa.enemies.find(o=>o.district===i&&!o.dungeon&&o.pos.distanceTo(qa.p)<20)
        qa.look(e.x,e.z+6)
        qa.portrait(e.pos,3.56,1.55,-.26)
      },i)
      await shot('Wild'+i)
      await waitTown(d)
    }
    await go(i,'chief');await act(0)
    const base=await page.evaluate(k=>qa.skills.power(k),d.skill)
    for(const [n,what] of d.steps.entries()){
      if(what==='scout'){
        await waitTown(d);await go(i,'scout');await act(0)
      }else if(what==='hunt'){
        await visit(d.nests[n?1:0]);await defeat(i)
      }else{
        await stone(d,what==='pass'?1:2);await act(0)
        if(n===d.quiz){
          if(!i&&n===1){
            await act(1)
            assert.equal((await read()).marches[i].step,n)
            await stone(d,2);await act(0)
          }
          await act(d.answer)
        }
      }
      assert.equal((await read()).marches[i].step,n+1)
    }
    await waitTown(d);await go(i,'chief');await act(0)
    const reward=await read()
    assert.equal(reward.marches[i].helped,true)
    await go(i,'scout');await act(0)
    assert.ok((await read()).gold<reward.gold)
    const enter=async()=>{
      await stone(d,1);await act(0);await act(0)
      await page.waitForFunction(cx=>qa.p.x===cx,{timeout:9000},cx)
      await step(.4)
      if(!i)console.log('Entry',await step(.05,true))
    }
    await enter()
    if(!i){
      await key('KeyM');await shot('DungeonMap');await page.keyboard.press('Escape')
      assert.ok(await page.evaluate(cx=>qa.crossGate(cx),cx)>-42)
      await defeat(i,0);await go(i,'seal',0);await act(1-d.keys[0])
      assert.ok(!(await read()).marches[i].lit)
      await go(i,'exit');await step();await enter()
      assert.equal(await page.evaluate(()=>qa.enemies.filter(e=>e.dungeon&&e.district===0).length),2)
    }
    for(const j of [0,1]){
      if(i||j)await defeat(i,j)
      await go(i,'seal',j);await act(d.keys[j])
    }
    await step(.9)
    assert.equal((await read()).marches[i].lit,3)
    assert.ok(await page.evaluate(cx=>qa.crossGate(cx),cx)<-42)
    const boss=await page.evaluate(cx=>qa.look(cx,-51,0,-.035),cx)
    await step(.27,true)
    console.log(d.warden,boss)
    if(!i)await sample('Dungeon')
    await shot('Warden'+i)
    if(process.env.QA_DETAIL){
      await page.evaluate(i=>{
        const e=qa.enemies.find(o=>o.district===i&&o.guard===2)
        qa.portrait(e.pos,i===7?9:7.28,i===7?3.56:2.78,-.19)
      },i)
      await shot('CloseBoss'+i)
    }
    const cast=await page.evaluate(i=>{
      const boss=qa.enemies.find(e=>e.district===i&&e.guard===2)
      const rig=boss.o.getObjectByProperty('isSkinnedMesh',true)
      const pattern=qa.combat.plan({...boss,phase:3,beat:3},qa.p)
      return [!!rig,boss.trained,pattern.beat,pattern.total,pattern.zones.length>0]
    },i)
    assert.deepEqual(cast,[true,true,3,3,true])
    assert.deepEqual(await page.evaluate(i=>qa.exercise(i),i),[1,2,3])
    await defeat(i,2);await go(i,'loot');await act(0);await step()
    assert.ok(await page.evaluate(k=>qa.skills.power(k),d.skill)>base)
    await go(i,'exit');await step()
    assert.equal(await page.evaluate(()=>qa.sites.filter(a=>a.kind==='march'&&a.part==='seal').length),0)
    assert.deepEqual(errors,[])
  }
  await key('KeyI')
  assert.equal(await page.$$eval('.charmCollection img',els=>els.length),8)
  await page.$eval('.charmCollection',a=>a.scrollIntoView({block:'center'}))
  await shot('Pack')
  await page.reload();await ready()
  const save=await read()
  for(const {i} of districts){
    assert.ok(save.marches[i].helped&&save.marches[i].taken)
    assert.equal(save.marches[i].fallen,7)
    assert.ok(!save.ports[i]?.taken)
  }
  assert.deepEqual(errors,[])
 }catch(e){console.error(e.stack);throw e}finally{await browser.close()}
})
