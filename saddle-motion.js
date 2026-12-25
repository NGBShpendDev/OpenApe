import {Vector3,Quaternion,Euler,MathUtils} from 'three'

const {damp,smoothstep,clamp}=MathUtils
const {max,min,abs,PI,sqrt,sin}=Math
const v=()=>new Vector3(),q=()=>new Quaternion()

// Shoulder and eyes lead the bank. Hips absorb the vertical acceleration
// a little later. All offsets are relative to the rotating Rider socket.
export function saddleMotion(){
 let turn=0,roll=0,dive=0,rush=0,lift=0,load=0,stroke=1
 const pose={lean:0,tilt:0,twist:0,eyes:0,nod:0,sink:0,clamp:0,slide:0}
 return (dt,f)=>{
   if(!f){turn=roll=dive=rush=lift=load=0;stroke=1;return null}
   const {launchAge:launch,landAge:land,landingForce:force}=f
   stroke=f.thump?0:stroke+dt
   const pulse=(t,peak,end)=>smoothstep(t,0,peak)*(1-smoothstep(t,peak,end))
   const kick=pulse(launch,.115,.45),push=pulse(launch,.34,.76)
   const brace=force*pulse(land,.103,.36),rebound=force*pulse(land,.32,.62)
   const wing=sin(stroke*17)*Math.exp(-stroke*7)*f.air
   const approach=smoothstep(-f.vertical,3,15)*(1-smoothstep(f.alt,.5,6))
   const pull=smoothstep(f.vertical,-12,-1)*dive
   turn=damp(turn,clamp(f.bank/.61,-1,1),14,dt)
   roll=damp(roll,turn,8,dt)
   dive=damp(dive,max(f.plunge?1:0,f.dive),9,dt)
   rush=damp(rush,f.boost,7,dt)
   lift=damp(lift,f.climb,8,dt)
   load=damp(load,max(approach,pull),13,dt)
   pose.lean=.075*f.air+.172*lift+.205*rush+.41*dive+.088*abs(roll)+.10*push-.12*kick+.285*brace-.09*rebound-.12*load+.034*wing
   pose.tilt=.295*roll+.094*(turn-roll)
   pose.twist=-.17*turn
   pose.eyes=-.29*turn
   pose.nod=.23*lift-.26*dive+.116*brace-.045*wing+.115*load
   pose.sink=.063*brace-.016*rebound+.017*rush-.019*push+.014*kick+.013*wing
   pose.slide=.045*dive+.027*rush-.027*kick-.04*load
   pose.clamp=min(1,.14+.35*abs(turn)+.52*dive+.42*lift+.78*brace+.19*rush)
   return pose
 }
}

// Match the middle knuckle / curled fingertip / thumb pocket to each
// leather grip. Solve in world space so pitch and bank do not move the grip.
export function saddleHands(rig,root){
 const a=v(),b=v(),w=v(),palm=v(),tip=v(),goal=v(),dir=v(),pole=v(),joint=v()
 const from=v(),to=v(),rot=q(),parent=q(),inv=q(),seat=q(),desired=q(),euler=new Euler()
 function point(bone,start,end,target,blend){
   rot.setFromUnitVectors(from.subVectors(end,start).normalize(),to.subVectors(target,start).normalize())
   bone.parent.getWorldQuaternion(parent)
   rot.premultiply(inv.copy(parent).invert()).multiply(parent)
   bone.quaternion.premultiply(parent.identity().slerp(rot,blend))
 }
 const arms=['l','r'].map((side,i)=>{
   const bone=k=>rig.bones[k+'_'+side]
   return {s:i?-1:1,upper:bone('upperarm'),fore:bone('lowerarm'),hand:bone('hand'),
     knuckle:bone('middle_01'),finger:bone('middle_03'),thumb:bone('thumb_03')}
 })
 return (blend,tilt)=>{
   root.getWorldQuaternion(seat)
   for(const {s,upper,fore,hand,knuckle,finger,thumb} of arms){
     upper.getWorldPosition(a);fore.getWorldPosition(b);hand.getWorldPosition(w)
     const l=a.distanceTo(b),r=b.distanceTo(w)
     desired.copy(seat).multiply(rot.setFromEuler(euler.set(.24,-s*PI/2,0,'XYZ'))).multiply(rig.restWorld.get(hand))
     knuckle.getWorldPosition(palm);finger.getWorldPosition(tip)
     palm.lerp(tip,.5);thumb.getWorldPosition(tip)
     palm.lerp(tip,.47).sub(w).applyQuaternion(hand.getWorldQuaternion(inv).invert()).applyQuaternion(desired)
     root.localToWorld(goal.set(s*.29,.265,.415)).sub(palm)
     dir.subVectors(goal,a)
     const d=clamp(dir.length(),abs(l-r)+.001,l+r-.001)
     dir.normalize()
     const u=(l*l+d*d-r*r)/(2*d)
     pole.set(s*.88,-.43+s*tilt*.42,-.94).applyQuaternion(seat)
     pole.addScaledVector(dir,-pole.dot(dir)).normalize()
     joint.copy(a).addScaledVector(dir,u).addScaledVector(pole,sqrt(max(0,l*l-u*u)))
     point(upper,a,b,joint,blend)
     fore.getWorldPosition(b);hand.getWorldPosition(w)
     point(fore,b,w,goal,blend)
     hand.quaternion.slerp(desired.premultiply(fore.getWorldQuaternion(parent).invert()),blend)
   }
 }
}
