// Only the pose crosses the wire. Keep the second ape's rig, grip solver and
// wing motion independent of the local player's controls, AI, gauges and save.
import * as T from 'three'
import {createHero} from './hero.js'
import {drake} from './dragon.js'
import {dragonFooting} from './dragon-footing.js'
import {restHeight} from './dragon-growth.js'
import {elementOf} from './dragon-elements.js'
import {flightState} from './flight.js'
import {wake} from './flight-fx.js'
import {regalia} from './art/world/regalia.js'
import {fit} from './scene.js'
import {beasts} from './realm.js'
import {animateMount} from './mounts.js'
import {createClock} from './duo-clock.js'

const {clamp,damp,lerp,smoothstep}=T.MathUtils
const {max,min,sin,cos,atan2,hypot,PI}=Math
const angle=(a,b)=>atan2(sin(b-a),cos(b-a))
const now=()=>performance.now()*.001

// Render two room ticks behind on the room's clock, and a little further on an
// uneven connection. Brief gaps coast for at most one tick,
// then the actor plants its feet. Never interpolate through a recall.
function timeline(){
 const frames=[],clock=createClock()
 let delay=.095,sampled=0
 function push(peer,server){
   const local=now(),prev=frames.at(-1)
   let time=Number.isFinite(server)?clock.stamp(server,local):local
   if(prev)time=max(prev.time+.001,time)
   if(prev&&prev.id===peer.id&&prev.seq===peer.seq)return
   if(prev&&(peer.id!==prev.id||time-prev.time>.45||
     hypot(prev.x-peer.x,prev.y-peer.y,prev.z-peer.z)>12))frames.length=0
   frames.push({...peer,time})
   if(frames.length>12)frames.shift()
 }
 function sample(){
   const local=now()
   // Ease the buffer length so the ally never visibly speeds up or stops.
   delay=damp(delay,clock.delay,1.4,min(.1,local-sampled));sampled=local
   const t=local-delay
   while(frames.length>2&&frames[1].time<=t)frames.shift()
   const a=frames[0],b=frames[1]||a
   if(!a)return null
   const span=max(.012,b.time-a.time)
   const late=max(0,t-b.time)
   const coast=1-smoothstep(late,.045,.22)
   const f=clamp((t-a.time)/span,0,1),u=f+min(late/span,.045/span,.7)*coast
   const blend=key=>lerp(a[key]||0,b[key]||0,f)
   const p={...(f<.5?a:b)}
   for(const k of ['x','y','z'])p[k]=lerp(a[k],b[k],u)
   p.yaw=a.yaw+f*angle(a.yaw,b.yaw)
   p.barrel=(a.barrel||0)+f*angle(a.barrel||0,b.barrel||0)
   for(const k of ['speed','turn','dy','alt','bank','scale'])p[k]=blend(k)
   p.speed*=coast;p.turn*=coast;p.dy*=coast
   for(const [key,duration] of [['cast',.55],['dodge',.46]]){
     // A fresh cast is a discontinuity, not a backwards wind-up.
     const amount=b[key]>a[key]+.1&&f<1?a[key]:blend(key)
     p[key]=clamp(amount-late/duration,0,1)
   }
   p.dx=b.x-a.x;p.dz=b.z-a.z
   return p
 }
 return {push,sample,clear(){frames.length=0;clock.reset()}}
}

