// Run against a local server with node test/flight.mjs. Uses a fresh browser profile.
import test from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {elements} from '../dragon-elements.js'

test('Free flight with all starters, HUD toggle, dive and save isolation',{
 timeout:150000,skip:process.env.NODE_TEST_CONTEXT?'Run directly with node test/flight.mjs':false
},async()=>{
 const {default:puppeteer}=await import(process.env.PUPPETEER_CORE||'puppeteer-core')
 const browser=await puppeteer.launch({
   executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
   headless:true,args:['--enable-unsafe-swiftshader','--no-first-run','--no-default-browser-check']
 })
 try{
   const base='http://127.0.0.1:'+(process.env.PORT||4173)+'/'
   const page=await browser.newPage(),errors=[]
   page.on('pageerror',err=>errors.push(err.message))
   await page.setViewport({width:1360,height:840})
   await page.goto(base)
   const saved=JSON.stringify({kills:27,house:2,dragon:{hatched:true,element:'dark',bond:55}})
   await page.evaluate(data=>localStorage.setItem('openape.mudtopia.1',data),saved)
   const press=k=>page.keyboard.press(k)
   for(const [kind,element] of Object.entries(elements)){
     await page.goto(base+'?flight='+kind+(kind==='dark'?'&low=1':''))
     await page.waitForSelector('#overlay.ridingDragon',{visible:true})
     await page.waitForSelector('#flightBar button[aria-label="'+element.attack+'"]')
     await press('g')
     await page.waitForSelector('#overlay.flightPhoto')
     await page.keyboard.down('w')
     await page.keyboard.down('Shift')
     await page.waitForFunction(()=>Number(document.querySelector('#flightBar b').textContent)>25)
     if(process.env.QA_SHOTS)await page.screenshot({path:join(process.env.QA_SHOTS,'flight-'+kind+'.jpg'),quality:96})
     await page.keyboard.up('Shift')
     await page.keyboard.up('w')
     await press('g')
     await page.waitForSelector('#overlay.flightPhoto',{hidden:true})
     await press('f')
     await page.waitForFunction(()=>document.querySelector('#flightBar strong').textContent==='Grounded')
     await press('y')
     await page.waitForSelector('#overlay.ridingDragon',{hidden:true})
     await press('Escape')
     await page.waitForSelector('#resume')
     assert.match(await page.$eval('#system',el=>el.textContent),/Free flight/)
     await page.click('#leave')
     await page.waitForSelector('#homeMenu',{visible:true})
     assert.equal(await page.evaluate(()=>localStorage.getItem('openape.mudtopia.1')),saved)
     assert.deepEqual(errors,[])
   }
 }finally{await browser.close()}
})
