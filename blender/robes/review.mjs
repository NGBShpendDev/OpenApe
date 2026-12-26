import {writeFile} from 'node:fs/promises'
import {vestments} from '../../art/armory/catalog.js'
import {orderByKey} from '../../tide.js'
const {default:puppeteer}=await import(process.env.PUPPETEER_CORE||'puppeteer-core')
const out=process.env.QA_SHOTS||'previews/robes'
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
    window.shot=async (data,view,w,h)=>{
      v.resize(w,h,1)
      await v.show(data,view,false,0,data.chest?'chest':'outfit')
      v.reset()
      v.render()
      return v.canvas.toDataURL('image/webp',.965).split(',')[1]
    }
  })
  const shots=async (data,view,w,h)=>Buffer.from(await page.evaluate((...a)=>window.shot(...a),data,view,w,h),'base64')
  for(const item of [...vestments,...Object.values(orderByKey)]){
    const id=item.key||item.id,gear=item.key?Object.fromEntries(['chest','helmet','gloves','boots','weapon','amulet'].map(k=>[k,id+'-'+k])):{outfit:id}
    if(process.argv.includes('--icons')){
      const b=await shots(gear,'piece',256,256)
      if(errors.length||b.length<1500)throw Error(errors[0]||'Empty portrait '+id)
      await writeFile('art/armory/icon-'+(gear.chest||id)+'.webp',b)
    }else{
      for(const v of ['front','figure'])await writeFile(out+'/'+id+'-'+v+'.webp',await shots(gear,v,520,800))
      if(errors.length)throw Error(errors[0])
    }
  }
}finally{await browser.close()}
