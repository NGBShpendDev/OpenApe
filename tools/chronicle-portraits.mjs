// Run against the local game server. Use its actual rigs, palettes and idle poses.
import {writeFile} from 'node:fs/promises'
const {default:puppeteer}=await import(process.env.PUPPETEER_CORE||'puppeteer-core')
const browser=await puppeteer.launch({headless:true,executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage()
 await page.goto('http://127.0.0.1:'+(process.env.PORT||4173))
 await page.exposeFunction('storeImage',(name,data)=>writeFile('art/chronicle/'+name+'.webp',Buffer.from(data.split(',')[1],'base64')))
 await page.evaluate(async()=>{
  const T=await import('three'),{load,fit}=await import('./scene.js'),{Person}=await import('./art/story/person.js')
  const {territories,invaders}=await import('./frontier.js'),{createMonster}=await import('./monsters.js')
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true})
  renderer.setSize(440,440)
  renderer.toneMapping=T.ACESFilmicToneMapping
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.01,60)
  scene.add(new T.HemisphereLight(0xfff4e3,0xa2c8ff,1.8))
  function sun(x,y,z,c,power){
   const light=new T.DirectionalLight(c,power)
   light.position.set(x,y,z);scene.add(light)
  }
  sun(-4,6,4,0xffe4c0,3);sun(2,3,-3,0x80ffe2,5);sun(5,1,2,0xffc278,1.3)
  const extra=new Set(invaders.map(a=>a[0]))
  for(const id of [...territories.map(r=>r.model),'t_dabney','colossus','witch','gatorking','spider','serpent',...extra]){
   const npc=id.startsWith('t_')
   let root
   if(npc){
    const actor=new Person(await load('story/'+id),2)
    actor.anim.time=1
    for(let i=0;i<20;i++)actor.update(.03)
    root=actor.root
   }else root=extra.has(id)?await createMonster(id,2,load):fit(await load(id),2)
   scene.add(root)
   root.rotation.y=.39
   root.updateMatrixWorld(true)
   const box=new T.Box3().setFromObject(root,true),center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3())
   if(npc)center.y=box.max.y-.32*size.y
   camera.zoom=2/(npc?size.y*.73:Math.max(size.y,size.x)*1.09)
   camera.updateProjectionMatrix()
   camera.position.copy(center).add(new T.Vector3(0,npc?0:3,20))
   camera.lookAt(center)
   renderer.render(scene,camera)
   await window.storeImage(id,renderer.domElement.toDataURL('image/webp',.9))
   scene.remove(root)
  }
 })
}finally{await browser.close()}
