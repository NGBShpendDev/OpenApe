import * as T from 'three'
import {accessories,accessoryKey,cuts} from '../../wardrobe.js'
import {velvet,bindGarment} from './robes.js'

// Every rigid component has an identity pivot at its socket in the Blender file.
// The leather beneath the hand plates shares all of the original finger weights.
export function wizardWear(source,model,rig,socket,plume){
  const parts={},finish={},ids={}
  const head=socket('head')
  for(const slot of Object.keys(accessories)){
    finish[slot]=velvet(true)
    parts[slot]=[]
  }
  function attach(slot,mount,kind,mirror=false){
    const obj=new T.Mesh(undefined,finish[slot].mat)
    obj.castShadow=obj.receiveShadow=true
    if(mirror)obj.scale.x=-1
    mount.add(obj)
    parts[slot].push({kind,obj})
  }
  attach('helmet',head,'helmet')
  plume.position.set(0,.258,.066)
  const reward=source.getObjectByName('Coronation')
  reward.material=finish.helmet.mat
  head.add(plume,reward)
  const fingers=[]
  for(const side of ['l','r']){
    const mirror=side==='r'
    attach('boots',socket('foot_'+side),'boots',mirror)
    attach('gloves',socket('lowerarm_'+side),'gloves',mirror)
    attach('gloves',socket('hand_'+side),'hand',mirror)
    const hand=source.getObjectByName('Fingers_'+side)
    bindGarment(hand,rig,model,hand.skeleton.bones)
    hand.material=finish.gloves.mat
    fingers.push(hand)
  }
  let plumeHat=false,levels
  function dress(data,ranks,look){
    levels=ranks
    for(const slot of Object.keys(parts)){
      const key=accessoryKey(data,slot,look)
      const design=cuts[key]
      ids[slot]=data?.[slot]||data?.chest||data?.outfit
      finish[slot].tailor(design,design,look?.color)
      for(const {kind,obj} of parts[slot]){
        const id=key+'-'+kind
        obj.name=id
        obj.geometry=source.getObjectByName(id).geometry
      }
      if(slot==='helmet')plumeHat=key==='wanderer'
    }
    update(false)
  }
  function update(crowned){
    reward.visible=!!crowned
    plume.visible=plumeHat&&!crowned
    for(const slot in parts)finish[slot].grade.value=levels?.[ids[slot]]||0
  }
  function detail(slot){
    const pivot=new T.Group()
    pivot.add(parts[slot][0].obj.clone())
    if(slot==='gloves'){
      const hand=parts.gloves[1].obj.clone()
      hand.position.set(.2695,.0019,.0291)
      // Show the glove in its open bind pose, free of the staff and rings.
      const palm=new T.Mesh(fingers[0].geometry,finish.gloves.mat)
      palm.position.set(-.5128,-1.5028,.0353)
      pivot.add(hand,palm)
      pivot.rotation.set(.27,-1.02,-1.2)
    }
    if(slot==='boots')pivot.rotation.set(.2,-.72,0)
    if(slot==='helmet')pivot.rotation.x=.17
    const wrap=new T.Group()
    wrap.add(pivot)
    return wrap
  }
  return {dress,update,detail}
}
