import {Vector3,Quaternion,MathUtils} from 'three'
const {smoothstep,lerp}=MathUtils
const {sin,cos,min,max,PI}=Math

// Weights are continuous across the catch -> hang -> pull-up boundary.
// The movement controller owns translation. These offsets stay in model space.
export function traversalPose(m,t){
  if(!m)return null
  const {kind,u,side=0}=m
  const vault=kind==='vault'?smoothstep(u,0,.32)*(1-smoothstep(u,.64,1)):0
  const wall=kind==='wall'?smoothstep(m.age,0,.1)*(1-smoothstep(u,.82,1)):0
  const hang=kind==='hang'?smoothstep(u,0,.73):0
  const climb=kind==='climb'?1-smoothstep(u,.76,1):0
  const hands=hang+(kind==='climb'?1-smoothstep(u,.46,.73):0)
  const pull=climb*smoothstep(u,.18,.68)
  const flow=sin(PI*u)
  const step=m.age*2.62-.34
  const swing=sin(2*PI*step)
  const load=hang+climb
  const fold=vault+load+wall
  // These moves end on solid ground. Ease out of the aerial tuck before
  // the feet touch down, even though the controller still owns the root.
  const settle=kind==='vault'?smoothstep(u,.61,.91):kind==='climb'?smoothstep(u,.64,.93):0
  return {
    vault,wall,hang,climb,hands,pull,load,fold,side,swing,settle,
    lean:1.05*vault+.24*wall-.1*load+1.03*pull,
    tilt:-1.14*vault+.27*wall*side+.08*pull,
    twist:.38*vault-.34*wall*side+.16*pull,
    sink:.48*vault+.065*wall+.04*load+.24*pull,
    sway:-.08*vault-.06*wall*side+.045*pull,
    step,flow,breath:sin(t*3.6)*hang
  }
}

// Keep the actual hand and boot rotations from the instant the player
// lets go. A kick or drop can interrupt the pose at any point in its cycle.
export function releaseBlend(rig){
  const joints=rig.list.map(bone=>({bone,from:new Quaternion()}))
  const hips=rig.bones.pelvis,start=new Vector3()
  let attached=false,remaining=0
  return function begin(move,freeFlight,dt){
    if(!freeFlight||move)remaining=0
    else if(attached){
      for(const {bone,from} of joints)from.copy(bone.quaternion)
      start.copy(hips.position)
      remaining=.115
    }
    attached=move?.kind==='hang'||move?.kind==='wall'&&move.u<.95
    remaining=max(0,remaining-dt)
    return remaining?blend:null
  }
  function blend(){
    const keep=smoothstep(remaining,0,.115)
    hips.position.lerp(start,keep)
    for(const {bone,from} of joints)bone.quaternion.slerp(from,keep)
  }
}

// Plant the palm at a fixed point on the coping. Solve in world space after
// the spine and shoulder blades have moved, including during camera turns.
export function handContacts(rig){
  const a=new Vector3(),b=new Vector3(),c=new Vector3(),palm=new Vector3()
  const aim=new Vector3(),pole=new Vector3(),elbow=new Vector3(),goal=new Vector3()
  const from=new Vector3(),to=new Vector3(),rotation=new Quaternion(),parent=new Quaternion()
  const up=new Vector3(0,1,0),inv=new Quaternion()
  const delta=new Quaternion(),twist=new Quaternion(),axis=new Vector3(),identity=new Quaternion()
  function shoulder(side,upper,lower,weight){
    // The deltoid is a sibling, so the new IK correction does not reach
    // it by inheritance. Follow the solved humerus instead of the old pose.
    const cap=rig.bones['deltoid_'+side]
    if(!cap)return
    delta.copy(upper.quaternion).multiply(inv.copy(rig.restLocal.get(upper)).invert())
    rotation.copy(identity).slerp(delta,.53).multiply(rig.restLocal.get(cap))
    cap.quaternion.slerp(rotation,weight)
    // Ease axial twist back toward the collar at the shoulder end of the
    // muscle. The two auxiliary joints are outside the hand socket chain.
    axis.copy(lower.position).normalize()
    delta.copy(rig.restLocal.get(upper)).invert().multiply(upper.quaternion)
    const d=axis.x*delta.x+axis.y*delta.y+axis.z*delta.z
    twist.set(-axis.x*d,-axis.y*d,-axis.z*d,delta.w).normalize()
    for(let i=1;i<=2;i++){
      const b=rig.bones['upperarm_twist_0'+i+'_'+side]
      if(b)b.quaternion.copy(identity).slerp(twist,weight*(i===1?.54:.18)).multiply(rig.restLocal.get(b))
    }
  }
  function swivel(bone,start,end,target,weight){
    from.subVectors(end,start).normalize()
    to.subVectors(target,start).normalize()
    rotation.setFromUnitVectors(from,to)
    bone.parent.getWorldQuaternion(parent)
    rotation.premultiply(inv.copy(parent).invert()).multiply(parent)
    bone.quaternion.premultiply(parent.identity().slerp(rotation,weight))
  }
  function plant(side,s,m,weight,depth,outward,target){
    const upper=rig.bones['upperarm_'+side],lower=rig.bones['lowerarm_'+side]
    const wrist=rig.bones['hand_'+side]
    upper.getWorldPosition(a);lower.getWorldPosition(b);wrist.getWorldPosition(c)
    const len=a.distanceTo(b),fore=b.distanceTo(c)
    if(target)goal.copy(target)
    else{
      const shift=(m.shimmy||0)*PI/.34
      const lateral=s*outward+s*.096*sin(shift)
      palm.set(m.ax+m.fz*lateral+m.fx*depth,m.top+.008+.06*max(0,s*sin(shift))**2,m.az-m.fx*lateral+m.fz*depth)
      goal.copy(palm)
      goal.x-=m.fx*.154;goal.z-=m.fz*.154;goal.y+=.014
    }
    aim.subVectors(goal,a)
    const d=max(.105,min(len+fore-.002,aim.length()))
    aim.normalize()
    const reach=(len*len+d*d-fore*fore)/(2*d)
    pole.set(m.fz*s*.7-m.fx,-.48,-m.fx*s*.7-m.fz)
    pole.addScaledVector(aim,-aim.dot(pole)).normalize()
    elbow.copy(a).addScaledVector(aim,reach).addScaledVector(pole,Math.sqrt(max(0,len*len-reach*reach)))
    swivel(upper,a,b,elbow,weight)
    lower.getWorldPosition(b);wrist.getWorldPosition(c)
    swivel(lower,b,c,goal,weight)
    // The rest hands point along +/-X with both palms down. Resolve roll
    // as well as reach, otherwise the bent right arm can turn palm-up.
    if(target){
      shoulder(side,upper,lower,weight)
      return
    }
    lower.getWorldQuaternion(parent)
    rotation.setFromAxisAngle(up,m.face-s*Math.PI/2).multiply(rig.restWorld.get(wrist))
    wrist.quaternion.slerp(rotation.premultiply(parent.invert()),weight)
  }
  return (m,pose)=>{
    if(pose.target)return plant(pose.side,pose.s,m,pose.weight,0,0,pose.target)
    if(pose.hands>.001){
      plant('l',1,m,pose.hands,.094,.26)
      plant('r',-1,m,pose.hands,.094,.26)
    }else if(pose.vault>.001){
      const grip=smoothstep(m.u,.13,.31)*(1-smoothstep(m.u,.51,.69))
      plant('l',1,m,grip,min(.36,m.a.r*.58),.43)
    }
  }
}
