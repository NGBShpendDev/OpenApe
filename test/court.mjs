import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'

// Isolated browser save. Only the intercepted response has travel and fight controls.
test('The belfry · meetings, sealed gates, both bodies and Sage’s bell',{
 skip:process.env.NODE_TEST_CONTEXT?'Run with node test/court.mjs':false,timeout:180000
},async()=>{
 const {default:puppeteer}=await import(process.env.PUPPETEER_CORE||'puppeteer-core')
 const browser=await puppeteer.launch({headless:true,args:['--enable-unsafe-swiftshader','--no-first-run'],executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'})
 try{
  const main=await readFile('main.js','utf8')
  const body=main.replace('frame(0);',`
   window.qa={
    save,handle,p,court,focus:()=>scene.userData.portraitFocus,
    mouth(){
     const weights=[0,0,0]
     scene.traverseVisible(o=>{
      if(!o.isSkinnedMesh||o.morphTargetDictionary?.Jaw!==0)return
      const i=o.name.startsWith('BAYC_')||o.material.name.startsWith('BAYC_')?1:o.name.startsWith('Kawaii')?0:2
      weights[i]=Math.max(weights[i],o.morphTargetInfluences[0])
     })
     return weights
    },
    facing:()=>hero.root.rotation.toArray().slice(0,3),
    step(n){while(n-->0)advance(.04)},
    go(x,z){teleport(x,z);yaw=0;zoom=6;this.step(10);near=findSite();return near?.type},
    kill(seal){const e=enemies.find(e=>e.seal===seal);damage(e,0,1000);this.step(3);return save.seals},
    battle(final){
     const e=enemies.find(e=>final?e.boss===4:e.seal===4)
     if(final)save.bosses=7
     this.go(0,e.z+9);lock(e);this.step(8)
     hp=44;mana=2;e.hp=e.max*.44;iframe=15
     this.step(1)
     const healed=hp
     this.step(23)
     return [e.name,healed,mana,e.phase,e.telegraph]
    },
    counter(){
     const e=enemies.find(e=>e.boss===4)
     e.hp=.19*e.max
     this.step(2)
     for(let i=0;i<200&&e.attack?.beat!==3;i++)this.step(1)
     if(e.attack?.beat!==3)throw Error('Last eclipse was never cast')
     dodge=.81
     resolveStrike(e)
     return e.openUntil-t
    },
    finish(){
     const e=enemies.find(e=>e.boss===4)
     damage(e,0,1000);this.step(40)
     save.story.met=15;save.story.complete=7
     return save.bosses
    },
    stats(){
     renderer.info.autoReset=false
     const times=[]
     for(let i=0;i<7;i++){
      renderer.info.reset()
      const start=performance.now()
      draw(t,p);times.push(performance.now()-start)
     }
     const result=[renderer.info.render.calls,renderer.info.render.triangles,times.sort((a,b)=>a-b)[3]]
     renderer.info.autoReset=true
     return result
    }
   }
   frame(0);`)
  for(const low of (process.env.COURT_LOW?[+process.env.COURT_LOW]:[1,0])){
   const context=await browser.createBrowserContext()
   const page=await context.newPage(),errors=[]
   page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
   page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
   page.on('console',m=>{if(m.type()==='error'){console.error(m.text(),m.stackTrace().slice(0,8));errors.push(m.text())}})
   await page.setViewport({width:1280,height:800})
   await page.evaluateOnNewDocument(()=>{
    const start=AudioBufferSourceNode.prototype.start
    window.clips=[]
    AudioBufferSourceNode.prototype.start=function(...args){
     if(this.buffer&&!this.loop&&this.buffer.duration>1&&document.querySelector('#court[open]')){
      window.clips.push({node:this,at:args[0]??this.context.currentTime})
     }
     return start.apply(this,args)
    }
   })
   await page.setRequestInterception(true)
   page.on('request',r=>r.url().endsWith('/main.js')?r.respond({contentType:'text/javascript',body}):r.continue())
   await page.goto('http://127.0.0.1:'+(process.env.PORT||4173)+'/?low='+low)
   await page.waitForFunction(()=>typeof document.querySelector('#play')?.onclick==='function')
   await page.click('#play')
   await page.waitForFunction(()=>document.querySelector('#titleScreen').hidden||!document.querySelector('#retry').hidden,{timeout:60000})
   assert.deepEqual(errors,[])
   const shot=async label=>{
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
    if(process.env.QA_SHOTS)await page.screenshot({path:join(process.env.QA_SHOTS,'court-'+low+'-'+label+'.jpg'),quality:94})
   }
   const advance=async (label,extra=0)=>{
    await page.keyboard.press('e')
    if(extra)await page.evaluate(dt=>qa.court.draw(dt),extra)
    if(label)await shot(label)
   }
   const scene=async title=>{
    await page.waitForSelector('#court[open]',{timeout:6000})
    assert.ok((await page.$eval('#court .eyebrow',e=>e.textContent)).includes(title))
   }
   await shot('egg')
   await page.evaluate(()=>qa.step(132))
   console.log('mire',low,await page.evaluate(()=>qa.stats()))
   await shot('mire')
   const yawBefore=await page.evaluate(()=>qa.facing())
   await page.keyboard.press('e')
   await page.waitForSelector('#court[open]',{timeout:3000})
   const speaking=async (index,name,min)=>{
    await page.waitForFunction(([i,min])=>{
     const c=clips.at(-1)
     if(!c||c.node.context.currentTime-c.at<min)return false
     const w=qa.mouth()
     window.peak=Math.max(window.peak||0,w[i])
     if(w[i]<.45||w.some((v,j)=>j!==i&&v!==0))return false
     if(!window.held)window.held=c.node.context.suspend()
     return true
    },{timeout:11000},[index,min]).catch(async err=>{
     console.log('Missed voice',await page.evaluate(()=>[document.querySelector('#court p').textContent,window.peak,qa.mouth(),clips.map(c=>[c.at,c.node.buffer.duration,c.node.context.state,c.node.context.currentTime])]))
     throw err
    })
    console.log('voice',name,await page.evaluate(()=>{window.peak=0;return qa.mouth()}))
    assert.ok(await page.evaluate(()=>qa.focus()>0))
    await shot(name)
    await page.evaluate(async()=>{await window.held;window.held=null;await clips.at(-1).node.context.resume()})
   }
   await speaking(0,'sage-talking',2.35)
   await shot('sage')
   await advance('reverse',.6)
   {
    await page.keyboard.press('r')
    await speaking(1,'hero-talking',.1)
    await page.keyboard.press('v')
    assert.equal(await page.$eval('#court .mute',e=>e.textContent),'Sound off')
    await page.keyboard.press('v')
   }
   await advance()
   assert.equal(await page.$eval('#court h2',e=>e.textContent),'Razz')
   await shot('razz')
   await speaking(2,'razz-talking',1.85)
   await page.keyboard.press('Escape')
   assert.equal(await page.evaluate(()=>qa.court.active),false)
   assert.deepEqual(await page.evaluate(()=>qa.facing()),yawBefore)
   assert.deepEqual(await page.evaluate(()=>qa.mouth()),[0,0,0])
   assert.equal(await page.evaluate(()=>qa.focus()),0)
   assert.equal(await page.evaluate(()=>qa.kill(4)),0)
   assert.equal(await page.evaluate(()=>qa.kill(2)),2)
   assert.equal(await page.evaluate(()=>qa.kill(1)),3)
   const fight=async final=>{
    await page.evaluate(()=>{qa.go(0,12);qa.step(275)})
    await page.waitForFunction(()=>!document.getElementById('reveal').textContent)
    const status=await page.evaluate(f=>qa.battle(f),final)
    console.log('battle',low,status,await page.evaluate(()=>qa.stats()))
    assert.ok(status[0].startsWith('Razz')&&status[1]>50&&status[2]>=30&&status[3]===2)
    await shot(final?'eclipse':'fight')
   }
   await fight(false)
   assert.equal(await page.evaluate(()=>qa.kill(4)),7)
   await page.evaluate(()=>qa.step(40))
   await scene('The open door')
   await shot('cage')
   await advance('break',.77)
   await advance('join',1.05)
   await page.keyboard.press('ArrowLeft')
   assert.match(await page.$eval('#court p',e=>e.textContent),/Two quick taps/)
   await advance()
   await advance()
   await advance('close',.35)
   await page.keyboard.press('Escape')
   assert.equal(await page.evaluate(()=>qa.go(0,-70)),'throne')
   await page.keyboard.press('e')
   assert.equal(await page.evaluate(()=>qa.save.crowned),true)
   await shot('crown')
   assert.equal(await page.evaluate(()=>{qa.step(110);return qa.go(2,-69.5)}),'court')
   await page.keyboard.press('e')
   assert.equal(await page.$$eval('#court[open] nav button',a=>a.length),5)
   await shot('memory')
   await page.keyboard.press('Escape')
   await page.keyboard.press('j')
   await page.click('[data-act="q0"]')
   await page.click('[data-act="court"]')
   await page.click('#court nav button:first-child')
   assert.equal(await page.$eval('#court h2',e=>e.textContent),'Princess Sage')
   await page.keyboard.press('Escape')
   await page.evaluate(()=>{qa.save.bosses=7;qa.go(0,-273)})
   await scene('The last parade')
   await advance()
   await advance('confess',1.3)
   await page.keyboard.press('Escape')
   await fight(true)
   assert.ok(await page.evaluate(()=>qa.counter())>3)
   await page.evaluate(()=>qa.step(14))
   await shot('counter')
   assert.equal(await page.evaluate(()=>qa.finish()),15)
   await scene('After the music')
   await page.evaluate(()=>qa.court.draw(1.55))
   await shot('fall')
   await advance('catch',.7)
   await advance('cradle',1)
   await advance('pass',1.1)
   await page.keyboard.press('Escape')
   assert.equal(await page.evaluate(()=>qa.go(0,-220)),'story')
   await page.keyboard.press('e')
   await page.click('#saga [data-act="'+low+'"]')
   assert.equal(await page.evaluate(()=>qa.save.story.ending),low?'bind':'share')
   assert.equal(await page.evaluate(()=>qa.go(2,-69.5)),'court')
   await page.keyboard.press('e')
   await page.waitForSelector('#court[open]')
   assert.equal(await page.$$eval('#court nav button',a=>a.length),8)
   assert.match(await page.$eval('#court .eyebrow',e=>e.textContent),low?/petition/:/windows/)
   await shot('ending')
   await page.click('#court nav button:nth-child(6)')
   assert.deepEqual(await page.evaluate(()=>qa.facing()),[0,2.82,0])
   await shot('parade')
   await page.click('#court .exit')
   assert.deepEqual(errors,[])
   await context.close()
  }
 }finally{await browser.close()}
})
