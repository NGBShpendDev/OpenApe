import * as T from 'three'
import {seaHeight,seaTrail,coasts,bearing} from './shoals.js'

// Stream an annulus of two-metre cells. The original island still has its
// finer grid. Distant patches release their GPU buffers as the player moves.
export function banks(parent,soil,kit,low){
 const tiles=new Map(),span=96,reach=low?225:276
 const rock=new T.MeshStandardMaterial({vertexColors:true,roughness:.83})
 const colors=[0xa3a2fb,0x88ccff,0x85eaff,0xffb864,0x72f6af,0xf68e43,0xc088ed,0xb4ef67]
 function tile(cx,cz){
   const g=new T.PlaneGeometry(span,span,48,48).rotateX(-Math.PI/2).translate(cx,0,cz)
   const a=g.attributes.position,road=new Float32Array(a.count),mix=new Uint8Array(a.count*4)
   for(let j=0;j<a.count;j++){
     const x=a.getX(j),z=a.getZ(j),i=bearing(x,z)
     a.setY(j,seaHeight(x,z))
     road[j]=seaTrail(x,z)
     mix[j*4+coasts[i].element-1]=i%2?122:208
   }
   g.computeVertexNormals()
   g.setAttribute('road',new T.BufferAttribute(road,1))
   g.setAttribute('region',new T.BufferAttribute(mix,4,true))
   const o=new T.Mesh(g,soil)
   o.receiveShadow=true
   let seed=cx*97+cz*373+781
   const random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296
   const dummy=new T.Object3D()
   for(const type of ['Grove','Spar']){
     const count=type==='Grove'?28:39
     const batch=new T.InstancedMesh(kit.getObjectByName(type).geometry,rock,count)
     batch.count=0
     for(let j=0;j<count;j++){
       const x=cx+(random()-.5)*span,z=cz+(random()-.5)*span,y=seaHeight(x,z)
       if(y<.28||seaTrail(x,z)>.02)continue
       const i=bearing(x,z),d=coasts[i]
       if([d.camp,d.trial,d.den,d.spire].some(([a,b])=>Math.hypot(x-a,z-b)<12))continue
       const size=.55+random()**2*(type==='Grove'?1.7:4)
       dummy.position.set(x,y-.16,z)
       dummy.rotation.set(0,random()*6.28,(random()-.5)*.27)
       dummy.scale.setScalar(size);dummy.updateMatrix()
       batch.setMatrixAt(batch.count,dummy.matrix)
       batch.setColorAt(batch.count++,new T.Color(colors[i]).multiplyScalar(.62+random()*.56))
     }
     if(batch.count)o.add(batch)
   }
   parent.add(o)
   return o
 }
 let x0=Infinity,z0=Infinity
 return p=>{
   if((x0-p.x)**2+(z0-p.z)**2<16**2)return
   x0=p.x;z0=p.z
   for(const [key,o] of tiles){
     const {x,z}=o.geometry.boundingSphere.center
     const d=(x-x0)**2+(z-z0)**2
     o.visible=d<reach**2
     if(d>(reach+48)**2){
       parent.remove(o);o.geometry.dispose()
       for(const m of o.children)m.dispose()
       tiles.delete(key)
     }
   }
   if(Math.hypot(x0,z0)<278-reach)return
   for(let i=-9;i<9;i++)for(let j=-9;j<9;j++){
     const x=(i+.5)*span,z=(j+.5)*span,r=x*x+z*z,key=18*i+j
     if(r<278**2||r>840**2||(x0-x)**2+(z0-z)**2>=reach**2||tiles.has(key))continue
     const o=tile(x,z)
     o.geometry.computeBoundingSphere()
     tiles.set(key,o)
   }
 }
}
