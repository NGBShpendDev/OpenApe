import * as T from 'three'
import {soles} from './dragon-soles.js'

const {abs,min,max,sin,cos,atan,PI,exp,hypot}=Math
const {clamp,smoothstep,lerp}=T.MathUtils
const vec=()=>new T.Vector3(),quat=()=>new T.Quaternion()

// World-space stance targets, solved in each shoulder or hip's parent space.
// The three child axes in these rigs are lateral X, forward Y and upward Z.
export function dragonFooting(kind,root,model,b,floor){
 const legs=[],pelvis=b.Root??b.Barrel
 for(const [name,[x,y,z,w,h]] of Object.entries(soles[kind])){
   const upper=b[name],shin=b[name+'Shin'],paw=b[name+'Paw']
   const pad=new T.Vector3(x,y,z)
   const rest=root.worldToLocal(paw.localToWorld(pad.clone()))
   legs.push({name,upper,shin,paw,pad,w,h,rest,knee:shin.position.clone(),heel:paw.position.clone(),
     pin:vec(),target:vec(),ground:0,weight:0,locked:false,front:name.startsWith('Fore')})
 }
 const a=vec(),d=vec(),err=vec(),goal=vec(),axis=new T.Vector3(1,0,0)
 const spin=quat(),parent=quat(),lower=quat(),padRotation=quat(),flat=quat(),euler=new T.Euler()
 const last=vec(),inverse=new T.Matrix4()
 let effort=0,inertia=0,lastSpeed=0,active=false,pitch=0,bank=0,heave=0,twist=0,sway=0,lean=0,lastYaw=0,lastScale=0

 function solve(leg,blend){
   const {upper,shin,paw,pad,target}=leg
   // Move the ankle to put the pad on the surface, not the joint pivot.
   parent.setFromRotationMatrix(inverse.extractRotation(upper.parent.matrixWorld)).invert()
   lower.multiplyQuaternions(upper.quaternion,shin.quaternion)
   spin.multiplyQuaternions(lower,paw.quaternion)
   padRotation.premultiply(parent)
   padRotation.copy(spin.slerp(padRotation,blend))
   goal.copy(target).applyMatrix4(inverse.copy(upper.parent.matrixWorld).invert())
   goal.sub(upper.position).sub(d.copy(pad).applyQuaternion(padRotation))
   a.copy(shin.position).applyQuaternion(upper.quaternion)
   d.copy(paw.position).applyQuaternion(lower)
   // Two damped Jacobian steps. Damping keeps a straight hock from
   // flipping as it passes through full extension.
   for(let i=0;i<2;i++){
     err.copy(goal).sub(a).sub(d)
     const u=-a.z-d.z,v=a.y+d.y,r=-d.z,s=d.y
     const yy=u*u+r*r+.049,yz=u*v+r*s,zz=v*v+s*s+.049
     const det=yy*zz-yz*yz
     const y=(zz*err.y-yz*err.z)/det,z=(yy*err.z-yz*err.y)/det
     const hip=clamp(u*y+v*z,-.19,.19)*blend,knee=clamp(r*y+s*z,-.24,.24)*blend
     spin.setFromAxisAngle(axis,hip)
     upper.quaternion.premultiply(spin)
     a.applyQuaternion(spin)
     spin.setFromAxisAngle(axis,hip+knee)
     lower.premultiply(spin)
     d.applyQuaternion(spin)
   }
   shin.quaternion.copy(upper.quaternion).invert().multiply(lower)
   paw.quaternion.copy(lower).invert().multiply(padRotation)
   // The shoulder blade can slide when an extended leg runs out of reach.
   // Limit the correction at cliff edges rather than pulling the skin apart.
   err.copy(goal).sub(a).sub(d).clampLength(0,.285).multiplyScalar(blend)
   upper.position.addScaledVector(err,.55)
   shin.position.addScaledVector(a.copy(err).applyQuaternion(spin.copy(upper.quaternion).invert()),.27)
   paw.position.addScaledVector(err.applyQuaternion(lower.invert()),.18)
 }

 function update(dt,frame,air,flight,skip){
   const pos=root.position,scale=root.scale.x,yaw=root.rotation.y
   const blend=1-smoothstep(air,0,.75)
   for(const leg of legs){
     leg.shin.position.copy(leg.knee)
     leg.paw.position.copy(leg.heel)
     leg.weight=0
   }
   model.position.x=model.position.z=0
   if(skip||!blend||scale<.05){active=false;return}
   const reset=!active||flight?.reset||pos.distanceToSquared(last)>max(1,scale*scale*2.25)||
      abs(scale-lastScale)>.25*scale||cos(yaw-lastYaw)<.72
   const follow=reset?1:1-exp(-dt*(18+19*frame.run))
   active=true;last.copy(pos);lastYaw=yaw;lastScale=scale
   const fx=sin(yaw),fz=cos(yaw),rx=fz,rz=-fx
   const center=floor(pos.x,pos.z)
   const ground=(x,z)=>clamp((floor(x,z)-center)/scale,-1.1,1.1)
   const pace=frame.walk*(1-.88*frame.load)
   const length=clamp(frame.speed/max(1,frame.strideRate),.2,.48)
   // Fit a support plane to the four footprints. Center the fit to
   // accommodate asymmetric feet and the longer reach of the forelegs.
   let X=0,Z=0,Y=0,XX=0,ZZ=0,XZ=0,XY=0,ZY=0
   for(const leg of legs){
     const step=frame.steps[leg.name],p=step.phase,h=step.half
     const u=clamp((abs(p)-h)/(PI-h),0,1)
     const lift=sin(u*PI/2)**2
     const reach=abs(p)<h?-p:-Math.sign(p)*h*cos(u*PI/2)
     const side=leg.rest.x,forward=leg.rest.z+reach*length*pace
     const x=pos.x+scale*(rx*side+fx*forward),z=pos.z+scale*(rz*side+fz*forward)
     if(reset||u>0||blend<.96)leg.locked=false
     const target=leg.target.set(x,0,z)
     if(!leg.locked&&u===0){leg.pin.copy(target);leg.locked=true}
     if(leg.locked){
       // Let go progressively on a hard pivot, abrupt stop or blocked step.
       const dist=hypot(x-leg.pin.x,z-leg.pin.z)/scale
       leg.pin.lerp(target,smoothstep(dist,.1,.31))
       target.lerp(leg.pin,smoothstep(pace,.05,.68)*smoothstep(h-abs(p),0,.26))
     }
     leg.lift=lift*pace
     leg.weight=blend*(1-smoothstep(leg.lift,.01,.55))
     const y=ground(target.x,target.z)
     leg.ground=center+y*scale
     const r=((target.x-pos.x)*rx+(target.z-pos.z)*rz)/scale
     const f=((target.x-pos.x)*fx+(target.z-pos.z)*fz)/scale
     leg.side=r;leg.forward=f
     X+=r;Z+=f;Y+=y;XX+=r*r;ZZ+=f*f;XZ+=r*f;XY+=r*y;ZY+=f*y
   }
   XX-=X*X/4;ZZ-=Z*Z/4;XZ-=X*Z/4;XY-=X*Y/4;ZY-=Z*Y/4
   const det=max(.001,XX*ZZ-XZ*XZ)
   // A ridge can put one shoulder over the drop before the other.
   // Give the loaded paw priority and twist the chest relative to the hips.
   const slope=clamp((XX*ZY-XZ*XY)/det,-.44,.44)
   const cross=clamp((ZZ*XY-XZ*ZY)/det,-.34,.34)
   let front=0,rear=0,balance=0,load=0
   for(const leg of legs){
     const r=leg.side,f=leg.forward
     const y=(leg.ground-center)/scale
     const residual=y-(Y-X*cross-Z*slope)/4-r*cross-f*slope
     balance+=Math.sign(r)*leg.weight
     load+=(leg.front?1:-1)*leg.weight
     if(leg.front)front+=residual*Math.sign(r)*leg.weight
     else rear+=residual*Math.sign(r)*leg.weight
   }
   twist=lerp(twist,clamp((front-rear)*.27,-.095,.095),reset?1:1-exp(-dt*13))
   pitch=lerp(pitch,atan(slope),follow)
   bank=lerp(bank,atan(cross),follow)
   heave=lerp(heave,clamp((Y-X*cross-Z*slope)/4,-.28,.28),follow)
   // Carry the ribcage over the bearing feet and lean uphill. Delay
   // lateral transfer behind the step, keeping the rider off the paw clock.
   const settle=reset?1:1-exp(-dt*10)
   sway=lerp(sway,clamp(.052*balance+.11*bank+.019*pace*(flight?.turnRate||0),-.105,.105),settle)
   lean=lerp(lean,.037*load+.12*pitch+.052*frame.load,settle)
   // Transfer weight uphill through the hind legs. On a stop the chest
   // absorbs momentum first, then the spine and neck settle over the paws.
   const acceleration=reset?0:(frame.speed-lastSpeed)/max(.001,dt)
   lastSpeed=frame.speed
   inertia=lerp(inertia,clamp(acceleration/22,-1,1),reset?1:1-exp(-dt*7))
   effort=lerp(effort,clamp(slope*2.7,-1,1)*pace,settle)
   const drive=(.083*effort+.041*inertia)*blend
   b.Withers.rotation.x+=drive
   b.Neck.rotation.x-=.68*drive
   b.Tail0.rotation.x-=drive*.81
   pelvis.rotateX(-.42*drive)
   model.position.x=sway*blend
   model.position.z=(lean+.064*inertia-.08*effort)*blend
   const gap=clamp((center-pos.y)/scale,-.28,.28)
   frame.pitch+=pitch*blend
   frame.bank+=bank*blend
   model.rotation.x=frame.pitch
   model.rotation.z=-frame.bank
   model.position.y+=blend*(heave+gap*(1-smoothstep(air,0,.18))-.047)
   b.Neck.rotation.x-=.39*pitch*blend
   b.Skull.rotation.y+=.46*bank*blend
   const torsion=twist*blend
   pelvis.rotateY(-.45*torsion)
   b.Withers.rotation.y+=1.45*torsion
   b.Neck.rotation.y-=.56*torsion
   b.Tail0.rotation.x-=.39*pitch*blend
   root.updateWorldMatrix(true,true)
   flat.setFromEuler(euler.set(-PI/2,yaw+PI,0,'YXZ'))
   for(const leg of legs){
     const target=leg.target,x=target.x,z=target.z
     const h=scale*max(.15,leg.h),w=scale*leg.w
     const toe=floor(x+fx*h,z+fz*h),heel=floor(x-fx*h,z-fz*h)
     const right=floor(x+rx*w,z+rz*w),left=floor(x-rx*w,z-rz*w)
     const grade=clamp((toe-heel)/(2*h),-.55,.55)
     const tilt=clamp((right-left)/(2*w),-.47,.47)
     const top=max(leg.ground,toe-grade*h,heel+grade*h,right-tilt*w,left+tilt*w)
     const rise=min(.065*scale,.68*(top-leg.ground))
     const swing=leg.lift
     const ahead=h+.28*scale*pace
     const ledge=swing>.01?clamp((floor(x+fx*ahead,z+fz*ahead)-leg.ground)/scale,0,.32):0
     const clearance=swing*(.145+.115*frame.run+ledge+.068*abs(effort))
     leg.upper.position.z+=blend*(ledge*swing*.34+.038*effort*(leg.front?swing:-leg.weight))
     leg.upper.updateMatrixWorld(true)
     target.y=leg.ground+rise+scale*(.008+clearance)
     const curl=-.36*sin(frame.steps[leg.name].phase)*swing
     padRotation.setFromEuler(euler.set(atan(grade)+curl,atan(tilt),0)).premultiply(flat)
     solve(leg,blend)
   }
 }
 return {legs,update}
}
