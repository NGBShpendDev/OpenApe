// Isolated local Chrome. Simulate identical inputs at 60 Hz, render each step on
// a real animation callback and measure wall time, including waiting for GPU work.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
if(!process.env.NODE_TEST_CONTEXT)await run()
async function run(){
 const {default:puppeteer}=await import(process.env.PUPPETEER_CORE||'puppeteer-core')
 const browser=await puppeteer.launch({headless:true,executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--no-first-run','--no-default-browser-check','--enable-gpu',...(process.env.UNLOCKED?['--disable-frame-rate-limit','--disable-gpu-vsync']:[])]})
 try{
  const src=(await readFile('main.js','utf8')).replace('requestAnimationFrame(frame)','').replace('frame(0);',`
   frame(0);
   window.workload=async(name,n)=>{
    save.worldTime=655
    keys.clear()
    teleport(0,12)
    iframe=120;save.dragonManual=true
    pitch=.14;zoom=arm=5.6
    const village=name==='village',fight=name==='battle'
    if(village){
     teleport(0,161);yaw=Math.PI;keys.add('KeyW');keys.add('ShiftLeft')
    }else if(fight){
     teleport(-270,9);yaw=0
     const boss=enemies.find(o=>o.boss===1)
     resetEnemy(boss);boss.cd=.15;boss.hp=boss.max*.4;boss.angry=15
     const group=ecology.groups.filter(g=>g.members.length).slice(0,6).map(g=>g.members[0])
     group.forEach((o,i)=>{
       o.dead=0;o.x=p.x+4.5*sin(i*Math.PI/3);o.z=p.z-4+3*cos(i*Math.PI/3)
       o.roam.pack.sample=q=>{q.x=o.x;q.z=o.z;q.yaw=0}
       o.roam.pack.attackAt=0
       Object.assign(o.roam.goal,{x:o.x,z:o.z})
       resetEnemy(o);o.cd=.1;o.angry=15
     })
     keys.add('Digit1')
    }else{
     teleport(0,68);rideOn(3);yaw=0;pitch=.28
     alt=sky.alt=14;p.y+=alt;sky.air=1
     keys.add('KeyW');keys.add('ShiftLeft')
    }
    for(let i=0;i<9;i++)advance(1/60)
    const gpu=renderer.getContext(),ext=gpu.getExtension('WEBGL_debug_renderer_info')
    const query=gpu.getExtension('EXT_disjoint_timer_query_webgl2'),gpuTimes=[],pending=[]
    const adapter=ext?gpu.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown'
    const data=[],start=p.clone(),info=renderer.info
    let prior=0,burst=0,peak=0
    info.autoReset=false
    for(let i=0;i<n+20;i++){
     await new Promise(requestAnimationFrame)
     const now=performance.now()
     if(fight&&i===50)handle('Digit2')
     if(!fight&&!village&&i===85)handle('KeyE')
     advance(1/60)
     const submit=performance.now()
     info.reset()
     const q=query&&gpu.createQuery()
     if(q)gpu.beginQuery(query.TIME_ELAPSED_EXT,q)
     const before=info.programs.length,oldTextures=info.memory.textures
     draw(t,p)
     if(q){gpu.endQuery(query.TIME_ELAPSED_EXT);pending.push(q)}
     const end=performance.now()
     if(window.tracePace&&(before!==info.programs.length||end-submit>20||oldTextures!==info.memory.textures)){
       const programs=info.programs.slice(before).map(x=>x.name+' '+x.type+' '+x.id)
       console.log(name,i,Math.round(end-submit)+'ms',info.memory.textures-oldTextures+' textures',programs.join(', '))
     }
     while(pending.length&&gpu.getQueryParameter(pending[0],gpu.QUERY_RESULT_AVAILABLE)){
       const job=pending.shift()
       if(!gpu.getParameter(query.GPU_DISJOINT_EXT))gpuTimes.push(gpu.getQueryParameter(job,gpu.QUERY_RESULT)*.000001)
       gpu.deleteQuery(job)
     }
     if(i>=20)data.push([now-prior,submit-now,end-submit,info.render.calls,info.render.triangles])
     else if(i)burst=max(burst,now-prior)
     peak=max(peak,enemies.filter(e=>e.o.visible&&e.pos.distanceTo(p)<18).length)
     prior=now
    }
    info.autoReset=true
    keys.clear()
    for(const job of pending)gpu.deleteQuery(job)
    const sorted=gpuTimes.slice(20).sort((a,b)=>a-b)
    return {adapter,gpu:[.5,.95].map(x=>Number(sorted[Math.floor(x*sorted.length)]?.toFixed(2))),scale:scene.userData.resolutionScale,programs:info.programs.length,px:[gpu.drawingBufferWidth,gpu.drawingBufferHeight],dist:Math.round(start.distanceTo(p)),peak,burst:Math.round(burst),data}
   }`)
  for(const low of process.env.PACE_LOW?[1]:[0]){
   const ctx=await browser.createBrowserContext(),page=await ctx.newPage(),errors=[]
   page.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,350))})
   page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
   page.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(-500));console.error(errors.at(-1))}})
   if(process.env.TRACE_PACE){
    page.on('console',m=>{if(m.type()==='log')console.log(m.text())})
    await page.evaluateOnNewDocument(()=>window.tracePace=true)
   }
   const ultra=!low&&process.env.PACE_ULTRA==='1'
   await page.setViewport(ultra?{width:2560,height:1440}:{width:1600,height:900})
   let terrainWorker=false
   page.on('workercreated',w=>{if(w.url().endsWith('/terrain-worker.js'))terrainWorker=true})
   await page.evaluateOnNewDocument(()=>{
    performance.setResourceTimingBufferSize(2200)
    localStorage.setItem('openape.mudtopia.1',JSON.stringify({dragon:{hatched:true,element:'fire',bond:80}}))
   })
   await page.setRequestInterception(true)
   page.on('request',r=>r.url().endsWith('/main.js')?r.respond({contentType:'text/javascript',body:src}):r.continue())
   await page.goto('http://127.0.0.1:'+(process.env.PORT||4173)+'/?low='+low+(ultra?'&ultra=1':''))
   await page.waitForFunction(()=>!!document.querySelector('#play')?.onclick)
   console.log('Idle callback ms',await page.evaluate(async()=>{
    const s=performance.now()
    for(let i=0;i<32;i++)await new Promise(requestAnimationFrame)
    return +((performance.now()-s)/32).toFixed(2)
   }))
   const t=Date.now()
   await page.click('#play')
   await page.waitForFunction(()=>window.workload&&document.querySelector('#titleScreen').hidden||!document.querySelector('#retry').hidden,{timeout:90000})
   assert.deepEqual(errors,[])
   console.log('Terrain worker',terrainWorker)
   console.log('Cold',Date.now()-t,'ms',await page.evaluate(()=>Math.round(performance.getEntriesByType('resource').reduce((n,r)=>n+r.encodedBodySize,0)/1024)),'KiB')
   for(const name of ['village','battle','flight']){
    const {data,...meta}=await page.evaluate(n=>workload(n,180),name)
    const mean=i=>+(data.reduce((s,row)=>s+row[i],0)/data.length).toFixed(2)
    const stats=i=>[.5,.95,.99].map(f=>+data.map(a=>a[i]).sort((a,b)=>a-b)[Math.ceil(f*data.length)-1].toFixed(2))
    console.log(name,JSON.stringify({...meta,fps:+(1000/mean(0)).toFixed(1),frame:stats(0),overBudget:data.filter(a=>a[0]>1000/60).length,late:data.filter(a=>a[0]>22).length,simulation:stats(1),render:stats(2),calls:mean(3),triangles:mean(4)}))
    assert.ok(name==='battle'?meta.peak>=5:meta.dist>4,name)
    assert.deepEqual(errors,[])
    if(process.env.QA_SHOTS)await page.screenshot({path:join(process.env.QA_SHOTS,name+'.jpg'),quality:95})
   }
   await ctx.close()
  }
 }finally{await browser.close()}
}
