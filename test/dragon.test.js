import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {dragonState,dragonStage,strengthen} from '../dragon-bond.js'

test('One egg per save, including old slots without a companion',()=>{
  const a=dragonState(),b=dragonState()
  assert.equal(dragonStage(a),'Egg')
  strengthen(a,20)
  assert.equal(a.bond,0)
  a.hatched=true
  assert.equal(dragonStage(a),'Hatchling')
  assert.equal(strengthen(a,8),undefined)
  assert.equal(strengthen(a,22),'Fledgling')
  const loaded=dragonState(JSON.parse(JSON.stringify(a)))
  assert.equal(dragonStage(loaded),'Fledgling')
  assert.equal(strengthen(loaded,69.8),undefined)
  assert.equal(strengthen(loaded,.4),'Adult')
  assert.equal(strengthen(loaded,8),undefined)
  assert.equal(loaded.bond,100)
  assert.equal(dragonStage(b),'Egg')
  assert.equal(a.bond,30)
  assert.equal(dragonState({hatched:true,bond:'bad'}).bond,0)
})

test('Cinder exports one rig with a mouth, a seat and matte textured scales',()=>{
  const data=readFileSync(new URL('../art/dragon/cinder.glb',import.meta.url))
  const file=JSON.parse(data.subarray(20,20+data.readUInt32LE(12)))
  assert.equal(file.skins.length,1)
  const joints=file.skins[0].joints.map(i=>file.nodes[i].name)
  for(const bone of ['Skull','Nape','Neck','Withers','Lid1','Lid-1','Mandible','Rider','Breath','Tail6'])assert(joints.includes(bone),bone)
  for(const part of ['Wing','Carpus','Fan','Fore','Hind','ForePaw','HindPaw']){
    for(const side of ['L','R']){
      const bone=part.replace(/^(Fore|Hind)(.*)$/,'$1'+side+'$2')
      assert(joints.includes(bone===part?part+side:bone))
    }
  }
  assert.equal(file.meshes.length,1)
  assert(file.meshes[0].primitives.length<=5)
  const skin=file.materials.find(m=>m.name==='Petrol scales')
  assert(skin.normalTexture)
  assert(skin.pbrMetallicRoughness.baseColorTexture)
  assert.equal(skin.pbrMetallicRoughness.metallicFactor,0)
  assert(skin.pbrMetallicRoughness.roughnessFactor>=.8)
})
