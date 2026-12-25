import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {registerHooks} from 'node:module'

const hook=registerHooks({resolve(id,ctx,next){
  if(id==='three')id=new URL('../vendor/three.module.js',import.meta.url).href
  if(id.startsWith('three/addons/'))id=new URL(id.replace('three/addons/','../vendor/'),import.meta.url).href
  return next(id,ctx)
}})
const T=await import('three')
const {dressProp,refine}=await import('../art/world/detail.js')
const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js')
const {MeshoptDecoder}=await import('three/addons/libs/meshopt_decoder.module.js')
hook.deregister()

const file=name=>readFileSync(new URL('../art/'+name,import.meta.url))
test('Shared surface tile and near flower stay below 100 KiB together',async()=>{
  const flower=file('world/marsh-star.glb')
  assert.ok(flower.length+file('world/relief.webp').length<100*1024)
  const {scene}=await new GLTFLoader().parseAsync(Uint8Array.from(flower).buffer,'')
  const g=scene.children[0].geometry
  assert.ok(g.attributes.color&&g.attributes.normal)
  assert.ok(g.index.count/3<=350)
  g.computeBoundingBox()
  assert.equal(g.boundingBox.min.y,-10)
  assert.ok(g.boundingBox.max.y<1)
})

test('Close props share geometry and retain their source mesh at distance',async t=>{
  globalThis.self=globalThis
  globalThis.createImageBitmap=async()=>({width:1,height:1})
  t.mock.method(T.ImageLoader.prototype,'load',(_,done)=>done({}))
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  for(const id of ['p_lantern','p_brazier','b_shrooms','b_skiff','b_crystal','b_camp','world/b_sign','world/b_fence','hero/staff']){
    const {scene}=await loader.parseAsync(Uint8Array.from(file(id+'.glb')).buffer,'')
    const mesh=scene.getObjectByProperty('isMesh',true),base=mesh.geometry
    const high=refine(base)
    assert.ok(high.index.count>base.index.count&&high.index.count<=4*base.index.count,id)
    const n=high.attributes.position.count
    assert.ok(high.index.array.every(i=>i<n))
    for(const name of Object.keys(base.attributes)){
      const a=high.attributes[name]
      assert.equal(a.count,n)
      assert.ok(a.array.every(Number.isFinite),id+' '+name)
    }
    if(id==='hero/staff')continue
    const copy=scene.clone(),other=copy.getObjectByProperty('isMesh',true)
    dressProp(scene,id)
    dressProp(copy,id)
    assert.equal(mesh.material,other.material)
    scene.setDetail(7**2)
    assert.equal(mesh.geometry,high)
    assert.equal(other.geometry,base)
    copy.setDetail(6**2)
    scene.setDetail(9**2)
    assert.equal(mesh.geometry,other.geometry)
    scene.setDetail(11**2)
    assert.equal(mesh.geometry,base)
    assert.equal(other.geometry,high)
  }
})
