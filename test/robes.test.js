import {test} from 'node:test'
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {readFile} from 'node:fs/promises'
import {slots} from '../equipment.js'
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

test('Every robe cut binds to the live character and survives swaps through a stride',async t=>{
  globalThis.self=globalThis
  t.mock.method(T.ImageLoader.prototype,'load',(_,done)=>done({width:32,height:32}))
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const ranks={}
  const hero=await createHero(async id=>{
    const b=await readFile(new URL('../art/'+id+'.glb',import.meta.url))
    return (await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene
  },{},ranks)
  const {robe,root}=hero
  assert.equal(root.getObjectByName('BAYC_Clothes_BikerVest_GEO').visible,false)
  const cuts=new Set(),shader={uniforms:{},vertexShader:'',fragmentShader:''}
  robe.material.onBeforeCompile(shader)
  const point=new T.Vector3()
  let time=0
  for(const item of [...slots.outfit,...slots.chest]){
    const set=item.set
    const data=set?{outfit:'silk',chest:item.id,boots:set+'-boots',gloves:set+'-gloves'}:{outfit:item.id}
    hero.equip(data)
    assert.equal(robe.name,'Robe_'+(set||item.id))
    assert.equal(shader.uniforms.grade.value,0)
    const g=robe.geometry
    cuts.add(g)
    assert.ok(g.index.count/3<22000)
    assert.equal(g.groups.length,0)
    const {skinWeight:w,skinIndex:j,position:p}=g.attributes
    const uv=g.attributes.uv
    assert.ok(g.attributes.normal.array.every(Number.isFinite))
    for(let i=0;i<p.count;i++){
      assert.ok(uv.getX(i)>=0&&uv.getX(i)<=1&&uv.getY(i)>=0&&uv.getY(i)<=1)
      assert.ok(Math.abs(w.getX(i)+w.getY(i)+w.getZ(i)+w.getW(i)-1)<1e-5)
      assert.ok(robe.skeleton.bones[j.getX(i)]?.isBone)
    }
    for(let f=0;f<32;f++){
      ranks[item.id]=Math.floor(f/8)
      hero.update(1/60,time+=1/60,{speed:8.525,ride:f>=16})
      assert.equal(shader.uniforms.grade.value,ranks[item.id])
      if(f%8===7){
        root.updateMatrixWorld(true)
        for(let i=0;i<p.count;i+=79){
          robe.getVertexPosition(i,point)
          assert.ok(point.length()<3,item.id)
        }
      }
    }
    assert.ok(robe.morphTargetInfluences[2]>.9)
  }
  assert.equal(cuts.size,slots.outfit.length+slots.chest.length)
  hero.equip({outfit:'snow'})
  assert.equal(robe.name,'Robe_snow')
  assert.equal(shader.uniforms.grade.value,3)
})

test('Wizard accessories stay on the original skeleton and carry individual dye and forge ranks',async t=>{
  globalThis.self=globalThis
  t.mock.method(T.ImageLoader.prototype,'load',(_,done)=>done({width:32,height:32}))
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const hero=await createHero(async id=>{
    const b=await readFile(new URL('../art/'+id+'.glb',import.meta.url))
    return (await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene
  })
  const root=hero.root,find=id=>root.getObjectByName(id)
  const shapes=new Set()
  for(const item of [...slots.outfit,...slots.chest]){
    const key=item.set||item.id
    hero.equip(item.set?{chest:item.id}:{outfit:key})
    for(const [slot,joint] of Object.entries({helmet:'head',boots:'foot_l',gloves:'lowerarm_l',hand:'hand_l'})){
      const parts=root.getObjectsByProperty('name',key+'-'+slot)
      assert.equal(parts.length,slot==='helmet'?1:2)
      assert.ok(parts.some(p=>p.parent.parent.name===joint))
      const g=parts[0].geometry
      shapes.add(g)
      for(const p of parts)assert.equal(p.geometry,g)
      for(const a of ['position','normal','uv','color'])assert.ok(g.attributes[a].array.every(Number.isFinite))
      const c=g.attributes.color,grades=new Set()
      for(let i=0;i<c.count;i++)grades.add(Math.round(c.getZ(i)*3))
      assert.deepEqual([...grades].sort(),[0,1,2,3])
    }
  }
  assert.equal(shapes.size,52)
  hero.equip({outfit:'silk',helmet:'reed-helmet',boots:'pyre-boots'},{'reed-helmet':1,silk:2,'pyre-boots':3},
    {robe:'dusk',helmet:'meridian',gloves:'match',boots:'snow',color:'#1d8931'})
  hero.update(.016,1,{crowned:true,speed:5})
  root.updateMatrixWorld(true)
  assert.ok(find('Coronation').visible)
  assert.ok(find('Robe_dusk'))
  for(const [part,level] of [['meridian-helmet',1],['dusk-gloves',2],['snow-boots',3]]){
    const shader={uniforms:{},vertexShader:'',fragmentShader:''}
    find(part).material.onBeforeCompile(shader)
    assert.equal(shader.uniforms.grade.value,level)
    assert.equal(shader.uniforms.dye.value[1].getHex(),0x1d8931)
  }
  for(const side of ['l','r']){
    const mesh=find('Fingers_'+side)
    const weights=mesh.geometry.attributes.skinWeight
    const bones=mesh.skeleton.bones
    for(let i=0;i<weights.count;i++){
      assert.ok(Math.abs(new T.Vector4().fromBufferAttribute(weights,i).manhattanLength()-1)<1e-5)
      const p=mesh.getVertexPosition(i,new T.Vector3())
      assert.ok(Number.isFinite(p.length()))
    }
    assert.equal(bones.find(b=>b.name==='hand_'+side),find('hand_'+side))
  }
})
