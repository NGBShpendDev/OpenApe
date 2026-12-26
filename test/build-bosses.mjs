// Run directly in a disposable Chrome profile. No runtime QA hooks ship.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile,readdir,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {skillsXP,styleXP} from '../experience.js'
import {gates} from '../branch-arts.js'

// Style and field lanes, ordinary rotation, preferred distance.
const builds=[
 ['elements',1,'fishing',0,[1,2,5,1,4,1],8],
 ['staff',0,'vitality',0,[2,1,4,3,1,1],2.7],
 ['warden',1,'construction',2,[3,5,1,1,1],3.1],
 ['sky',0,'taming',0,[2,1,4,5,1,1],3.4],
 ['magic',2,'dark',1,[1,4,2,3,1,5],8]
]

// Only fixture setup runs outside ordinary input, simulation and damage.
function play([style,path,field,lane,rotation,distance],boss,level,xp,wxp,gates,still,pause,evade){
 const e=enemies.find(o=>boss>0?o.boss===boss:o.seal===-boss)
 save.bosses=7;save.seals=7;save.crowned=true;save.dragonManual=true
 // A victory restores resources and awards two automatic wards. Neither
 // consumables nor a previous encounter's defensive timers may carry over.
 save.ward=save.meals=wardReady=0
 save.worldTime=40*17.18
 dragon.skip()
 teleport(e.x,e.z+8)
 for(const o of enemies){o.dead=Infinity;o.o.visible=false;o.deathAge=2}
 for(const r of Object.values(save.skills)){r.xp=xp;r.learned=[]}
 for(const r of Object.values(save.schools)){r.xp=wxp;r.learned=[]}
 const source=field==='dark'?'dragon':field
 save.skills[source].learned=[0,gates[lane]]
 ;(save.skills[style]||save.schools[style]).learned=[0,gates[path]]
 if(!fighting.equip(style)||!fighting.arts.equip(style,path)||!fighting.arts.equip(field,lane))throw Error('Equipment '+style)
 e.dead=0;e.o.visible=true;resetEnemy(e)
 e.cd=1.25
 yaw=0;zoom=6;lock(e)
 iframe=stagger=iceShell=parryReady=0;hp=maxHp();mana=stamina=100;cool.fill(0)
 const start=t,maxLife=hp,seq=[],phases=new Set(),pairs=new Set()
 let availableAt=t+.16,pictureAt,step=0,damage=0,lowest=hp,dead=false,picture,first,opener,casts=0,attacks=0,artHits=0
 for(let i=0;i<1250&&!e.dead&&!dead;i++){
   const d=Math.hypot(e.pos.x-p.x,e.pos.z-p.z)
   if(d>distance+.4)keys.add('KeyW');else keys.delete('KeyW')
   phases.add(e.phase)
   if(evade&&pairs.size&&!dodge&&e.attack&&e.wind<=.18&&combat.threatened(e,p)&&!fighting.protected&&!fighting.guarded){
     keys.delete('KeyW');keys.add('KeyD');handle('KeyF');keys.delete('KeyD')
     if(dodge)seq.push('F')
   }
   const available=!dodge&&!fighting.action&&!queued&&!buffered&&cast<=.56
   if(!available)availableAt=t+pause
   if(available&&t>availableAt){
     const a=fighting.arts.equipped(false),b=fighting.arts.equipped(true)
     const inRange=m=>d<=(m.remote||m.travel?m.reach:m.shape==='circle'?m.radius:m.reach)+.05
     const use=n=>{handle(n===6?'KeyZ':'Digit'+n);return !!(fighting.action||queued)}
     let key
     if(!fighting.artCooldown(1)&&inRange(b)&&stamina>=b.cost&&use(9))key=9
     else if(!fighting.artCooldown(0)&&inRange(a)&&(a.resource==='mana'?mana:stamina)>=a.cost&&use(8))key=8
     else if(fighting.charge===100&&use(6))key=6
     else if(d<=distance+1.1){
       for(let n=0;n<rotation.length;n++){
         const k=rotation[step++%rotation.length]
         if(use(k)){key=k;break}
       }
     }
     if(key){seq.push(key);if(key>=8)casts++}
   }
   const before=hp,a=fighting.action,wind=e.attack
   advance(.04)
   if(wind&&!e.attack)attacks++
   if(a?.m.art&&a.landed&&!a.counted){
     a.counted=true;artHits++
     if(a.weave){pairs.add(a.weave.name);pictureAt=t+.26}
   }
   if(a?.m.art&&a.beat===a.beats.length&&a.weave&&!opener)opener=e.max-e.hp
   if(still&&!picture&&t>=pictureAt){
       renderer.info.autoReset=false;renderer.info.reset()
       const at=performance.now();draw(t,p)
       picture={calls:renderer.info.render.calls,cpu:performance.now()-at,image:renderer.domElement.toDataURL('image/jpeg',.91)}
       renderer.info.autoReset=true
   }
   if(e.hp<e.max&&!first)first=t-start
   dead=Math.hypot(p.x-e.x,p.z-e.z)>45
   damage+=dead?before:Math.max(0,before-hp)
   lowest=Math.min(lowest,dead?0:hp)
 }
 keys.clear()
 return {boss,style,level,pause,evade,name:e.name,max:e.max,won:!!e.dead,dead,remaining:e.hp,seconds:+(t-start).toFixed(2),
   first,opener,damage:Math.round(damage),lowest:Math.round(lowest),maxLife,attacks,phases:[...phases],casts,artHits,pairs:[...pairs],seq:seq.join(''),picture}
}

