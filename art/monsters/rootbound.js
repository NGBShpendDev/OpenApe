import {finish} from '../world/detail.js'

// The four pivots are at the feet in the original 5.2 m bind pose.
// Capture their relative bone transforms before the first mixer sample.
export function thornCrown(root,kit,h,seal,low){
  const joints={ThornMask:'Head',BriarCage:'Spine',ThicketL:'LeftArm',ThicketR:'RightArm'}
  const fire=seal?0xff4709:0x29ecda
  const lights=[]
  const body=root.getObjectByName('char1')
  body.material=body.material.clone()
  body.material.color.setHex(seal?0xcfa882:0x8ad0b3)
  body.material.roughness=.83
  if(!low)finish(body.material,3.1,1.36,.72)
  for(const [name,bone] of Object.entries(joints)){
    const part=kit.getObjectByName(name)
    root.add(part)
    part.scale.setScalar(h/5.2)
    root.getObjectByName(bone).attach(part)
    part.traverse(o=>{
      if(!o.isMesh)return
      const m=o.material=o.material.clone()
      if(m.name==='CoalHeart'){
        m.emissive.setHex(fire)
        lights.push([m,name==='ThornMask'?3.75:name==='BriarCage'?2.42:1.13])
      }else{
        if(!seal)m.color.setHex(0xb5dbcc)
        o.receiveShadow=true
        o.castShadow=!low
      }
      if(!low)finish(m,1.16,.94,.71)
    })
  }
  return t=>{
    if(!root.visible)return
    const beat=.95+.38*Math.pow(.5+.5*Math.sin(t*5),5)
    for(const [m,power] of lights)m.emissiveIntensity=power*beat
  }
}
