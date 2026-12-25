import {readFile} from 'node:fs/promises'
import test from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'

test('Hunt, practice a trade, explore, reload, resume the same story',{
 skip:process.env.NODE_TEST_CONTEXT?'Run directly with node test/fieldwork.mjs':false,timeout:140000
},async()=>{
 const {default:puppeteer}=await import(process.env.PUPPETEER_CORE||'puppeteer-core')
 const browser=await puppeteer.launch({headless:true,executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--enable-unsafe-swiftshader','--no-first-run','--no-default-browser-check']})
 try{
  const page=await browser.newPage(),errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)})
  const body=(await readFile('main.js','utf8')).replace('requestAnimationFrame(frame)','').replace('frame(0);',`
  window.journeyQA={save,
   step(n){for(let i=0;i<n;i++)advance(1/30)},
   fish(){
    const site=sites.find(s=>s.type==='fishing')
    teleport(site.x,site.z)
    action(site)
    this.step(86)
    return save.skills.fishing.xp
   },
   hunt(){
    const e=enemies.find(e=>e.name==='Mire Widow')
    resetEnemy(e);e.dead=0;e.pos.copy(p);e.pos.z-=4
    damage(e,0,200)
    const ids=equipment.pending.slice()
    drops.tick(8);drops.tick(1)
    return ids
   }
  }
  frame(0);`)
  await page.setRequestInterception(true)
  page.on('request',r=>r.url().endsWith('/main.js')?r.respond({contentType:'text/javascript',body}):r.continue())
  await page.setViewport({width:1366,height:820})
  const shot=async name=>{if(process.env.QA_SHOTS)await page.screenshot({path:join(process.env.QA_SHOTS,name+'.jpg'),quality:94})}
  async function ready(){
   await page.waitForFunction(()=>typeof document.querySelector('#play')?.onclick==='function')
   await page.click('#play')
   await page.waitForFunction(()=>window.journeyQA&&document.querySelector('#titleScreen').hidden,{timeout:45000})
   await page.evaluate(()=>journeyQA.step(175))
  }
  const read=()=>page.evaluate(()=>journeyQA.save)
  const journal=async()=>{
   await page.click('#questJournal')
   await page.click('[data-act=fieldwork]')
   await page.waitForSelector('.fieldGoals')
  }
  await page.goto('http://127.0.0.1:'+(process.env.PORT||4173)+'/?low=1')
  await shot('journey');await ready()
  assert.equal(await page.evaluate(()=>journeyQA.fish()),30)
  await page.evaluate(()=>{for(let i=0;i<5;i++)journeyQA.hunt()})
  await journal()
  assert.deepEqual(await page.$$eval('.fieldGoals progress',els=>els.map(e=>e.value)),[5,1])
  await page.click('[data-act=follow]')
  assert((await read()).story.roam)
  await page.evaluate(()=>{journeyQA.fish();journeyQA.fish()})
  const before=await read()
  assert.deepEqual(before.fieldwork,{hunts:5,trades:3})
  await page.reload();await ready()
  const back=await read()
  assert.deepEqual(back.fieldwork,before.fieldwork)
  assert(back.story.roam)
  await journal();await shot('fieldwork')
  await page.click('[data-act=follow]')
  const resumed=await read()
  assert(!resumed.story.roam)
  assert.equal(resumed.chronicle.focus,before.chronicle.focus)
  assert.equal(await page.evaluate(()=>journeyQA.fish()),180)
  assert.ok((await page.evaluate(()=>journeyQA.hunt())).length>=1)
  assert.deepEqual((await read()).fieldwork,{hunts:6,trades:4})
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})
