// Import from the game's dev server and call sample(). Save the returned
// object as JSON and pass its path to resident-audit.py after --.
import * as T from 'three'
import {load} from '../scene.js'
import {buildVillagers} from '../villagers.js'
import {createHero} from '../hero.js'
import {residents} from '../art/story/residents.js'

function capture(root,tool,filename){
  const mesh=root.getObjectByProperty('isSkinnedMesh',true)
  const {bones,boneInverses}=mesh.skeleton
  const frames=[]
  const mat=new T.Matrix4()
  const local=new T.Matrix4()
  const inv=root.matrixWorld.clone()
  function frame(tag){
    root.updateWorldMatrix(true,true)
    tool.updateWorldMatrix(true,false)
    inv.copy(root.matrixWorld).invert()
    const transforms=bones.map((bone,j)=>{
      local.multiplyMatrices(inv,bone.matrixWorld)
      return mat.multiplyMatrices(local,boneInverses[j]).toArray().map(x=>+x.toFixed(7))
    })
    const joints=bones.map(b=>mat.multiplyMatrices(inv,b.matrixWorld).toArray())
    frames.push({tag,transforms,joints,tool:mat.multiplyMatrices(inv,tool.matrixWorld).toArray()})
  }
  return {filename,name:root.name,scale:root.scale.y,bones:bones.map(b=>b.name),frames,frame}
}

export async function sample(){
  const scene=new T.Scene(),world={solids:[]},sites=[]
  const site=(type,x,z,label,info)=>{
    const ref={x,z,...info}
    sites.push(ref);return ref
  }
  const tick=await buildVillagers({scene,world,site,save:{},load})
  const data=[]
  for(const [region,rows] of residents.entries()){
    const rigs=rows.map(([name,,id])=>{
      const root=scene.getObjectByName('Resident · '+name)
      const tool=scene.getObjectByName('Implement · '+name)
      return capture(root,tool,'story/t_'+id)
    })
    const locals=rows.map(([name])=>sites.find(s=>s.actor.name===name))
    const p=new T.Vector3()
    for(let j=0;j<1020;j++){
      const visiting=j>=660
      const npc=locals[visiting?Math.floor((j-660)/120):0]
      p.set(npc.x+(visiting?1.9:5),1.6,npc.z+(visiting?0:5))
      tick(region*17+j/60,p)
      rigs.forEach((info,i)=>{
        if([12,20,25,30,35,40,45,50,55,60,75,138,165,234,280,333,416,446,512,565,630].includes(j)
          || [1,15,25,43,68,90,114].includes(j-660-120*i))info.frame(j)
      })
    }
    data.push(...rigs)
  }
  const hero=await createHero(load)
  const rig=capture(hero.root,hero.staff,'hero/ape')
  for(let j=0;j<180;j++){
    const t=j/60
    hero.update(1/60,t,{speed:t<1?8.525:0,cast:t>1&&t<1.55?1-(t-1)/.55:0,spell:1,
      aimWeight:t>1.55&&t<2?Math.min(1,(t-1.55)*10):0,locked:t>1.55&&t<2,
      dodge:t>2&&t<2.46?1-(t-2)/.46:0})
    if(j%6===0)rig.frame(j)
  }
  data.push(rig)
  return data
}