test('Branch builds versus active bosses in Chrome',{skip:!!process.env.NODE_TEST_CONTEXT,timeout:360000},async()=>{
 const {default:puppeteer}=await import(process.env.PUPPETEER_CORE||'puppeteer-core')
 const browser=await puppeteer.launch({headless:true,args:['--enable-unsafe-swiftshader','--no-first-run','--no-default-browser-check'],executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'})
 try{
   const page=await browser.newPage(),errors=[],scripts=new Map(),results=[]
   page.on('response',r=>{if(r.status()>=400)console.error(r.status(),r.url())})
   page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)})
   page.on('console',m=>{if(m.type()==='error'){console.error(m.text().slice(0,240));errors.push(m.text())}})
   for(const name of await readdir('.'))if(name.endsWith('.js'))scripts.set('/'+name,await readFile(name,'utf8'))
   scripts.set('/main.js',scripts.get('/main.js').replace('requestAnimationFrame(frame)','').replace('frame(0);','window.play='+play.toString()+';frame(0);'))
   await page.setRequestInterception(true)
   page.on('request',r=>{
     const body=scripts.get(new URL(r.url()).pathname)
     return body?r.respond({contentType:'text/javascript',body}):r.continue()
   })
   await page.setViewport({width:1080,height:675})
   await page.goto('http://127.0.0.1:'+(process.env.PORT||4173)+'/?low='+(process.env.LOW||'1'),{waitUntil:'networkidle0'})
   await page.click('[data-element=dark]');await page.click('#play')
   await page.waitForFunction(()=>window.play&&document.querySelector('#titleScreen').hidden,{timeout:90000})
   for(const lv of (process.env.LEVELS||'10').split(',').map(Number)){
    for(const id of (process.env.BOSSES||'1,2,3,4').split(',').map(Number)){
     for(const build of builds){
       const shot=process.env.QA_SHOTS&&id===Number(process.env.STILL_BOSS||1)
       const row=await page.evaluate(args=>window.play(...args),[build,id,lv,skillsXP[lv-1],styleXP[lv-1],gates,!!shot,Number(process.env.PAUSE||0),process.env.EVADE==='1'])
       if(row.picture){
         await writeFile(join(process.env.QA_SHOTS,'boss-'+row.style+'.jpg'),Buffer.from(row.picture.image.split(',')[1],'base64'))
         delete row.picture.image
       }
       results.push(row)
       console.log(JSON.stringify(row))
     }
    }
   }
   if(process.env.REPORT)await writeFile(process.env.REPORT,JSON.stringify(results,null,2))
   assert.deepEqual(errors,[])
   for(const row of results){
     assert.ok(row.artHits>=2&&row.first&&row.seq.includes('9')&&row.seq.includes('8'),JSON.stringify(row))
     assert.equal(row.pairs.length,1,JSON.stringify(row))
     assert.ok(row.won||row.dead,'Timed out '+row.style)
   }
 }finally{await browser.close()}
})
