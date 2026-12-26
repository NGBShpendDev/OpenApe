// Local Chrome integration test. Only travel between encounters is accelerated.
// The same title UI, room service, spell impacts, threats and rewards run as
// in an ordinary session. No test hooks are shipped in main.js.
import assert from 'node:assert/strict'
import test from 'node:test'
import {readFile} from 'node:fs/promises'
const base=new URL(process.env.DUO_URL||'http://127.0.0.1:4591/?low=1')
const wait=ms=>new Promise(r=>setTimeout(r,ms))
test('Two friends hunt, duel, split up and clear a vault in Chrome',{skip:!!process.env.NODE_TEST_CONTEXT,timeout:330000},async()=>{
 assert.ok(['127.0.0.1','localhost'].includes(base.hostname),'Use a disposable local server for this fixture')
 const {default:puppeteer}=await import(process.env.PUPPETEER_CORE||'puppeteer-core')
 const app=await readFile(new URL('../main.js',import.meta.url),'utf8')
 const main=app.replace('frame(0);','window.visit=(x,z,face)=>{teleport(x,z);yaw=face;pitch=.125;hero.root.rotation.y=PI-face};frame(0);')
 assert.notEqual(app,main)
 const browser=await puppeteer.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--enable-unsafe-swiftshader','--disable-renderer-backgrounding','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--no-first-run','--no-default-browser-check']})
 const pages=[],errors=[]
 const shot=async(page,name)=>{
   if(process.env.DUO_STILLS)await page.screenshot({path:process.env.DUO_STILLS+'/duo-'+name+'.jpg',quality:88})
 }
 const open=async url=>{
   const ctx=await browser.createBrowserContext(),page=await ctx.newPage()
   pages.push(page)
   page.on('pageerror',error=>{
     if(errors.includes(error.message))return
     console.error(error.stack)
     errors.push(error.message)
   })
   await page.setViewport({width:1120,height:700})
   await page.setRequestInterception(true)
   page.on('request',req=>req.url()===new URL('main.js',base).href?req.respond({contentType:'text/javascript',body:main}):req.continue())
   await page.evaluateOnNewDocument(()=>{
     window.events=[]
     window.WebSocket=class extends WebSocket{
       constructor(...args){
         super(...args)
         this.addEventListener('message',event=>{
           const data=JSON.parse(event.data)
           if(data.type==='world')window.state=data
           else if(['vaults','pvp','roam'].includes(data.type))window.events.push(data)
         })
       }
     }
   })
   await page.goto(url.href,{waitUntil:'domcontentloaded'})
   return page
 }
 async function click(page,selector){
   await page.waitForSelector(selector,{visible:true,timeout:12000})
   await page.click(selector)
 }
 const both=fn=>Promise.all(pages.map(fn))
 const until=fn=>both(page=>page.waitForFunction(fn,{timeout:35000}))
 const press=(page,key)=>page.keyboard.press(key)
 const fire=page=>page.keyboard.down('1')
 const stop=page=>page.keyboard.up('1')
 const visit=async(coords)=>{
   await both((page,i)=>page.evaluate(args=>visit(...args),coords[i]))
   await both((page,i)=>page.waitForFunction(({i,x,z})=>{
     const pos=state.players.find(p=>p.id===i)
     return Math.hypot(pos.x-x,pos.z-z)<1.5
   },{timeout:6500},{i,x:coords[i][0],z:coords[i][1]}))
   await wait(270)
 }
 try{
   const a=await open(base)
   await click(a,'#duoPlay')
   await a.type('#duoName','Moss')
   await click(a,'#duoCreate')
   await a.waitForFunction(()=>document.querySelector('[data-duo=code]')?.textContent.length===6)
   const invite=new URL(base)
   invite.searchParams.set('join',await a.$eval('[data-duo=code]',e=>e.textContent))
   const b=await open(invite)
   await b.type('#duoName','Reed')
   await click(b,'#duoJoin')
   console.log('Joined')
   await both(page=>page.waitForFunction(()=>window.visit&&document.querySelector('#titleScreen').hidden&&state.players.length===2&&state.players.every(p=>p.seq>0),{timeout:100000}))
   await visit([[1,-3,0],[4,-3,0]])
   await both(fire)
   await until(()=>events.some(m=>m.type==='roam'&&m.event==='hit'))
   await shot(a,'hunt')
   await until(()=>events.some(m=>m.type==='roam'&&m.event==='kill'&&m.winners.length===2))
   await both(stop)
   console.log('Hunt passed')
   await visit([[-1.5,12,0],[1.5,12,0]])
   await click(a,'[data-duo=pvp]');await click(a,'#pvpChallenge');await click(b,'#pvpAccept')
   for(const round of [1,2]){
     await both(page=>page.waitForFunction(r=>state.pvp?.stage==='fight'&&state.pvp.round===r,{timeout:15000},round))
     await fire(a)
     if(round===1){
       await until(()=>state.pvp?.hp[1]<100)
       await shot(a,'duel')
     }
     await until(()=>state.pvp?.stage!=='fight')
     await stop(a)
     console.log('Round',round,'complete')
   }
   await until(()=>events.some(m=>m.type==='pvp'&&m.action==='end'&&m.score[0]===2&&m.reason==='knockout'))
   await both(page=>click(page,'#pvpDone'))
   await click(a,'[data-duo=vaults]')
   await shot(a,'vault-list')
   await click(a,'[data-vault="0"]')
   await click(b,'#vaultAccept')
   await until(()=>state.vaults?.phase==='active'&&state.players.every(p=>p.x>2100))
   console.log('Entered vault')
   await shot(a,'vault-entry')
   await visit([[2188,-24,-Math.PI/2],[2212,-24,Math.PI/2]])
   await both(fire)
   await until(()=>state.vaults?.guards.slice(0,2).every(g=>g.hp===0))
   await both(stop)
   await visit([[2175,-24,-Math.PI/2],[2225,-24,Math.PI/2]])
   await both(page=>press(page,'e'))
   await until(()=>state.vaults?.lit===3)
   console.log('Both shrines lit')
   await visit([[2198.5,-24,0],[2201.5,-24,0]])
   await both(async(page,i)=>{
     await page.keyboard.down('w')
     await page.waitForFunction(id=>state.players.some(p=>p.id===id&&p.z< -51),{timeout:16500},i)
     await page.keyboard.up('w')
   })
   console.log('Walked through the open gate')
   await both(fire)
   await until(()=>state.vaults?.guards[2].hp<335)
   await shot(b,'vault-warden')
   await until(()=>state.vaults?.guards[2].hp===0)
   await both(stop)
   await visit([[2200,-71.5,0],[2203,-71.5,0]])
   await press(a,'e')
   await until(()=>state.vaults?.phase==='won'&&state.players.every(p=>p.wins>=2))
   await wait(480)
   await shot(a,'vault-won')
   await click(a,'#vaultReturn')
   await until(()=>state.mode==='world'&&state.players.every(p=>p.x<1800))
   console.log('Shared relic and return passed')
   assert.deepEqual(errors,[])
 }catch(error){
   await both(async(page,i)=>{
     console.error(JSON.stringify(await page.evaluate(()=>({hud:document.body.innerText.slice(-310),players:window.state?.players.map(p=>[p.id,p.x,p.y,p.z,p.wins]),mode:window.state?.mode,duel:window.state?.pvp,vault:window.state?.vaults,events:window.events?.slice(-3)})).catch(()=>null)))
     await shot(page,'adventure-error-'+i).catch(()=>{})
   })
   throw error
 }finally{await browser.close()}
})
