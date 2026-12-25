import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile,mkdir} from 'node:fs/promises'
import {join} from 'node:path'

// Free Flight uses a disposable journey. Only the test page exposes the rig.
test('Dragon pads follow a hillside through stride, sprint and landing',{
 timeout:180000,skip:process.env.NODE_TEST_CONTEXT?'Run directly with node test/footing.mjs':false
},async()=>{
 const {default:puppeteer}=await import(process.env.PUPPETEER_CORE||'puppeteer-core')
 const browser=await puppeteer.launch({headless:true,executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--no-first-run','--no-default-browser-check','--enable-unsafe-swiftshader']})
 const output=process.env.QA_SHOTS
 if(output)await mkdir(output,{recursive:true})
 try{
   const body=(await readFile('main.js','utf8')).replace('requestAnimationFrame(frame)','').replace(' frame(0);',`
    {
    const rig=dragon.root
    let skin
    rig.traverse(o=>{if(o.isSkinnedMesh&&o.geometry.attributes.position.count>(skin?.geometry.attributes.position.count||0))skin=o})
    const {skinIndex,skinWeight,position}=skin.geometry.attributes
    const pads=dragon.feet.map(({paw})=>{
      const id=skin.skeleton.bones.indexOf(paw),ids=[]
      for(let i=0;i<position.count;i++)for(let j=0;j<4;j++){
        if(skinIndex.getComponent(i,j)===id&&skinWeight.getComponent(i,j)>.4)ids.push(i)
      }
      return ids
    })
    const probe=v()
    function report(){
      rig.updateMatrixWorld(true)
      return dragon.feet.map((leg,i)=>{
        let low=Infinity
        for(const k of pads[i]){
          skin.localToWorld(skin.applyBoneTransform(k,probe.fromBufferAttribute(position,k)))
          low=Math.min(low,probe.y-floor(probe.x,probe.z))
        }
        const q=leg.paw.localToWorld(leg.pad.clone())
        return {w:leg.weight,gap:low/rig.scale.x,drift:q.distanceTo(leg.target)/rig.scale.x,x:q.x,z:q.z,name:leg.name,
          lift:leg.lift,target:leg.target.y,ground:floor(q.x,q.z),body:p.y,tilt:rig.children[0].rotation.x}
      })
    }
    const tick=n=>{for(let i=0;i<n;i++)advance(1/60)}
    window.footTest={
      start(){
        save.worldTime=16.4*40
        let score=-Infinity,spot
        for(let x=-117;x<117;x+=2)for(let z=-117;z<117;z+=2){
          const y=floor(x,z)
          if(y<1||world.solids.some(s=>hypot(x-s.x,z-s.z)<7+(s.r||0)))continue
          const grade=(floor(x,z+2)-floor(x,z-2))/4,bank=(floor(x+2,z)-floor(x-2,z))/4
          const rank=-abs(grade-.235)-abs(bank-.12)-abs(floor(x,z+3)+floor(x,z-3)-2*y)*.17
          if(rank>score){score=rank;spot={x,z,y,grade,bank}}
        }
        if(!spot)throw Error('no hillside')
        const {x,y,z}=spot
        p.set(x,y,z);sky.alt=alt=sky.air=0;yaw=PI;hero.root.rotation.y=0
        tick(85)
        return {spot,pads:report(),pitch:rig.children[0].rotation.x,bank:-rig.children[0].rotation.z}
      },
      go(n,actions){
        keys.clear();for(const k of actions)keys.add(k)
        const result=[]
        for(let i=0;i<n;i++){
          tick(1)
          if(sky.contact)keys.clear()
          if(i%3===0||sky.contact)result.push({alt,contact:sky.contact,pads:report()})
        }
        return result
      },
      view(side){
        const s=rig.scale.x
        camera.position.copy(p).add(v(side?6.3:3,side?1.38:2.3,side?1:-5.8).multiplyScalar(s))
        camera.lookAt(p.x,p.y+1.37*s,p.z)
        camera.fov=37;camera.updateProjectionMatrix();draw(t,p)
      }
    }
    }
    frame(0);`)
   for(const kind of (process.env.KINDS||'fire,ice,dark').split(',')){
     const page=await browser.newPage(),errors=[]
     page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)})
     page.on('response',r=>{if(r.status()>=400)console.error(r.status(),r.url())})
     page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,300))})
     await page.evaluateOnNewDocument(()=>{
       const log=console.error
       console.error=(err,...args)=>log(err?.stack||err,...args)
     })
     await page.setRequestInterception(true)
     page.on('request',r=>r.url().endsWith('/main.js')?r.respond({contentType:'text/javascript',body}):r.continue())
     await page.setViewport({width:1280,height:800})
     await page.goto('http://127.0.0.1:'+(process.env.PORT||4173)+'/?flight='+kind+(kind==='dark'?'&low=1':''))
     await page.waitForFunction(()=>window.footTest&&document.querySelector('#titleScreen').hidden||!document.querySelector('#retry').hidden,{timeout:48000})
     await page.keyboard.press('g')
     const shot=async(name,side=true)=>{
       if(!output)return
       await page.evaluate(side=>footTest.view(side),side)
       await page.screenshot({path:join(output,kind+'-'+name+'.jpg'),quality:93})
     }
     const start=await page.evaluate(()=>footTest.start())
     console.log(kind,'slope',start.spot.grade,start.pitch,start.pads.map(p=>+p.gap.toFixed(4)))
     await shot('slope')
     await shot('rear',false)
     const go=async(n,...keys)=>page.evaluate((n,k)=>footTest.go(n,k),n,keys)
     const walk=await go(23,'KeyW')
     await shot('step')
     const run=await go(41,'KeyW','ShiftLeft')
     await shot('run',false)
     await go(68,'Space')
     const land=await go(190,'KeyC','KeyS')
     const touch=land.findIndex(f=>f.contact)
     const metrics=frames=>{
       const planted=frames.flatMap(f=>f.pads).filter(p=>p.w>.98)
       const gaps=planted.map(p=>Math.abs(p.gap)).sort((a,b)=>a-b)
       return [planted.length,gaps[Math.floor(gaps.length*.9)],Math.max(...gaps),Math.max(...planted.map(p=>p.drift))]
     }
     console.log(kind,'walk/run/land',JSON.stringify([metrics(walk),metrics(run),metrics(land.slice(touch))]))
     console.log('worst',JSON.stringify(run.flatMap(f=>f.pads).filter(p=>p.w>.98).sort((a,b)=>Math.abs(b.gap)-Math.abs(a.gap))[0]))
     assert(start.spot.grade>.12&&start.pitch>.10)
     assert(start.pads.every(p=>p.w===1&&Math.abs(p.gap)<.04))
     assert(touch>=0)
     for(const samples of [walk,run,land.slice(touch)]){
       const [count,p90,worst,drift]=metrics(samples)
       assert(count>=10&&p90<.056&&worst<.10&&drift<.09)
     }
     assert(land.some(f=>f.alt>2&&f.pads.every(p=>p.w===0)))
     console.log('settled',land.at(-1).pads.map(p=>[+p.w.toFixed(2),+p.gap.toFixed(3)]))
     assert(land.at(-1).pads.every(p=>p.w>.98&&Math.abs(p.gap)<.04))
     assert.deepEqual(errors,[])
     await page.close()
   }
 }finally{await browser.close()}
})
