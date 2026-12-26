import * as T from 'three'
import {people} from './undertow-tales.js'
import {preferences} from './ui.js'

// Stage a paused conversation with the actual resident, costume and surroundings.
// Sampling the pose only for a draw keeps the simulation clock, world-space
// colliders, held implements and current animation phase intact on return.
export function dialogueLens({box,realm,scene,camera,p,hero,dragon}){
 const wide=matchMedia('(min-width: 920px) and (min-height: 540px)')
 const target=new T.Vector3(),eye=new T.Vector3(),direction=new T.Vector3()
 const rotation=new T.Euler(),pose=new Map()
 const set=(id,x,y=0,z=0)=>{
   if(!pose.has(id))pose.set(id,new T.Quaternion())
   pose.get(id).setFromEuler(rotation.set(x,y,z))
 }
 let shot=null
 function begin(name,line=''){
   const site=name&&realm.sites.find(s=>s.speaker?.name===name)
   const use=site&&Math.hypot(site.x-p.x,site.z-p.z)<4.1
   if(!use){shot=null;box.classList.remove('witness');return}
   const {person,props}=site.speaker
   const same=shot?.person===person
   const saved=person.rig.list.map(b=>[b,b.quaternion.clone()])
   shot={site,person,props,saved,wideShell:people[name][0]==='granny',age:same?shot.age:0,beat:0,next:0,
    question:line.includes('?'),length:Math.max(1.8,line.length*.046)}
   box.classList.toggle('witness',wide.matches)
 }
 function frame(dt,draw){
   if(!shot||!box.open)return
   const active=wide.matches
   box.classList.toggle('witness',active)
   if(!active)return
   const {site,person,props,saved,question,length}=shot
   const {root,rig,height:h}=person
   shot.age+=dt;shot.beat+=dt
   if(shot.age<shot.next)return
   shot.next=shot.age+1/24
   const time=preferences.motion?0:shot.beat
   const beat=time<length?Math.sin(Math.PI*Math.min(1,time/.9)):0
   const speech=Math.max(0,Math.min(1,(length-time)*3))
   const gesture=beat+.3*speech*Math.sin(time*3.1)**4
   const distance=((preferences.motion?1.87:1.81+.19*Math.exp(-shot.age*1.8))+(shot.wideShell?.56:0))*Math.max(1,1.55/camera.aspect)
   const fov=camera.fov,here=camera.position.clone(),look=camera.quaternion.clone()
   const yaw=root.rotation.y,light=scene.userData.stageLight
   const hidden=[hero.root,dragon.root,...props].filter(Boolean).map(o=>[o,o.visible])
   try{
     for(const [o] of hidden)o.visible=false
     const face=Math.atan2(p.x-site.x,p.z-site.z)
     root.rotation.y=face-.13
     const spread=1.32-person.anim.droop
     set('upperarm_l',-.16-.42*gesture,0,-spread+.23*gesture)
     set('lowerarm_l',-.25-1.18*gesture,-.12,-.28*gesture)
     set('upperarm_r',-.13,0,spread)
     set('lowerarm_r',-.34)
     set('spine_03',.025*Math.sin(time*1.9)+.03*gesture,.07)
     set('head',.04*Math.sin(time*7)*speech+(question?-.09:.08)*beat,.07+.04*Math.sin(time*1.6),question?-.085:gesture*.048)
     rig.apply(pose)
     root.updateWorldMatrix(true,true)
     root.getWorldPosition(target);target.y+=h*(shot.wideShell?.73:.755)
     direction.set(Math.sin(face+.22),0,Math.cos(face+.22))
     eye.copy(target).addScaledVector(direction,distance);eye.y+=.18
     camera.position.copy(eye);camera.lookAt(target)
     camera.fov=41;camera.updateProjectionMatrix()
     // Place the speaker just left of the dialogue without tilting the horizon.
     camera.projectionMatrix.elements[8]=.47
     camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
     scene.userData.stageLight={target,who:'hero'}
     draw()
   }finally{
     for(const [bone,q] of saved)bone.quaternion.copy(q)
     root.rotation.y=yaw;root.updateWorldMatrix(true,true)
     for(const [o,visible] of hidden)o.visible=visible
     scene.userData.stageLight=light
     camera.position.copy(here);camera.quaternion.copy(look)
     camera.fov=fov;camera.updateProjectionMatrix();camera.updateMatrixWorld()
   }
 }
 box.addEventListener('close',()=>{if(!box.open)begin(null)})
 return {begin,frame}
}
