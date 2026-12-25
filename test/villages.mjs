import {vaultCenter} from '../biomes.js'
// Run directly with Node. Chrome gets a temporary profile. Only its copy of
// main.js has the travel shortcuts and frame counter.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
import {vaults} from '../depths.js'

test('Village rumours, four vaults, shrine locks, relic rewards and checkpoint reload',{
 skip:process.env.NODE_TEST_CONTEXT?'Run directly with node test/villages.mjs':false,timeout:300000
},async()=>{
 const {default:puppeteer}=await import(process.env.PUPPETEER_CORE||'puppeteer-core')
 const browser=await puppeteer.launch({headless:true,executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--no-first-run','--no-default-browser-check','--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage(),errors=[]
  await page.setViewport({width:1440,height:900})
  page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
  page.on('console',m=>{if(m.type()==='error'){console.error(m.text());errors.push(m.text())}})
  const low=process.env.QA_LOW==='1'
  const shot=async name=>{
    if(process.env.QA_SHOTS)await page.screenshot({path:join(process.env.QA_SHOTS,(low?'low-':'')+name+'.jpg'),quality:95})
  }
  const main=await readFile('main.js','utf8')
  const body=main.replace('draw(t,p)','renderer.info.autoReset=false;renderer.info.reset();draw(t,p);qa.record(now)').replace('frame(0);',`
   const samples=[]
   const qa=window.qa={save,p,record(now){
     samples.push([now,renderer.info.render.calls,renderer.info.render.triangles])
     if(samples.length>20)samples.shift()
   },metrics(){return [Math.round((samples.at(-1)[0]-samples[0][0])/(samples.length-1)),...samples.at(-1).slice(1)]},
   show(x,z,a,incline=.05){
     teleport(x,z);yaw=a;pitch=incline;hero.root.rotation.y=Math.PI-yaw;arm=5.6;hudDue=0
   },go(kind,i,index=0){
     const s=sites.find(s=>s.kind===kind&&(kind==='villager'?s.actor.region===i:s.vault===i)&&(s.index??0)===index)
     teleport(s.x,s.z+(kind==='vaultExit'?-1:1))
     near=findSite()
     if(near!==s)throw Error('Inaccessible '+kind+' '+i+' got '+near?.label)
   },get time(){return t},get mana(){return mana},
   foe(i,j){
     const e=enemies.find(e=>e.vault===i&&e.guard===j)
     if(j===2)this.show(e.pos.x,e.pos.z+10,0,.08)
     else this.show(e.pos.x+(j===0?8:-8),e.pos.z,j===0?-Math.PI/2:Math.PI/2)
     return e.hp
   }}
   frame(0);`)
  await page.setRequestInterception(true)
  page.on('request',r=>r.url().endsWith('/main.js')?r.respond({contentType:'text/javascript',body}):r.continue())
  const ready=async()=>{
    await page.waitForFunction(()=>typeof document.querySelector('#play')?.onclick==='function')
    await page.click('#play')
    await page.waitForFunction(()=>window.qa&&document.querySelector('#titleScreen').hidden)
    assert.deepEqual(errors,[])
  }
  await page.goto('http://127.0.0.1:'+(process.env.PORT||4173)+'/'+(low?'?low=1':''),{waitUntil:'domcontentloaded'})
  await ready()
  const act=async id=>page.evaluate(id=>{
    const b=document.querySelector('#saga[open] [data-act="'+id+'"]:enabled')
    if(!b)throw Error('Choice missing '+id+' '+document.querySelector('#saga').innerText)
    b.click()
  },id)
  const state=i=>page.evaluate(i=>qa.save.depths[i],i)
  const interact=async(...args)=>{
    await page.evaluate(a=>qa.go(...a),args)
    await page.keyboard.press('e')
  }
  const frames=async(n=22)=>page.evaluate(n=>new Promise(done=>{
    function tick(){if(--n<=0)done();else requestAnimationFrame(tick)}
    requestAnimationFrame(tick)
  }),n)
  const view=async(name,...pos)=>{
    await page.evaluate(a=>qa.show(...a),pos);await frames()
    console.log(name,'ms, draws, tris',await page.evaluate(()=>qa.metrics()))
    await shot(name)
  }
  await view('smith',-178.9,-6.9,-.91,.24)
  await view('gardener',-6.9,178.9,-2.24,.22)
  await view('keeper',180,-1,0)
  const angles=[[-172,1,-Math.PI/2],[172,0,Math.PI/2],[0,172,Math.PI],[0,-172,0]]
  for(const [i,d] of vaults.entries()){
    if(process.env.QA_SHOTS&&i>0)await page.waitForSelector('#reveal:empty')
    await view('village'+i,...angles[i])
    await interact('villager',i);await act(0);await act(0)
    assert.ok((await state(i)).known)
    await interact('vaultDoor',i);await act(0)
    assert.ok((await state(i)).entered)
    const x=vaultCenter(i)
    await page.keyboard.down('w');await frames(12);await page.keyboard.up('w')
    assert.ok(await page.evaluate(()=>qa.p.z<-1.15))
    if(process.env.QA_SHOTS)await page.waitForSelector('#reveal:empty')
    await view('vault'+i,x,-10,0,.03)
    await page.keyboard.press('m');await page.waitForSelector('#panel[open] canvas')
    if(i===0)await shot('underground')
    await page.keyboard.press('Escape')
    await interact('shrine',i,0);assert.ok(!(await state(i)).lit)
    await page.evaluate(x=>qa.show(x,-40.4,0),x)
    await page.keyboard.down('w');await frames(34);await page.keyboard.up('w')
    assert.ok(await page.evaluate(()=>qa.p.z>-42.5),'Closed gate blocks movement')
    for(const j of [0,1,2]){
      if(j===2){
        await page.evaluate(x=>qa.show(x,-40.4,0),x)
        await page.keyboard.down('w');await page.waitForFunction(()=>qa.p.z<-42.6,{timeout:4000});await page.keyboard.up('w')
        assert.ok(await page.evaluate(()=>qa.p.z<-42.5),'Gate opens after both shrines')
      }
      await page.waitForFunction(j=>qa.mana>=(j===2?99:40),{timeout:15000},j)
      await page.evaluate((i,j)=>qa.foe(i,j),i,j)
      await frames(5)
      if(j===2)await shot('warden'+i)
      // Play each fight with normal spell damage, cooldowns and incoming hits.
      await page.keyboard.press('t')
      for(const key of (j===2?['4','2','5']:['1','2'])){
        await page.keyboard.press(key)
        const start=await page.evaluate(()=>qa.time)
        await page.waitForFunction(t=>qa.time>t+.39,{},start)
      }
      await page.keyboard.down('1')
      await page.waitForFunction((i,j)=>qa.save.depths[i].fallen&(1<<j),{timeout:12000},i,j)
      await page.keyboard.up('1')
      if(j===2)break
      await interact('shrine',i,j)
      assert.equal((await state(i)).lit,j?3:1)
    }
    await interact('treasure',i);await act(0)
    assert.ok((await state(i)).taken)
    await interact('vaultExit',i)
    assert.ok(await page.evaluate(()=>qa.p.x<800))
    console.log(d.name,'completed')
  }
  await page.reload({waitUntil:'domcontentloaded'});await ready()
  for(const i of vaults.keys()){
    const saved=await state(i)
    assert.ok(saved.taken&&saved.lit===3&&saved.fallen===7)
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})
