// Run like test/magic.mjs. The harness controls simulation time in an isolated
// profile and uses the real menu, input, animation, damage and rendering paths.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'

test('Ten branching combat finishers and hotbar cues',{
 timeout:120000,skip:process.env.NODE_TEST_CONTEXT?'Run directly with node test/links.mjs':false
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
   if(process.env.REDUCED)await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}])
   await page.setViewport({width:1366,height:820})
   const main=await readFile(new URL('../main.js',import.meta.url),'utf8')
   const body=main.replace('requestAnimationFrame(frame)','')
    .replace('draw(t,p)','if(paint)draw(t,p)')
    .replace('frame(0);',`
     let paint=true
     const readyForTest=()=>save.style==='magic'?cool.slice():[0,1,2,3,4].map(i=>fighting.cooldown(i))
     renderer.info.autoReset=false
     const e=enemies.find(e=>e.seal===1)
     window.qa={
       forms(){
         return scene.children.filter(o=>o.geometry?.userData.combo).map(o=>{
           if(!o.instanceMatrix.array.every(Number.isFinite))throw Error('Invalid combo transform')
           return o.geometry.userData.combo
         })
       },
       sample(){
         const times=[]
         for(let i=0;i<6;i++){
           renderer.info.reset()
           const start=performance.now()
           frame(last+16)
           times.push(performance.now()-start)
         }
         return {ms:times.sort((a,b)=>a-b)[3],calls:renderer.info.render.calls,tri:renderer.info.render.triangles}
       },
       prepare(id,d,angle=-30){
         teleport(e.x,e.z)
         resetEnemy(e)
         e.hp=e.max=5000;e.cd=100;e.stunned=t+60
         yaw=angle*PI/180
         const x=e.x-d*sin(yaw),z=e.z+d*cos(yaw)
         p.set(x,floor(x,z),z);lock(e)
         cool.fill(0);hp=60;quiet=100;mana=stamina=100
         fighting.equip(id)
         this.step(660)
       },
       strike(){
         combat.begin(e,p)
         if(!combat.threatened(e,p))throw Error('No threat')
         resolveStrike(e)
       },

       step(ms,k){
         if(k)handle(typeof k==='number'?'Digit'+k:'Key'+k)
         for(let i=0;i<ms;i+=20){paint=i+20>=ms;if(paint)renderer.info.reset();frame(last+20)}
         return {name:fighting.link?.name,stage:fighting.link?.stage,keys:fighting.link?.keys,guard:fighting.guarded,
           mana,stamina,cd:readyForTest(),d:dist(e.pos),hp,harm:5000-e.hp,falling,hint:fighting.hint(),
           charge:fighting.charge,id:save.style,form:fighting.action?.m.form,
           xp:save.schools[save.style]?.xp,wet:e.soaked>t,frozen:e.frozen>t,marked:e.charged>t,
           tri:renderer.info.render.triangles,calls:renderer.info.render.calls,geometry:renderer.info.memory.geometries}
       }
     }
     frame(0);`)
   await page.setRequestInterception(true)
   page.on('request',req=>req.url().endsWith('/main.js')?
     req.respond({contentType:'text/javascript',body}):req.continue())
   await page.goto('http://127.0.0.1:'+(process.env.PORT||4173)+(process.env.FULL?'/':'/?low=1'),{waitUntil:'networkidle0'})
   await page.click('#play')
   await page.waitForFunction(()=>window.qa&&document.querySelector('#titleScreen').hidden,{timeout:50000})
   const step=(ms,k)=>page.evaluate((ms,k)=>qa.step(ms,k),ms,k)
   const prepare=(id,d)=>page.evaluate((id,d)=>qa.prepare(id,d),id,d)
   const shot=async name=>{
     if(process.env.QA_SHOTS)await page.screenshot({path:join(process.env.QA_SHOTS,name+'.jpg'),quality:92})
   }
   const shapes={Starfire:'Flare',Moonwell:'Vortex','Iron Root':'Root','Scissor Cut':'Shear',
     Stormglass:'Rime',Fulgurite:'Fork',Mercy:'Aegis',Belfry:'Vault',Osprey:'Wing',Tailspin:'Helix'}
   const sessions=[
     ['magic',12,1,4,[2,3],560,640,550],
     ['staff',7,2,1,[4,5],600,410,520],
     ['elements',11,1,2,[3,5],540,620,540],
     ['warden',3,2,3,[1,5],430,610,500],
     ['sky',3,2,1,[4,5],410,360,440]
   ]
   for(const [id,d,a,b,choices,first,second,stop] of sessions){
     for(const key of choices){
       await prepare(id,d)
       await step(first,a)
       if(id==='warden')await page.evaluate(()=>qa.strike())
       const ready=await step(second,b)
       assert.deepEqual(ready.keys,choices,id+' '+JSON.stringify(ready))
       assert.deepEqual(await page.$$eval('#bar>button.linkNext',buttons=>buttons.map(b=>+b.querySelector('kbd').textContent)),choices)
       const hidden=await page.evaluate(()=>{
         const a=document.querySelector('#styleMeter output').getBoundingClientRect()
         const b=document.querySelector('#prompt').getBoundingClientRect()
         return b.height&&b.bottom>a.top&&b.top<a.bottom
       })
       assert.ok(!hidden,'Interaction prompt covers combo choices')
       if(key===choices[0])await shot('link-'+id+'-ready')
       const result=await step(stop,key)
       const render=await page.evaluate(()=>qa.sample())
       console.log(id,key,JSON.stringify(render),result.name,result.harm,result.hp)
       const active=await page.evaluate(()=>qa.forms())
       assert.ok(active.length&&active.every(name=>name===shapes[result.name]),result.name+' '+active)
       await shot('link-'+id+'-'+key)
       const done=await step(1200)
       assert.ok(result.name,JSON.stringify(result))
       assert.ok(result.harm>ready.harm)
       assert.equal(done.stage,0)
       assert.deepEqual(await page.evaluate(()=>qa.forms()),[],result.name+' left an effect in the scene')
       // Arc Bolt + Glacial Lock triggers Fracture before Starfire.
       if(result.name==='Starfire')assert.equal(done.harm,272)
       if(result.name==='Moonwell'){assert.ok(result.mana>70);assert.ok(result.cd[3]<3)}
       if(result.name==='Iron Root')assert.match(result.hint,/Thresh/)
       if(result.name==='Scissor Cut')assert.equal(done.harm,163)
       if(result.name==='Stormglass'){assert.ok(result.frozen);assert.equal(result.cd[1],0)}
       if(result.name==='Fulgurite')assert.equal(done.harm,175)
       if(result.name==='Mercy')assert.equal(result.hp,75)
       if(result.name==='Belfry')assert.ok(result.guard)
       if(result.name==='Osprey')assert.equal(result.cd[1],0)
       if(result.name==='Tailspin')assert.equal(done.harm,139)
     }
   }
   assert.deepEqual(errors,[])
 }finally{await browser.close()}
})
