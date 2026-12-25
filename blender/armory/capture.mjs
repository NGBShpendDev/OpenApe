// Capture the actual game-space mesh positions, including CPU skinning.
// Blender reads this temporary interchange file. No game or network required.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {registerHooks} from 'node:module'
import {join} from 'node:path'
import {weapons} from '../../art/armory/catalog.js'

const dir=process.argv[2]
if(!dir)throw Error('Provide an output directory for the snapshot')
mkdirSync(dir,{recursive:true})
const hook=registerHooks({resolve(id,ctx,next){
  if(id==='three')id=new URL('../../vendor/three.module.js',import.meta.url).href
  if(id.startsWith('three/addons/'))id=new URL(id.replace('three/addons/','../../vendor/'),import.meta.url).href
  return next(id,ctx)
}})
const T=await import('three')
const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js')
const {MeshoptDecoder}=await import('three/addons/libs/meshopt_decoder.module.js')
const {createHero}=await import('../../hero.js')
const {forge}=await import('../../art/armory/forge.js')
hook.deregister()
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:1,height:1})
T.ImageLoader.prototype.load=(_,done)=>done({})
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
async function load(id){
  const file=readFileSync(new URL('../../art/'+id+'.glb',import.meta.url))
  const scene=(await loader.parseAsync(Uint8Array.from(file).buffer,'')).scene
  if(id==='hero/ape'){
    const gltf=JSON.parse(file.subarray(20,20+file.readUInt32LE(12)))
    for(const m of gltf.materials){
      const i=m.pbrMetallicRoughness.baseColorTexture.index
      const image=gltf.images[gltf.textures[i].extensions.EXT_texture_webp.source]
      const b=gltf.bufferViews[image.bufferView],offset=28+file.readUInt32LE(12)+b.byteOffset
      writeFileSync(join(dir,m.name+'.webp'),file.subarray(offset,offset+b.byteLength))
    }
  }
  return scene
}
const hero=await createHero(load)
const round=x=>Math.round(x*1e6)/1e6
const vec=v=>v.toArray().map(round)
function capture(root,outfit){
  root.updateMatrixWorld(true)
  const result=[]
  root.traverseVisible(obj=>{
    if(!obj.isMesh||!obj.material.color||obj.material.transparent)return
    const g=obj.geometry,{position:p,uv,color}=g.attributes,m=obj.material
    const pos=[],t=[],rgb=[],v=new T.Vector3()
    // Instance transforms on the 13 links are local to the chest.
    for(let j=0;j<(obj.isInstancedMesh?obj.count:1);j++){
      const local=new T.Matrix4()
      if(obj.isInstancedMesh)obj.getMatrixAt(j,local)
      for(let i=0;i<p.count;i++){
        obj.getVertexPosition(i,v)
        pos.push(vec(v.applyMatrix4(local).applyMatrix4(obj.matrixWorld)))
        if(uv)t.push([round(uv.getX(i)),round(uv.getY(i))])
        if(color)rgb.push(vec(v.fromBufferAttribute(color,i)))
      }
    }
    const base=g.index?Array.from(g.index.array):Array.from({length:p.count},(_,i)=>i)
    const faces=[]
    for(let j=0;j<pos.length;j+=p.count)for(let k=0;k<base.length;k+=3)faces.push([j+base[k],j+base[k+1],j+base[k+2]])
    const map=obj.isSkinnedMesh?m.name:g.type==='PlaneGeometry'&&p.count===825?outfit:m.map?.ready?'patina':null
    result.push({name:obj.name||g.type,pos,faces,uv:t,rgb,map,base:m.color.toArray(),metal:m.metalness??0,rough:m.roughness??.5,
      emission:m.emissive?.clone().multiplyScalar(m.emissiveIntensity).toArray()??null})
  })
  return result
}
const models={}
const riders=process.argv[3]==='riders'
const lineup=riders?weapons.filter(w=>['tideglass','stormbell'].includes(w.id)):weapons.slice(1,6)
for(const w of lineup)models[w.id]={name:w.name,focus:w.focus,meshes:capture(forge(w))}
const poses=riders?[['stormbell','dusk',{}],['tideglass','dusk',{spell:1,cast:1-.095/.55}]]:
  [['moth','silk',{}],['ember','ash',{spell:1,cast:1-.095/.55}],['frost','snow',{speed:8.525}]]
for(const [weapon,outfit,state] of poses){
  hero.equip({weapon,outfit})
  for(let i=0;i<30;i++)hero.update(1/60,i/60,i===29||!state.cast?state:{})
  const meshes=capture(hero.root,outfit)
  const origin=hero.staff.localToWorld(new T.Vector3(-.026,0,0))
  const axis=hero.staff.localToWorld(new T.Vector3(-.026,1,0)).sub(origin).normalize()
  const joints={}
  for(const name of ['hand_r','middle_01_r','middle_02_r','middle_03_r','thumb_03_r','index_03_r']){
    const j=hero.root.getObjectByName(name).getWorldPosition(new T.Vector3())
    joints[name]=vec(j)
  }
  console.log(outfit,'hand joints relative to shaft in mm',Object.values(joints).map(j=>{
    const v=new T.Vector3(...j).sub(origin)
    return Math.round(v.cross(axis).length()*1000)
  }))
  models[riders?outfit+weapon:outfit]={meshes,origin:vec(origin),axis:vec(axis),joints}
}
writeFileSync(join(dir,'armory.json'),JSON.stringify(models))
