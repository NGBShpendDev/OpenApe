import * as T from 'three'
const {min,max,exp,sin,cos,PI,hypot}=Math
const {clamp,smoothstep}=T.MathUtils
const V=(...a)=>new T.Vector3(...a)

// Values are independent of damage upgrades. A levelled basic attack still
// reads as a quick tap. The last beat of a finisher carries the most weight.
export function strikeProfile(form,finish=false,side=0){
 const heavy=['fault','smash','toll','dive','shatter','parry','reversal','starfall'].includes(form)
 const light=['cut','bolt','bash','wing','wave','drain'].includes(form)
 const weight=finish?1:heavy?.8:light?.32:.53
 const lift=form==='rise'?1:form==='gale'?.48:form==='wing'?.24:0
 const slam=['smash','dive','comet','fault','hail','starfall'].includes(form)
 const stop=finish?.078:heavy?.052:light?.019:.032
 return {form,weight,side,lift,slam,stop,finish}
}
export function techniqueProfile(a,bonus){
 const {form}=a.m,last=a.beat===a.beats.length-1
 const side=['cut','cross','spin','wheel','glide','wing','gale'].includes(form)?
   (a.beat+a.chain)%2?-1:1:0
 return strikeProfile(form,last&&(a.m.ultimate||bonus),side)
}

// Stability decays between exchanges. Never cancel a guardian's telegraph,
// and leave a window after a stagger for an ordinary enemy to fight back.
export function staggerTime(e,hit,t){
 const forced=['smash','fault','toll'].includes(hit.form)||hit.crush
 if(e.boss||e.seal||e.hp<=0||e.frozen>t||e.stunned>t||e.resistUntil>t)return 0
 const threshold=1.28+.12*min(5,e.h)
 const carried=max(0,(e.pressure||0)-max(0,t-(e.lastPressure||0)-.48)*1.45)
 e.lastPressure=t
 e.pressure=carried+hit.weight
 if(!forced&&e.pressure<threshold)return 0
 e.pressure=0
 const duration=forced?.92:.42
 e.resistUntil=t+duration+1.6
 return duration
}

// Retain the real root, its AI, lock point and collision footprint. The
// visual pivot follows the ground. Apply joint offsets after clip sampling,
// restoring the sampled transforms before the next animation update.
function rigFor(e){
 const pivot=new T.Group(),joints=[]
 pivot.name='Recoil'
 for(const child of [...e.o.children])if(child!==e.mark)pivot.add(child)
 e.o.add(pivot)
 for(const [names,amount] of [[['Spine','spine','neck0'],.46],[['Spine02','Spine2','neck1'],.33],[['Head','head','neck2'],.31]]){
   const bone=names.map(n=>pivot.getObjectByName(n)).find(o=>o?.isBone)
   if(bone)joints.push({bone,amount,base:bone.quaternion.clone()})
 }
 return {pivot,joints,applied:false}
}
function restore(rig){
 if(!rig.applied)return
 for(const j of rig.joints)j.bone.quaternion.copy(j.base)
 rig.applied=false
}
const rotation=new T.Quaternion(),local=new T.Quaternion(),axis=V()
function pose(e,s){
 const {pivot,joints}=s.rig
 const {hit,age}=s, u=age/s.duration
 // At contact, hips yield first and the head follows a fraction later.
 const load=smoothstep(age,0,hit.slam?.057:.038)
 const force=s.strength*load*(1-smoothstep(u,.18,1))
 const recoil=force*(1-1.33*smoothstep(u,.22,.77))
 const twist=hit.side*.19*recoil
 const lean=hit.slam?-.23:.16
 const yaw=e.o.rotation.y
 const x=s.dx*cos(yaw)-s.dz*sin(yaw),z=s.dz*cos(yaw)+s.dx*sin(yaw)
 const hop=s.lift*4*u*(1-u)
 const carry=s.previous?1-smoothstep(age,0,.082):0
 const offset=min(.28,e.h*.09)*force
 pivot.position.set(x*offset,hop-(hit.slam?.034*force*e.h:0),z*offset)
 pivot.rotation.set(z*lean*recoil,twist,-x*lean*recoil,'YXZ')
 if(carry){
   pivot.position.lerp(s.previous.position,carry)
   pivot.quaternion.slerp(s.previous.rotation,carry)
 }
 if(!joints.length)return
 // Convert the world-space blow into each joint's parent frame. Imported
 // skins have different bind axes, so a fixed local Euler offset won't work.
 axis.set(s.dz*lean,hit.side*.29,-s.dx*lean)
 // Carry the outgoing torso deflection in world space through rapid
 // reversals. Never accumulate offsets on top of the sampled clip.
 const lag=smoothstep(age,.009,.055)
 axis.multiplyScalar(recoil*lag)
 if(carry)axis.lerp(s.previous.bend,carry)
 s.bend.copy(axis)
 const magnitude=axis.length()
 if(!magnitude)return
 axis.normalize()
 for(const j of joints){
   const {bone,base,amount}=j
   base.copy(bone.quaternion)
   bone.parent.getWorldQuaternion(local).invert()
   rotation.setFromAxisAngle(axis,magnitude*amount)
   rotation.premultiply(local).multiply(local.invert())
   bone.quaternion.premultiply(rotation)
 }
 s.rig.applied=true
}

