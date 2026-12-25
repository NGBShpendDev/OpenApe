// Render the exported meshes in their native WebGL materials.
import {writeFile} from 'node:fs/promises'
import {additions} from '../tide.js'
const {default:puppeteer}=await import(process.env.PUPPETEER_CORE||'puppeteer-core')
const browser=await puppeteer.launch({headless:true,executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage()
 await page.goto('http://127.0.0.1:'+(process.env.PORT||4173)+'/previews/armory.html')
 await page.evaluate(async()=>{
   const T=await import('three'),{kitPart}=await import('./art/armory/tide.js'),{load}=await import('./scene.js')
   const kit=await load('armory/tide')
   const renderer=new T.WebGLRenderer({alpha:true,antialias:true})
   renderer.setSize(256,256)
   const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.01,20)
   scene.add(new T.HemisphereLight(0xfff4ed,0x96a6c5,2))
   for(const [x,y,z,color,p] of [[-2,4,4,0xffedc6,3],[2,2,-1,0xb7d9ff,5],[3,-1,2,0xffc596,1]]){
     const light=new T.DirectionalLight(color,p);light.position.set(x,y,z);scene.add(light)
   }
   cam.position.z=5
   window.portrait=({id,slot,set})=>{
     const pivot=new T.Group(),part=kitPart(kit,id)
     pivot.add(part)
     if(slot==='chest')for(const sign of [1,-1]){
       const shoulder=kitPart(kit,set+'-shoulder')
       shoulder.position.set(.051*sign,.076,-.018);shoulder.scale.x=sign;pivot.add(shoulder)
     }
     if(slot==='gloves'){
       const hand=kitPart(kit,set+'-hand')
       hand.position.set(.269,0,.029);pivot.add(hand)
     }
     if(slot==='weapon'){part.position.y=-.75;part.rotation.z=-.7;part.position.set(0,-.88,0).applyQuaternion(part.quaternion)}
     if(slot==='gloves')pivot.rotation.z=.88
     if(slot==='amulet')pivot.rotation.z=Math.PI
     pivot.rotation.x=.26;pivot.rotation.y=slot==='boots'?-.88:-.36
     const bounds=new T.Box3().setFromObject(pivot,true),size=bounds.getSize(new T.Vector3())
     pivot.position.sub(bounds.getCenter(new T.Vector3()))
     const h=slot==='weapon'?.51:Math.max(size.x,size.y)*.57
     if(slot==='weapon')pivot.position.set(0,0,0)
     Object.assign(cam,{left:-h,right:h,bottom:-h,top:h});cam.updateProjectionMatrix()
     scene.add(pivot);renderer.render(scene,cam);scene.remove(pivot)
     return renderer.domElement.toDataURL('image/webp',.93).split(',')[1]
   }
 })
 for(const item of Object.values(additions).flat()){
   const data=await page.evaluate(it=>window.portrait(it),item)
   await writeFile(new URL('../art/armory/icon-'+item.id+'.webp',import.meta.url),Buffer.from(data,'base64'))
 }
}finally{await browser.close()}
