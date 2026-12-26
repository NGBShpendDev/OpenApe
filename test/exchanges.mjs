// Run like test/magic.mjs. The harness controls simulation time in an isolated
// profile and uses the real menu, input, animation, damage and rendering paths.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {threshold} from '../talents.js'
import {milestones} from '../styles.js'

test('Combat timing, sustained damage, enemy reactions and telegraphs',{
 timeout:120000,skip:process.env.NODE_TEST_CONTEXT?'Run directly with node test/exchanges.mjs':false
},async()=>{
 const {default:puppeteer}=await import(process.env.PUPPETEER_CORE||'puppeteer-core')
 const browser=await puppeteer.launch({
   executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
   headless:true,args:['--enable-unsafe-swiftshader','--no-first-run','--no-default-browser-check']
 })
 try{
   const page=await browser.newPage(),errors=[]
   page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
   page.on('pageerror',e=>{console.log(e);errors.push(e.message)})
   page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
   await page.setViewport({width:1366,height:820})
   const main=await readFile(new URL('../main.js',import.meta.url),'utf8')
   const body=main.replace('requestAnimationFrame(frame)','')
    .replace('draw(t,p)','if(paint)draw(t,p)')
    .replace('frame(0);',`
     const e=enemies.find(o=>o.seal===1)
     let paint=true
     for(const other of enemies)if(other!==e){other.dead=Infinity;other.deathAge=2;other.o.visible=false}
     function setup(id,trained=false,d=3){
       teleport(e.x,e.z);resetEnemy(e)
       e.hp=e.max=30000;e.cd=100;e.stunned=t+60
       cool.fill(0);hp=80;quiet=100;mana=stamina=100
       save.skills.magic.learned=trained?[0,1,2,3,4,5]:[]
       // Six talent points in every school. Use the level 7 threshold for each track.
       save.skills.magic.xp=trained?${threshold(7)}:0
       for(const data of Object.values(book.data)){
         data.xp=trained?${milestones[6]}:0
         data.learned=trained?[0,1,2,3,4,5]:[]
       }
       yaw=-Math.PI/6
       const x=e.x-d*sin(yaw),z=e.z+d*cos(yaw)
       p.set(x,floor(x,z),z);lock(e)
       e.o.rotation.y=-yaw;fighting.equip(id)
       paint=false
       for(let i=0;i<18;i++)frame(last+35)
     }
     window.exchange={
       sustained(id,trained){
         setup(id,trained)
         const order={staff:[2,1,1,3,4,5],elements:[1,3,4,1,2,5],sky:[2,1,3,4,5],warden:[2,3,1,5],magic:[1,2,3,5,4]}[id]
         let cursor=0,lastAction=null,prior=0,used='',guarded=false
         // 12 seconds, one held attack at a time. Use an available fallback
         // when a move is cooling down, and give every Stillwater a counter.
         for(let i=0;i<360;i++){
           const a=fighting.action
           if(!guarded&&a?.m.form==='guard'&&a.age>=.12){
             combat.begin(e,p);resolveStrike(e);guarded=true
           }
           let key=0
           if(fighting.charge===100)key=6
           else for(let j=0;j<order.length;j++){
             const slot=order[(cursor+j)%order.length]-1
             const m=book.moveFor(id,slot)
             const wait=id==='magic'?cool[slot]:fighting.cooldown(slot)
             if(wait>(j===0&&slot===0?.13:.055))continue
             if((id==='magic'||id==='elements'?mana:stamina)<m.cost)continue
             key=slot+1;break
           }
           if(key)attack(key-1,false)
           const next=fighting.action
           if(next&&next!==lastAction||cast>prior+.1){
             const index=next?next.i+1:lastSpell
             used+=index===6?'Z':String(index)
             if(index!==6){
               const offset=Array.from(order,(_,j)=>(j+cursor)%order.length).find(i=>order[i]===index)
               if(offset==null)throw Error('Unexpected technique '+index)
               cursor=(offset+1)%order.length
               guarded=false
             }
           }
           lastAction=next;prior=cast
           frame(last+1000/30)
         }
         return {id,trained,harm:e.max-e.hp,used}
       },
       chain(id,events,fps){
         setup(id,false,id==='magic'?16:3)
         const seen=[],harm=[]
         let previous=null,prior=0,health=e.hp
         let index=0
         for(let i=0;i<fps*3;i++){
           while(index<events.length&&i/fps>=events[index][0]){
             const k=events[index++][1]
             if(k==='block'){combat.begin(e,p);resolveStrike(e)}
             else handle('Digit'+k)
           }
           frame(last+1000/fps)
           const a=fighting.action
           if(a&&a!==previous)seen.push(a.m.form)
           if(cast>prior+.1)seen.push(lastSpell)
           if(health!==e.hp){harm.push(health-e.hp);health=e.hp}
           previous=a;prior=cast
         }
         return {seen,harm,air:falling}
       },
       checks(){
         setup('staff',false,15)
         const advanceFrames=n=>{while(n--)frame(last+20)}
         handle('Digit1');advanceFrames(8);handle('Digit3');advanceFrames(6)
         const whiff=[fighting.action?.m.form,fighting.charge]
         handle('KeyF');advanceFrames(35)
         const cancel=!fighting.action&&!fighting.pending&&!streak.hits
         setup('staff')
         keys.add('Digit1')
         handle('Digit5');advanceFrames(19);handle('Digit3')
         advanceFrames(17);keys.clear()
         const cross=[streak.hits,fighting.action?.m.form,e.max-e.hp]
         advanceFrames(140)
         const expired=!document.querySelector('#styleMeter .streak').textContent
         setup('elements')
         handle('Digit1');advanceFrames(9);handle('Digit2');advanceFrames(44)
         const fork=e.max-e.hp
         combat.begin(e,p);resolveStrike(e)
         const interrupted=!streak.hits&&hp<80
         advanceFrames(30)
         handle('Digit1');advanceFrames(20)
         const restarted=streak.hits===1
         hp=1;e.turn=0
         combat.begin(e,p);resolveStrike(e)
         const respawn=hp===maxHp()&&!streak.hits&&!fighting.charge&&!fighting.pending
         return {whiff,cancel,cross,expired,fork,interrupted,restarted,respawn}
       },
       reaction(boss){
         setup('staff')
         e.stunned=0;iframe=0
         const seal=e.seal
         if(!boss)e.seal=0
         e.cd=10
         combat.begin(e,p)
         const start=e.pos.clone()
         handle('Digit4')
         for(let i=0;i<26;i++)frame(last+20)
         const recoil=e.o.getObjectByName('Recoil')
         const result={warning:!!e.attack,shift:start.distanceTo(e.pos),angle:recoil.rotation.x,staggered:e.stunned>t}
         e.seal=seal
         for(let i=0;i<32;i++)frame(last+20)
         result.rest=recoil.rotation.x
         return result
       }
     }
     frame(0);`)
   await page.setRequestInterception(true)
   page.on('request',req=>req.url().endsWith('/main.js')?
     req.respond({contentType:'text/javascript',body}):req.continue())
   await page.goto('http://127.0.0.1:'+(process.env.PORT||4173)+'/?low=1',{waitUntil:'networkidle0'})
   await page.click('#play')
   await page.waitForFunction(()=>window.exchange&&document.querySelector('#titleScreen').hidden,{timeout:50000})
   for(const trained of [false,true]){
     const scores=[]
     for(const id of ['staff','elements','warden','sky','magic']){
       const r=await page.evaluate((id,b)=>exchange.sustained(id,b),id,trained)
       console.log(r.id,trained?'trained':'base',r.harm,r.used)
       assert.ok(r.used.includes('Z')&&r.harm>900)
       scores.push(r.harm)
     }
     // Wide enough for frame rounding, narrow enough to catch a runaway
     // rotation. Compare fresh saves and six-talent builds separately.
     assert.ok(Math.max(...scores)/Math.min(...scores)<(trained?1.25:1.4))
   }
   const cases=[
     ['staff',[[0,2],[.24,1],[.61,1],[.93,3]],['thrust','cut','cut','spin']],
     ['elements',[[0,1],[.18,3],[.68,4]],['wave','hail','flame']],
     ['warden',[[0,2],[.13,'block'],[.16,3]],['guard','return']],
     ['sky',[[0,2],[.16,1],[.48,3],[.89,4]],['rise','wing','glide','dive']],
     ['magic',[[0,1],[.16,2],[.4,3],[.68,5]],[1,2,3,5]]
   ]
   // Water + ice triggers Permafrost (36 × 1.22). Fireburst consumes the
   // first lightning aura. Soul Siphon crosses 50 XP, then dark + lightning
   // gives level 2 Stormcall Night Spark (152 × 1.36).
   const damage={staff:[35,22,22,92],elements:[21,44,122],warden:[138],sky:[31,36,39,110],magic:[29,114,43,207]}
   for(const fps of [30,60,120]){
     for(const [id,events,expected] of cases){
       const r=await page.evaluate((...args)=>exchange.chain(...args),id,events,fps)
       console.log(fps,id,r)
       assert.deepEqual(r.seen,expected)
       assert.deepEqual(r.harm,damage[id]);assert.equal(r.air,false)
     }
   }
   assert.deepEqual(await page.evaluate(()=>exchange.checks()),{
     whiff:['cut',0],cancel:true,cross:[2,'spin',84],expired:true,fork:87,interrupted:true,restarted:true,respawn:true
   })
   for(const elite of [false,true]){
     const r=await page.evaluate(b=>exchange.reaction(b),elite)
     assert.equal(r.warning,elite)
     assert.equal(r.staggered,!elite)
     assert.ok(Math.abs(r.angle)>.005)
     assert.equal(r.shift,0)
     assert.equal(r.rest,0)
   }
   assert.deepEqual(errors,[])
 }finally{await browser.close()}
})
