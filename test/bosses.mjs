// Run directly like test/e2e.mjs. Only the isolated QA response has these controls.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
test('Boss sequences, recovery, crowd pressure and crest rendering',{
 timeout:150000,skip:process.env.NODE_TEST_CONTEXT?'Run directly with node test/bosses.mjs':false
},async()=>{
 const {default:puppeteer}=await import(process.env.PUPPETEER_CORE||'puppeteer-core')
 const browser=await puppeteer.launch({headless:true,args:['--enable-unsafe-swiftshader','--no-first-run'],
   executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'})
 try{
  const main=await readFile(new URL('../main.js',import.meta.url),'utf8')
  const body=main.replace('requestAnimationFrame(frame)','').replace('draw(t,p)','if(paint)draw(t,p)').replace('frame(0);',`
   let paint=true,foe
   function advanceTest(n){paint=false;while(n-->0)frame(last+40)}
   function setup(id,style){
     save.bosses=7;save.seals=7;save.crowned=true
     foe=enemies.find(o=>id>0?o.boss===id:o.seal===-id)
     teleport(foe.x,foe.z+10)
     for(const o of enemies){o.dead=Infinity;o.deathAge=2;o.o.visible=false}
     foe.dead=0;resetEnemy(foe);foe.cd=5
     yaw=0;zoom=6;lock(foe);fighting.equip(style);iframe=30
     advanceTest(22)
   }
   function sample(){
     renderer.info.autoReset=false
     const times=[]
     for(let i=0;i<4;i++){
       renderer.info.reset()
       const then=performance.now()
       draw(t,p)
       times.push(performance.now()-then)
     }
     return [renderer.info.render.calls,Math.round(times.sort((a,b)=>a-b)[1])]
   }
   window.probe={
     sequence(id,style,render){
       setup(id,style)
       const before=render?sample():null
       foe.hp=Math.floor(foe.max*(id>0?.29:.43))
       advanceTest(35)
       if(!foe.attack?.crest||!scene.children.includes(foe.attack.crest))throw Error('Missing crest '+id)
       const during=render?sample():null
       return {phase:foe.phase,style:save.style,before,during,warning:foe.telegraph}
     },
     finish(){
       const names=new Set(),times=[]
       for(let n=0;n<160&&!(foe.openUntil>t);n++){
         if(foe.attack){
           names.add(foe.telegraph)
           if(foe.wind<=.04)times.push(t)
         }
         advanceTest(1)
       }
       const exposed=foe.openUntil>t
       const before=foe.hp
       damage(foe,7,1,{amount:40,color:"#fff"})
       const harm=before-foe.hp
       teleport(0,12)
       return {names:[...names],times,exposed,harm,reset:!foe.attack&&!foe.openUntil&&!foe.beat}
     },
     counter(){
       setup(1,'staff');foe.hp=foe.max*.59;advanceTest(36)
       iframe=0;parry=1;resolveStrike(foe)
       return [foe.phase,foe.beat,foe.openUntil>t,!foe.attack,foe.stunned>t]
     },
     mob(){
       teleport(-211,8);iframe=20
       const group=ecology.groups.filter(g=>g.members.length).slice(0,6).map(g=>g.members[0])
       group.forEach((o,i)=>{
         o.dead=0;o.x=p.x+1.95*sin(i*PI/3);o.z=p.z+1.95*cos(i*PI/3)
         // Converge six independent patrol paths on the same clearing.
         o.roam.pack.sample=q=>{q.x=o.x;q.z=o.z;q.yaw=0}
         o.roam.pack.attackAt=0
         Object.assign(o.roam.goal,{x:o.x,z:o.z})
         resetEnemy(o);o.cd=0;o.angry=12
       })
       let peak=0
       const actors=new Set(),impacts=[]
       for(let n=0;n<220;n++){
         advanceTest(1)
         const active=group.filter(o=>o.attack)
         peak=max(peak,active.length)
         for(const o of active){actors.add(o);if(o.wind<=.04)impacts.push(t)}
       }
       return [group.length,peak,actors.size,impacts]
     }
   }
   frame(0);`)
  for(const low of [1,0]){
   const page=await browser.newPage(),errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
   page.on('response',res=>{if(res.status()>=400)errors.push(res.url())})
   await page.setViewport({width:1280,height:800})
   await page.setRequestInterception(true)
   page.on('request',r=>r.url().endsWith('/main.js')?r.respond({contentType:'text/javascript',body}):r.continue())
   await page.goto('http://127.0.0.1:'+(process.env.PORT||4173)+'/?low='+low,{waitUntil:'networkidle0'})
   await page.click('#play')
   await page.waitForFunction(()=>window.probe&&document.querySelector('#titleScreen').hidden,{timeout:50000})
   for(const id of (low?[1,2,3,4,-1,-2,-4]:[1,2,3,4])){
     const style=id>0?['','staff','elements','sky','warden'][id]:'magic'
     const result=await page.evaluate((id,style)=>probe.sequence(id,style,id>0),id,style)
     assert.equal(result.style,style);assert.equal(result.phase,id>0?3:2)
     if(process.env.QA_SHOTS&&id>0)await page.screenshot({path:join(process.env.QA_SHOTS,'boss-'+low+'-'+id+'.jpg'),quality:92})
     const f=await page.evaluate(()=>probe.finish())
     console.log(low,id,result.before,result.during,f.names,f.harm)
     assert.equal(f.names.length,result.phase)
     assert(f.exposed&&f.reset);assert.equal(f.harm,50)
   }
   assert.deepEqual(await page.evaluate(()=>probe.counter()),[2,0,true,true,true])
   const [count,peak,actors,impacts]=await page.evaluate(()=>probe.mob())
   console.log('crowd',count,peak,actors,impacts.map(x=>x.toFixed(2)))
   assert(count>=4&&peak<=2&&actors>=4&&impacts.length>=4)
   assert(impacts.every((t,i)=>!i||t-impacts[i-1]>.45))
   assert.deepEqual(errors,[])
   await page.close()
  }
 }finally{await browser.close()}
})
