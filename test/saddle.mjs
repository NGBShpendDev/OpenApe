// Chrome integration check. Read the real rig under controls, with optional stills.
import {readFile,mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import test from 'node:test'
test('Flight grips, banks, dive strike, landing and launch',{
 timeout:180000,skip:process.env.NODE_TEST_CONTEXT?'Run directly with node test/saddle.mjs':false
},async()=>{
 const {default:puppeteer}=await import(process.env.PUPPETEER_CORE||'puppeteer-core')
 const browser=await puppeteer.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--no-first-run','--no-default-browser-check','--enable-unsafe-swiftshader']})
 try{
 const output=process.env.QA_SHOTS
 if(output)await mkdir(output,{recursive:true})
 const main=(await readFile('main.js','utf8')).replace('requestAnimationFrame(frame)','').replace('   draw(t,p)','   if(paint)draw(t,p)').replace(' frame(0);',`
 let paint=true
 const bone=name=>hero.root.getObjectByName(name).getWorldPosition(v())
 const saddleLocal=name=>hero.root.worldToLocal(bone(name))
 const grip=s=>saddleLocal('middle_01_'+s).lerp(saddleLocal('middle_03_'+s),.5).lerp(saddleLocal('thumb_03_'+s),.47).distanceTo(v(s==='l'?.29:-.29,.265,.415))
 window.rideTest={
   step(n,actions,land){
     keys.clear()
     for(const k of actions)keys.add(k)
     let error=0,touch=-1
     for(let i=0;i<n;i++){
       paint=i===n-1||touch>=0&&i===touch+8
       frame(last+1000/60)
       if(i>=18||n<18)error=Math.max(error,grip('l'),grip('r'))
       if(land&&sky.contact)touch=i
       if(paint)break
     }
     return {error,head:saddleLocal('head').toArray(),bank:sky.roll,alt,staff:hero.staff.visible,
       haze:scene.getObjectByName('Dive condensation').visible,dust:scene.getObjectByName('Saddle downwash').visible}
   },
   detail(high){
     camera.position.copy(hero.root.localToWorld(high?v(.94,2.24,1.55):v(2.35,1.05,1.94)))
     camera.lookAt(hero.root.localToWorld(v(0,.27,.1)))
     camera.fov=37;camera.updateProjectionMatrix();draw(t,p)
   },
   strike(){flight.strike();return Math.ceil(sky.plunge.duration*60)}
 }
 frame(0);`)
 for(const kind of (process.env.KINDS||'fire,ice,dark').split(',')){
   const page=await browser.newPage(),errors=[]
   page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
   page.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(-350));console.error(errors.at(-1))}})
   await page.setViewport({width:1360,height:800})
   await page.setRequestInterception(true)
   page.on('request',r=>r.url().endsWith('/main.js')?r.respond({contentType:'text/javascript',body:main}):r.continue())
   await page.goto('http://127.0.0.1:'+(process.env.PORT||4173)+'/?flight='+kind+(kind==='dark'?'&low=1':''))
   await page.waitForSelector('#overlay.ridingDragon')
   await page.waitForFunction(()=>window.rideTest&&document.querySelector('#titleScreen').hidden)
   await page.keyboard.press('g')
   const shot=async label=>{if(output)await page.screenshot({path:join(output,kind+'-'+label+'.jpg'),quality:94})}
   const step=async(name,n,actions=[])=>{
     const data=await page.evaluate(args=>rideTest.step(...args),[n,actions,name==='land'])
     console.log(kind,name,JSON.stringify(data))
     await shot(name)
     assert.ok(data.error<.003&&!data.staff)
     return data
   }
   const w=['KeyW'],run=[...w,'ShiftLeft']
   await step('glide',64,w)
   const bank=await step('bank',53,[...run,'KeyD'])
   await page.evaluate(high=>rideTest.detail(high),kind!=='fire')
   await shot('detail')
   const other=await step('reverse',57,[...run,'KeyA'])
   assert.ok(bank.bank*other.bank<0&&bank.head[0]*other.head[0]<0)
   const duration=await page.evaluate(()=>rideTest.strike())
   const mid=Math.floor(duration*.62)
   const dive=await step('dive',mid)
   const hit=await step('strike',duration-mid+9)
   const settled=await step('settled',70)
   const launch=await step('launch',15,['Space','KeyW'])
   assert.ok(dive.haze&&hit.dust&&!settled.dust&&launch.dust)
   assert.ok(launch.alt>0&&hit.alt===0)
   await step('climb',44,['Space'])
   const normal=await step('land',190,['KeyC','KeyS'])
   assert.ok(normal.alt===0&&normal.dust)
   assert.deepEqual(errors,[])
   await page.close()
 }
 }finally{await browser.close()}
})
