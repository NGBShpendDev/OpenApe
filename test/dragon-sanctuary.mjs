// Instrument a temporary Free Flight response. Run directly with PORT,
// PUPPETEER_CORE and optionally QA_SHOTS. Never touch a journey slot.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
test('Roost, evasive roll, equipment, grab and legendary transformation',{
 timeout:220000,skip:!!process.env.NODE_TEST_CONTEXT
},async()=>{
const {default:puppeteer}=await import(process.env.PUPPETEER_CORE||'puppeteer-core')
const browser=await puppeteer.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--enable-unsafe-swiftshader','--no-first-run']})
try{
 const body=(await readFile('main.js','utf8')).replace('requestAnimationFrame(frame)','').replace(' frame(0);',`
 const run=n=>{for(let i=0;i<n;i++)advance(1/60)}
 const d=dragon.sanctuary.d
 const part=name=>dragon.root.getObjectByName('Wyrm '+name)
 window.wyrm={
   ready:()=>!!part('Ridge'),
   init(){
     save.meals=save.fish=save.herbs=5
     save.dragonStable={ice:{xp:270,learned:[]},dark:{xp:500,learned:[]}}
     dragon.train(30000);Object.assign(d,{affection:78,loyalty:76,trust:82,mastery:8,linked:2})
     run(60);handle('KeyO')
   },
   roll(){
     keys.add('KeyD');handle('KeyX');keys.clear()
     run(20);draw(t,p)
     return [sky.barrel,sky.roll,iframe,stamina]
   },
   inspect(){
     run(62)
     const r=dragon.root.position,s=dragon.root.scale.x
     camera.position.copy(r).add(v(5.8,3.9,-4.2).multiplyScalar(s))
     camera.lookAt(r.clone().add(v(0,1.9,-.45).multiplyScalar(s)));camera.fov=36;camera.updateProjectionMatrix()
     draw(t,p)
     const auto=renderer.info.autoReset
     renderer.info.autoReset=false
     const parts=[]
     scene.traverse(o=>{if(o.visible&&(o.name.startsWith('Wyrm ')||o.name==='Drake tracks'))parts.push(o)})
     const cost=on=>{for(const o of parts)o.visible=on;renderer.info.reset();const now=performance.now();draw(t,p);return [renderer.info.render.calls,performance.now()-now]}
     const stats=[cost(false),cost(true)];renderer.info.autoReset=auto
     return {parts:parts.map(o=>o.name),stats,kit:d.kit}
   },
   grab(){
     const e=enemies.find(e=>!e.boss&&!e.seal&&!e.guard&&!e.ferry&&!e.dungeon&&e.h<3)
     teleport(e.x,e.z+2);resetEnemy(e);e.hp=e.max=600;e.stunned=t+50;e.dead=0;e.cd=99
     yaw=0;rideOn(3);alt=sky.alt=4;p.y+=alt;sky.air=1
     save.dragonManual=true;run(16)
     const original=e.pos.clone()
     handle('KeyB');run(25);const height=e.pos.y-original.y
     run(44)
     const result={height,hp:e.hp,chain:sky.chain,distance:e.pos.distanceTo(original)}
     e.stunned=t+20
     handle('KeyL');run(62)
     result.next=sky.chain
     const before=e.hp
     handle('KeyF');run(64)
     return {...result,damage:before-e.hp,end:sky.chain}
   },
   awaken(){
     const e=enemies.find(e=>e.seal===1)
     teleport(e.x,e.z+6);resetEnemy(e);e.dead=0
     e.stunned=t+30;e.cd=60;e.hp=e.max=18000
     save.dragonManual=true
     save.skills.dragon.learned=[18,19];save.skills.dragon.ultimate=18
     yaw=0;run(35)
     for(let n=0;n<4;n++)dragon.focus()
     dragon.link('magic')
     dragon.castUltimate(e)
     const cast=dragon.concordCast
     if(!cast)throw Error('Missing linked ultimate')
     run(58);draw(t,p)
     return {rare:cast.echo?.rare,alive:scene.getObjectByName('Ascendant crown').visible,mastery:d.mastery}
   },
   settle(){run(340);return !dragon.casting&&!scene.getObjectByName('Ascendant crown').visible},
   den(){life.interact('Roost')},
   status(){return [save.fish,save.dragonStable.ice.xp,save.dragonLives.ice]}
 }
 frame(0);`)
 for(const kind of (process.env.KINDS||'fire,ice,dark').split(',')){
  const page=await browser.newPage(),errors=[]
  page.on('pageerror',err=>{console.error(err.stack);errors.push(err.message)})
  page.setDefaultTimeout(80000)
  page.on('console',m=>{if(m.type()==='error'||m.text().includes('Dragon regalia unavailable'))errors.push(m.text().slice(0,480))})
  page.on('response',r=>{if(r.status()>399)console.log('HTTP',r.url())})
  await page.setRequestInterception(true)
  page.on('request',r=>r.url().endsWith('/main.js')?r.respond({contentType:'text/javascript',body}):r.continue())
  await page.setViewport({width:1320,height:820})
  await page.goto('http://127.0.0.1:'+(process.env.PORT||4173)+'/?flight='+kind+(kind==='dark'?'&low=1':''))
  await page.waitForFunction(()=>window.wyrm?.ready()&&document.getElementById('titleScreen').hidden)
  const shot=name=>process.env.QA_SHOTS&&page.screenshot({path:process.env.QA_SHOTS+'/'+kind+'-'+name+'.jpg',quality:95})
  await page.evaluate(()=>wyrm.init())
  await page.click('.sanctum summary')
  await page.evaluate(()=>{for(const s of document.querySelectorAll('[data-kit]')){s.value='2';s.dispatchEvent(new Event('change'))}})
  await shot('outfit')
  await page.keyboard.press('Escape')
  await page.keyboard.press('g')
  const roll=await page.evaluate(()=>wyrm.roll());console.log(kind,roll);await shot('barrel')
  assert(Math.abs(roll[0])>2.8&&Math.abs(roll[1])<.8)
  const detail=await page.evaluate(()=>wyrm.inspect());console.log(detail)
  await shot('legend')
  assert.equal(detail.parts.length,11)
  if(kind==='fire'){
    const hit=await page.evaluate(()=>wyrm.grab());console.log(hit)
    await page.evaluate(()=>wyrm.den())
    await page.click('[data-resident="ice"]');await page.click('[data-care="favorite"]')
    const [fish,xp,profile]=await page.evaluate(()=>wyrm.status())
    assert.equal(fish,4);assert.equal(xp,285);assert.equal(profile.affection,8)
    await shot('den');await page.keyboard.press('Escape')
    assert(hit.height>1&&hit.hp<600&&hit.distance<.01)
    assert(hit.chain===1&&hit.next===2&&hit.damage>=100&&hit.end===0)
  }
  const transformation=await page.evaluate(()=>wyrm.awaken())
  await shot('ascendant')
  assert.deepEqual(transformation,{rare:true,alive:true,mastery:9})
  assert(await page.evaluate(()=>wyrm.settle()))
  assert.deepEqual(errors,[]);await page.close()
 }
}finally{await browser.close()}
})
