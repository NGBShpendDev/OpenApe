import {Euler,Quaternion,Group} from 'three'
import {poseKoda} from './koda-motion.js'
import {kodaActions} from './koda-actions.js'
import {Rig} from './art/hero/rig.js'
import {distanceTo} from './parkour.js'

const {sin,cos,hypot,atan2,exp,min,max,PI}=Math
export function kodaCompany(options){
 const {actor,cargo,scene,sites,world,floor,p,save,fx}=options
 const actions=kodaActions(options)
 const rig=new Rig(actor),angles=new Euler(),pose=new Map()
 const company=new Group()
 company.name='Mudwater • Swamp Origins'
 actor.name='Koda 7623';cargo.name='Mudwater booster box'
 cargo.traverse(o=>{
   const m=o.material
   if(m?.name==='Packet'){
     m.emissiveMap=m.map;m.emissive.setRGB(.78,.68,.45)
   }
 })
 company.add(actor,cargo);scene.add(company)
 actor.traverse(o=>{
   if(o.isMesh){o.castShadow=true;o.frustumCulled=false}
 })
 // Leave the starting path and the training vault clear.
 const site={x:-1.43,z:6.2,type:'story',kind:'koda',label:'Meet Koda',range:3.15}
 sites.push(site)
 const {x,z}=site
 cargo.rotation.y=.42
 cargo.position.set(x-.74,floor(x-.74,z+.18)-.015,z+.18)
 world.solids.push({x:cargo.position.x,z:cargo.position.z,r:.49,h:1.05})
 const q=actor.position
 q.set(x+.12,floor(x+.12,z),z)
 actor.rotation.y=.45
 let assist=0,phase=0,activity=0,greet=0,hover=0,lastRead=0
 function joint(name,x,y=0,z=0){
   if(!pose.has(name))pose.set(name,new Quaternion())
   pose.get(name).setFromEuler(angles.set(x,y,z,'XYZ'))
 }
 function update(dt,t,hero,near,away,locked){
   actions.tick(dt,locked)
   const g=actions.gesture
   const {read,stay}=save.koda
   const follow=read&&!stay
   site.label=read?'Mudwater · Swamp Origins':'Meet Koda'
   const distance=hypot(p.x-x,p.z-z)
   cargo.visible=distance<50
   actor.visible=follow?!away:distance<38
   if(!actor.visible)return
   if(read!==lastRead){lastRead=read;greet=1}
   const a=hero.rotation.y
   let X=x+.12,Z=z
   if(follow){
     // Try the opposite shoulder or the wake when a wall blocks the flank.
     for(const side of [1.55,-1.55,0]){
       X=p.x+side*cos(a)-1.05*sin(a)
       Z=p.z-side*sin(a)-1.05*cos(a)
       if(!near.some(o=>distanceTo(o,X,Z)<.42)&&Math.abs(floor(X,Z)-p.y)<1.25)break
     }
   }
   if(follow&&g?.kind==='pat'){
     X=p.x+.59*cos(a)+.69*sin(a);Z=p.z-.59*sin(a)+.69*cos(a)
   }
   const dx=X-q.x,dz=Z-q.z,d=hypot(dx,dz)
   const relocating=d>11
   const step=relocating?d:min(12.6*dt,max(0,d-.08)*(1-exp(-dt*5.7)))
   if(d>.001){q.x+=dx*step/d;q.z+=dz*step/d}
   if(relocating)fx.emit(q,0x8be9ff,.6,4)
   const pace=relocating?0:min(1,step/max(.001,dt*3))
   activity+=(pace-activity)*(1-exp(-dt*12))
   const float=follow&&(step>dt*3.4||near.some(o=>distanceTo(o,q.x,q.z)<.29)||p.y>floor(q.x,q.z)+1)
   hover+=((float?1:0)-hover)*(1-exp(-dt*10))
   const gaze=g?.target?.pos??g?.target
   const target=gaze?atan2(gaze.x-q.x,gaze.z-q.z):pace>.4?atan2(dx,dz):atan2(p.x-q.x,p.z-q.z)
   const diff=target-actor.rotation.y
   actor.rotation.y+=atan2(sin(diff),cos(diff))*(1-exp(-dt*9))
   phase+=Math.min(step,3.5*dt)*5.7+dt*hover*4
   greet=max(0,greet-dt*.8)
   assist=max(0,assist-dt*1.8)
   const boost=sin(PI*assist)
   const offset=poseKoda(joint,t,phase,activity,hover,sin(PI*greet),boost,g?.kind,g?.u||0)
   const ground=floor(q.x,q.z)
   const y=ground+offset+hover*(max(0,p.y-ground)+.48+.08*sin(t*5))
   q.y=relocating?y:max(ground-.012,q.y+(y-q.y)*(1-exp(-dt*28)))
   rig.apply(pose)
 }
 return {site,update,actions,lift(){if(!save.koda.stay)assist=1}}
}
