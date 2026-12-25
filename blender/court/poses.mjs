// Supply the same bind-space shape deltas to Blender as to the player.
import {registerHooks} from 'node:module'
import {readFileSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
registerHooks({resolve(id,ctx,next){
 return next(id==='three'?new URL('../../vendor/three.module.js',import.meta.url).href:id,ctx)
}})
const T=await import('three')
const {sculpt}=await import('../../court-face.js')
const data={}
for(const name of ['hero/ape','razz','sage']){
 const b=readFileSync('art/'+name+'.glb'),e=b.readUInt32LE(12)+20,j=JSON.parse(b.toString('utf8',20,e))
 for(const o of j.nodes.filter(o=>o.mesh!=null&&/eyes|mouth|head|body/i.test(o.name))){
  for(const p of j.meshes[o.mesh].primitives){
   const a=j.accessors[p.attributes.POSITION],v=j.bufferViews[a.bufferView]
   const g=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(3*a.count),3)
   for(let i=0;i<a.count;i++)for(let c=0;c<3;c++)pos.array[3*i+c]=b.readFloatLE(e+8+(v.byteOffset||0)+(a.byteOffset||0)+i*(v.byteStride||12)+c*4)
   g.setAttribute('position',pos)
   const index=j.accessors[p.indices],buffer=j.bufferViews[index.bufferView]
   const Type=index.componentType===5125?Uint32Array:Uint16Array
   g.setIndex(new T.BufferAttribute(new Type(b.buffer,b.byteOffset+e+8+(buffer.byteOffset||0)+(index.byteOffset||0),index.count),1))
   const keys=sculpt(g,j.materials[p.material].name).morphAttributes.position
   const verts=data[o.name]??=[]
   for(let i=0;i<a.count;i++){
    if(pos.getY(i)<1.64||pos.getZ(i)<.04)continue
    verts.push([pos,...keys].map(a=>[a.getX(i),-a.getZ(i),a.getY(i)]))
   }
  }
 }
}
writeFileSync(join(tmpdir(),'court-bind.json'),JSON.stringify(data))
