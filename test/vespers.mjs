import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {join} from 'node:path'

// Capture the same latched camera and weather in disposable profiles. Only the
// intercepted module has travel shortcuts. Leave the live game's saves alone.
async function check(){
 const {default:puppeteer}=await import(process.env.PUPPETEER_CORE||'puppeteer-core')
 const browser=await puppeteer.launch({headless:true,executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--enable-unsafe-swiftshader','--no-first-run']})
 try{
  const source=(await readFile('main.js','utf8')).replace('frame(0);',`
   window.observe=(name,x,z,hours,angle,tilt,restored)=>{
    teleport(x,z);yaw=angle;pitch=tilt;zoom=arm=5.6
    scene.userData.dawn=restored;save.story.ending=restored?"share":null
    if(name==="throne"){
     save.seals=7
     const razz=enemies.find(e=>e.seal===4)
     razz.o.visible=false;razz.dead=Infinity
    }
    save.worldTime=hours*40
    iframe=30
    for(let i=0;i<12;i++)advance(.04)
    renderer.info.autoReset=false
    const times=[]
    for(let i=0;i<9;i++){
     renderer.info.reset()
     let start=performance.now()
     draw(t,p)
     times.push(performance.now()-start)
    }
    const info=renderer.info.render
    renderer.info.autoReset=true
    return [info.calls,info.triangles,times.sort((a,b)=>a-b)[4],scene.userData.rain,
     scene.getObjectByName('The last ferry').visible,scene.getObjectByName('Solar prominences').parent.visible,
     renderer.domElement.width,renderer.domElement.height]
   }
   frame(0);`)
  const ultra=!!process.env.QA_ULTRA
  for(const low of (ultra?[0]:[0,1])){
   const ctx=await browser.createBrowserContext(),page=await ctx.newPage(),errors=[]
   page.on('pageerror',err=>errors.push(err.message))
   page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
   page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
   await page.setViewport(ultra?{width:2560,height:1440}:{width:1280,height:800})
   await page.setRequestInterception(true)
   page.on('request',r=>r.url().endsWith('/main.js')?r.respond({contentType:'text/javascript',body:source}):r.continue())
   await page.goto('http://127.0.0.1:'+(process.env.PORT||4173)+(ultra?'/?ultra=1':'/?low='+low))
   await page.waitForFunction(()=>!!document.querySelector('#play')?.onclick)
   await page.click('#play')
   await page.waitForFunction(()=>window.observe&&document.querySelector('#titleScreen').hidden,{timeout:90000})
   await page.waitForFunction(()=>!document.getElementById('hatching'),{timeout:30000})
   await page.addStyleTag({content:'#overlay,#bellCall{visibility:hidden!important}'})
   for(const [name,...args] of [
    ['mire',0,12,16.5,0,.124],['rain',0,9,15,0,.24],['gate',0,-39,16.6,0,-.064],
    ['behind',0,-61,21,0,-.14],['throne',0,-61,21,0,-.14],['eclipse',0,-269,16,0,-.055],['dawn',0,-269,16,0,-.055,true]
   ]){
    const stats=await page.evaluate(a=>observe(...a),[name,...args])
    console.log(name,low,stats)
    assert.deepEqual(stats.slice(-2),ultra?[2560,1440]:[1280,800])
    if(name==='eclipse'||name==='dawn'){
     assert.equal(stats[4],false)
     assert.equal(stats[5],name==='eclipse')
    }else assert.equal(stats[4],true)
    if(name==='rain')assert.ok(stats[3]>.5)
    if(name==='mire'){
     const median=await page.evaluate(async()=>{
      const ms=[]
      let last=await new Promise(requestAnimationFrame)
      for(let i=0;i<12;i++){
       const now=await new Promise(requestAnimationFrame)
       ms.push(now-last);last=now
      }
      return ms.sort((a,b)=>a-b)[6]
     })
     console.log('Median frame interval (ms)',median)
    }
    if(process.env.QA_SHOTS)await page.screenshot({path:join(process.env.QA_SHOTS,name+low+'.jpg'),quality:95})
    assert.deepEqual(errors,[])
   }
   await ctx.close()
  }
 }finally{await browser.close()}
}
if(!process.env.NODE_TEST_CONTEXT)await check()
