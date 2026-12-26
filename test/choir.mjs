// Run directly with PORT and PUPPETEER_CORE. Controls exist only in the
// intercepted response inside a fresh local profile, never in the client.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
if(!process.env.NODE_TEST_CONTEXT)await run()
async function run(){
 const {default:puppeteer}=await import(process.env.PUPPETEER_CORE||'puppeteer-core')
 const browser=await puppeteer.launch({headless:true,executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--enable-gpu','--no-first-run']})
 try{
 const page=await browser.newPage(),errors=[]
 await page.setViewport({width:1580,height:920})
 page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
 page.on('console',m=>{if(m.type()==='error'||m.text().includes('No target node')){
   console.error(m.text().slice(0,280));errors.push(m.text().slice(0,90))
 }})
 page.on('response',r=>{if(r.status()>=400)console.error(r.status(),r.url())})
 const body=(await readFile('main.js','utf8')).replace('requestAnimationFrame(frame)','').replace('frame(0);',`
   frame(0)
   {
   let x0,z0
   const before=[world.solids.length,enemies.length,sites.length]
   function step(n=1){
     iframe=90
     for(let j=0;j<n;j++)advance(1/60)
     renderer.info.autoReset=false;renderer.info.reset();draw(t,p)
     return [renderer.info.render.calls,renderer.info.render.triangles]
   }
   function go(x,z){p.set(x0+x,1.6,z0+z);yaw=0;pitch=.13;velocity.set(0,0,0);keys.clear();near=findSite()}
   function use(x,z){go(x,z);if(near?.type!=='choir')throw Error('No bell '+x+','+z);action(near)}
   function slay(e){damage(e,7,1,{amount:e.max*5,school:'magic',profile:strikeProfile('smash',true)})}
   window.testChoir={
    open(i){
     quiet=0
     const bell=sites.filter(s=>s.type==='choir'&&s.x<1800)[i]
     teleport(bell.x,bell.z+1.5);near=findSite()
     if(near!==bell)throw Error('Overlapping shrine '+near?.label)
     action(bell)
    },
    init(){
     x0=p.underway.cx;z0=p.underway.z0
     return step(5)
    },
    testGate(){
      go(0,-39);keys.add('KeyW');step(70);keys.clear()
      if(p.z<z0-42)throw Error('The sealed gate could be crossed')
      go(0,-3)
    },
    testOpen(){
      go(0,-39);keys.add('KeyW');step(85);keys.clear()
      if(p.z>z0-42)throw Error('The solved gate was still closed')
    },
    solve(i){
     const side=i%2?1:-1
     use(24*side,-12);use(-24*side,-12);use(24*side,-12)
     use(0,-30);step(3)
     use(28*side,-24);go(36*side,-24);step(3)
     slay(p.underway.roster.find(e=>e.kind==='champion'))
     go(0,-50);return step(48)
    },
    boss(n){
      const e=p.underway.roster.find(o=>o.kind==='keeper')
      if(!e)throw Error('Boss not spawned')
      lock(e)
      if(n===1)step(79)
      else {e.hp=e.max*(n===2?.6:.27);step(46)}
      const meta=step(10)
      return {phase:e.phase,name:e.name,move:e.attack?.name,draw:meta}
    },
    finish(){
      slay(p.underway.roster.find(e=>e.kind==='keeper'));step(10)
      p.underway.leave();step(2)
      return [save.choir.marks,save.choir.secrets,save.bosses,save.seals,[world.solids.length,enemies.length,sites.length].map((n,i)=>n-before[i])]
    },
    rematch(){
     const e=p.underway.roster.find(a=>a.kind==='keeper')
     const tier=p.underway.rank
     if(e.max<=e.family.hp||e.tempo<=1)throw Error('Rematch did not scale')
     slay(e);step(5);p.underway.leave()
     return [tier,save.choir.rank]
    },
    lastStand(){
      const b=enemies.find(e=>e.boss===1)
      teleport(b.x,b.z+9);b.dead=0;resetEnemy(b);b.hp=b.max*.12
      step(70)
      return [b.phase,b.attack?.name,b.attack?.zones.length]
    },
    waves(){
     for(let n=1;n<=4;n++){
       step(3)
       const alive=p.underway.roster.filter(a=>!a.dead)
       if(!alive.length)throw Error('No wave '+n)
       alive.forEach(slay);step(155)
     }
     p.underway.leave();return save.choir.unbroken
    },
    event(){
     const e=choir.event
     if(!e)return false
     teleport(e.x,e.z+12);step(50);slay(e);step(95)
     return save.choir.hunts
    }
   }}`)
 await page.evaluateOnNewDocument(()=>localStorage.setItem('openape.mudtopia.1',JSON.stringify({dragon:{hatched:true,bond:60,element:'fire'}})))
 await page.setRequestInterception(true)
 page.on('request',r=>r.url().endsWith('/main.js')?r.respond({contentType:'text/javascript',body}):r.continue())
 await page.goto('http://127.0.0.1:'+(process.env.PORT||4173)+'/?low='+(process.env.QA_LOW||0))
 await page.waitForFunction(()=>document.querySelector('#play')?.onclick,{timeout:90000})
 await page.click('#play')
 await page.waitForFunction(()=>window.testChoir&&document.querySelector('#titleScreen').hidden||!document.querySelector('#retry').hidden,{timeout:90000})
 assert.deepEqual(errors,[])
 const call=(method,...args)=>page.evaluate(([m,args])=>window.testChoir[m](...args),[method,args])
 const choose=i=>page.click('#saga [data-act="'+i+'"]')
 const snap=async name=>{if(process.env.QA_SHOTS)await page.screenshot({path:join(process.env.QA_SHOTS,name+'.jpg'),quality:94})}
 for(let i=0;i<5;i++){
   await call('open',i)
   if(!i)await snap('offer')
   await choose(0)
   console.log('gallery',i,await call('init'))
   if(!i){await snap('gallery');await call('testGate')}
   await call('solve',i)
   await page.evaluate(()=>document.getElementById('reveal').replaceChildren())
   await snap('keeper'+i)
   for(let n=1;n<=3;n++){
     const result=await call('boss',n);console.log(result)
     assert.equal(result.phase,n)
     if(n===2)await snap('phase'+i)
   }
   if(!i)await call('testOpen')
   const [marks,secrets,bosses,seals,leaks]=await call('finish')
   assert.deepEqual([marks,secrets,bosses,seals],[(2<<i)-1,(2<<i)-1,0,0])
   assert.deepEqual(leaks,[0,0,0])
   assert.deepEqual(errors,[])
 }
 await call('open',1);await choose(1);await call('init')
 assert.deepEqual(await call('rematch'),[1,1])
 await call('open',4);await choose(3);await call('init');assert.ok(await call('waves'))
 await call('open',0);await choose(4);assert.ok(await call('event'))
 const last=await call('lastStand')
 assert.equal(last[0],4);assert.equal(last[1],'Last smelt');assert.ok(last[2]>0)
 const data=await page.evaluate(()=>JSON.parse(localStorage.getItem('openape.mudtopia.1')).choir)
 assert.equal(data.marks,31);assert.equal(data.rank,2);assert.equal(data.hunts,1)
 assert.deepEqual(errors,[])
 console.log('Passed all five halls, 15 phases, hidden champions, survival, world hunt and cleanup')
 }finally{await browser.close()}
}
