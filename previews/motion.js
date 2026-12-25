import * as T from 'three'
import {load} from '../scene.js'
import {createHero} from '../hero.js'
import {castDuration} from '../hero-motion.js'
import {trainingLine,createTraversal} from '../parkour.js'
import {buildCourse} from '../parkour-stone.js'

const $=id=>document.getElementById(id)
const canvas=$('stage'),renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
const scene=new T.Scene(),camera=new T.PerspectiveCamera(31,1,.05,60)
renderer.setPixelRatio(Math.min(devicePixelRatio,2))
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
const hero=await createHero(load)
scene.add(hero.root,new T.HemisphereLight(0xfffaff,0xdad3bb,1.75))
const sun=new T.DirectionalLight(0xffe3c4,3.2),rim=new T.DirectionalLight(0x86fff8,3)
sun.position.set(-3,6,4)
sun.castShadow=true
sun.shadow.mapSize.set(1024,1024)
Object.assign(sun.shadow.camera,{left:-3,right:3,bottom:-3,top:3,near:.1,far:15})
sun.shadow.normalBias=.013
sun.shadow.radius=4
rim.position.set(1,3,-4)
scene.add(sun,rim)
const shadow=new T.Mesh(new T.PlaneGeometry(30,30),new T.ShadowMaterial({opacity:.54}))
shadow.rotation.x=-Math.PI/2
shadow.receiveShadow=true
scene.add(shadow)
const grid=new T.GridHelper(18,36,0x9acbc9,0x9acbc9)
grid.material.transparent=true
grid.material.opacity=.115
scene.add(grid)
scene.fog=new T.FogExp2(0x142b30,.052)
const moves=['bolt','fire','drain','ice','storm']
const jobs={foraging:.9,woodcutting:1.7,fishing:2.4,construction:3.2,taming:1.7,cooking:1.5}
const flat=()=>0,blocks=trainingLine(flat),course=await buildCourse(blocks,load)
scene.add(course)
const traversal=createTraversal(flat),p=new T.Vector3(),velocity=new T.Vector3()
const runs={course:[12,3.75],vault:[12,1.34],wall:[15.6,1.85],ledge:[20.4,2.75]}
let yaw=-1.77,pitch=.11,zoom=1,drag,paused=false,elapsed=0,period=2.45,time=0
function restart(){
  const m=$('move').value
  course.visible=!!runs[m]
  if(course.visible){
    traversal.reset()
    p.set(0,0,runs[m][0])
    velocity.set(0,0,0)
    for(const [i,name] of ['Sill','Rampart','Landing'].entries()){
      course.getObjectByName(name).visible=m==='course'||m===['vault','wall','ledge'][i]
    }
  }
  hero.root.rotation.y=0
  grid.position.set(0,0,0)
}
function runCourse(m,dt){
  const solids=m==='course'?blocks:[blocks[['vault','wall','ledge'].indexOf(m)]]
  const forward=m==='ledge'&&traversal.active?.kind==='hang'&&elapsed<1.5?0:1
  if(!traversal.coast)velocity.lerp(new T.Vector3(0,0,8.525*forward),1-Math.exp(-dt*12))
  const result=traversal.advance(dt,p,velocity,solids,{x:0,z:forward,sprint:true,enabled:true,
    jump:m==='wall'&&elapsed>.74&&traversal.active?.kind==='wall'})
  const pose=result.pose
  if(pose){pose.ax-=p.x;pose.az-=p.z}
  course.position.set(-p.x,0,-p.z)
  grid.position.set(-p.x%.5,0,-p.z%.5)
  hero.root.position.y=p.y
  const face=pose?.face??Math.atan2(velocity.x,velocity.z)
  hero.root.rotation.y=T.MathUtils.damp(hero.root.rotation.y,face,16,dt)
  hero.update(dt,time,{speed:velocity.length(),parkour:pose,airborne:result.airborne,
    vertical:result.dy,clearance:p.y-result.ground,floor:(x,z)=>traversal.surface(p.x+x,p.z+z)})
}
restart()
function draw(){
  const jumping=['sequence','jump'].includes($('move').value),high=$('move').value==='storm'
  const radius=(course.visible?8.6:jumping?8.4:high?8.8:6.9)*zoom*Math.max(1,.98/camera.aspect)
  const focus=course.visible?1.2+.9*p.y:jumping?1.43+.7*hero.root.position.y:high?1.62:1.2
  camera.position.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch))
  camera.position.multiplyScalar(radius).y+=focus
  camera.lookAt(0,focus,0)
  if(course.visible)course.cutaway(p,camera.position)
  renderer.render(scene,camera)
  $('progress').style.width=100*elapsed/period+'%'
}
function resize(){
  renderer.setSize(innerWidth,innerHeight)
  camera.aspect=innerWidth/innerHeight
  camera.updateProjectionMatrix()
  draw()
}
function tick(dt){
  const m=$('move').value,spell=moves.indexOf(m)+1
  const sequence=m==='sequence'
  period=sequence?4.8:jobs[m]?jobs[m]+.8:spell||m==='guard'||m==='hit'?1.35:m==='idle'?6:2.45
  if(runs[m])period=runs[m][1]
  elapsed+=dt
  if(elapsed>=period){elapsed%=period;if(runs[m])restart()}
  time+=dt
  if(runs[m])return runCourse(m,dt)
  const state={speed:0}
  const u=elapsed-.38
  const action=(duration,start=.38)=>elapsed<start?0:Math.max(0,1-(elapsed-start)/duration)
  if(sequence){
    const ease=T.MathUtils.smoothstep
    state.speed=8.525*ease(elapsed,0,.38)*(1-ease(elapsed,2.52,2.92))
    state.dodge=action(.46,1.75)
    state.spell=1
    state.cast=action(castDuration,2.75)
    state.parry=action(.55,3.65)
  }
  if(m==='run'||m==='jump')state.speed=8.525
  if(m==='strafe')Object.assign(state,{speed:5.5,moveX:1,moveZ:0,locked:true})
  if(m==='jump'||sequence){
    const a=Math.max(0,elapsed-(sequence?.94:.77))
    state.clearance=Math.max(0,7.3*a-10*a*a)
    state.airborne=state.clearance>0
    state.vertical=state.airborne?7.3-20*a:0
  }
  if(m==='roll'||m==='side'){
    state.dodge=action(.46)
    state.dodgeYaw=m==='side'?Math.PI/2:0
  }
  if(spell)Object.assign(state,{spell,cast:action(castDuration)})
  if(m==='guard')state.parry=action(.55)
  if(m==='hit')state.hit=action(.46)
  if(jobs[m])Object.assign(state,{workType:m,work:u>0&&u<jobs[m]?u/jobs[m]:0})
  hero.root.position.y=state.clearance||0
  hero.update(dt,time,state)
  const distance=dt*(state.dodge?12:state.speed)
  grid.position.z=(grid.position.z-distance*Math.cos(state.dodgeYaw||0)*(1-(state.moveX||0)))%.5
  grid.position.x=(grid.position.x-distance*(state.moveX||Math.sin(state.dodgeYaw||0)))%.5
}
function pause(value){
  paused=value
  $('pause').textContent=paused?'Play':'Pause'
}
$('move').onchange=()=>{elapsed=0;restart();pause(false)}
$('pause').onclick=()=>pause(!paused)
$('next').onclick=()=>{pause(true);tick(1/60);draw()}
for(const button of document.querySelectorAll('[data-view]'))button.onclick=()=>{yaw=+button.dataset.view;pitch=.095;draw()}
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=e.pointerId}
canvas.onlostpointercapture=()=>{drag=null}
canvas.onpointermove=e=>{
  if(e.pointerId!==drag)return
  yaw-=e.movementX*.009
  pitch=T.MathUtils.clamp(pitch+e.movementY*.006,-.08,1.2)
  draw()
}
canvas.onwheel=e=>{zoom=T.MathUtils.clamp(zoom*Math.exp(e.deltaY*.001),.45,1.75);draw()}
addEventListener('resize',resize)
resize()
$('hint').textContent='Drag to orbit  ·  Scroll to zoom'
let previous=performance.now()
renderer.setAnimationLoop(now=>{
  const dt=Math.min(.06,Math.max(0,(now-previous)/1000))
  previous=now
  if(!paused){tick(dt*Number($('rate').value));draw()}
})
