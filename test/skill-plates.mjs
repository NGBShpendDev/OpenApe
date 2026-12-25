// Render still skill cards from real combat contact poses in a temporary slot.
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {join} from 'node:path'
if(!process.env.NODE_TEST_CONTEXT)await plates()
async function plates(){
 const out=process.env.PLATES||'art/skills'
 await mkdir(out,{recursive:true})
 const {default:puppeteer}=await import(process.env.PUPPETEER_CORE||'puppeteer-core')
 const browser=await puppeteer.launch({headless:true,executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--enable-unsafe-swiftshader','--no-first-run','--no-default-browser-check']})
 try{
  const page=await browser.newPage()
  page.on('pageerror',e=>console.error(e.stack))
  await page.setViewport({width:640,height:352})
  const source=await readFile('main.js','utf8')
  const body=source.replace('requestAnimationFrame(frame)','').replace('frame(0);',`
   window.tradePlate=id=>{
    dragon.skip()
    save.worldTime=40*17.8
    Object.assign(save,{fish:200,logs:200,herbs:200,meals:200})
    const site=sites.find(s=>s.type===id)
    if(!site)return
    const x=site.x,z=site.z
    teleport(x,z+1.6)
    yaw=0
    for(let i=0;i<32;i++)advance(.025)
    action(site)
    for(let i=0;i<24;i++)advance(.025)
    const r=id==='construction'?8.5:4.3
    camera.position.set(x+r*.69,p.y+2.15,z+1+r*.61)
    if(id==='cooking')camera.position.set(x-3.7,p.y+2.35,z+2.25)
    if(id==='construction')camera.position.set(x-4,p.y+3.3,z+5.3)
    camera.lookAt(x,p.y+1.08,z+.65)
    camera.fov=40;camera.updateProjectionMatrix()
    renderer.shadowMap.needsUpdate=true
    draw(t,p)
    return renderer.domElement.toDataURL('image/webp',.88)
   }
   window.plate=(id,slot)=>{
    const e=enemies.find(e=>e.seal===1)
    const tick=n=>{for(let i=0;i<n;i++)advance(.025)}
    dragon.skip()
    save.worldTime=40*17.25
    save.dragonManual=true
    teleport(e.x,e.z)
    fighting.reset()
    resetEnemy(e);e.hp=e.max=5000;e.cd=100;e.stunned=t+60
    const drake=id==='dragon',special=slot>5
    const d=drake?7:id==='magic'||id==='elements'?5:2.8
    yaw=0;p.set(e.x,floor(e.x,e.z+d),e.z+d);lock(e)
    hp=50;quiet=100;mana=stamina=100;cool.fill(0)
    if(!drake)fighting.equip(id)
    tick(22)
    if(special){
      const record=drake||id==='magic'?save.skills[id]:save.schools[id]
      record.learned=[0,1,3,5,10,11,18,19];record.ultimate=slot
      if(drake)for(let i=0;i<4;i++)damage(e,8,1,{amount:1,color:starter.tint})
      else for(let i=0;i<5;i++)fighting.credit(id)
    }
    handle(drake?'Digit6':special?'KeyZ':'Digit'+slot)
    if(drake){
      const before=e.hp
      for(let i=0;i<60&&before===e.hp;i++)tick(1)
      tick(5)
    }else if(id==='magic'&&!special)tick([0,12,20,21,20,17][slot])
    else tick(Math.round(40*(fighting.action?.beats[0]??.5))+5)
    const s=slot===19?-1:1
    const width=drake?8:special?6.9:5.1
    camera.position.set(e.x+s*width*.75,p.y+(special?2.7:1.74),e.z+d+width*.56)
    camera.lookAt(e.x,p.y+(drake?2:1.35),e.z+d*.53)
    camera.fov=39;camera.updateProjectionMatrix()
    renderer.shadowMap.needsUpdate=true
    draw(t,p)
    return renderer.domElement.toDataURL('image/webp',.88)
   };frame(0);`)
  await page.setRequestInterception(true)
  page.on('request',r=>r.url().endsWith('/main.js')?r.respond({contentType:'text/javascript',body}):r.continue())
  for(const line of ['fire','ice','dark']){
   if(process.env.LINE&&line!==process.env.LINE)continue
   await page.goto('http://127.0.0.1:'+(process.env.PORT||4173)+'/?low=0',{waitUntil:'networkidle0'})
   await page.click('[data-element='+line+']');await page.click('#play')
   await page.waitForFunction(()=>window.plate&&document.querySelector('#titleScreen').hidden,{timeout:65000})
   if(line==='fire'&&(!process.env.ONLY||process.env.ONLY==='trades')){
    for(const id of ['fishing','foraging','cooking','taming','construction','woodcutting']){
     const data=await page.evaluate(id=>window.tradePlate(id),id)
     if(!data)throw Error('Missing site '+id)
     await writeFile(join(out,id+'.webp'),Buffer.from(data.split(',')[1],'base64'))
    }
   }
   const roster={magic:[1,2,3,4,5],staff:[1,3,4,5],elements:[1,2,3,4,5],warden:[1,2,4],sky:[1,2,3,4]}
   if(line!=='fire')for(const id in roster)delete roster[id]
   roster.dragon=[]
   for(const [id,keys] of Object.entries(roster)){
    if(process.env.ONLY&&id!==process.env.ONLY)continue
    for(const slot of [...keys,18,19]){
     const data=await page.evaluate((id,slot)=>window.plate(id,slot),id,slot)
     const name=(id==='dragon'?line:id)+'-'+slot+'.webp'
     await writeFile(join(out,name),Buffer.from(data.split(',')[1],'base64'))
     console.log(name,data.length)
    }
   }
  }
 }finally{await browser.close()}
}
