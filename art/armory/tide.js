import * as T from 'three'
import {orderByKey,setsFor} from '../../tide.js'

export async function loadKit(load){
 const [regional,mages]=await Promise.all([load('armory/tide'),load('armory/mages')])
 return {getObjectByName:name=>regional.getObjectByName(name)??mages.getObjectByName(name)}
}

// Cache immutable geometry by style and mirror instances across paired bones.
const library=new Map()
const surface=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,metalness:.48,roughness:.34,side:T.DoubleSide})
export function kitPart(kit,id){
 if(!library.has(id)){
   const g=kit.getObjectByName(id).geometry.clone(),a=g.attributes.color
   const set=orderByKey[id.split('-')[0]]
   const m=new T.Color(set.metal),cloth=new T.Color(set.cloth),gem=new T.Color(set.color)
   const colors=new T.BufferAttribute(new Float32Array(a.count*3),3)
   for(let i=0;i<a.count;i++){
     const c=a.getX(i)?m:a.getY(i)?cloth:gem
     const k=a.getX(i)*1.26+a.getY(i)*1.47+a.getZ(i)*3.8
     colors.setXYZ(i,c.r*k,c.g*k,c.b*k)
   }
   g.setAttribute('color',colors)
   library.set(id,g)
 }
 const part=new T.Mesh(library.get(id),surface)
 part.name=id;part.castShadow=true
 return part
}
// Reconstruct the same rigid joints in a neutral pose for the turntable.
export function displayPart(kit,id){
 const [set,slot]=id.split('-')
 const pivot=new T.Group(),part=kitPart(kit,id)
 pivot.add(part)
 if(slot==='chest')for(const sign of [1,-1]){
   const shoulder=kitPart(kit,set+'-shoulder')
   shoulder.position.set(.051*sign,.076,-.018)
   shoulder.scale.x=sign
   pivot.add(shoulder)
 }
 if(slot==='gloves'){
   const hand=kitPart(kit,set+'-hand')
   hand.position.set(.269,0,.029)
   pivot.add(hand)
   pivot.rotation.z=.88
 }
 if(slot==='amulet')pivot.rotation.z=Math.PI
 return pivot
}

export function dressKit(kit,socket){
 const anchors=new Map(),worn={}
 const at=name=>{
   if(!anchors.has(name))anchors.set(name,socket(name))
   return anchors.get(name)
 }
 const aura=new T.Group()
 at('spine_05').add(aura)
 const light=new T.MeshBasicMaterial({transparent:true,opacity:.68,depthWrite:false})
 const ring=new T.Mesh(new T.TorusGeometry(.405,.004,4,48),light)
 aura.add(ring)
 const gems=new T.InstancedMesh(new T.OctahedronGeometry(.032),light,6)
 const gem=new T.Object3D()
 for(let i=0;i<6;i++){
   const a=i*Math.PI/3
   gem.position.set(.405*Math.cos(a),.405*Math.sin(a),0)
   gem.rotation.z=a;gem.scale.x=1.8
   gem.updateMatrix()
   gems.setMatrixAt(i,gem.matrix)
 }
 aura.add(gems)
 aura.position.set(0,.126,-.36)
 function dress(gear){
   for(const slot of ['helmet','chest','gloves','boots','amulet','ring','ring2']){
     const id=gear?.[slot]
     if(worn[slot]?.id===id)continue
     for(const o of worn[slot]?.objects||[])o.removeFromParent()
     const objects=[]
     worn[slot]={id,objects}
     if(!id)continue
     const add=(bone,part=id,mirror=false)=>{
       const obj=kitPart(kit,part)
       if(mirror)obj.scale.x=-1
       at(bone).add(obj);objects.push(obj)
       return obj
     }
     if(slot==='helmet')add('head')
     if(slot==='chest')add('spine_05')
     if(slot==='amulet'){
       const obj=add('spine_05')
       obj.position.set(0,-.077,.228)
       obj.rotation.z=Math.PI
     }
     if(slot.startsWith('ring')){
       const obj=add(slot==='ring'?'ring_01_l':'ring_01_r')
       obj.rotation.y=Math.PI/2;obj.position.x=slot==='ring'?.022:-.022
     }
     for(const side of ['l','r']){
       const mirror=side==='r',set=id.split('-')[0]
       if(slot==='chest'){
         add('clavicle_'+side,set+'-shoulder',mirror)
         add('thigh_'+side,set+'-tasset',mirror)
       }
       if(slot==='gloves'){
         add('lowerarm_'+side,id,mirror)
         add('hand_'+side,set+'-hand',mirror)
       }
       if(slot==='boots')add('foot_'+side,id,mirror)
     }
   }
   const set=setsFor(gear||{})[0]
   aura.visible=set?.count>=4
   if(aura.visible)light.color.setHex(set.color)
   return !!gear?.helmet
 }
 return {dress,animate(t){if(aura.visible)aura.rotation.z=t*.29}}
}
