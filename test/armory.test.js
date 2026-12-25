import test from 'node:test'
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {readFileSync} from 'node:fs'
import {weapons,vestments,loadout} from '../art/armory/catalog.js'

const hook=registerHooks({resolve(id,ctx,next){
  if(id==='three')id=new URL('../vendor/three.module.js',import.meta.url).href
  else if(id.startsWith('three/addons/'))id=new URL(id.replace('three/addons/','../vendor/'),import.meta.url).href
  return next(id,ctx)
}})
const T=await import('three')
const {forge}=await import('../art/armory/forge.js')
hook.deregister()

test('Original and partially valid equipment saves retain valid choices',()=>{
  assert.deepEqual(loadout(),{weapon:weapons[0],outfit:vestments[0]})
  for(const weapon of weapons)for(const outfit of vestments){
    assert.deepEqual(loadout({weapon:weapon.id,outfit:outfit.id}),{weapon,outfit})
    assert.equal(loadout({weapon:'unknown',outfit:outfit.id}).outfit,outfit)
    assert.equal(loadout({weapon:weapon.id,outfit:null}).weapon,weapon)
  }
})

test('Armory maps are 2048 square and icons cover every piece',()=>{
  for(const id of ['patina',...vestments.slice(1).map(i=>i.id)]){
    const buf=readFileSync(new URL('../art/armory/'+id+'.webp',import.meta.url))
    assert.equal(buf.toString('ascii',8,16),'WEBPVP8X')
    assert.equal(buf.readUIntLE(24,3)+1,2048)
    assert.equal(buf.readUIntLE(27,3)+1,2048)
  }
  for(const {id} of [...weapons,...vestments]){
    const icon=readFileSync(new URL('../art/armory/icon-'+id+'.webp',import.meta.url))
    assert.equal(icon.toString('ascii',8,12),'WEBP')
  }
})

test('Forged meshes fit the right-hand grip and casting sockets',t=>{
  t.mock.method(T.ImageLoader.prototype,'load',(_,done)=>done({}))
  for(const item of weapons.slice(1)){
    const model=forge(item)
    const bounds=new T.Box3().setFromObject(model,true)
    assert.ok(bounds.min.y>-.905&&bounds.max.y<1.45)
    assert.ok(bounds.containsPoint(new T.Vector3(0,item.focus,0)))
    let triangles=0,draws=0
    model.traverse(o=>{
      if(!o.isMesh)return
      draws++
      const g=o.geometry
      for(const key of ['position','normal','uv'])assert.ok(g.attributes[key].array.every(Number.isFinite))
      triangles+=g.index.count/3
    })
    assert.ok(draws<=10&&triangles<30000,item.id)
  }
})

test('The Blender clasps share a single draw and fit the spine socket',()=>{
  const b=readFileSync(new URL('../art/armory/clasps.glb',import.meta.url))
  const gltf=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)))
  const node=gltf.nodes.find(n=>n.name==='WingClasps')
  const parts=gltf.meshes[node.mesh].primitives
  assert.equal(parts.length,1)
  const {POSITION,NORMAL,COLOR_0}=parts[0].attributes
  const {min,max,count}=gltf.accessors[POSITION]
  assert.equal(gltf.accessors[NORMAL].count,count)
  assert.equal(gltf.accessors[COLOR_0].count,count)
  assert.ok(min[0]<-.29&&max[0]>.29&&Math.abs(max[0]+min[0])<1e-5)
  assert.ok(min[1]>0&&max[1]<.22&&min[2]>-.24&&max[2]<-.1)
})
