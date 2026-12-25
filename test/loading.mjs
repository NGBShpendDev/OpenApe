// Keep the main module in flight long enough to observe a real automatic change.
import test from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'

test('Regional loading views, pan, tip rotation and entry', {
  timeout:90000,skip:process.env.NODE_TEST_CONTEXT?'Run directly with node test/loading.mjs':false
},async()=>{
  const {default:puppeteer}=await import(process.env.PUPPETEER_CORE||'puppeteer-core')
  const browser=await puppeteer.launch({
    executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless:true,args:['--enable-unsafe-swiftshader','--no-first-run','--no-default-browser-check']
  })
  try{
    const page=await browser.newPage(),errors=[]
    const shot=async name=>{
      if(process.env.QA_SHOTS)await page.screenshot({path:join(process.env.QA_SHOTS,'loading-'+name+'.jpg'),quality:94})
    }
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
    const view=async name=>{
      await page.waitForFunction(name=>document.querySelector('#vistaTitle').textContent===name &&
        document.querySelector('#vistas img:last-child')?.naturalWidth>1600,{timeout:11000},name)
      return page.$eval('#tip',p=>p.textContent)
    }
    const transform=()=>page.$eval('#vistas img:last-child',el=>getComputedStyle(el).transform)
    await page.setViewport({width:1440,height:900})
    let release
    const hold=new Promise(resolve=>release=resolve)
    await page.setRequestInterception(true)
    page.on('request',async req=>{
      if(req.url().endsWith('/main.js'))await hold
      await req.continue()
    })
    await page.goto('http://127.0.0.1:'+(process.env.PORT||4173)+'/?low=1',{waitUntil:'networkidle0'})
    await page.click('#play')
    const first=await view('Lumenwild')
    const before=await transform()
    await wait(950)
    assert.notEqual(await transform(),before)
    await shot('wild')
    const tips=new Set([first,await view('Ashen Caldera')])
    await wait(1200)
    await shot('ash')
    for(const name of ['Frostveil','Eclipse Reach','Lantern Mire','Lumenwild']){
      await page.keyboard.press('ArrowRight')
      tips.add(await view(name))
      await wait(1100)
      await shot(name.split(' ')[0])
    }
    assert.equal(tips.size,6)
    await page.click('#previousRegion')
    await view('Lantern Mire')
    release()
    await page.waitForSelector('#enterWorld',{visible:true,timeout:45000})
    assert.equal(await page.$eval('#overlay',el=>el.hidden),true)
    await shot('ready')
    await page.keyboard.press('Enter')
    await page.waitForSelector('#titleScreen',{hidden:true})
    assert.equal(await page.$eval('#overlay',el=>el.hidden),false)
    await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}])
    await page.reload({waitUntil:'networkidle0'})
    await page.setViewport({width:390,height:844})
    await page.click('#play')
    await view('Ashen Caldera')
    assert.equal(await transform(),'none')
    await shot('portrait')
    await page.waitForSelector('#titleScreen',{hidden:true})
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
})
