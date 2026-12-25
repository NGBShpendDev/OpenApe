// Isolated Chrome capture. Use a fixed simulation step, since shader compilation
// and video compression on a shared GPU must not change combat timing.
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import assert from 'node:assert/strict'
if(!process.env.NODE_TEST_CONTEXT)await shoot()

async function shoot(){
 const {default:puppeteer}=await import(process.env.PUPPETEER_CORE||'puppeteer-core')
 const folder=process.env.TAKES||'/private/tmp/mud-lantern'
 await mkdir(folder,{recursive:true})
 const browser=await puppeteer.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,protocolTimeout:360000,args:['--no-first-run','--no-default-browser-check','--enable-unsafe-swiftshader']})
 try{
 const page=await browser.newPage(),errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)})
 page.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(-900));errors.push(m.text())}})
 page.on('response',r=>{if(r.status()>=400)console.log(r.status(),r.url())})
 const height=Number(process.env.REEL_HEIGHT||1080),width=height*16/9,fps=60
 await page.setViewport({width,height})
 // Only the injected copy can stage a shot or step the clock.
 const main=(await readFile('main.js','utf8')).replace('requestAnimationFrame(frame)','').replace('draw(t,p)','if(paint)draw(t,p)').replace('frame(0);',`
 let paint=true
 window.direct={
   go(x,z,angle,tilt,d,h,front=false){
     teleport(x,z);yaw=angle;pitch=tilt;zoom=arm=d;save.worldTime=h*40
     hero.root.rotation.y=Math.PI-yaw+(front?Math.PI:0)
   },
   lens(a,d,h){yaw=a;zoom=d;if(h)save.worldTime=h*40},
   combat(id,d,angle,h){
     const e=enemies.find(o=>o.seal===1)
     this.go(e.x-d*sin(angle),e.z+d*cos(angle),angle,.07,d>6?5.25:4.75,h)
     resetEnemy(e);e.o.rotation.y=-yaw;lock(e)
     e.hp=e.max=5000;e.cd=2.8
     hp=maxHp();cool.fill(0);mana=stamina=100;fighting.equip(id)
   },
   freeze(len){locked.stunned=t+len},
   step(visible=true){paint=visible;frame(last+1000/60)},
   input(key,on){if(on){keys.add(key);handle(key)}else keys.delete(key)},
   see(){return [p.x,p.z,locked?.hp,hp,arm,camera.fov,save.style]}
 }
 frame(0);`)
 const audio=(await readFile('foley.js','utf8')).replace('ac=new AudioContext()','ac=window.mix=new OfflineAudioContext(1,48000*40,48000)').replaceAll('ac.currentTime','(window.playhead||0)').replaceAll("ac.state!=='running'","false").replace("if(ac.state==='suspended')ac.resume();","")
 await page.setRequestInterception(true)
 page.on('request',r=>{
   const js=r.url().endsWith('/main.js')?main:r.url().endsWith('/foley.js')?audio:null
   return js?r.respond({contentType:'text/javascript',body:js}):r.continue()
 })
 await page.evaluateOnNewDocument(()=>localStorage.setItem('openape.mudtopia.1',JSON.stringify({dragon:{hatched:true,element:'dark'}})))
 await page.goto('http://127.0.0.1:'+(process.env.PORT||4173)+'/',{waitUntil:'domcontentloaded'})
 await page.waitForFunction(()=>typeof document.querySelector('#play')?.onclick==='function')
 await page.click('#play')
 await page.waitForFunction(()=>window.direct&&document.querySelector('#titleScreen').hidden,{timeout:60000})
 assert.deepEqual(errors,[])
 console.log('Encoder',await page.evaluate(async({width,height,fps})=>{
   const canvas=document.getElementById('view')
   if(canvas.width!==width||canvas.height!==height)throw Error('Unexpected canvas '+canvas.width+'x'+canvas.height)
   const conf={codec:'avc1.42002a',width,height,bitrate:22000000,framerate:fps,latencyMode:'realtime',avc:{format:'avc'}}
   if(!(await VideoEncoder.isConfigSupported(conf)).supported)throw Error('AVC unsupported')
   const chunks=[],sizes=[],sync=[],times=[]
   let avcc,problem,n=0
   const encoder=new VideoEncoder({output:(chunk,meta)=>{
     if(meta.decoderConfig)avcc=Array.from(new Uint8Array(meta.decoderConfig.description))
     const data=new Uint8Array(chunk.byteLength);chunk.copyTo(data)
     chunks.push(data);sizes.push(data.length);times.push(chunk.timestamp)
     if(chunk.type==='key')sync.push(sizes.length)
   },error:e=>problem=e})
   encoder.configure(conf)
   const bytes=blob=>new Promise(resolve=>{
     const reader=new FileReader()
     reader.onload=()=>resolve(reader.result.split(',')[1])
     reader.readAsDataURL(blob)
   })
   const hold=k=>direct.input(k,true),up=k=>direct.input(k,false)
   const tap=k=>{hold(k);up(k)}
   window.take=async(name,frames,stride)=>{
     const cuts={
       portrait:()=>direct.go(0,12,-.19,.028,2.85,16.5,true),
       walk:()=>direct.go(0,12,0,.012,5.25,16.75),
       arcade:()=>direct.go(0,154,Math.PI,.01,5.22,17.1),
       rain:()=>direct.go(0,157,Math.PI,-.03,5.48,20.68),
       bolt:()=>{direct.combat('magic',15,-Math.PI/6,17.55);direct.freeze(2.6)},
       staff:()=>{direct.combat('staff',3.4,-.48,16.88);direct.freeze(.69)},
       vault:()=>{direct.combat('sky',3.5,.18,17.06);direct.freeze(.68)},
       finale:()=>{direct.combat('magic',11,-.26,17.35);direct.freeze(1.1)},
       dusk:()=>direct.go(0,11,0,-.044,5.2,18.23)
     }
     cuts[name]()
     for(let i=0;i<33;i++)direct.step(false)
     const start=n
     let still
     for(let i=0;i<frames;i++){
       window.playhead=n/fps
       const u=i/frames
       if(name==='portrait')direct.lens(-.19+.49*u,2.85+.92*u)
       if(name==='walk'){if(i===1)hold('KeyW');if(i===44)hold('ShiftLeft');if(i===85)tap('Space')}
       if(name==='arcade'||name==='rain'){
         if(i===0)hold('KeyW')
         if(name==='rain'&&i===6)hold('ShiftLeft')
       }
       if(name==='bolt'){
         if(i===6)hold('KeyC')
         if(i===39)hold('Digit1')
         if(i===90){up('Digit1');tap('Digit2')}
         if(i===122){up('KeyC');hold('KeyA');tap('KeyF')}
         if(i===155)up('KeyA')
         if(i===170)tap('Digit4')
       }
       if(name==='staff'||name==='vault'){
         const chain=name==='staff'?{6:2,21:1,43:1,62:3,111:4}:{6:2,16:1,35:3,60:4,105:5}
         if(chain[i])tap('Digit'+chain[i])
       }
       if(name==='finale'){
         if(i===4)hold('KeyC')
         if(i===22)tap('Digit2')
         if(i===54){up('KeyC');tap('Digit5')}
         if(i===97){hold('KeyD');tap('KeyF')}
         if(i===129)up('KeyD')
         if(i===131)tap('Digit1')
       }
       if(name==='dusk')direct.lens(-.042*u,5.3+u*1.5,17.7+u*1.53)
       const render=i%stride===0
       direct.step(render)
       if(!render)continue
       const frame=new VideoFrame(canvas,{timestamp:Math.round(n*1e6/fps)})
       encoder.encode(frame,{keyFrame:n===start||n%120===0})
       frame.close();n++
       if(i===Math.floor(frames*.47/stride)*stride)still=canvas.toDataURL('image/jpeg',.93).split(',')[1]
       if(encoder.encodeQueueSize>3)await encoder.flush()
       if(problem)throw problem
     }
     await encoder.flush()
     if(n!==sizes.length)throw Error('Frames '+n+' encoded '+sizes.length)
     return {still,n,state:direct.see(),data:await bytes(new Blob(chunks.splice(0)))}
   }
   window.finishTake=async()=>{
     encoder.close()
     const samples=(await mix.startRendering()).getChannelData(0).slice(0,n*48000/fps)
     const pcm=new Int16Array(samples.length)
     for(let i=0;i<samples.length;i++)pcm[i]=Math.round(32767*Math.tanh(2.5*samples[i])*Math.min(1,i/2400,(samples.length-i)/14400))
     return {width,height,fps,sizes,times,sync,avcc,sound:await bytes(new Blob([pcm]))}
   }
   return [conf,!!window.mix]
 },{width,height,fps}))
 const segments={portrait:132,walk:148,arcade:211,rain:133,bolt:211,staff:148,vault:154,finale:175,dusk:133}
 const stride=Number(process.env.REEL_STRIDE||1)
 for(const [name,len] of Object.entries(segments)){
   const {data,still,state,n}=await page.evaluate(args=>window.take(...args),[name,len,stride])
   console.log(name,n,state.map(v=>typeof v==='number'?+v.toFixed(2):v))
   await writeFile(join(folder,name+'.jpg'),Buffer.from(still,'base64'))
   await writeFile(join(folder,name+'.h264'),Buffer.from(data,'base64'))
   assert.deepEqual(errors,[])
 }
 const {sound,...info}=await page.evaluate(()=>window.finishTake())
 await writeFile(join(folder,'foley.pcm'),Buffer.from(sound,'base64'))
 await writeFile(join(folder,'edit.json'),JSON.stringify({...info,order:Object.keys(segments)}))
 }finally{await browser.close()}
}
