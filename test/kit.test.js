import {readFileSync} from 'node:fs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
function gltf(path){
 const buf=readFileSync(new URL(path,import.meta.url))
 assert.equal(buf.toString('ascii',0,4),'glTF')
 assert.equal(buf.readUInt32LE(8),buf.length)
 return JSON.parse(buf.subarray(20,20+buf.readUInt32LE(12)))
}
const abbey=gltf('../art/ruins/Abbey.glb')
const manifest=JSON.parse(readFileSync(new URL('../blender/manifest.json',import.meta.url)))
test('Reused metre-scale kit on the 2 m grid',()=>{
 assert.equal(abbey.meshes.length,10)
 assert.equal(abbey.nodes.length,manifest.instances)
 const ids=new Map()
 for(const node of abbey.nodes){
   const kind=node.extras.module
   assert.ok((node.translation??[]).every(v=>Math.abs(v%2)<1e-5))
   assert.ok((node.scale??[]).every(v=>v===1))
   if(ids.has(kind))assert.equal(node.mesh,ids.get(kind))
   ids.set(kind,node.mesh)
   const prim=abbey.meshes[node.mesh].primitives
   const n=prim.reduce((n,p)=>n+abbey.accessors[p.indices].count/3,0)
   assert.equal(n,manifest.modules[kind])
   const [lo,hi]=kind==='Scree'?[100,600]:kind==='Fluted Pillar'?[5000,12000]:[1500,4000]
   assert.ok(n>=lo&&n<=hi,kind+' out of budget')
   assert.ok(prim.every(p=>p.attributes.TEXCOORD_0!==undefined))
 }
 assert.equal(ids.size,10)
})
test('Baked PBR maps are embedded',()=>{
 assert.equal(abbey.images.length,6)
 for(const image of abbey.images)assert.ok(abbey.bufferViews[image.bufferView].byteLength>10000)
 for(const m of abbey.materials){
   const p=m.pbrMetallicRoughness
   assert.equal(p.metallicFactor,0)
   assert.ok(m.normalTexture&&p.baseColorTexture&&p.metallicRoughnessTexture)
 }
})
test('Crown & Current rig and combat animations',()=>{
 const ape=gltf('../art/hero/ape.glb')
 assert.ok(ape.skins.some(s=>s.joints.length===89))
 for(const boss of ['colossus','witch','gatorking']){
   const actions=gltf('../art/'+boss+'.glb').animations.map(a=>a.name)
   for(const a of ['idle','walk','attack','special','death'])assert.ok(actions.includes(a))
 }
})
