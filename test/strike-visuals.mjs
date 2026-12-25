// Run directly like test/links.mjs. Exercise both ultimate branches of each
// style in the real scene, without exposing test controls to the game.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'

test('Five fighting styles, 25 regular moves, 15 ultimate animations and transient cleanup',{
 timeout:150000,skip:process.env.NODE_TEST_CONTEXT?'Run directly with node test/strike-visuals.mjs':false
},async()=>{
 const {default:puppeteer}=await import(process.env.PUPPETEER_CORE||'puppeteer-core')
 const browser=await puppeteer.launch({headless:true,args:['--enable-unsafe-swiftshader','--no-first-run'],
   executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'})
 try{
   const page=await browser.newPage(),errors=[]
   page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
   page.on('pageerror',e=>{console.log(e);errors.push(e.message)})
   page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
   if(process.env.REDUCED)await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}])
   await page.setViewport({width:1280,height:720})
   const main=await readFile(new URL('../main.js',import.meta.url),'utf8')
   const body=main.replace('requestAnimationFrame(frame)','').replace('draw(t,p)','if(testDraw)draw(t,p)').replace('frame(0);',`
     let testDraw=true
     const targetDummy=enemies.find(e=>e.seal===1)
     const strikeParts=new Set()
     shapes.traverse(o=>{if(o.isMesh)strikeParts.add(o.geometry)})
     const flows=()=>scene.children.filter(o=>o.geometry?.userData.flow)
     const batches=()=>scene.children.filter(o=>o.geometry?.userData.flow||strikeParts.has(o.geometry)||o.name==='Elemental impacts'&&o.visible)
     function testSteps(n){
       testDraw=false
       for(let i=0;i<n;i++)frame(last+25)
     }
     renderer.info.autoReset=false
     window.strikes={
       regular(id,key){
         const e=targetDummy
         teleport(e.x,e.z);resetEnemy(e);e.hp=e.max=30000;e.cd=100;e.stunned=t+60
         yaw=-.4
         const d=id==='elements'||id==='magic'?10:2.65
         const x=e.x-d*sin(yaw),z=e.z+d*cos(yaw)
         p.set(x,floor(x,z),z);lock(e)
         fighting.reset();fighting.equip(id);cool.fill(0)
         hp=60;quiet=100;mana=stamina=100
         testSteps(34)
         handle('Digit'+key)
         let wait=0
         while(!flows().length&&wait++<50)testSteps(1)
         if(!flows().length)throw Error('Missing contact '+id+' '+key)
         testSteps(3)
         testDraw=true;renderer.info.reset();frame(last+16)
         const pulse=flows()[0]
         if(!pulse?.instanceMatrix.array.every(Number.isFinite))throw Error('Invalid contact '+id+' '+key)
         return {shape:pulse.geometry.userData.flow,harm:e.max-e.hp,style:save.style}
       },
       prepare(id,variant){
         const e=targetDummy
         teleport(e.x,e.z);resetEnemy(e);e.hp=e.max=30000;e.cd=100;e.stunned=t+60
         yaw=-.4
         const d=id==='elements'||id==='magic'?10:5
         const x=e.x-d*sin(yaw),z=e.z+d*cos(yaw)
         p.set(x,floor(x,z),z);lock(e)
         hp=60;quiet=100;mana=stamina=100
         fighting.equip(id)
         const data=id==='magic'?save.skills.magic:book.data[id]
         data.learned=variant?[variant]:[]
         if(!book.equip(id,variant))throw Error('Unable to select '+id+' '+variant)
         for(let i=0;i<5;i++)fighting.credit(id)
         testSteps(36)
         handle('KeyZ')
         const a=fighting.action
         if(!a?.m.ultimate||(a.m.variant||null)!==variant)throw Error('Wrong selection '+id)
         testSteps(Math.ceil((a.beats.at(-1)+.13)/.025))
         const rings=scene.children.filter(o=>o.geometry?.userData.ripple)
         const kind={sky:0,warden:1,elements:2}[id]
         if(kind!=null&&(!rings.length||rings.some(o=>o.material.uniforms.kind.value!==kind||!(o.scale.x>0))))
           throw Error('Missing or stale shockwave for '+a.m.name)
         const wake=flows().filter(o=>o.geometry.userData.wake)
         if(wake.length!==1)throw Error('Expected one final impact for '+a.m.name)
         const expected={staff:'Burr',magic:'Meridian',sky:'Remige',elements:variant===19?'Thermal':'Fissure',warden:'Sanctum'}
         if(wake[0].geometry.userData.wake!==expected[id])throw Error('Wrong final impact for '+a.m.name)
         const particles=scene.getObjectByName('Elemental impacts')
         if(!particles.visible||!particles.count)throw Error('Missing impact for '+a.m.name)
         if(variant&&id!=='elements'&&!batches().some(o=>strikeParts.has(o.geometry)))
           throw Error('Missing strike mesh for '+a.m.name)
         for(const o of batches()){
           if(o.name==='Elemental impacts'){
             if(o.count>o.instanceMatrix.count||!o.geometry.attributes.phase.array.every(Number.isFinite))
               throw Error('Invalid impact batch')
           }
           if(!o.instanceMatrix.array.every(Number.isFinite))throw Error('Invalid instance transform')
         }
         const times=[]
         for(let i=0;i<4;i++){
           testDraw=true;renderer.info.reset()
           const start=performance.now()
           frame(last+16)
           times.push(performance.now()-start)
         }
         return {name:a.m.name,harm:e.max-e.hp,forms:batches().length,
           calls:renderer.info.render.calls,ms:times.sort((a,b)=>a-b)[1]}
       },
       aftermath(){
         testSteps(7)
         testDraw=true
         frame(last+16)
         return flows().some(o=>o.geometry.userData.wake&&o.instanceMatrix.array.every(Number.isFinite))
       },
       settle(){
         testSteps(108)
         // Caldera produces fresh burn puffs for four seconds. Require its
         // weapon meshes to be gone first, then check the last ember too.
         if(flows().length||scene.children.some(o=>o.geometry?.userData.ripple))
           throw Error('Strike mesh survived recovery')
         if(targetDummy.burn)testSteps(84)
         return [batches().length,!!fighting.action,falling]
       },
       crowd(){
         const mesh=scene.getObjectByName('Elemental impacts')
         for(let i=0;i<50;i++)spellFx.impacts.burst(i%2?'fire':'ice',p,5)
         spellFx.impacts.tick(.16)
         const visible=mesh.count,limit=mesh.instanceMatrix.count
         const finite=mesh.instanceMatrix.array.every(Number.isFinite)&&mesh.geometry.attributes.phase.array.every(Number.isFinite)
         spellFx.impacts.tick(2)
         return visible>0&&visible<=limit&&finite&&!mesh.visible&&mesh.count===0
       },
       defense(){
         const e=targetDummy
         for(const code of ['KeyX','KeyF']){
           combat.begin(e,p);handle(code);resolveStrike(e);testSteps(42)
         }
         return [batches().length,hp]
       }
     }
     frame(0);`)
   await page.setRequestInterception(true)
   page.on('request',req=>req.url().endsWith('/main.js')?
     req.respond({contentType:'text/javascript',body}):req.continue())
   await page.goto('http://127.0.0.1:'+(process.env.PORT||4173)+(process.env.FULL?'/':'/?low=1'),{waitUntil:'networkidle0'})
   await page.click('#play')
   await page.waitForFunction(()=>window.strikes&&document.querySelector('#titleScreen').hidden,{timeout:50000})
   const names=new Set()
   for(const id of ['staff','elements','warden','sky','magic']){
     for(const v of [null,18,19]){
       const r=await page.evaluate((id,v)=>strikes.prepare(id,v),id,v)
       console.log(r.name,r.harm,r.forms,r.calls,r.ms.toFixed(1))
       names.add(r.name)
       assert(r.harm>0)
       if(v)assert(r.forms>0)
       if(process.env.QA_SHOTS)await page.screenshot({path:join(process.env.QA_SHOTS,id+'-'+(v||0)+'.jpg'),quality:92})
       assert(await page.evaluate(()=>strikes.aftermath()),r.name+' ended before follow-through')
       if(process.env.QA_SHOTS)await page.screenshot({path:join(process.env.QA_SHOTS,id+'-'+(v||0)+'-late.jpg'),quality:92})
       assert.deepEqual(await page.evaluate(()=>strikes.settle()),[0,false,false])
     }
   }
   assert.equal(names.size,15)
   const regularShapes={
     staff:['Edge','Lance','Edge','Jet','Edge'],
     elements:['Spray','Channel','Prism','Cinder','Fracture'],
     warden:Array(5).fill('Brace'),
     sky:['Plume','Plume','Lance','Plume','Plume'],
     magic:['Orbit','Cinder','Orbit','Prism','Channel']
   }
   for(const id of ['staff','elements','warden','sky','magic']){
     for(let key=1;key<=5;key++){
       const r=await page.evaluate((id,key)=>strikes.regular(id,key),id,key)
       assert.equal(r.style,id)
       assert.equal(r.shape,regularShapes[id][key-1],id+' '+key+' contact mesh')
       if(id!=='warden'||key!==2&&key!==4)assert.ok(r.harm>0,id+' '+key)
       if(process.env.QA_SHOTS)await page.screenshot({path:join(process.env.QA_SHOTS,id+'-key'+key+'.jpg'),quality:92})
       assert.deepEqual(await page.evaluate(()=>strikes.settle()),[0,false,false])
     }
   }
   assert(await page.evaluate(()=>strikes.crowd()))
   assert.deepEqual(await page.evaluate(()=>strikes.defense()),[0,60])
   assert.deepEqual(errors,[])
 }finally{await browser.close()}
})
