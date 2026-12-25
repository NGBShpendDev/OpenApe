import test from 'node:test'
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {readFile} from 'node:fs/promises'

const hook=registerHooks({resolve(id,ctx,next){
  if(id==='three')id=new URL('../vendor/three.module.js',import.meta.url).href
  else if(id.startsWith('three/addons/'))id=new URL(id.replace('three/addons/','../vendor/'),import.meta.url).href
  return next(id,ctx)
}})
const T=await import('three')
const {createHero}=await import('../hero.js')
const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js')
const {MeshoptDecoder}=await import('three/addons/libs/meshopt_decoder.module.js')
hook.deregister()

test('Moonwood fittings stay on the original weapon and ear swing yields to headgear',async t=>{
  globalThis.self=globalThis
  t.mock.method(T.ImageLoader.prototype,'load',(_,done)=>done({width:32,height:32}))
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const hero=await createHero(async id=>{
    const b=await readFile(new URL('../art/'+id+'.glb',import.meta.url))
    return (await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene
  })
  const brow=hero.root.getObjectByName('Reedwire')
  const drop=hero.root.getObjectByName('Teardrop')
  const fittings=hero.staff.getObjectByName('MoonwoodFerrules')
  const frames=hero.root.getObjectsByProperty('isMesh',true).find(m=>m.material.name==='BAYC_Eyes_Heart_MAT')
  assert.ok(frames)
  assert.equal(drop.parent,brow.parent)
  assert.equal(brow.parent.parent.name,'head')
  for(const part of [brow,drop,fittings]){
    assert.ok(part.geometry.index.count/3<5200)
    for(const key of ['uv','normal','color','position'])assert.ok(part.geometry.getAttribute(key).array.every(Number.isFinite))
  }
  for(let i=0;i<15;i++)hero.update(.06,i*.06,{speed:8.525,turnRate:7})
  assert.ok(Math.abs(drop.rotation.z)>.08&&Math.abs(drop.rotation.z)<.84)
  hero.equip({helmet:'reed-helmet',weapon:'lotus'})
  hero.update(.03,1,{})
  assert.ok(!brow.visible&&!drop.visible)
  assert.equal(hero.staff.getObjectByName('MoonwoodFerrules'),undefined)
  hero.equip({})
  hero.update(.03,2,{})
  assert.ok(brow.visible&&drop.visible)
  assert.equal(hero.staff.getObjectByName('MoonwoodFerrules'),fittings)
})
