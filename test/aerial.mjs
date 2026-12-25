// Frame-step an isolated Free Flight page. Use real input, enemy, HUD,
// damage and rendering code. No QA handles are shipped by the game.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
import {sortie} from '../aerial.js'
test('Airborne E hits, applies an element and resets without leaking effects or bypassing cooldowns',{
 timeout:150000,skip:process.env.NODE_TEST_CONTEXT?'Run directly with node test/aerial.mjs':false
},async()=>{
 const {default:puppeteer}=await import(process.env.PUPPETEER_CORE||'puppeteer-core')
 const browser=await puppeteer.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--no-first-run','--no-default-browser-check','--enable-unsafe-swiftshader']})
 try{
   const body=(await readFile('main.js','utf8')).replace('requestAnimationFrame(frame)','').replace(' frame(0);',`
    const foe=enemies.find(e=>e.seal===1)
    const run=n=>{for(let i=0;i<n;i++)advance(1/60)}
    window.skyTest={
      setup(){
        teleport(foe.x,foe.z+18);resetEnemy(foe)
        foe.max=foe.hp=5000;foe.dead=0;foe.stunned=t+60;foe.cd=99
        rideOn(3);yaw=0;pitch=.25;save.dragonManual=true
        hp=40;quiet=100;alt=sky.alt=11;p.y+=alt;sky.air=1
        run(100)
        return [flight.target()===foe,foe.hp,hp]
      },
      step(n){
        run(n);draw(t,p)
        return {hero:hp,enemy:foe.hp,frozen:foe.frozen>t,burn:foe.burn?.until>t,cd:sky.volleyCd,active:flight.channeling,
          visible:scene.getObjectByName('Sky trails').visible,count:scene.getObjectByName('Sky lances').count}
      },
      cost(){
        const parts=['Sky trails','Sky lances'].map(n=>scene.getObjectByName(n))
        const auto=renderer.info.autoReset
        renderer.info.autoReset=false
        function sample(on){
          for(const mesh of parts)mesh.visible=on
          renderer.info.reset()
          const start=performance.now();draw(t,p)
          return [renderer.info.render.calls,performance.now()-start]
        }
        const off=sample(false),on=sample(true)
        renderer.info.autoReset=auto
        return {off,on}
      },
      reset(){teleport(foe.x,foe.z+18);rideOn(3);yaw=0;alt=sky.alt=11;p.y+=alt;run(6);handle('KeyE');return [flight.channeling,sky.volleyCd]},
      wall(){
        run(560)
        foe.stunned=t+20;foe.burn=null;foe.frozen=0
        const before=foe.hp
        const barrier={x:foe.x,z:foe.z+7,w:19,d:.5,c:1,s:0,r:20,top:p.y+60}
        world.solids.push(barrier)
        try{
          handle('KeyE')
          if(!flight.channeling)throw Error('Expected a blocked volley')
          run(115)
          handle('KeyL');run(100)
          return foe.hp===before&&!flight.channeling
        }finally{world.solids.splice(world.solids.indexOf(barrier),1)}
      },
      rear(n){
        keys.add('KeyW');run(n);keys.clear()
        const r=dragon.root.position
        camera.position.set(r.x+5,r.y+3.3,r.z+11)
        camera.lookAt(r.x,r.y+2.15,r.z);camera.fov=43;camera.updateProjectionMatrix()
        draw(t,p)
        const bone=name=>dragon.root.getObjectByName(name)
        return ['Root','Withers','HindL','ForeR'].map(name=>bone(name).quaternion.toArray())
      },
      ground(){
        sky.alt=alt=0;p.y=floor(p.x,p.z);run(40)
        keys.add('KeyW');run(16);keys.clear()
        const r=dragon.root.position
        camera.position.set(r.x+12,r.y+2.5,r.z-4)
        camera.lookAt(r.x,r.y+1.72,r.z);camera.fov=40;camera.updateProjectionMatrix();draw(t,p)
      }
    }
    frame(0);`)
   for(const kind of (process.env.KINDS||'fire,ice,dark').split(',')){
     const page=await browser.newPage(),errors=[]
     page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
     page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,300))}})
     await page.setRequestInterception(true)
     page.on('request',r=>r.url().endsWith('/main.js')?r.respond({contentType:'text/javascript',body}):r.continue())
     await page.setViewport({width:1280,height:800})
     await page.goto('http://127.0.0.1:'+(process.env.PORT||4173)+'/?flight='+kind+(kind==='dark'?'&low=1':''))
     await page.waitForFunction(()=>window.skyTest&&document.querySelector('#titleScreen').hidden)
     const shot=async label=>{if(process.env.QA_SHOTS)await page.screenshot({path:join(process.env.QA_SHOTS,kind+'-'+label+'.jpg'),quality:94})}
     const step=n=>page.evaluate(n=>skyTest.step(n),n)
     const button='#flightBar button[data-skill=KeyE]'
     const [locked,enemy,hero]=await page.evaluate(()=>skyTest.setup())
     assert(locked)
     assert.equal(await page.$eval(button,b=>b.ariaLabel),sortie(kind).name)
     if(kind==='ice')await page.click(button)
     else await page.keyboard.press('e')
     const start=await step(kind==='fire'?28:24)
     await shot('cast')
     console.log(kind,start)
     assert(start.active&&start.visible&&start.cd>5)
     const {off,on}=await page.evaluate(()=>skyTest.cost())
     console.log('draws and ms',kind,off,on)
     assert.equal(on[0]-off[0],2)
     assert(await page.$eval(button,b=>b.disabled))
     await page.keyboard.press('e')
     await step(17);await shot('impact')
     const end=await step(53)
     console.log(kind,end)
     assert(!end.active&&!end.visible&&end.cd<start.cd&&end.enemy<enemy)
     assert(kind==='fire'?end.burn:kind==='ice'?end.frozen:end.hero>hero)
     await page.keyboard.press('l')
     const bolt=await step(55)
     assert(bolt.enemy<end.enemy-10,'primary missed')
     const [repeat,remaining]=await page.evaluate(()=>skyTest.reset())
     assert(!repeat&&remaining>0)
     await page.keyboard.press('g')
     await page.evaluate(()=>skyTest.ground())
     await shot('walk')
     const a=await page.evaluate(()=>skyTest.rear(3))
     await shot('rear')
     const b=await page.evaluate(()=>skyTest.rear(9))
     await shot('push')
     for(let i=0;i<a.length;i++){
       assert(Math.abs(Math.hypot(...a[i])-1)<.00001)
       assert(Math.hypot(...b[i].map((v,j)=>v-a[i][j]))>.01)
     }
     await page.evaluate(()=>skyTest.reset())
     assert(await page.evaluate(()=>skyTest.wall()),'hit through a wall')
     assert.deepEqual(errors,[])
     await page.close()
   }
 }finally{await browser.close()}
})
