// Run directly with a local server and PUPPETEER_CORE pointing to Puppeteer.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
test('Koda, Windstep and both Mudwater endings in a private save',{
 timeout:420000,skip:process.env.NODE_TEST_CONTEXT&&!process.env.KODA_QA?'Run directly with node test/koda.mjs':false
},async()=>{
 const {default:puppeteer}=await import(process.env.PUPPETEER_CORE||'puppeteer-core')
 const browser=await puppeteer.launch({headless:true,executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--enable-unsafe-swiftshader']})
 try{
 const body=(await readFile('main.js','utf8')).replace('requestAnimationFrame(frame)','').replace('frame(0);',`
   const go=(n=1)=>{while(n-->0)advance(.04);draw(t,p)}
   window.kqa={save,p,go,
    visit(){
      const {x,z}=company.site
      teleport(x+.46,z+1.54)
      yaw=-.22;pitch=.08;quiet=0;iframe=20;hudDue=0;go(8)
      near=findSite()
      return [near?.kind,p.x,p.y,p.z,sites.filter(s=>dist(s)<6).map(s=>[s.label,s.x,s.z])]
    },
    closeup(){
      const {x,z}=company.site,y=floor(x,z)
      camera.position.set(x+.47,y+1.13,z+1.94)
      camera.lookAt(x-.32,y+.68,z)
      hero.root.visible=false
      const stats=[]
      for(const flag of [false,true,false,true]){
        kodaActor.parent.visible=flag
        renderer.info.autoReset=false;renderer.info.reset()
        const now=performance.now();draw(t,p)
        stats.push([renderer.info.render.calls,Math.round((performance.now()-now)*10)/10])
        renderer.info.autoReset=true
      }
      hero.root.visible=true
      return stats
    },
    jump(){
      teleport(0,12);yaw=0;go(4)
      handle('Space');go(8);const apex=p.y
      handle('Space');go(5);const second=p.y
      handle('Space');go()
      return [apex,second,stamina,dy]
    },
    slide(){
      teleport(0,12);yaw=0;go(2)
      keys.add('KeyW');keys.add('ShiftLeft');go(9);handle('KeyC');go(6)
      keys.clear()
      return [steps.weight,velocity.length(),p.z]
    },
    roll(){
      teleport(0,12);go(3);stamina=100;handle('KeyF');go(10);handle('KeyF');go(4)
      return [dodge,stamina]
    },
    walk(){
      teleport(0,12);go(3);keys.add('KeyC');keys.add('KeyW');go(9);keys.clear()
      return velocity.length()
    },
    skip(){
      teleport(0,12);go(2);keys.add('ShiftLeft');keys.add('KeyD');handle('KeyF');go(3);keys.clear()
      return [steps.quick,dodge]
    },
    seek(i){
      const s=sites.find(s=>i===0?s.kind==='guide':s.kind==='keeper'&&s.number===i-1)
      teleport(s.x+.68,s.z+1.5);iframe=50;go(4)
      handle('Digit7');go(20);return [save.koda.places,save.koda.xp,buddy.gesture?.kind]
    },
    testCombat(){
      const e=enemies.find(a=>!a.dead&&a.name==='Mire Widow'&&!a.dungeon)
      teleport(e.pos.x,e.pos.z+4.6);iframe=30;yaw=0;go(5)
      e.angry=6;hp=maxHp();buddy.cancel()
      const before=e.hp
      handle('Digit7');go(14)
      return [before,e.hp,buddy.timer.storm,buddy.gesture?.kind]
    },
    aid(){
      teleport(0,12);go(3)
      const shell=buddy.guard(),again=buddy.guard()
      hp=16;go(44)
      return [shell,again,hp,buddy.timer.heal]
    },
    greet(){
      teleport(0,12);quiet=0;go(10);handle('Digit7');go(18)
      camera.position.set(p.x-2.25,p.y+1.45,p.z-2.32)
      camera.lookAt(p.x-.37,p.y+1,p.z-.2);draw(t,p)
      return buddy.gesture?.kind
    },
    leap(){
      teleport(0,12);go(2)
      keys.add('KeyW');keys.add('ShiftLeft');go(10);handle('KeyC')
      keys.add('KeyA');go(3)
      const edge=steps.edge;handle('Space');go(3)
      keys.clear()
      return [edge,steps.spring,falling,velocity.length()]
    },
    unlock(i){save.seals=i===1?3:7;save.crowned=i>1;save.bosses=i>2?7:0;go(2)},
    side(){
      camera.position.set(p.x+2.68,p.y+.77,p.z-1.85);camera.lookAt(p.x,p.y+.67,p.z);draw(t,p)
    },
    reset(){teleport(0,12);yaw=0;go(3);return p.y},
    altar(){
      save.story.met=15;save.story.complete=7;save.bosses=15
      saga.interact(sites.find(s=>s.kind==='altar'))
      return document.querySelector('#saga').innerText
    }
   }
   frame(0);`)
 for(const low of [0,1]){
   const context=await browser.createBrowserContext(),page=await context.newPage(),errors=[]
   page.on('console',m=>{if(m.type()==='error')console.error(m.text())})
   page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
   page.on('response',r=>{if(r.status()>=400){errors.push(r.url());console.error(r.url())}})
   await page.setViewport({width:1366,height:820})
   await page.setRequestInterception(true)
   page.on('request',r=>r.url().endsWith('/main.js')?r.respond({contentType:'text/javascript',body}):r.continue())
   const boot=async()=>{
     console.log('Starting graphics mode',low)
     await page.goto('http://127.0.0.1:'+(process.env.PORT||4173)+'/?low='+low,{waitUntil:'domcontentloaded'})
     await page.waitForFunction(()=>typeof document.querySelector('#play')?.onclick==='function')
     await page.click('#play')
     await page.waitForFunction(()=>window.kqa&&document.querySelector('#titleScreen').hidden,{timeout:90000})
   }
   await boot()
   const call=(k,...args)=>page.evaluate((k,args)=>kqa[k](...args),k,args)
   const shot=async name=>{
     if(!process.env.QA_SHOTS)return
     await page.evaluate(async()=>{const img=document.querySelector('#saga[open] .mwArt img');if(img)await img.decode()})
     await page.screenshot({path:join(process.env.QA_SHOTS,'koda-'+low+'-'+name+'.jpg'),quality:94})
   }
   const click=id=>page.click('#saga[open] [data-act="'+id+'"]')
   const progress=()=>page.evaluate(()=>kqa.save.koda)
   await call('go',10);await shot('start')
   const visit=await call('visit');console.log(visit);await shot('camp')
   await page.$eval('#overlay',o=>o.classList.add('scenic'))
   console.log('draw',await call('closeup'));await shot('model')
   await page.$eval('#overlay',o=>o.classList.remove('scenic'))
   assert.equal(visit[0],'koda')
   await page.keyboard.press('e');await shot('pack');await click('openSeal')
   assert.equal((await progress()).read,1)
   await click('company');assert.equal((await progress()).stay,true)
   await click('company');await click('leave')
   const jump=await call('jump');console.log('windstep',jump);await shot('step')
   assert.ok(jump[1]>jump[0]+.6&&jump[2]<95&&jump[3]<3)
   const base=await call('reset')
   await page.keyboard.press('Space');await call('go',5)
   const tap=await page.evaluate(()=>kqa.p?.y)
   assert.ok(tap>base+.15&&tap<base+.45)
   assert.match(await page.$eval('#prompt',p=>p.textContent),/Windstep/)
   await shot('ready')
   const slide=await call('slide');console.log('slide',slide);await shot('slide')
   assert.ok(slide[0]>.8)
   await call('side');await shot('side')
   const roll=await call('roll');console.log('roll',roll);assert.ok(roll[0]>.6)
   const pace=await call('walk');assert.ok(1.8<pace&&pace<2.4)
   const quick=await call('skip');assert.ok(quick[0]&&quick[1]>.35&&quick[1]<.65)
   await shot('quick')
   const leap=await call('leap');console.log('carve & leap',leap)
   assert.ok(Math.abs(leap[0])>.4&&leap[1]>.45&&leap[2]&&leap[3]>8)
   await shot('leap')
   for(let i=0;i<5;i++){
     const result=await call('seek',i)
     console.log('memory',i,result)
     assert.equal(result[0],(2<<i)-1)
     if(!i)await shot('search')
   }
   assert.equal((await call('seek',0))[1],225)
   await page.keyboard.press('j');await click('koda');await click('bond');await click('guard')
   await shot('tactics')
   assert.equal((await progress()).mode,'guard')
   await click('leave')
   const combat=await call('testCombat')
   console.log('cast',combat);await shot('cast')
   assert.ok(combat[0]>combat[1]&&combat[2]>15)
   const aid=await call('aid')
   console.log('support',aid);assert.ok(aid[0]&&!aid[1]&&aid[2]>30&&aid[3]>20)
   assert.equal(await call('greet'),'pat');await shot('greet')
   for(let i=1;i<4;i++){
     await call('unlock',i);await page.keyboard.press('j');await click('koda')
     await shot('seal'+i)
     await click(i===3?low?'camp':'boat':'openSeal')
     assert.equal((await progress()).read,i+1)
     await click('leave')
   }
   await boot();assert.equal((await progress()).home,low?'camp':'boat')
   assert.equal((await progress()).places,31)
   assert.equal((await progress()).mode,'guard')
   assert.match(await call('altar'),low?/box at Sage/:/Ivo rings/)
   assert.deepEqual(errors,[])
   await context.close()
 }
 }finally{await browser.close()}
})
