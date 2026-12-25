// Real gameplay with a private save and deterministic control steps. Still images only.
import {readFile,mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import test from 'node:test'
test('Companions glide, bank, settle and react in Chrome',{
 timeout:180000,skip:process.env.NODE_TEST_CONTEXT?'Run with node test/companion.mjs':false
},async()=>{
 const {default:puppeteer}=await import(process.env.PUPPETEER_CORE||'puppeteer-core')
 const browser=await puppeteer.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--no-first-run','--no-default-browser-check','--enable-unsafe-swiftshader']})
 const output=process.env.QA_SHOTS
 if(output)await mkdir(output,{recursive:true})
 const main=(await readFile('main.js','utf8')).replace('requestAnimationFrame(frame)','').replace('   draw(t,p)','   if(paint)draw(t,p)').replace(' frame(0);',`
 let paint=true
 const pos=dragon.root.position
 window.flyBeside={
   start(){
     teleport(0,12);yaw=0;pitch=.04;zoom=arm=5.35
     hero.root.rotation.y=PI;save.worldTime=16.4*40
   },
   go(n,actions,turn=0){
     keys.clear()
     for(const code of actions)keys.add(code)
     for(let i=0;i<n;i++){
       yaw+=turn/n;paint=i===n-1
       frame(last+1000/60)
     }
     const model=dragon.root.children[0],world=pos.clone().project(camera)
     return [+(pos.y-floor(pos.x,pos.z)).toFixed(2),+model.rotation.z.toFixed(2),
       +model.getObjectByName('WingL').rotation.y.toFixed(2),+world.x.toFixed(2),
       +pos.distanceTo(p).toFixed(2),scene.getObjectByName('Companion slipstream').visible]
   },
   pet(){dragon.care(false)},
   avenue(){
     teleport(0,162);yaw=PI;pitch=.056;zoom=arm=5.8
     hero.root.rotation.y=0;save.worldTime=17.68*40
     document.querySelector('#overlay').classList.add('scenic')
   },
   reduce(){preferences.motion=true}
 }
 frame(0);`)
 try{
   for(const kind of (process.env.KINDS||'fire,ice,dark,cinder').split(',')){
     const page=await browser.newPage(),errors=[]
     page.on('pageerror',err=>{errors.push(err.message);console.error(err.message)})
     page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-200))})
     await page.setViewport({width:1280,height:720})
     await page.setRequestInterception(true)
     page.on('request',r=>r.url().endsWith('/main.js')?r.respond({contentType:'text/javascript',body:main}):r.continue())
     await page.evaluateOnNewDocument(element=>localStorage.setItem('openape.mudtopia.1',JSON.stringify({dragon:{hatched:true,element,bond:54}})),kind)
     await page.goto('http://127.0.0.1:'+(process.env.PORT||4173)+'/'+(kind==='ice'?'?low=1':''))
     await page.waitForFunction(()=>typeof document.querySelector('#play')?.onclick==='function')
     await page.click('#play')
     await page.waitForFunction(()=>window.flyBeside&&document.querySelector('#titleScreen').hidden)
     await page.evaluate(()=>flyBeside.start())
     const data={}
     async function step(name,n,keys=[],angle=0){
       data[name]=await page.evaluate(args=>flyBeside.go(...args),[n,keys,angle])
       if(output)await page.screenshot({path:join(output,kind+'-'+name+'.jpg'),quality:93})
     }
     await step('idle',45)
     await step('rise',23,['KeyW'])
     await step('glide',59,['KeyW'])
     await step('turn',36,['KeyW','ShiftLeft'],.86)
     await step('coast',21)
     await step('settle',119)
     await page.evaluate(()=>flyBeside.pet())
     await step('pet',52)
     await page.evaluate(()=>flyBeside.avenue())
     await step('avenue',82,['KeyW'])
     await step('sprint',34,['KeyW','ShiftLeft'])
     await page.evaluate(()=>flyBeside.reduce())
     await step('reduced',72,['KeyW'])
     console.log(kind,data,errors)
     assert.deepEqual(errors,[])
     assert.ok(data.glide[0]>.48&&Math.abs(data.glide[3])<1)
     assert.ok(data.coast[0]>.4&&data.settle[0]<.15)
     assert.ok(!data.reduced[5]&&data.reduced[0]>.4)
     await page.close()
   }
 }finally{await browser.close()}
})
