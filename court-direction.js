import * as T from 'three'
import {glow} from './scene.js'
import {aureole} from './court-cast.js'
import {dialogue} from './court-voice.js'
import {facialRig,bodyRig,performance} from './court-face.js'
import {sound} from './foley.js'

const v=(...args)=>new T.Vector3(...args)
const ease=T.MathUtils.smoothstep
const {sin,cos,PI}=Math

// Camera offsets and eye lines relative to each meeting. Keep a little more
// space below the actors for subtitles. The two reverse shots stay on one
// side of the line joining the player to Sage.
const shots={
 pair:[.04,1.38,3.52, 0,1.14,0, 43],
 sage:[-1.43,1.66,1.46, .63,1.51,0, 34],
 hero:[1.38,1.66,1.58, -.59,1.51,0, 39],
 signal:[0,1.68,2.75, 0,1.24,0, 44],
 cage:[-.58,1.14,4.28, .16,1.12,0, 42],
 break:[-.78,1.38,3.65, .09,1.2,0, 42],
 join:[.04,1.61,2.93, 0,1.33,0, 44],
 cradle:[-.38,1.61,3.22, 0,1.21,0, 44],
 pass:[.16,1.47,3.07, 0,1.19,0, 44]
}

export function direct({scene,camera,hero,world,realm,dragon,draw,clock,p,floor},body,sage,razz,eclipse,heart,reduced){
 const player=hero.root
 const stage=new T.Group()
 stage.visible=false;scene.add(stage);stage.add(sage,razz,eclipse)
 const voice=dialogue()
 const faces=[player,sage,razz,eclipse].map(facialRig)
 const bodies=[sage,razz,eclipse].map((o,i)=>bodyRig(o,i===0))
 const halo=aureole(1.85,0xffda90)
 const nimbus=glow(0x5dffeb,2.2,.51)
 stage.add(halo,nimbus)
 const bands=Array.from({length:4},()=>{
  const ring=aureole(2.34,0xff3870)
  stage.add(ring);return ring
 })
 const core=new T.Group()
 const spark=new T.Mesh(new T.OctahedronGeometry(.123),new T.MeshBasicMaterial({color:0xffe2a3,toneMapped:false}))
 core.add(spark,heart)
 const pulse=glow(0xff3760,1.26,1)
 core.add(pulse);stage.add(core)
 const flash=aureole(2.1,0xffefa7)
 const flare=glow(0xffd17e,3,1)
 stage.add(flash,flare)
 // Individual shards travel out along the broken lock's four bands.
 const shards=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0xffdb88,toneMapped:false}),88)
 shards.frustumCulled=false;stage.add(shards)
 const pose=new T.Object3D()
 const left=player.getObjectByName('middle_01_l'),right=sage.getObjectByName('RightHandMiddle1')
 // Align the middle knuckles for the pull. The arm starts in a fresh
 // animation pose every frame, so corrections cannot accumulate on replay.
 const joints=['lowerarm_l','upperarm_l'].map(name=>player.getObjectByName(name))
 const from=v(),to=v(),correction=new T.Quaternion()
 function contact(weight){
  for(let i=0;i<4;i++)for(const joint of joints){
   from.copy(a);to.copy(b)
   joint.parent.worldToLocal(from).sub(joint.position).normalize()
   joint.parent.worldToLocal(to).sub(joint.position).normalize()
   correction.setFromUnitVectors(from,to)
   joint.quaternion.premultiply(correction.slerp(identity,1-.64*weight))
   left.getWorldPosition(a)
  }
 }
 const identity=new T.Quaternion()
 const a=v(),b=v(),eye=v(),target=v(),origin=v()
 let chapter,beat,boss,time,age,previous,hidden
 function place(obj,x,z){
  obj.position.set(x,floor(x,z),z)
 }
 function setWorld(at){
  realm.tick(clock(),at);world.update(0,clock(),at)
 }
 function start(){
  // Locomotion reads the unwrapped Euler yaw directly. A quaternion
  // round trip can flip the other two angles by pi when looking north.
  previous={position:player.position.clone(),rotation:player.rotation.clone(),staff:hero.staff.visible,
    eye:camera.position.clone(),rotationCam:camera.quaternion.clone(),fov:camera.fov}
  hidden=[body,dragon.root,...realm.mounts,...realm.enemies.flatMap(e=>[e.o,e.ring])].map(o=>[o,o.visible])
  for(const face of faces)face.attach()
  scene.userData.bellTheatre=true
  stage.visible=true;time=0
 }
 function stop(){
  scene.userData.portraitFocus=0
  scene.userData.stageLight=null
  voice.stop()
  for(const face of faces)face.detach()
  for(const body of bodies)body.reset()
  stage.visible=false
  player.position.copy(previous.position);player.rotation.copy(previous.rotation);hero.staff.visible=previous.staff
  camera.position.copy(previous.eye);camera.quaternion.copy(previous.rotationCam)
  camera.fov=previous.fov;camera.updateProjectionMatrix()
  scene.userData.bellTheatre=false
  setWorld(p)
  for(const [o,visible] of hidden)o.visible=visible
  hidden=null
 }
 function select(memory){
  chapter=memory
  const z=chapter.z
  origin.set(0,floor(0,z),z);setWorld(origin)
  for(const [o] of hidden)o.visible=false
  razz.visible=eclipse.visible=false
  boss=z< -200?eclipse:razz
  place(boss,0,z-(boss===razz?4.25:6))
 }
 const fromEye=new T.Vector3(),fromRotation=new T.Quaternion()
 let fromFov,blend
 function speak(line){
  blend=chapter.id==='undertow'&&chapter.lines.indexOf(line)>0
  fromEye.copy(camera.position);fromRotation.copy(camera.quaternion);fromFov=camera.fov
  beat=line;age=0
  for(const body of bodies)body.reset()
  voice.play(line,chapter.lines[chapter.lines.indexOf(line)+1])
  const shot=beat.shot
  if(['signal','break','cradle'].includes(shot))sound('ferry')
  else if(shot==='fall')sound('gate')
  else if(shot==='giant')sound('impact',1)
  else if(['join','pass','catch'].includes(shot))sound('relic')
  else sound(beat.who==='razz'?'roll':'take')
  // A new take always begins with the selected pose, including after rewind.
  sage.animate('idle',0);boss.animate('idle',0)
 }
 function burst(center,u){
  shards.visible=flash.visible=flare.visible=u>0&&u<1&&!reduced()
  if(!shards.visible)return
  flash.position.copy(center);flash.quaternion.copy(camera.quaternion)
  flash.material.opacity=1-u;flash.scale.setScalar(.1+2.4*u)
  flare.position.copy(center);flare.material.opacity=(1-u)**3
  for(let i=0;i<shards.count;i++){
   const angle=i*2.4,dist=(.6+(i%7)*.47)*u
   pose.position.copy(center)
   pose.position.x+=dist*cos(angle);pose.position.z+=.58*dist*sin(angle)
   pose.position.y+=((i%13)*.41-1.3)*u-u*u*2
   pose.rotation.set(u*7,i+u*6,angle)
   pose.scale.set(.028,.14,.021).multiplyScalar(1-u)
   pose.updateMatrix();shards.setMatrixAt(i,pose.matrix)
  }
  shards.instanceMatrix.needsUpdate=true
 }
 function render(dt){
  const {shot,who,motion}=beat,{z,id}=chapter
  const still=reduced(),final=boss===eclipse
  const prev=age
  age+=dt;time+=dt
  const speech=voice.sample(age),act=performance(beat,speech,still)
  const talking=who==='hero'
  for(const body of bodies)body.reset()
  const dolly=still?0:ease(age,0,4)
  const faceBoss=['giant','confess','fall','stand','catch'].includes(shot)
  const bond=['signal','break','join','pass','cradle','catch'].includes(shot)
  const locked=shot==='cage'||shot==='break'
  const release=shot==='break'?ease(age,.6,1.47):0
  const clasp=shot==='join'||shot==='signal'
  const span=locked?1.09:clasp?.755:bond?.9:faceBoss?1.24:.96
  place(player,-span,z)
  place(sage,span,z-.07)
  sage.position.y+=locked?.26*(1-release):0
  player.rotation.set(0,faceBoss?2.82:1.19,0)
  sage.rotation.y=faceBoss?-2.82:-1.13
  const armed=faceBoss&&final&&shot!=='catch'&&shot!=='fall'
  const reach=bond?ease(age,0,.65):0
  hero.update(dt,clock()+time,{crowned:chapter.crowned||['crown','parade','heart','home'].includes(id),floor,
   cinema:{reach,armed,gesture:talking&&!bond?act.gesture:0,tilt:talking?act.tilt:-.34*act.tilt,
    yaw:faceBoss?.1:.23,pitch:(faceBoss?-.49:bond?.12:-.04)+(talking?act.pitch:-.36*act.pitch)}})
  hero.staff.visible=armed
  const gesture=bond?'reach':who==='sage'?motion:'idle'
  const hold=gesture==='reach'
  const rate=hold&&dt?Math.min(1,Math.max(0,1.16-prev)/dt):1
  sage.animate(!hold&&age>2.98?'idle':gesture,dt,rate)
  boss.visible=faceBoss
  if(boss.visible){
   const move=shot==='catch'?'death':who==='razz'?motion:'idle'
   if(shot==='catch'&&!prev)boss.animate(move,1.85)
   boss.animate(move==='taunt'&&age>2.4?'idle':move,dt,move==='plead'&&age>1.94?0:1)
  }
  bodies[0].pose(act,who==='sage',faceBoss)
  if(boss.visible)bodies[final?2:1].pose(act,who==='razz',false)
  const speaker=talking?0:who==='sage'?1:final?3:2
  for(let i=0;i<faces.length;i++){
   const focus=i===speaker
   const blink=still?0:Math.max(0,1-Math.abs(((time+i*1.38)%(3.76+i*.17))-1.82)/.107)
   const react=who==='razz'&&motion!=='plead'?-.18:.36
   faces[i].pose(focus?speech.mouth:null,act.smile*(focus?1:react),act.brow*(focus?1:.45),blink,act.furrow*(focus?1:.32))
  }
  const ground=boss.position.y-origin.y
  let frame=shots[shot]
  if(shot==='confess')frame=[1.3,4.88,-.15,0,ground+6.21,-6,44]
  else if(faceBoss){
   const fallen=shot==='fall'||shot==='catch'
   frame=final?[.03,.83,3.9,0,ground+(fallen?2.42:3.08),-5.5,fallen?52:64]:
    [0,.96,3.47,0,ground+1.77,-4.25,52]
  }
  // Cut in after the wide entrance. Keep the whole handoff in view.
  if(shot==='giant'&&motion!=='special'&&speech.t>1.65)
   frame=final?[-1.25,4.95,.17,0,ground+6.19,-6,44]:[-.89,2.79,-.53,0,ground+3.53,-4.25,43]
  if(shot==='pair'&&speech.t>2.28&&speech.duration>3)
   frame=talking?shots.hero:shots.sage
  const [x,y,d,tx,ty,tz,fov]=frame
  eye.set(x+dolly*.17,y+.075*dolly,d-.25*dolly).add(origin)
  target.set(tx,ty,tz).add(origin)
  camera.position.copy(eye);camera.lookAt(target)
  camera.fov=2*T.MathUtils.radToDeg(Math.atan(Math.tan(T.MathUtils.degToRad(fov/2))*Math.max(1,(faceBoss?.92:1.15)/camera.aspect)))
  if(blend&&!still&&age<.35){
   const w=1-ease(age,0,.35)
   camera.position.lerp(fromEye,w)
   camera.quaternion.slerp(fromRotation,w)
   camera.fov+=(fromFov-camera.fov)*w
  }
  camera.updateProjectionMatrix()
  const close=frame===shots.hero||frame===shots.sage||shot==='confess'||(shot==='giant'&&fov<=44)
  scene.userData.portraitFocus=close?eye.distanceTo(target):0
  scene.userData.stageLight=close?{target,who,large:faceBoss}:null
  halo.position.copy(sage.position);halo.position.y+=1.62;halo.position.z-=.42
  halo.quaternion.copy(camera.quaternion);halo.rotateZ(still?0:time*.14)
  halo.material.opacity=locked?0:.72
  nimbus.position.copy(halo.position)
  for(const [i,ring] of bands.entries()){
   ring.visible=locked&&release<1
   if(!ring.visible)continue
   ring.position.copy(sage.position);ring.position.y+=.27+.52*i
   ring.rotation.set(-PI/2+(i%2?.16:-.16),.1,still?0:time*(i%2?1:-1))
   ring.material.opacity=1-release;ring.scale.setScalar(1+release*1.2)
  }
  if(shot==='break'&&prev<.61&&age>=.61)sound('impact',4)
  left.getWorldPosition(a);right.getWorldPosition(b)
  if(clasp)contact(ease(age,.31,.85))
  a.y+=.145;b.y+=.145
  core.visible=bond||shot==='fall'
  if(core.visible){
   const red=id==='heart'
   heart.visible=red;spark.visible=!red&&shot!=='join'
   pulse.material.color.setHex(red?0xff3459:0x42ffde)
   pulse.material.opacity=red?.58:.81
   if(red)core.rotation.set(.14,.35*sin(time*2),time*.44)
   else core.rotation.set(time*.48,time*1.7,.22)
   core.scale.setScalar((red?1.35:.78)*(still?1:1+.13*sin(time*8)))
   if(shot==='catch'||shot==='fall'){
    boss.getObjectByName('spine_05').getWorldPosition(b);b.z+=1.17
    const fly=shot==='catch'?ease(age,.04,1.48):0
    core.position.copy(b).lerp(a,fly);core.position.y+=.7*sin(fly*PI)
   }else core.position.copy(a).lerp(b,shot==='pass'?ease(age,.2,1.35):shot==='cradle'?0:shot==='break'?release:.5)
  }
  if(shot==='break')burst(b,ease(age,.6,2.25))
  else burst(core.position,shot==='catch'?ease(age,1.35,2.6):shot==='join'?ease(age,.5,2.2):0)
  draw(clock(),origin)
 }
 return {start,select,speak,render,stop,get failed(){return voice.failed}}
}
