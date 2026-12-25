import * as T from 'three'
import {sound} from './foley.js'

const {sin,cos,PI,min,max}=Math,tau=2*PI
const clamp=x=>min(1,max(x,0))
const pieces={woodcutting:'Chip',construction:'Star',taming:'Sun',foraging:'Leaf',fishing:'Minnow',cooking:'Chip'}
const strikes={woodcutting:2,construction:4}
export function tradeEffects(scene,kit,p,fx){
 const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
 const piece=new T.InstancedMesh(kit.getObjectByName('Chip').geometry,mat,12)
 const rings=new T.InstancedMesh(new T.RingGeometry(.96,1,52),
   new T.MeshBasicMaterial({transparent:true,opacity:.72,depthWrite:false,side:T.DoubleSide}),3)
 const q=new T.Object3D()
 for(const o of [piece,rings]){
   o.frustumCulled=o.visible=false
   o.instanceMatrix.setUsage(T.DynamicDrawUsage)
   scene.add(o)
 }
 function put(mesh,i,size){
   q.scale.setScalar(size);q.updateMatrix()
   mesh.setMatrixAt(i,q.matrix)
 }
 return function update(work,reduced){
   piece.visible=!!work;rings.visible=false
   if(!work)return
   const {target,s,duration,age}=work,k=s.type,u=age/duration
   const fish=k==='fishing',pet=k==='taming',chop=strikes[k],lift=clamp((u-.62)/.38)
   const beat=chop?u*chop-.55:u-.62
   const phase=beat%1
   if(beat>=0&&work.beat!==Math.floor(beat)){
     work.beat=Math.floor(beat)
     if(chop)fx.emit(target,k==='construction'?0xffdb92:0xe9b667,.81,reduced?3:10)
     if(fish)sound('splash')
   }
   const fade=min(1,u*6,(1-u)*7)
   if(fish||pet||work.perfect){
     rings.visible=true
     rings.material.color.setHex(work.perfect?0xffda79:fish?0x85faff:0xffbd78)
     rings.count=reduced?1:3
     for(let i=0;i<rings.count;i++){
       const f=(u*(reduced?1:2)+i/3)%1
       q.position.copy(target)
       q.position.y+=fish?.035:pet?f*.66:.06*i
       q.rotation.set(-PI/2,0,0)
       put(rings,i,(.24+f*.94)*fade)
     }
     rings.instanceMatrix.needsUpdate=true
   }
   piece.geometry=kit.getObjectByName(pieces[k]).geometry
   piece.count=fish?1:reduced?3:pet?5:10
   if((fish||chop)&&beat<0){piece.visible=false;return}
   for(let i=0;i<piece.count;i++){
     const a=i*2.4+u*(reduced?.7:4),f=(i/piece.count+u*1.8)%1
     let size
     q.position.copy(target)
     q.rotation.set(0,a,0)
     if(fish){
       q.position.lerp(p,lift)
       q.position.y+=lift*1.34+sin(lift*PI)*(reduced?.32:1.75)
       q.rotation.set(.18*sin(lift*tau),Math.atan2(p.x-target.x,p.z-target.z),-lift*PI+.27)
       size=.79*min(1,lift*7)
     }else if(chop){
       const r=(.44+.28*(i%4))*phase
       q.position.x+=r*cos(a);q.position.z+=r*sin(a)
       q.position.y+=phase*(2.8+i%3*.82-5*phase)
       q.rotation.z=phase*tau+i
       size=(k==='construction'?.23:.42)*(1-phase)
     }else if(k==='foraging'){
       const r=(.22+.47*sin(u*PI))*(1-lift)
       q.position.lerp(p,lift)
       q.position.x+=r*cos(a);q.position.z+=r*sin(a)
       q.position.y+=u*1.23+.32*sin(a*2)
       q.rotation.z=a
       size=.29
     }else{
       const r=pet?.68:.24+.34*f
       q.position.x+=r*cos(a);q.position.z+=r*sin(a)
       q.position.y+=pet?.74+.25*sin(a*2):1.85*f
       q.rotation.y=Math.atan2(p.x-target.x,p.z-target.z)
       q.rotation.z=a
       size=pet?.32:.25*sin(f*PI)
     }
     put(piece,i,size*fade)
   }
   piece.instanceMatrix.needsUpdate=true
 }
}