function allyTag(camera){
 const plate=document.createElement('div'),name=document.createElement('span')
 const hp=document.createElement('div'),screen=new T.Vector3()
 plate.id='duo-peer'
 plate.hidden=true
 plate.style.cssText='position:absolute;left:0;top:0;pointer-events:none;background:linear-gradient(90deg,#06151600,#061516df 15% 85%,#06151600);padding:5px 22px 6px;color:#e1fff4;text-shadow:0 1px 3px #000;font:600 12px Inter,sans-serif;letter-spacing:.05em;white-space:nowrap;text-align:center'
 hp.style.cssText='height:2px;min-width:56px;margin-top:4px;background:#8af2cf;transform-origin:left;transition:transform .15s'
 plate.append(name,hp)
 document.getElementById('overlay').prepend(plate)
 return (root,p,distance)=>{
   if(!root){plate.hidden=true;return}
   screen.copy(root.position)
   screen.y+=p.ride<0?2.49:1.78
   camera.updateMatrixWorld()
   screen.project(camera)
   plate.hidden=screen.z<0||screen.z>1||Math.abs(screen.x)>.95||Math.abs(screen.y)>.93
   if(plate.hidden)return
   const caption='◇  '+p.name+(distance>20?'  ·  '+Math.round(distance)+' m':'')
   if(name.textContent!==caption)name.textContent=caption
   hp.style.transform='scaleX('+clamp(p.hp??1,0,1)+')'
   plate.style.transform='translate3d('+(screen.x+1)*50+'vw,'+(1-screen.y)*50+'vh,0) translate(-50%,-100%)'
 }
}

// Rebuild the flight inputs for the same animation sampler that drives the
// local mount. Use the actual Rider bone after foot placement, including the
// rolling thorax offset, so the saddle never trails the dragon in a bank.
function ridingDragon(model,art,element,floor,low){
 const {root,pose,b,tip}=drake(model,art)
 const feet=dragonFooting(element.id,root,model,b,floor)
 const group=new T.Group(),point=new T.Vector3(),dark=element.id==='dark'
 const trails=low?[]:[wake(group,element,21),wake(group,element,21)]
 const height=restHeight(model)
 group.add(root)
 let f
 function move(dt,t,p,rider,reset,fx,reduced){
   if(reset||!f){
     f=flightState();f.alt=p.alt
     for(const strip of trails)strip(point,0,0,0)
   }
   const scale=clamp(p.scale||6/height,.3,4)
   root.scale.setScalar(scale)
   root.position.set(p.x,p.y,p.z)
   root.rotation.y=p.yaw
   f.launch=f.alt===0&&p.alt>0
   f.contact=f.alt>0&&p.alt===0
   f.launchAge=f.launch?0:min(1,f.launchAge+dt)
   f.landAge=f.contact?0:min(1,f.landAge+dt)
   if(f.contact)f.landingForce=clamp(.24-f.vertical*.045,.24,1)
   f.touch=f.contact?f.landingForce:damp(f.touch,0,7,dt)
   f.alt=p.alt;f.air=smoothstep(p.alt,0,1.15);f.speed=p.speed
   f.vertical=p.dy;f.turnRate=clamp(p.turn,-3,3)
   f.bank=p.bank;f.barrel=reduced?0:p.barrel
   f.climb=damp(f.climb,clamp(p.dy/11,0,1),6.4,dt)
   f.dive=damp(f.dive,clamp(-p.dy/20,0,1),6.8,dt)
   f.boost=damp(f.boost,smoothstep(p.speed,19,32),6,dt)
   f.flare=damp(f.flare,(1-smoothstep(p.alt,2,8))*smoothstep(-p.dy,0,4),10,dt)
   const frame=pose(dt,t,p.speed/lerp(scale,1,f.air),f.air,f.bank,0,0,0,f)
   const pivot=dark?1.46:1.35
   const before=frame.bank
   if(f.barrel){
     frame.bank+=f.barrel;model.rotation.z=-frame.bank
     model.position.y+=pivot*(cos(before)-cos(frame.bank))*cos(frame.pitch)
   }
   feet.update(dt,frame,f.air,f,false)
   if(f.barrel)model.position.x+=pivot*(sin(frame.bank)-sin(before))
   b.Rider.getWorldPosition(rider.position)
   rider.rotation.set(-frame.pitch,p.yaw,frame.bank,'YXZ')
   rider.translateZ(-(dark?.23:.135)*scale)
   rider.translateY((dark?.124:.074)*scale)
   f.roll=frame.bank-f.barrel;f.thump=frame.thump
   const strength=reduced?0:f.air*smoothstep(p.speed,4,18)*(.47+.43*f.boost)
   trails.forEach((strip,i)=>strip(tip(i?-1:1,point),dt,strength,.92,scale))
   if(!reduced&&(f.launch||f.contact))fx.emit(root.position,element.tint,2*scale,low?4:10)
   return f
 }
 return {group,move}
}

