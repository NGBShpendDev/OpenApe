// Run directly like test/e2e.mjs. Simulation controls are injected only into
// an isolated browser response, and never included in the shipped game.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
import {threshold} from '../talents.js'

test('Spellbook, reactions, empowered Stormcall and delayed Starfall', {
  timeout:90000,skip:process.env.NODE_TEST_CONTEXT?'Run directly with node test/magic.mjs':false
},async()=>{
  const {default:puppeteer}=await import(process.env.PUPPETEER_CORE||'puppeteer-core')
  const browser=await puppeteer.launch({
    executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless:true,args:['--enable-unsafe-swiftshader','--no-first-run','--no-default-browser-check']
  })
  try{
    const page=await browser.newPage(),errors=[]
    page.on('response',res=>{if(res.status()>=400)errors.push(res.status()+' '+res.url())})
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
    await page.setViewport({width:1366,height:820})
    const main=await readFile(new URL('../main.js',import.meta.url),'utf8')
    const body=main.replace('requestAnimationFrame(frame)','')
      .replace('draw(t,p)','if(paint)draw(t,p)')
      .replace('frame(0);',`
      let paint=true
      const dummy=enemies.find(e=>e.seal===1)
      window.qa={
        train(){
          skills.award('magic',${threshold(21)})
          skills.toggle()
          for(const id of [0,1,2,3,4,5]){
            document.querySelector('[data-knot="'+id+'"]').click()
            document.querySelector('[data-learn]').click()
          }
        },
        prepare(){
          skills.close()
          dummy.hp=dummy.max=3000
          dummy.cd=100
          // Isolate spell damage from the boss's separate guard-break multiplier.
          dummy.braceUntil=t+60
          yaw=-Math.PI/6
          const x=dummy.x-13*Math.sin(yaw),z=dummy.z+13*Math.cos(yaw)
          p.set(x,floor(x,z),z)
          lock(dummy)
          hp=50;quiet=20
          this.step(600)
        },
        step(ms,key){
          if(key)handle('Digit'+key)
          for(let j=0;j<ms;j+=20){
            paint=j+20>=ms
            frame(last+20)
          }
          return {combo,hp:dummy.hp,health:hp,mana,fire:cool[1],pending:!!fallingStar,
            label:$('target').innerText,shots:missiles.length,mark:dummy.charged-t,
            frozen:dummy.frozen>t,learned:save.skills.magic.learned}
        }
      }
      frame(0);`)
    await page.setRequestInterception(true)
    page.on('request',req=>req.url().endsWith('/main.js')?
      req.respond({contentType:'text/javascript',body}):req.continue())
    await page.goto('http://127.0.0.1:'+(process.env.PORT||4173)+'/?low=1',{waitUntil:'networkidle0'})
    if(await page.$('#play'))await page.click('#play')
    assert.deepEqual(errors,[])
    await page.waitForFunction(()=>window.qa||document.querySelector('#retry:not([hidden])'))
    assert.ok(await page.evaluate(()=>!!window.qa),await page.evaluate(()=>document.querySelector('#tip')?.textContent||'World did not load'))
    await page.waitForFunction(()=>!document.querySelector('#titleScreen:not([hidden])'))
    async function capture(name){
      if(process.env.QA_SHOTS)await page.screenshot({path:join(process.env.QA_SHOTS,'magic-'+name+'.jpg'),quality:94})
    }
    const step=(ms,key)=>page.evaluate((ms,key)=>qa.step(ms,key),ms,key)
    await page.evaluate(()=>qa.train())
    await page.evaluate(()=>document.fonts.ready)
    assert.equal(await page.$$eval('.gr-spell',rows=>rows.length),5)
    await capture('book')
    for(const [width,height] of [[1280,720],[1024,768],[820,768],[412,850]]){
      await page.setViewport({width,height})
      const spill=await page.$eval('#artBook',el=>el.scrollWidth-el.clientWidth)
      assert.ok(spill<=1,'Book overflow at '+width+'px: '+spill)
      await capture('book-'+width)
    }
    await page.setViewport({width:1366,height:820})
    await page.evaluate(()=>qa.prepare())
    await page.keyboard.press('1')
    await step(200)
    await capture('bolt')
    const marked=await step(320)
    assert.deepEqual(marked.learned,[0,1,2,3,4,5])
    assert.equal(marked.hp,2950)
    assert.ok(marked.mark>4.5)
    assert.match(marked.label,/Marked/)
    await capture('mark')
    await step(200,2)
    await capture('fire')
    const burst=await step(440)
    assert.equal(burst.hp,2754)
    assert.equal(burst.combo,3)
    assert.ok(burst.fire>0&&burst.fire<1.1)
    await capture('detonate')
    const storm=await step(380,5)
    // At level 21 every third spell also triggers Starshower (+22 damage, +8 mana).
    assert.equal(storm.hp,2497-22)
    assert.equal(storm.combo,0)
    assert.ok(storm.pending)
    await capture('storm')
    await step(380)
    await capture('star')
    // The falling star triggers Overload on the lightning aura.
    assert.equal((await step(300)).hp,storm.hp-Math.round(72*1.29))
    const drain=await step(500,3)
    assert.equal(drain.health,74)
    assert.ok(Math.abs(drain.mana-(100-65*.75-22.5+10+8+9*2.61))<3)
    await capture('drain')
    await step(260,4)
    await capture('ice')
    const frozen=await step(340)
    assert.ok(frozen.frozen)
    assert.match(frozen.label,/Shatter/)
    await capture('freeze')
    const shatter=await step(660,2)
    // Dark + ice exposes the target for both Shatter and its echo.
    assert.equal(shatter.hp,frozen.hp-Math.round(261*1.25)-Math.round(22*1.25))
    assert.equal(shatter.frozen,false)
    await capture('shatter')
    const expired=await step(3900)
    assert.equal(expired.combo,0)
    assert.equal(expired.shots,0)
    // Press Fireburst 102 ms before Arc Bolt's recovery ends. Keep 1 held
    // to verify the manual press takes priority over auto-casting.
    await page.keyboard.down('1')
    await step(140)
    await page.keyboard.press('2')
    const buffered=await step(160)
    await page.keyboard.up('1')
    assert.ok(buffered.fire>2.7)
    assert.equal((await step(450)).combo,3)
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
})