export function createReactions(scene,combat,origin,reduced,feedback,chip){
 const active=new Map(),rigs=new WeakMap()
 const geometry=chip||new T.OctahedronGeometry(1),matrix=new T.Object3D(),white=new T.Color(0xfff9d2)
 const tint=new T.Color()
 const sparks=new T.InstancedMesh(geometry,new T.MeshBasicMaterial({
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,vertexColors:!!geometry.attributes.color
 }),120)
 sparks.name='Contact sparks'
 sparks.instanceMatrix.setUsage(T.DynamicDrawUsage)
 sparks.frustumCulled=false;sparks.visible=false;scene.add(sparks)
 const flashes=[]
 let strongest=null,kick=0,side=0,age=0
 function clear(e){
   const rig=rigs.get(e)
   if(rig){
     restore(rig)
     rig.pivot.rotation.set(0,0,0);rig.pivot.position.set(0,0,0)
   }
   active.delete(e)
   e.pressure=e.lastPressure=e.resistUntil=e.flash=0
 }
 function reset(){
   for(const e of active.keys())clear(e)
   flashes.length=0;sparks.visible=false;kick=0;strongest=null
 }
 function strike(e,h,t,color){
   const seconds=staggerTime(e,h,t)
   if(seconds){
     combat.cancel(e);e.rush=null;e.stunned=t+seconds;e.cd=max(e.cd,.34)
   }
   const braced=e.seal||e.boss
   const kill=e.hp<=0,weight=kill?max(.76,h.weight):h.weight
   const strength=(.5+.78*weight)*(braced?.59:1)*(reduced()?.64:1)
   const dx=e.pos.x-origin.x,dz=e.pos.z-origin.z,len=hypot(dx,dz)||1
   const x=dx/len,z=dz/len,swing=h.side*.68
   const rig=rigs.get(e)||rigFor(e)
   rigs.set(e,rig)
   const prev=active.get(e)
   const previous=prev?{position:rig.pivot.position.clone(),rotation:rig.pivot.quaternion.clone(),bend:prev.bend}:null
   const startHeight=max(0,previous?.position.y||0)
   const lift=braced||e.h>4||h.slam||reduced()?0:max(0,h.lift*.72-startHeight*.42)
   const duration=lift>.3?.55:.24+.22*weight
   active.set(e,{rig,age:0,hit:h,strength,previous,bend:V(),dx:x+swing*z,dz:z-swing*x,lift,duration})
   e.flash=max(e.flash||0,.085+weight*.105)
   if(len<36){
     const pos=e.pos.clone().add(V(-x,0,-z).multiplyScalar(min(.95,.2*e.h)))
     pos.y+=e.h*(h.slam?.36:.54)+max(0,rig.pivot.position.y)
     const calm=reduced()
     const count=calm?3:Math.round(6+weight*8)
     flashes.push({pos,age:0,count,weight,color:new T.Color(color),x,z,side:h.side,calm,lift:h.lift,slam:h.slam,seed:t*13+e.pos.x})
     if(flashes.length>14)flashes.shift()
   }
   if(h.form!=='companion'&&(!strongest||weight>strongest.weight)){
     strongest={weight,side:h.side,stop:kill?max(.05,h.stop):h.stop,heavy:seconds>0||kill}
   }
   return seconds
 }
 function tick(dt){
   for(const [e,s] of active){
     s.age+=dt
     if(s.age>=s.duration){
       restore(s.rig)
       s.rig.pivot.rotation.set(0,0,0);s.rig.pivot.position.set(0,0,0)
       active.delete(e)
     }else pose(e,s)
   }
   // A whole crowd shares one transient, one camera impulse and one hit stop.
   if(strongest){
     const h=strongest
     feedback(h.stop,h.weight,h.heavy)
     if(h.weight>kick*.55){kick=h.weight;side=h.side;age=0}
     strongest=null
   }
   let n=0
   for(let j=flashes.length-1;j>=0;j--){
     const f=flashes[j]
     f.age+=dt
     const u=f.age/(.19+.13*f.weight)
     if(u>=1){flashes.splice(j,1);continue}
     for(let i=0;i<f.count&&n<sparks.instanceMatrix.count;i++){
       // Strike direction biases the spray. Drag shortens the hot streak
       // while gravity bends both the path and its tangent.
       const a=i*2.4+f.seed,dx=cos(a)+.79*f.side
       const dy=sin(a)+(f.slam?-.51:.2+f.lift*.95)
       const reach=(.55+.26*(i%4))*(.76+f.weight*.57)*(f.calm?.55:1)
       const drag=1-(1-u)**2,depth=.31+.24*sin(3*a)
       axis.set(dx*f.z-f.x*depth,dy,-dx*f.x-f.z*depth).normalize()
       matrix.position.copy(f.pos).addScaledVector(axis,.09+drag*reach)
       const drop=f.calm?.12:.47
       matrix.position.y-=drop*u*u
       axis.multiplyScalar(reach*(1-u));axis.y-=drop*u
       matrix.quaternion.setFromUnitVectors(T.Object3D.DEFAULT_UP,axis.normalize())
       const w=(.062+.043*f.weight)*(1-u)
       matrix.scale.set(w,(.36+.27*f.weight)*(1-u)**2*(f.calm?.53:1),w)
       matrix.updateMatrix();sparks.setMatrixAt(n,matrix.matrix)
       tint.copy(f.color).lerp(white,i%3?.48*(1-u):.91).multiplyScalar(1.65*(1-u*u))
       sparks.setColorAt(n++,tint)
     }
   }
   sparks.visible=!!n;sparks.count=n
   if(n)sparks.instanceMatrix.needsUpdate=sparks.instanceColor.needsUpdate=true
 }
 function camera(dt,look,yaw){
   if(!kick)return
   age+=dt
   if(age>.24||reduced()){kick=0;return}
   const pulse=kick*.085*exp(-age*15)*sin(57*age)
   look.y+=pulse;look.x+=cos(yaw)*pulse*side;look.z+=sin(yaw)*pulse*side
 }
 return {strike,clear,reset,camera,tick,beforeAnimation(){for(const s of active.values())restore(s.rig)}}
}
