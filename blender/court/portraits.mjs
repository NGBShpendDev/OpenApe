// Run with the local game server and Puppeteer. Capture game materials at rest.
import {writeFile} from 'node:fs/promises'
const {default:puppeteer}=await import(process.env.PUPPETEER_CORE||'puppeteer-core')
const browser=await puppeteer.launch({headless:true,executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--enable-unsafe-swiftshader','--no-first-run']})
try{
 const page=await browser.newPage()
 page.on('console',m=>console.log(m.text().slice(0,150)))
 await page.goto('http://127.0.0.1:'+(process.env.PORT||4173))
 await page.exposeFunction('storeCourtPortrait',(id,b)=>writeFile('art/chronicle/'+id+'.webp',Buffer.from(b.split(',')[1],'base64')))
 await page.evaluate(async()=>{
  const T=await import('three'),{load}=await import('./scene.js'),{actor}=await import('./court-cast.js')
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-.63,.63,.63,-.63,.01,50)
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true})
  renderer.setSize(480,480);renderer.toneMapping=T.ACESFilmicToneMapping
  scene.add(new T.HemisphereLight(0xfff4e3,0xb0c2ff,1.95))
  for(const [x,y,z,c,power] of [[-4,6,4,0xffe4c0,3],[2,3,-3,0x80ffe2,5],[5,1,2,0xffc278,1.3]]){
   const light=new T.DirectionalLight(c,power)
   light.position.set(x,y,z);scene.add(light)
  }
  for(const id of ['sage','razz','eclipse']){
   const sage=id==='sage',root=actor(await load(sage?id:'razz'),2,id)
   scene.add(root);root.rotation.y=sage?.36:-.38
   root.animate('idle',.5)
   camera.position.set(0,1.54,10);camera.lookAt(0,1.49,0)
   renderer.render(scene,camera)
   await window.storeCourtPortrait(id==='eclipse'?'razz-core':id,renderer.domElement.toDataURL('image/webp',.94))
   scene.remove(root)
  }
 })
}finally{await browser.close()}
