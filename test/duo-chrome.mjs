// Run directly with the local server. Two independent contexts, real keyboard
// input and visible HUD checks. The observer only records room traffic and
// disconnects one socket to exercise recovery. No game state injection.
import test from 'node:test'
import assert from 'node:assert/strict'
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
const base=process.env.DUO_URL||'http://127.0.0.1:'+(process.env.PORT||4173)+'/?low='+(process.env.LOW||'1')
test('Two clubhouse players in Chrome',{skip:!!process.env.NODE_TEST_CONTEXT,timeout:240000},async()=>{
 const {default:puppeteer}=await import(process.env.PUPPETEER_CORE||'puppeteer-core')
 const browser=await puppeteer.launch({
   executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
   headless:true,args:['--enable-unsafe-swiftshader','--disable-renderer-backgrounding','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--no-first-run','--no-default-browser-check']
 })
 const errors=[]
 const shot=async(page,name)=>{
   if(process.env.DUO_STILLS)await page.screenshot({path:process.env.DUO_STILLS+'/'+name+'.jpg',quality:90})
 }
 const open=async(url)=>{
   const ctx=await browser.createBrowserContext(),page=await ctx.newPage()
   page.on('pageerror',e=>{errors.push(e.stack);console.error(e.stack?.slice(0,450))})
   page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,250))})
   await page.setViewport({width:1280,height:800})
   await page.evaluateOnNewDocument(()=>{
     window.events=[]
     window.WebSocket=class extends WebSocket{
       constructor(...args){
         super(...args)
         window.connection=this
         this.addEventListener('message',event=>{
           const m=JSON.parse(event.data)
           if(m.type==='world')window.snapshot=m
           else window.events.push(m.type+(m.chain?'-chain':''))
         })
       }
     }
   })
   await page.goto(url,{waitUntil:'domcontentloaded',timeout:90000})
   await page.waitForSelector('#duoPlay',{visible:true})
   return page
 }
 let a,b
 try{
   a=await open(base)
   await a.evaluate(()=>localStorage.setItem('openape.mudtopia.1',JSON.stringify({kills:23,house:1})))
   await a.click('[data-element=ice]')
   await a.click('#duoPlay')
   await a.type('#duoName','Moss')
   await shot(a,'duo-invite')
   await a.click('#duoCreate')
   await a.waitForFunction(()=>document.querySelector('[data-duo=code]')?.textContent.length===6)
   const code=await a.$eval('[data-duo=code]',el=>el.textContent)
   b=await open(base+'&join='+code)
   assert.equal(await b.$eval('#duoCode',el=>el.value),code)
   await b.type('#duoName','Reed')
   await b.click('#duoJoin')
   const both=fn=>Promise.all([a,b].map(fn))
   console.log('Joined')
   await both(page=>page.waitForFunction(()=>document.querySelector('#titleScreen').hidden&&snapshot?.players.length===2&&snapshot.players.every(p=>p.seq>0),{timeout:90000}))
   const debug=async label=>console.log(label,await both(page=>page.evaluate(()=>[document.hidden,document.querySelector('#duoPeer')?.textContent,document.querySelector('#duo-peer')?.innerText,snapshot.players.map(p=>[p.ride,p.seq,p.x,p.y,p.z].map(Math.round)).flat().join(','),snapshot.enemy.hp,events.length])))
   await wait(950)
   await debug('Ready')
   assert.equal(await b.$eval('#duoPeer',e=>e.textContent),'Moss')
   const extra=await open(base)
   await extra.click('#duoPlay');await extra.click('[data-mode=join]')
   await extra.type('#duoCode',code);await extra.click('#duoJoin')
   await extra.waitForFunction(()=>document.querySelector('#duoError').textContent.includes('Both seats'))
   await extra.close()
   await shot(a,'duo-ready')
   await a.click('[data-duo=wave]')
   await b.click('[data-duo=rally]')
   await both(page=>page.waitForFunction(()=>events.filter(x=>x==='ping').length>=2))
   await a.keyboard.down('w')
   await b.waitForFunction(()=>snapshot.players.some(p=>p.name==='Moss'&&p.z<11))
   await a.keyboard.up('w')
   await debug('Moved')
   await a.keyboard.press('2')
   await both(page=>page.waitForFunction(()=>events.includes('pulse'),{timeout:14000}))
   await b.waitForFunction(()=>snapshot.players.every(p=>p.hp<1),{timeout:5000})
   await both(page=>page.keyboard.down('1'))
   await a.waitForFunction(()=>snapshot.enemy.hp<180,{timeout:10000})
   await shot(b,'duo-combat')
   await both(page=>page.waitForFunction(()=>snapshot.players.every(p=>p.wins===1),{timeout:35000}))
   await both(page=>page.keyboard.up('1'))
   await debug('Win')
   await both(async page=>assert.ok(await page.evaluate(()=>events.includes('hit-chain'))))
   await both(page=>page.keyboard.press('r'))
   await both(async page=>{
     await page.keyboard.down('Space')
     await page.waitForFunction(name=>snapshot.players.some(p=>p.name===name&&p.ride===3&&p.alt>=15),{timeout:18000},page===a?'Moss':'Reed')
     await page.keyboard.up('Space')
   })
   await b.keyboard.down('w')
   await wait(280)
   await a.keyboard.down('w')
   await wait(1400)
   await both(page=>page.keyboard.up('w'))
   await debug('Flight')
   await shot(a,'duo-flight')
   await shot(b,'duo-flight-2')
   await b.evaluate(()=>connection.close())
   await b.waitForFunction(()=>events.filter(x=>x==='welcome').length===2&&snapshot.players.every(p=>p.online&&p.wins===1),{timeout:9000})
   await debug('Recovered')
   await both(page=>page.keyboard.down('s'))
   await both(page=>page.keyboard.down('c'))
   await a.waitForFunction(()=>snapshot.players.every(p=>p.alt<=.5),{timeout:20000})
   await both(page=>page.keyboard.up('c'))
   await both(page=>page.keyboard.up('s'))
   await both(page=>page.keyboard.press('r'))
   await a.waitForFunction(()=>snapshot.players.every(p=>p.ride===-1),{timeout:8000})
   await debug('Landed')
   await both(async page=>assert.deepEqual(await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage).filter(([k])=>k.startsWith('openape.mudtopia')||k==='openape.slot'))),page===a?{'openape.mudtopia.1':JSON.stringify({kills:23,house:1})}:{}))
   await a.click('[data-duo=leave]');await a.click('#duoExit')
   await b.waitForFunction(()=>snapshot.players.length===1&&snapshot.players[0].name==='Reed')
   assert.deepEqual(errors,[])
 }catch(error){
   for(const page of [a,b])if(page&&!page.isClosed()){
     console.error(await page.evaluate(()=>[document.hidden,document.body.innerText.slice(-180).replaceAll('\n',' '),window.events?.slice(-8),window.snapshot?.players.map(p=>[p.seq,p.ride,p.x,p.z,p.alt,p.wins])]).catch(()=>null))
     await shot(page,page===a?'duo-a-error':'duo-b-error').catch(()=>{})
   }
   throw error
 }finally{await browser.close()}
})
