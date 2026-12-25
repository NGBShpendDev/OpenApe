import {registerHooks} from 'node:module'
import {readFile,writeFile} from 'node:fs/promises'
import test from 'node:test'
import assert from 'node:assert/strict'

// Exercise actual exported meshes and animation in Node. Texture decoding,
// DOM and the WebGL draw itself are intentionally left to the browser suite.
registerHooks({resolve(id,ctx,next){
 const ref=id==='three'?'three.module.js':id.startsWith('three/addons/')?id.slice(13):null
 return next(ref?new URL('../vendor/'+ref,import.meta.url).href:id,ctx)
}})
const T=await import('three')
globalThis.window=globalThis.self=globalThis
globalThis.location={search:'',href:'http://localhost/'}
globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>({addColorStop(){}})})}),addEventListener(){}}
globalThis.addEventListener=()=>{}
globalThis.matchMedia=()=>({matches:false})
T.ImageLoader.prototype.load=function(url,done){queueMicrotask(()=>done?.({width:32,height:32}));return {}}
const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js')
const {MeshoptDecoder}=await import('three/addons/libs/meshopt_decoder.module.js')
const {clone}=await import('three/addons/utils/SkeletonUtils.js')
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
const cache=new Map()
async function parse(id){
 const buf=await readFile(new URL('../art/'+id+'.glb',import.meta.url))
 return loader.parseAsync(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength),'')
}
async function load(id){
 if(!cache.has(id))cache.set(id,parse(id))
 const src=await cache.get(id)
 const o=clone(src.scene);o.animations=src.animations;return o
}

const {fit}=await import('../scene.js')
const {thornCrown}=await import('../art/monsters/rootbound.js')
const joints={ThornMask:'Head',BriarCage:'Spine',ThicketR:'RightArm',ThicketL:'LeftArm'}
test('Colossus kit follows original joints through all seven clips at both scales',async()=>{
  for(const h of [5.2,5.5]){
    const model=await load('colossus')
    const root=fit(model,h,0)
    root.updateMatrixWorld(true)
    if(h===5.2&&process.env.ROOTBOUND_REFERENCE){
      const skin=root.getObjectByName('char1')
      const points=Array.from({length:skin.geometry.attributes.position.count},(_,i)=>
        skin.localToWorld(skin.getVertexPosition(i,new T.Vector3())).toArray())
      await writeFile(process.env.ROOTBOUND_REFERENCE,JSON.stringify([points,Array.from(skin.geometry.index.array)]))
    }
    root.position.set(-40,1.6,-18)
    const kit=await load('monsters/rootbound')
    const pulse=thornCrown(root,kit,h,h===5.2,h===5.5)
    root.updateMatrixWorld(true)
    const parts=Object.entries(joints).map(([id,bone])=>{
      const o=root.getObjectByName(id)
      assert.equal(o.parent.name,bone)
      const origin=o.getWorldPosition(new T.Vector3())
      assert.ok(origin.distanceTo(root.position)<1e-5)
      return [o,o.matrix.clone()]
    })
    assert.equal(model.animations.length,7)
    for(const a of model.animations){
      for(let t=0;t<a.duration;t+=1/24){
        root.animate(a.name,1/24)
        pulse(t)
        root.updateMatrixWorld(true)
        for(const [o,m] of parts){
          assert(o.matrixWorld.elements.every(Number.isFinite))
          assert(o.matrix.equals(m))
        }
      }
    }
  }
})
