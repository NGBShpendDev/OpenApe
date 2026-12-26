// Smoke-test unmodified builds using only public controls and a disposable profile.
// PREVIOUS_URL can point to a separately served copy of the last Dock release.
import test from 'node:test'
import assert from 'node:assert/strict'

test('A returning crowned player keeps the same progress across builds and graphics modes',{
 timeout:300000,skip:process.env.NODE_TEST_CONTEXT?'Run directly with node test/release.mjs':false
},async()=>{
 const {default:puppeteer}=await import(process.env.PUPPETEER_CORE||'puppeteer-core')
 const browser=await puppeteer.launch({headless:true,executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--no-first-run','--enable-gpu']})
 const key='openape.mudtopia.1',other='openape.mudtopia.slot.2'
 const base=process.env.RELEASE_URL||'http://127.0.0.1:'+(process.env.PORT||4173)+'/'
 const row={key:'copyOld',type:'Chair',x:-2,z:41,y:.05,a:.36,level:0}
 const seed={seals:7,bosses:15,kills:127,crowned:true,tamed:[0,1,2],house:3,worldTime:520,
   gold:127,meals:8,herbs:7,logs:15,pearls:9,ward:3,fish:5,gear:{weapon:'ember',outfit:'silk'},
   dragon:{element:'fire',hatched:true,bond:100},dragonStable:{ice:{xp:270,learned:[]},dark:{xp:500,learned:[]}},
   skills:{dragon:{xp:800,learned:[0]},construction:{xp:430,learned:[0]}},
   homestead:{built:['Kitchen'],layout:[row]},construction:{slots:[{rows:[row]}],parts:{panes:7},orders:9},
   trials:{pyreking:[{ms:32200,clean:true,wins:2}]}}
 try{
   const page=await browser.newPage(),errors=[]
   await page.setViewport({width:1440,height:900})
   page.on('pageerror',e=>errors.push(e.message))
   page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
   page.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])})
   const read=k=>page.evaluate(k=>localStorage.getItem(k),k)
   async function visit(url,low,fixture,check){
     const addr=new URL(url)
     addr.searchParams.set('low',low)
     await page.goto(addr.href,{waitUntil:'domcontentloaded',timeout:90000})
     if(fixture){
       await page.evaluate((k,other,data)=>{localStorage.setItem(k,JSON.stringify(data));localStorage.setItem(other,'{"kills":17}')},key,other,fixture)
       await page.reload({waitUntil:'domcontentloaded'})
     }
     await page.waitForFunction(()=>!!document.querySelector('#play')?.onclick,{timeout:60000})
     const old=await read(key)
     if(check&&process.env.REVISION){
       assert.equal(await page.$eval('meta[name=openape-commit]',m=>m.content),process.env.REVISION)
       assert.equal(await page.$eval('.return-dock',a=>a.getAttribute('href')),'/?game=mudtopia')
     }
     const start=Date.now()
     await page.click('#play')
     await page.waitForSelector('#overlay',{visible:true,timeout:110000})
     await page.keyboard.down('w')
     await new Promise(r=>setTimeout(r,600))
     await page.keyboard.up('w')
     assert.equal(await read(key+'.previous'),old)
     assert.equal(await read(other),'{"kills":17}')
     const save=JSON.parse(await read(key))
     assert.ok(save.inventory.claims.length>0)
     assert.ok(save.inventory.pack.some(Boolean))
     assert.equal(save.gear.weapon,seed.gear.weapon)
     assert.equal(save.gear.outfit,seed.gear.outfit)
     assert.equal(save.homestead.layout[0].a,row.a)
     assert.equal(save.construction.slots[0].rows[0].a,row.a)
     assert.ok(save.crowned&&save.trials.pyreking[0].clean)
     if(check){
       assert.ok(save.settlement)
       if(process.env.QA_SHOTS)await page.screenshot({path:process.env.QA_SHOTS+'/play-'+low+'.jpg',quality:90})
       await page.keyboard.press('i')
       await page.waitForSelector('.fieldPack',{visible:true})
       await page.keyboard.press('Escape')
     }
     console.log(addr.href,Date.now()-start,'ms including controls',save.kills,'kills',save.inventory.claims.length,'claims')
     assert.deepEqual(errors,[])
     return save
   }
   const old=await visit(process.env.PREVIOUS_URL||base,1,seed,false)
   const current=await visit(base,0,old,true)
   const low=await visit(base,1,null,true)
   for(const next of [current,low]){
     for(const k of ['seals','bosses','kills','crowned','tamed','house','gold','gear','trials','dragonStable','inventory','skills'])
       assert.deepEqual(next[k],old[k],k)
     for(const k of ['element','hatched','bond'])assert.equal(next.dragon[k],old.dragon[k],k)
     for(const k of ['built','layout'])assert.deepEqual(next.homestead[k],old.homestead[k],k)
     for(const k of ['parts','orders','slots'])assert.deepEqual(next.construction[k],old.construction[k],k)
   }
 }finally{await browser.close()}
})
