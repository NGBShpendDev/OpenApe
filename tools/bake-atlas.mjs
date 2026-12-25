// Run with serve.js active. Rasterize using the actual terrain and path sampler.
import {writeFile} from 'node:fs/promises'
const {default:puppeteer}=await import(process.env.PUPPETEER_CORE||'puppeteer-core')
const browser=await puppeteer.launch({headless:true,executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'})
try{
 const page=await browser.newPage()
 await page.goto('http://127.0.0.1:'+(process.env.PORT||4173))
 const data=await page.evaluate(async()=>{
   const {terrainPatch}=await import('/atlas.js'),{radius}=await import('/biomes.js')
   return terrainPatch(-radius,-radius,radius,2).toDataURL('image/webp',.91)
 })
 await writeFile(new URL('../art/high-road.webp',import.meta.url),Buffer.from(data.split(',')[1],'base64'))
}finally{await browser.close()}
