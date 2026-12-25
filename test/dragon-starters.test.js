import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {elements,elementOf} from '../dragon-elements.js'
import {dragonState,dragonStage} from '../dragon-bond.js'
import {dragonMotion} from '../dragon-motion.js'

function glb(file){
 const data=readFileSync(new URL('../art/'+file+'.glb',import.meta.url))
 assert.equal(data.readUInt32LE(8),data.length)
 return JSON.parse(data.subarray(20,20+data.readUInt32LE(12)))
}

test('Each starter survives a reload, and older marsh drakes keep their bond',()=>{
 const old=dragonState({hatched:true,bond:75})
 assert.equal(elementOf(old).model,'dragon/cinder')
 assert.equal(dragonState().element,'fire')
 assert.equal(elementOf({element:'constructor'}).id,'fire')
 for(const element of ['fire','ice','dark']){
  const swapped=dragonState({hatched:true,bond:75},element)
  const restored=dragonState(JSON.parse(JSON.stringify(swapped)))
  assert.equal(restored.element,element)
  assert.equal(dragonStage(restored),'Fledgling')
  assert.equal(restored.bond,75)
  assert.equal(restored.marsh,true)
  assert.deepEqual(dragonState(restored,'cinder'),old)
  assert.equal(dragonState(undefined,element).marsh,false)
  assert.equal(old.element,'cinder')
 }
})

test('Each elemental model has its own textured skin, working motion channels and attack sculpture',()=>{
 const art=glb('dragon/starters/breath'),ids=new Set()
 for(const d of Object.values(elements)){
  const file=glb(d.model)
  assert.equal(file.skins.length,1)
  const bones=new Set(file.skins[0].joints.map(i=>file.nodes[i].name))
  assert.equal(bones.size,35)
  for(const n of ['Rider','Breath','Lid1','Lid-1','Mandible'])assert.ok(bones.has(n))
  const skin=file.materials.find(m=>m.name==='Drake skin')
  assert.ok(skin.normalTexture&&skin.pbrMetallicRoughness.baseColorTexture)
  const frame=dragonMotion(d.id)
  for(let i=0;i<120;i++){
   const pose=frame(1/60,i/60,11,i>20?1:0,.18,0,i>80?1:0,.1)
   for(const [k,a] of Object.entries({...pose.angles,...pose.scale})){
    assert.ok(bones.has(k),d.id+' missing '+k)
    assert.ok(a.every(Number.isFinite))
   }
  }
  const shape=art.nodes.find(n=>n.name===d.shape)
  assert.ok(art.meshes[shape.mesh].primitives[0].attributes.NORMAL!=null)
  ids.add(shape.mesh)
 }
 assert.equal(ids.size,3)
})
