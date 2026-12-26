// Optional isolated gameplay check. Uses the same environment as test/e2e.mjs.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
import test from 'node:test'
test('Mire trails and mastery rewards',{skip:process.env.NODE_TEST_CONTEXT?'Run directly with node test/mire-trails.mjs':false,timeout:150000},async()=>{
const {default:puppeteer}=await import(process.env.PUPPETEER_CORE||'puppeteer-core')
const browser=await puppeteer.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--enable-unsafe-swiftshader','--no-first-run','--no-default-browser-check']})
try{
 const page=await browser.newPage(),base='http://127.0.0.1:'+(process.env.PORT||4173)+'/',errors=[]
 const low=process.env.MIRE_LOW!=='0'
 const shot=async name=>{
   if(process.env.QA_SHOTS)await page.screenshot({path:join(process.env.QA_SHOTS,'mire-'+name+(low?'-low':'')+'.jpg'),quality:93})
 }
 page.on('pageerror',err=>errors.push(String(err)))
 page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
 page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
 await page.setViewport({width:1360,height:840})
 const src=await readFile(new URL('../main.js',import.meta.url),'utf8')
 const body=src.replace('requestAnimationFrame(frame)','').replace('frame(0);',`
   window.mire={p,save,wild,keys,handle,hero,swim,
     turn(a){yaw=a},
     start(x,z,a=Math.PI,range=4.5){
       teleport(x,z);yaw=a;pitch=.17;arm=zoom=range;hero.root.rotation.y=Math.PI-a
       this.step(5)
     },
     jump(){keys.add('KeyW');keys.add('Space');handle('Space')},
     step(n){for(let j=0;j<n;j++)advance(.04)},
     paint(){draw(t,p);return renderer.info.render.calls}
   }
   frame(0);`)
 await page.setRequestInterception(true)
 page.on('request',r=>r.url()===base+'main.js'?r.respond({contentType:'text/javascript',body}):r.continue())
 await page.goto(base)
 await page.evaluate(()=>localStorage.setItem('openape.mudtopia.1',JSON.stringify({seals:7,house:3,dragon:{element:'ice',hatched:true,bond:92}})))
 await page.goto(base+'?low='+Number(low))
 await page.click('#play')
 await page.waitForSelector('#titleScreen[hidden]',{timeout:80000})
 assert.equal(await page.evaluate(()=>{
   const q=mire;q.start(4.55,11.15);q.jump()
   for(let i=0;i<24&&!q.wild.grip.active;i++)q.step(1)
   q.step(7);q.paint()
   return q.wild.grip.active?.kind
 }),'swing')
 await shot('branch')
 assert.equal(await page.evaluate(()=>{
   const q=mire;q.keys.delete('Space');q.step(6)
   q.start(7,11.35);q.jump();q.step(33)
   return q.wild.grip.active?.kind
 }),'tree')
 assert.deepEqual(await page.evaluate(()=>{
   const q=mire;q.handle('Space');q.step(5)
   q.start(0,12);q.keys.add('ShiftLeft');q.keys.add('KeyW');q.step(80)
   return q.save.traversal.done
 }),[true,true,true,false,true])
 assert.ok(await page.evaluate(()=>{
   const q=mire;q.start(-6.1,24.92,Math.PI/2)
   q.keys.add('KeyW');q.keys.add('KeyC');q.step(59)
   return q.p.x>-1.65&&q.p.y>4.25
 }))
 assert.equal(await page.evaluate(()=>{
   const q=mire;q.start(-18,2,Math.PI,3.7);q.keys.add('KeyC');q.step(30);q.paint()
   return q.swim.depth>1.8
 }),true)
 await shot('dive')
 assert.deepEqual(await page.evaluate(()=>{
   const q=mire
   for(const [x,z] of [[-18,4],[-22,1],[-26,5]]){
     q.start(x,z);q.keys.add('KeyC');q.step(38)
   }
   const saved=JSON.parse(localStorage.getItem('openape.mudtopia.1'))
   q.start(-18,4,Math.PI/2);q.keys.add('KeyW');q.step(58)
   return [saved.traversal.done.every(Boolean),saved.traversal.shells.every(Boolean),q.wild.rank,q.swim.active]
 }),[true,true,5,false])
 assert.equal(await page.evaluate(()=>{
   const q=mire;q.start(0,10,0,4);q.keys.add('ShiftLeft');q.keys.add('KeyW');q.step(18)
   q.keys.delete('KeyW');q.keys.add('KeyA');q.turn(Math.PI/2);q.step(2);q.paint()
   return q.wild.state.run
 }),1)
 await shot('sprint')
 assert.deepEqual(await page.evaluate(()=>{
   const q=mire;q.handle('Digit1');q.step(3)
   return [q.hero.staff.visible,q.hero.staff.scale.x]
 }),[true,1])
 await page.keyboard.down('Shift');await page.keyboard.press('j');await page.keyboard.up('Shift')
 assert.match(await page.$eval('#system',el=>el.innerText),/5 \/ 5/)
 await shot('mastery')
 assert.deepEqual(errors,[])
 console.log('Mire trails passed',low?'low':'standard')
}finally{await browser.close()}
})
