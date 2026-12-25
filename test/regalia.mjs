// Repeatable travel and render workload, isolated from normal saves.
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
import assert from 'node:assert/strict'

async function check(){
 const {default:puppeteer}=await import(process.env.PUPPETEER_CORE||'puppeteer-core')
 const browser=await puppeteer.launch({headless:true,executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--enable-unsafe-swiftshader','--no-first-run']})
 try{
  const src=(await readFile('main.js','utf8')).replace('function frame(now){','function frame(now){if(inspecting)return;').replace('frame(0);',`
   let inspecting=false
   window.inspect=(name)=>{
    inspecting=true
    const player=name==='gear',pet=name==='drake'
    const e=enemies.find(e=>e.id===name)
    if(player||pet)trip(167,0,Math.PI/2,16,.04,6)
    else trip(e.x+4,e.z+4,-.78,16.2,.04,5)
    const actor=player?hero.root:pet?dragon.root:e.o
    if(player)hero.equip({outfit:'snow',weapon:'frost'})
    actor.updateMatrixWorld(true)
    const pos=actor.getWorldPosition(new T.Vector3())
    const h=player?2.12:pet?1.51:e.h
    const target=pet?actor.getObjectByName('Skull').getWorldPosition(new T.Vector3()):pos.clone().add(new T.Vector3(0,h*.63,0))
    const offset=new T.Vector3(.44,pet?.25:.07,pet?.96:1.21).applyQuaternion(actor.quaternion)
    camera.position.copy(target).addScaledVector(offset,h)
    camera.lookAt(target)
    draw(t,p)
    return !!actor.getObjectByName(player?'QuillGuard':pet?'Diadem':'Aegis')
   }
   window.trip=(x,z,a,h,tilt,dist)=>{
    teleport(x,z);yaw=a;pitch=tilt;zoom=arm=dist;hero.root.rotation.y=Math.PI-a
    save.worldTime=h*40;iframe=60
    for(let i=0;i<15;i++)advance(.04)
   }
   window.profile=()=>{
    const timings=[],sim=[],calls=[],tris=[],geo=new Map()
    const submit=renderer.renderBufferDirect
    renderer.info.autoReset=false
    for(let i=0;i<13;i++){
     let s=performance.now()
     advance(1/60)
     sim.push(performance.now()-s)
     renderer.info.reset()
     if(i===12)renderer.renderBufferDirect=function(cam,world,g,material,obj,...args){
      const key=[obj.name||obj.parent?.name||material.name||g.type,g.attributes.position?.count,cam.isOrthographicCamera?'ortho':''].join('/')
      geo.set(key,(geo.get(key)||0)+(g.index?.count||g.attributes.position?.count||0)*(obj.isInstancedMesh?obj.count:g.isInstancedBufferGeometry?g.instanceCount:1)/3)
      return submit.call(this,cam,world,g,material,obj,...args)
     }
     s=performance.now()
     draw(t,p)
     timings.push(performance.now()-s)
     calls.push(renderer.info.render.calls);tris.push(renderer.info.render.triangles)
    }
    renderer.renderBufferDirect=submit
    renderer.info.autoReset=true
    const med=a=>+a.slice(2,12).sort((a,b)=>a-b)[5].toFixed(2)
    const mean=a=>Math.round(a.reduce((x,y)=>x+y,0)/a.length)
    return [mean(calls),mean(tris),med(sim),med(timings),Math.max(...calls),Math.max(...tris),...Array.from(geo).sort((a,b)=>b[1]-a[1]).slice(0,9).map(([k,n])=>k+'='+Math.round(n/1000))]
   }
   frame(0);`)
  for(const low of [0,1]){
   const ctx=await browser.createBrowserContext(),page=await ctx.newPage(),errors=[]
   page.on('pageerror',e=>{console.error(e.stack?.slice(-640));errors.push(e.message)})
   page.on('response',r=>{if(r.status()>=400){console.error(r.url());errors.push(r.url())}})
   page.on('console',m=>{if(m.type()==='error'){console.error(m.text().slice(-800));errors.push(m.text().slice(-800))}})
   await page.setViewport({width:1280,height:800})
   await page.evaluateOnNewDocument(()=>{
    performance.setResourceTimingBufferSize(3000)
    localStorage.setItem('openape.mudtopia.1',JSON.stringify({dragon:{hatched:true,element:'fire',bond:65}}))
   })
   await page.setRequestInterception(true)
   page.on('request',r=>r.url().endsWith('/main.js')?r.respond({contentType:'text/javascript',body:src}):r.continue())
   await page.goto('http://127.0.0.1:'+(process.env.PORT||4173)+'/?low='+low)
   await page.waitForFunction(()=>!!document.querySelector('#play')?.onclick)
   const start=Date.now()
   await page.click('#play')
   await page.waitForFunction(()=>window.trip&&document.querySelector('#titleScreen').hidden||!document.querySelector('#retry').hidden,{timeout:90000})
   assert.deepEqual(errors,[])
   console.log('cold',low,Date.now()-start,await page.evaluate(()=>{
    const a=performance.getEntriesByType('resource').filter(r=>r.name.startsWith(location.origin))
    return [a.length,Math.round(a.reduce((n,r)=>n+r.encodedBodySize,0)/1024),a.sort((a,b)=>b.encodedBodySize-a.encodedBodySize).slice(0,10).map(r=>r.name.split('/').pop())]
   }))
   await page.addStyleTag({content:'#overlay,#bellCall{visibility:hidden!important}'})
   for(const [name,...pose] of [['mire',0,12,0,16.5,.124,5.6],['ash',-167,0,-Math.PI/2,16.6,.04,6],['ice',167,0,Math.PI/2,15.9,.04,6],['wild',0,167,Math.PI,17.8,.04,6],['night',0,-167,0,18.8,.04,6],['kiln',-248,0,-Math.PI/2,16,-.06,6],['glacier',248,0,Math.PI/2,16,-.06,6],['spore',0,248,Math.PI,16,-.06,6],['knight',-207,3,-2.4,16.6,.13,4.6],['kit',0,12,0,16.65,.26,3.5]]){
    await page.evaluate(a=>trip(...a),pose)
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
    console.log(name,low,JSON.stringify(await page.evaluate(()=>profile())))
    if(process.env.QA_SHOTS)await page.screenshot({path:join(process.env.QA_SHOTS,name+low+'.jpg'),quality:94})
    assert.deepEqual(errors,[])
   }
   if(process.env.QA_SHOTS)for(const id of ['ashknight','iceshard','shadeguard','hellhound','drake','gear']){
    assert.ok(await page.evaluate(id=>window.inspect(id),id))
    await page.screenshot({path:join(process.env.QA_SHOTS,id+low+'.jpg'),quality:94})
    assert.deepEqual(errors,[])
   }
   await ctx.close()
  }
 }finally{await browser.close()}
}
if(!process.env.NODE_TEST_CONTEXT)await check()
