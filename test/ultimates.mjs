// Run with the menu tests' Chrome setup. The game never exposes these hooks.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
import {ultimates} from '../paths.js'
import {schools} from '../styles.js'

test('All sixteen specializations can train, equip and hit in game',{
 timeout:180000,skip:process.env.NODE_TEST_CONTEXT?'Run directly with node test/ultimates.mjs':false
},async()=>{
 const {default:puppeteer}=await import(process.env.PUPPETEER_CORE||'puppeteer-core')
 const browser=await puppeteer.launch({headless:true,
   executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
   args:['--enable-unsafe-swiftshader','--no-first-run','--no-default-browser-check']})
 try{
   const page=await browser.newPage(),errors=[]
   page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
   page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
   await page.setViewport({width:1440,height:900})
   const source=await readFile(new URL('../main.js',import.meta.url),'utf8')
   const body=source.replace('requestAnimationFrame(frame)','').replace('frame(0);',`
    window.qa={
      save,skills,book,dragon,
      train(id){
        const skill=id==='magic'||id==='dragon'
        if(skill)skills.award(id,8000)
        else book.earn(id,8000)
        for(let i=0;i<20;i++){
          if(skill)skills.learn(id,i)
          else book.train(id,i)
        }
      },
      interrupt(){
        const e=enemies.find(e=>e.seal===1)
        for(let i=0;i<80;i++)advance(.025)
        e.burn=null
        for(let i=0;i<4;i++)damage(e,8,1,{amount:1,color:starter.tint})
        e.burn=null
        const before=e.hp
        handle('Digit6')
        if(!dragon.casting)throw Error('unable to begin interruption check')
        dragon.hurt(999)
        for(let i=0;i<50;i++)advance(.025)
        return [dragon.casting,dragon.charge,e.hp===before,dragon.life.resting]
      },
      run(id,n){
        const e=enemies.find(e=>e.seal===1)
        teleport(e.x,e.z)
        resetEnemy(e);e.hp=e.max=5000;e.cd=100;e.stunned=t+60
        yaw=0;p.set(e.x,floor(e.x,e.z+(id==='dragon'?6:3)),e.z+(id==='dragon'?6:3));lock(e)
        hp=50;quiet=100;mana=stamina=100
        save.dragonManual=true
        if(id!=='dragon')fighting.equip(id)
        const tick=n=>{for(let i=0;i<n;i++)advance(.025)}
        tick(24)
        if(id==='dragon'){
          for(let i=0;i<3;i++)damage(e,8,1,{amount:1,color:starter.tint})
          if(n===18){
            fighting.equip('magic')
            for(let i=0;i<5;i++)fighting.credit('magic')
            handle('KeyZ');tick(92)
            if(!document.querySelector('.dgUltimate').textContent.includes('Concord'))throw Error('missed combo')
          }else damage(e,8,1,{amount:1,color:starter.tint})
          if(dragon.charge!==100)throw Error('missing dragon charge')
        }else for(let i=0;i<5;i++)fighting.credit(id)
        e.burn=null
        const before=e.hp
        handle(id==='dragon'?'Digit6':'KeyZ')
        const name=id==='dragon'?dragon.ultimate[0]:fighting.action?.m.name
        if(id!=='dragon')tick(88)
        else{
          tick(13)
          if(before!==e.hp||!dragon.casting||dragon.charge)throw Error('bad windup '+[before,e.hp,dragon.casting,dragon.charge])
          const times=[]
          renderer.info.autoReset=false
          const snap=()=>{
            renderer.info.reset()
            const start=performance.now()
            draw(t,p)
            times.push(performance.now()-start)
          }
          let steps=0
          while(e.hp===before&&steps++<40)tick(1)
          tick(8)
          for(let i=0;i<3;i++){snap();tick(1)}
          window.qa.perf=[renderer.info.render.calls,times.sort((a,b)=>a-b)[1]]
          renderer.info.autoReset=true
        }
        return {name,dealt:before-e.hp,charge:id==='dragon'?dragon.charge:fighting.charge,
          freeze:e.frozen>t,burn:!!e.burn,hp,mana,stamina,ward:iceShell>t}
      }
    }
    frame(0);`)
   await page.setRequestInterception(true)
   page.on('request',r=>r.url().endsWith('/main.js')?r.respond({contentType:'text/javascript',body}):r.continue())
   const shot=async name=>{
     if(process.env.QA_SHOTS)await page.screenshot({path:join(process.env.QA_SHOTS,name+'.jpg'),quality:94})
   }
   for(const line of ['fire','ice','dark']){
     await page.goto('http://127.0.0.1:'+(process.env.PORT||4173)+'/?low=1',{waitUntil:'networkidle2'})
     await page.click('[data-element='+line+']');await page.click('#play')
     await page.waitForFunction(()=>window.qa&&document.querySelector('#titleScreen').hidden,{timeout:55000})
     await page.keyboard.press('Escape')
     await page.click('#system .pauseList [data-route="KeyK"]')
     await page.click('[data-art=dragon]')
     assert.equal(await page.$eval('#artBook',e=>e.dataset.tree),line)
     await page.keyboard.press('Escape')
     for(const id of line==='fire'?[...schools,'dragon']:['dragon']){
       await page.evaluate(id=>qa.train(id),id)
       const key=id==='dragon'?line:id
       for(const n of [18,19]){
         await page.evaluate(({id,n})=>{
           qa.skills.focus(id==='dragon'?'dragon':'magic')
           if(id!=='dragon'){
             document.querySelector('[data-styles]').click()
             document.querySelector('[data-school="'+id+'"]').click()
           }
           document.querySelector('[data-knot="'+n+'"]').click()
           document.querySelector('[data-ult="'+n+'"]').click()
         },{id,n})
         if(n===18)await shot('tree-'+key)
         if(id==='dragon'&&n===19){
           const original=await page.evaluate(()=>JSON.stringify(qa.save.skills.dragon))
           await page.click('[data-line="'+(line==='ice'?'dark':'ice')+'"]')
           await page.click('[data-knot="18"]')
           assert.equal(await page.$('.inspector button'),null)
           assert.equal(await page.evaluate(()=>JSON.stringify(qa.save.skills.dragon)),original)
         }
         await page.keyboard.press('Escape')
         const result=await page.evaluate(({id,n})=>qa.run(id,n),{id,n})
         if(id==='dragon'){
           await shot('concord-'+line+'-'+n)
           console.log('calls, CPU ms',await page.evaluate(()=>qa.perf))
         }
         console.log(key,n,result.name,result.dealt)
         assert.equal(result.name,ultimates[key][n-18][0])
         assert(result.dealt>0&&result.charge===0)
         if(n===19&&id==='dragon')assert.deepEqual(await page.evaluate(()=>qa.interrupt()),[false,100,true,true])
         if(key==='fire')assert(result.burn)
         if(key==='ice')assert(result.freeze)
         if(key==='ice'&&n===19)assert(result.ward)
         if(key==='dark'&&n===19)assert.equal(result.mana,100)
       }
     }
   }
   assert.deepEqual(errors,[])
 }finally{await browser.close()}
})
