// Run directly. QA state and combat fixtures live only in the temporary browser.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile,readdir,writeFile,mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import {arts,gates,sourceOf,isCombat} from '../branch-arts.js'
import {skillsXP,styleXP} from '../experience.js'

test('Strike with every branch art, train gates and change the two slots in Chrome',{
 skip:!!process.env.NODE_TEST_CONTEXT,timeout:280000
},async()=>{
 const {default:puppeteer}=await import(process.env.PUPPETEER_CORE||'puppeteer-core')
 const browser=await puppeteer.launch({headless:true,executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--enable-unsafe-swiftshader','--no-first-run','--no-default-browser-check']})
 try{
   const page=await browser.newPage(),errors=[]
   page.on('response',r=>{if(r.status()>=400)console.error(r.status(),r.url())})
   page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)})
   page.on('console',m=>{if(m.type()==='error'){console.error(m.text().slice(0,260));errors.push(m.text())}})
   // The three bloodlines reload the game. Keep their JS modules on one
   // revision even if the shared working tree changes between launches.
   const scripts=new Map()
   for(const name of await readdir('.')){
     if(name.endsWith('.js'))scripts.set('/'+name,await readFile(name,'utf8'))
   }
   const body=scripts.get('/main.js').replace('requestAnimationFrame(frame)','').replace('frame(0);',`
   window.qa={save,book,skills,fighting,dragon,
    strike(id,style,skill,key,side,gate,xp,plate){
      const e=enemies.find(e=>e.seal===1)
      const tick=n=>{for(let i=0;i<n;i++)advance(.025)}
      dragon.skip();save.worldTime=40*17.18;save.dragonManual=true
      teleport(e.x,e.z)
      resetEnemy(e);e.hp=e.max=5000;e.cd=100;e.stunned=t+60
      const record=save.skills[skill]||save.schools[skill]
      record.xp=xp;record.learned=[0,gate]
      fighting.equip(style)
      if(!fighting.arts.equip(id,side))throw Error('Cannot equip '+id+side)
      const m=fighting.arts.equipped(key===9)
      const d=m.remote||m.travel||m.shape==='line'?5.8:2.85
      yaw=0;p.set(e.x,floor(e.x,e.z+d),e.z+d);lock(e)
      hp=50;quiet=90;mana=stamina=100;cool.fill(0)
      tick(15)
      const old=record.xp
      handle('Digit'+key)
      const a=fighting.action
      if(!a?.m.art||a.m.name!==m.name)throw Error('Missing '+m.name+' '+document.querySelector('#toast').textContent)
      tick(Math.round(m.beats.at(-1)*40)+4)
      if(!a.landed||e.hp>=5000)throw Error('Missed '+m.name+' '+[a.age,e.hp,p.distanceTo(e.pos),a.beat])
      if(a.beat!==m.beats.length)throw Error('Wrong beats '+m.name)
      if(record.xp<=old)throw Error('Missing XP '+m.name)
      const result={name:m.name,damage:5000-e.hp,rank:m.rank}
      if(plate){
        if(m.field)tick(5)
        const width=m.travel?5.2:m.remote||m.shape==='line'?7:5.9
        const sign=side===2?-1:1
        camera.position.set(p.x+sign*width*.74,p.y+2.35,p.z+width*.57)
        camera.lookAt(p.x,Math.max(e.pos.y,p.y)+1.35,(p.z+e.z)*.5)
        camera.fov=40;camera.updateProjectionMatrix()
        renderer.shadowMap.needsUpdate=true
        draw(t,p)
        result.image=renderer.domElement.toDataURL('image/webp',.84)
      }
      tick(23)
      handle('Digit'+key)
      if(fighting.action)throw Error('Cooldown bypass '+m.name)
      return result
    },
    redraw(){draw(t,p)},
    pair(){
      const e=enemies.find(e=>e.seal===1)
      teleport(e.x,e.z+5);resetEnemy(e);e.hp=e.max=5000;e.stunned=t+60;e.cd=100
      const tick=n=>{for(let i=0;i<n;i++)advance(.025)}
      fighting.equip('elements')
      save.schools.elements.learned=[0,5];save.skills.fishing.learned=[0,1]
      save.schools.elements.xp=1602;save.skills.fishing.xp=1602
      fighting.arts.equip('elements',1);fighting.arts.equip('fishing',0)
      mana=stamina=100;lock(e);tick(10)
      handle('Digit9');tick(26)
      if(!(e.soaked>t))throw Error('Harpoon did not soak')
      const start=e.hp
      handle('Digit8');tick(45)
      if(!fighting.artCooldown(0)||!fighting.artCooldown(1))throw Error('Missing shared slot cooldowns')
      const dmg=start-e.hp
      if(dmg<180)throw Error('Storm Relay did not conduct '+dmg)
      // Already one style hit. The next two should release a wet-damage echo.
      fighting.credit('elements',false,0,e.pos)
      const before=e.hp
      fighting.credit('elements',false,0,e.pos)
      if(before-e.hp!==32)throw Error('Wet echo damage '+(before-e.hp))
      return [dmg,before-e.hp]
    },
    prep(){
      const e=enemies.find(e=>e.seal===1)
      teleport(e.x,e.z+4);resetEnemy(e);e.stunned=t+30
      fighting.equip('magic')
      for(const k of ['magic','fishing']){save.skills[k].xp=1602;save.skills[k].learned=[0,1,5,3]}
      fighting.arts.equip('magic',0);fighting.arts.equip('fishing',0)
      for(let i=0;i<40;i++)advance(.025)
      draw(t,p)
    }
   };frame(0);`)
   await page.setRequestInterception(true)
   scripts.set('/main.js',body)
   scripts.set('/scene.js',scripts.get('/scene.js').replace('antialias:false','antialias:false,preserveDrawingBuffer:true'))
   page.on('request',r=>{
     const script=scripts.get(new URL(r.url()).pathname)
     return script?r.respond({contentType:'text/javascript',body:script}):r.continue()
   })
   const plates=process.env.PLATES
   if(plates)await mkdir(plates,{recursive:true})
   const shot=async name=>{
     if(process.env.QA_SHOTS)await page.screenshot({path:join(process.env.QA_SHOTS,'branch-'+name+'.jpg'),quality:94})
   }
   const levels=(process.env.LEVELS||'3,5,10').split(',').map(Number)
   for(const line of ['fire','ice','dark']){
     if(process.env.LINE&&line!==process.env.LINE)continue
     await page.setViewport({width:plates?640:1280,height:plates?352:720})
     await page.goto('http://127.0.0.1:'+(process.env.PORT||4173)+'/?low='+(process.env.LOW||'1'),{waitUntil:'networkidle0'})
     await page.evaluate(()=>localStorage.removeItem('openape.mudtopia.1'))
     await page.click('[data-element='+line+']');await page.click('#play')
     await page.waitForFunction(()=>window.qa&&document.querySelector('#titleScreen').hidden,{timeout:80000})
     for(const id in arts){
       const source=sourceOf(id)
       if(source==='dragon'?line!==id:line!=='fire')continue
       if(process.env.ONLY&&id!==process.env.ONLY)continue
       for(let side=0;side<3;side++){
         const damage=[]
         for(const lv of levels){
           const field=!isCombat(id),xp=(field||id==='magic'?skillsXP:styleXP)[lv-1]
           const result=await page.evaluate(args=>qa.strike(...args),[id,field?'staff':id,source,field?9:8,side,gates[side],xp,!!plates&&lv===10])
           assert.equal(result.name,arts[id][side].name)
           assert.equal(result.rank,lv>=10?3:lv>=5?2:1)
           damage.push(result.damage)
           if(result.image)await writeFile(join(plates,id+'-'+side+'.webp'),Buffer.from(result.image.split(',')[1],'base64'))
         }
         console.log(id,side,damage.join('/'))
       }
     }
     if(line!=='fire')continue
     console.log('Harpoon → Storm Relay → echo',await page.evaluate(()=>qa.pair()))
     await page.setViewport({width:1440,height:900})
     await page.evaluate(()=>qa.prep())
     await shot('hud')
     await page.evaluate(()=>qa.skills.focus('magic'))
     await page.click('.artSelectors [data-jump="5"]')
     await page.click('[data-bind-art="1"]')
     await page.evaluate(()=>document.querySelector('.skillPlate img').decode())
     await shot('atlas')
     await page.click('[data-art="fishing"]')
     await page.click('[data-knot="3"]')
     await page.click('[data-bind-art="2"]')
     assert.deepEqual(await page.evaluate(()=>[qa.fighting.arts.equipped(false).name,qa.fighting.arts.equipped(true).name]),['Orbiting Stars','Pearl Tide'])
     await page.setViewport({width:390,height:844})
     assert.ok(await page.$eval('#artBook',el=>el.scrollWidth<=el.clientWidth+1))
     await shot('phone')
     await page.click('.artSelectors [data-jump="1"]')
     await page.click('[data-bind-art="0"]')
     assert.equal(await page.evaluate(()=>qa.fighting.arts.equipped(true).name),'Harpoon')
     await page.evaluate(()=>{qa.skills.close();qa.redraw()})
     await shot('phone-hud')
   }
   assert.deepEqual(errors,[])
 }finally{await browser.close()}
})
