// Isolated Chrome capture. Use a fixed simulation step, since shader compilation
// and video compression on a shared GPU must not change combat timing.
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import assert from 'node:assert/strict'
if(!process.env.NODE_TEST_CONTEXT)await shoot()

async function shoot(){
 const {default:puppeteer}=await import(process.env.PUPPETEER_CORE||'puppeteer-core')
 const folder=process.env.TAKES||'/private/tmp/mud-crown'
 await mkdir(folder,{recursive:true})
 const browser=await puppeteer.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,protocolTimeout:360000,args:['--no-first-run','--no-default-browser-check','--enable-unsafe-swiftshader']})
 try{
 const page=await browser.newPage(),errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)})
 page.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(-900));errors.push(m.text())}})
 page.on('response',r=>{if(r.status()>=400)console.log(r.status(),r.url())})
 const draft=!!process.env.DRAFT, pickup=process.env.PICKUP
 const height=Number(process.env.REEL_HEIGHT||1080),width=height*16/9,fps=60
 await page.setViewport({width,height})
 // Only the injected copy can stage a shot or step the clock.

 const stage=await readFile('test/crown-stage.js','utf8')
 const main=(await readFile('main.js','utf8')).replace('requestAnimationFrame(frame)','').replace('   draw(t,p)','   if(filming){window.cameraMove?.();draw(t,p)}').replace(' frame(0);',stage+'\n frame(0);')
 const audio=(await readFile('foley.js','utf8')).replace('ac=new AudioContext()','ac=window.mix=new OfflineAudioContext(1,48000*118,48000)').replaceAll('ac.currentTime','(window.playhead||0)').replaceAll("ac.state!=='running'","false").replace("if(ac.state==='suspended')ac.resume();","")
 await page.setRequestInterception(true)
 page.on('request',r=>{
   const js=r.url().endsWith('/main.js')?main:r.url().endsWith('/foley.js')?audio:null
   return js?r.respond({contentType:'text/javascript',body:js}):r.continue()
 })
 await page.evaluateOnNewDocument(()=>localStorage.setItem('openape.mudtopia.1',JSON.stringify({dragon:{hatched:true,element:'dark'}})))
 await page.goto('http://127.0.0.1:'+(process.env.PORT||4173)+'/',{waitUntil:'domcontentloaded'})
 await page.waitForFunction(()=>typeof document.querySelector('#play')?.onclick==='function')
 await page.click('#play')
 await page.waitForFunction(()=>window.crown&&document.querySelector('#titleScreen').hidden,{timeout:60000})
 assert.deepEqual(errors,[])
 console.log('Encoder',await page.evaluate(async({width,height,fps,draft})=>{
   await document.fonts.load("600 32px cinzel")
   const {decorate}=await import(location.origin+"/test/crown-overlay.js")
   const composite=document.createElement("canvas");composite.width=width;composite.height=height
   const ctx=composite.getContext("2d",{alpha:false})
   const canvas=document.getElementById('view')
   if(canvas.width!==width||canvas.height!==height)throw Error('Unexpected canvas '+canvas.width+'x'+canvas.height)
   const conf={codec:'avc1.64002a',width,height,bitrate:34000000,framerate:fps,latencyMode:'realtime',avc:{format:'avc'}}
   if(!(await VideoEncoder.isConfigSupported(conf)).supported)conf.codec='avc1.42002a'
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

   window.take=async(name,len,skip)=>{
     crown.begin(name)
     const first=n,prior=sizes.length,snapshots=[],report=[]
     let state,lastPhase,previous
     for(let i=0;i<len;i++){
       window.playhead=n/fps
       const render=!skip&&(!draft||i%45===0||(name==='root'&&i>640&&i<739&&i%6===0))
       state=crown.tick(name,i,len,render)
       if(state&&(lastPhase!==state.phase||state.hp!==previous||i%60===0)){
         lastPhase=state.phase;previous=state.hp
         report.push([i,state.phase,state.hp,state.hero,state.attack])
       }
       if(render){
         decorate(ctx,width,height,canvas,name,i,len,state)
         if(!draft){
           const frame=new VideoFrame(composite,{timestamp:Math.round(n*1e6/fps)})
           encoder.encode(frame,{keyFrame:(n-first)%30===0})
           frame.close()
           if(encoder.encodeQueueSize>3)await encoder.flush()
           if(problem)throw problem
         }
         if(draft||i%180===60||(name==='root'&&i===688))snapshots.push([i,composite.toDataURL('image/jpeg',draft?.8:.9).split(',')[1]])
       }
       n++
       if(state?.ended)break
     }
     await encoder.flush()
     if(!draft&&!skip&&n-first!==sizes.length-prior)throw Error('Frames '+(n-first)+' encoded '+(sizes.length-prior))
     return {snapshots,report,n,state,first,data:await bytes(new Blob(chunks.splice(0)))}
   }
   window.finishTake=async()=>{
     encoder.close()
     const samples=(await mix.startRendering()).getChannelData(0).slice(0,n*48000/fps)
     const pcm=new Int16Array(samples.length)
     for(let i=0;i<samples.length;i++)pcm[i]=Math.round(32767*Math.tanh(2.5*samples[i])*Math.min(1,i/2400,(samples.length-i)/14400))
     return {width,height,fps,sizes,times,sync,avcc,sound:await bytes(new Blob([pcm]))}
   }
   return [conf,!!window.mix]
 },{width,height,fps,draft}))

 const segments={spire:330,face:240,run:159,court:226,rain:152,grove:211,root:1500,winter:214,embers:250,king:3370,coda:329}
 if(pickup)assert.ok(Object.hasOwn(segments,pickup)&&process.env.TAKES,'Use a valid shot and separate TAKES directory')
 const cuts={}
 for(const [name,len] of Object.entries(segments)){
   const skip=!!pickup&&pickup!==name
   const {data,snapshots,state,n,report,first}=await page.evaluate(args=>window.take(...args),[name,len,skip])
   if(skip)continue
   console.log(name,n-first,state&&[state.phase,state.hp,state.hero,state.ended])
   cuts[name]=[first,n]
   for(const [id,still] of snapshots)await writeFile(join(folder,name+'-'+id+'.jpg'),Buffer.from(still,'base64'))
   if(report.length)await writeFile(join(folder,name+'.json'),JSON.stringify(report))
   if(!draft)await writeFile(join(folder,name+'.h264'),Buffer.from(data,'base64'))
   assert.deepEqual(errors,[])
   if(state&&!draft)assert.ok(state.ended)
   if(pickup)break
 }
 if(draft)return
 const {sound,...info}=await page.evaluate(()=>window.finishTake())
 if(pickup){
   const [first,last]=cuts[pickup]
   const pcm=Buffer.from(sound,'base64').subarray(first*1600,last*1600)
   info.times=info.times.map((_,i)=>Math.round(i*1e6/fps))
   cuts[pickup]=[0,last-first]
   await writeFile(join(folder,'foley.pcm'),pcm)
 }else await writeFile(join(folder,'foley.pcm'),Buffer.from(sound,'base64'))
 await writeFile(join(folder,'edit.json'),JSON.stringify({...info,cuts,order:Object.keys(segments)}))
 }finally{await browser.close()}
}
