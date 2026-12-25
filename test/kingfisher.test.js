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

test('Kingfisher follows the hat and cape without layering over a helmet, regalia or crown',async t=>{
  globalThis.self=globalThis
  t.mock.method(T.ImageLoader.prototype,'load',(_,done)=>done({width:32,height:32}))
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const hero=await createHero(async id=>{
    const b=await readFile(new URL('../art/'+id+'.glb',import.meta.url))
    return (await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene
  })
  const plume=hero.root.getObjectByName('Kingfisher'),clasps=hero.root.getObjectByName('Moonclasps')
  const visible=o=>o.visible&&(!o.parent||visible(o.parent))
  for(const part of [plume,clasps]){
    assert.ok(visible(part))
    const g=part.geometry
    assert.ok(g.index.count/3<8000)
    for(const key of ['uv','normal','color','position'])assert.ok(g.getAttribute(key).array.every(Number.isFinite))
  }
  for(let i=0;i<60;i++)hero.update(1/60,i/60,{speed:8.525})
  assert.ok(plume.morphTargetInfluences[0]>.1)
  for(const [gear,crowned,showHat,showClasp] of [
    [{outfit:'silk'},false,false,false],
    [{helmet:'reed-helmet'},false,false,true],
    [{},true,false,true],
    [{},false,true,true]
  ]){
    hero.equip(gear)
    hero.update(1/60,1,{crowned})
    assert.equal(visible(plume),showHat)
    assert.equal(visible(clasps),showClasp)
  }
})
