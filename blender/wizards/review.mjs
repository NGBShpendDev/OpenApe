import {writeFile} from 'node:fs/promises'
import {cuts,accessories} from '../../wardrobe.js'
const {default:puppeteer}=await import(process.env.PUPPETEER_CORE||'puppeteer-core')
const out=process.env.QA_SHOTS||'previews/wizards'
const browser=await puppeteer.launch({headless:true,executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage(),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error'){console.error(m.text());errors.push(m.text())}})
  await page.goto('http://127.0.0.1:'+(process.env.PORT||4173)+'/previews/armory.html')
  await page.evaluate(async()=>{
    const {studio}=await import('./art/armory/studio.js')
    const v=await studio()
    document.body.replaceChildren(v.canvas)
    document.body.classList.add('reduced')
    window.shot=async (key,slot,w,h)=>{
      v.resize(w,h,1)
      await v.show({outfit:'wanderer',[slot]:key+'-'+slot},'piece',false,0,slot,{}, {[slot]:key})
      v.reset()
      v.render()
      return v.canvas.toDataURL('image/webp',.965).split(',')[1]
    }
  })
  const shots=async (data,view,w,h)=>Buffer.from(await page.evaluate((...a)=>window.shot(...a),data,view,w,h),'base64')
  for(const key of Object.keys(cuts))for(const slot of Object.keys(accessories)){
    const id=key+'-'+slot
    const icons=process.argv.includes('--icons')
    const size=icons?256:480
    const b=await shots(key,slot,size,size)
    if(errors.length||b.length<1000)throw Error(errors[0]||'Empty portrait '+id)
    await writeFile((icons?'art/armory/icon-':out+'/')+id+'.webp',b)
  }
}finally{await browser.close()}