export async function createPeer({scene,load,camera,fx,floor,player}){
 const [hero,kit]=await Promise.all([createHero(load,{}),load('world/regalia')])
 const {root,tip}=hero,track=timeline(),tag=allyTag(camera)
 const cache=new Map(),low=new URLSearchParams(location.search).get('low')==='1'
 root.visible=false;root.name='Clubhouse ally'
 scene.add(root)
 let active,time=0,previous,hit=0,dodgeYaw=0,waveAge=2
 function hide(){
   root.visible=false
   if(active)active.group.visible=false
   active=previous=null
   tag(null)
 }
 function request(key,id,make){
   if(cache.has(key))return
   cache.set(key,null)
   load(id).then(model=>{
     const result=make(model)
     result.group.visible=false
     scene.add(result.group)
     cache.set(key,result)
   }).catch(error=>console.warn('Unable to load allied mount',id,error))
 }
 function receive(p,server){
   if(!p||p.online===false||p.seq<0){track.clear();hide();return}
   if(![p.x,p.y,p.z,p.yaw].every(Number.isFinite))return
   track.push(p,server)
   const element=elementOf({element:p.element})
   request(element.id,element.model,model=>ridingDragon(model,regalia(kit),element,floor,low))
   if(p.ride>=0&&p.ride<3){
     const beast=beasts[p.ride]
     request(p.ride,beast.id,model=>({group:fit(model,beast.h,p.ride===1?0:-PI/2)}))
   }
 }
 function update(dt){
   const p=track.sample()
   if(!p)return
   dt=clamp(dt,0,.08)
   time+=dt
   const distance=hypot(camera.position.x-p.x,camera.position.y-p.y,camera.position.z-p.z)
   if(distance>(low?125:180)){if(root.visible)hide();return}
   const mount=p.ride===3?cache.get(elementOf({element:p.element}).id):cache.get(p.ride)
   if(active&&active!==mount)active.group.visible=false
   const reset=!previous||active!==mount||hypot(p.x-previous.x,p.y-previous.y,p.z-previous.z)>12
   active=mount
   root.visible=true
   root.position.set(p.x,p.y,p.z)
   root.rotation.set(0,p.yaw,0,'XYZ')
   const reduced=document.body.classList.contains('reduced')
   let dragonFlight
   if(mount){
     mount.group.visible=true
     if(p.ride===3)dragonFlight=mount.move(dt,time,p,root,reset,fx,reduced)
     else{
       const animal=mount.group
       animal.position.copy(root.position);animal.rotation.y=p.yaw
       if(p.ride===2)animal.position.y+=.6+.16*sin(time*(p.speed>1?9:2.2))
       const seat=animateMount(animal,p.ride,time,p.speed,true,dt)
       root.position.y=animal.position.y+seat
     }
   }
   const len=max(.001,hypot(p.dx,p.dz))
   const moveX=(p.dx*cos(p.yaw)-p.dz*sin(p.yaw))/len
   const moveZ=(p.dx*sin(p.yaw)+p.dz*cos(p.yaw))/len
   if(p.dodge&&len>.002)dodgeYaw=atan2(moveX,moveZ)
   hit=reset?0:p.hp<previous.hp?1:max(0,hit-dt/.46)
   const clearance=p.y-floor(p.x,p.z)
   waveAge+=dt
   hero.update(dt,time,{footwork:{},greeting:Math.sin(Math.PI*Math.min(1,waveAge)),speed:p.speed,turnRate:p.turn,moveX,moveZ,vertical:p.dy,
     floor,clearance,airborne:p.ride<0&&clearance>.14&&Math.abs(p.dy)>.05,
     ride:!!mount,dragonFlight,cast:p.cast,spell:p.spell||1,dodge:p.dodge,dodgeYaw,hit})
   tag(root,p,player?hypot(player.x-p.x,player.y-p.y,player.z-p.z):distance)
   previous=p
 }
 return {receive,update,root,tip,wave(){waveAge=0}}
}
