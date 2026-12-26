// Headless, isolated stills in the live WebGL materials. No game save.
import {writeFile} from 'node:fs/promises'
const {default:puppeteer}=await import(process.env.PUPPETEER_CORE||'puppeteer-core')
const browser=await puppeteer.launch({headless:true,executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage(),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error'){console.error(m.text());errors.push(m.text())}})
  await page.goto('http://127.0.0.1:'+(process.env.PORT||4173)+'/previews/armory.html')
  const shots=await page.evaluate(async()=>{
    const {createHero}=await import('./hero.js'),{load}=await import('./scene.js'),T=await import('three')
    const {RoomEnvironment}=await import('three/addons/environments/RoomEnvironment.js')
    const h=await createHero(load),scene=new T.Scene(),camera=new T.OrthographicCamera(-1.25,1.25,1.25,-1.25,.01,20)
    const renderer=new T.WebGLRenderer({antialias:true})
    renderer.setSize(480,480)
    renderer.setClearColor(0x19232d)
    scene.environment=new T.PMREMGenerator(renderer).fromScene(new RoomEnvironment(),.04).texture
    scene.environmentIntensity=.72
    renderer.toneMapping=T.ACESFilmicToneMapping
    const sun=new T.DirectionalLight(0xffefd2,3.2)
    sun.position.set(2,4,3)
    scene.add(h.root,sun,new T.HemisphereLight(0xddeaff,0x80719b,1.5))
    await h.robe.material.map.ready
    const frames=[]
    for(const id of ['wanderer','meridian']){
      h.equip(id==='wanderer'?{}:{chest:id+'-chest',helmet:id+'-helmet',weapon:id+'-weapon'},{'meridian-chest':3})
      for(let i=0;i<243;i++){
        const ride=i>=184&&i<232
        const state={speed:i<115?8.525:0,ride,cast:i>=152&&i<179?.8:0,airborne:i>=115&&i<144,vertical:3,dodge:i>=73&&i<100?(100-i)/27:0}
        h.update(1/60,i/60,state)
        if(![36,44,50,89,129,166,215,242].includes(i))continue
        const y=ride?.13:1.07
        camera.position.set(5,y+.6,i===242?-9:i===44||i===166?6:.85)
        camera.lookAt(0,y,0)
        renderer.render(scene,camera)
        frames.push(renderer.domElement.toDataURL('image/jpeg',.94).split(',')[1])
      }
    }
    return frames
  })
  if(errors.length)throw Error(errors[0])
  for(const [i,src] of shots.entries())await writeFile(process.env.QA_SHOTS+'/pose'+i+'.jpg',Buffer.from(src,'base64'))
}finally{await browser.close()}
