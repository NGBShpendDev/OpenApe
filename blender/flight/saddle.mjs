// Run with Node 24 to hand the actual runtime poses to the Blender audit.
import {registerHooks} from 'node:module'
import {readFileSync,writeFileSync} from 'node:fs'
registerHooks({resolve(id,ctx,next){return next(id==='three'?new URL('../../vendor/three.module.js',import.meta.url).href:id,ctx)}})
const T=await import('three'),{Rig}=await import('../../art/hero/rig.js'),{heroMotion}=await import('../../hero-motion.js')
const b=readFileSync(new URL('../../art/hero/ape.glb',import.meta.url)),{nodes}=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)))
function joint(i){
 const n=nodes[i],o=new T.Bone()
 o.name=n.name
 if(n.translation)o.position.fromArray(n.translation)
 if(n.rotation)o.quaternion.fromArray(n.rotation)
 for(const c of n.children||[])o.add(joint(c))
 return o
}
const root=new T.Group(),body=new T.Group(),staff=new T.Group(),model=new T.Group()
root.add(body);body.add(model,staff)
model.add(joint(nodes.findIndex(n=>n.name==='root')))
const rig=new Rig(model),nop=()=>{},animate=heroMotion(rig,root,body,staff,nop,nop,nop)

const frames=[]
function save(label){
 root.updateMatrixWorld(true)
 frames.push({label,bones:Object.fromEntries(rig.list.map(o=>[o.name,o.matrixWorld.toArray()]))})
}
save('bind')
const {flightState,steer,plunge}=await import('../../flight.js')
const f=flightState(),p={x:0,z:0},velocity={x:0,z:0}
let yaw=0,error=0,peak=0
const at=name=>rig.bones[name].getWorldPosition(new T.Vector3())
for(let i=0;i<522;i++){
 const dt=1/60
 if(i===315)plunge(f,p,{x:Math.sin(yaw),z:-Math.cos(yaw)})
 const input={turn:i>125&&i<210?1:i>=210&&i<290?-1:0,rate:14,yaw,forward:i>=60&&i<320?1:0,rise:i>=60&&i<168?1:0,sprint:i>162&&i<250,stamina:100}
 yaw=steer(f,dt,p,velocity,input).yaw
 p.x+=velocity.x*dt;p.z+=velocity.z*dt
 f.bank=input.turn*.52;f.thump=i%57===0
 animate(dt,i*dt,{ride:true,dragonFlight:f,speed:f.speed})
 if(i<16)continue
 for(const s of ['l','r']){
   const palm=at('middle_01_'+s).lerp(at('middle_03_'+s),.5).lerp(at('thumb_03_'+s),.47)
   const d=palm.distanceTo(new T.Vector3(s==='l'?.29:-.29,.265,.415))
   if(d>error){error=d;peak=i}
 }
 if(i%20===0||f.contact)save(i)
}
writeFileSync('/private/tmp/mud-saddle.json',JSON.stringify({frames}))
console.log('Maximum grip error in metres:',error,'at',peak)
