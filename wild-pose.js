import {Euler,Quaternion,Vector3,MathUtils} from 'three'
const {sin,cos,abs,min,max,PI}=Math
const {clamp,damp,lerp,smoothstep}=MathUtils
const wave=(time,a,b)=>sin(PI*clamp((time-a)/(b-a),0,1))**2

// Secondary animation layer. Lower-body targets are solved before the leg IK.
// Hand plants run after the clavicles, deltoids and arm twist helpers.
export function wildPose(root,pose,plant){
 const e=new Euler(),q=new Quaternion(),target=new Vector3()
 const out={run:0,sit:0,swim:0,hang:0,bank:0,sink:0,grip:0,stow:false}
 let state,w,branch,length=4,stroke=0,cycle=0,time=0,quiet=0,free=false
 const mix=(name,amount,x,y=0,z=0,order='YXZ')=>{
   if(amount>.001)pose.get(name).slerp(q.setFromEuler(e.set(x,y,z,order)),amount)
 }
 function back(amount,pitch,turn,bank,nod){
   mix('spine_01',amount,.43*pitch,.36*turn,.32*bank)
   mix('spine_03',amount,.36*pitch,.41*turn,.4*bank)
   mix('spine_05',amount,.21*pitch,.23*turn,.28*bank)
   mix('neck_01',amount,-.36*pitch,0,-.4*bank)
   mix('head',amount,-.48*pitch+nod,-.65*turn,-.32*bank)
 }
 function arm(side,s,amount,pitch,spread,bend,yaw=0){
   mix('upperarm_'+side,amount,pitch,-s*yaw,s*(spread-PI/2),'XYZ')
   mix('lowerarm_'+side,amount,bend,-s*.09)
   mix('hand_'+side,amount,.03)
 }
 return Object.assign(out,{
   begin(dt,t,input){
     state=input;w=input.wild;time=t
     free=!!w&&!input.cinema&&!input.technique&&!input.concord&&!input.cast&&!input.dodge&&!input.hit&&
       !input.work&&!input.ride&&!input.parkour&&!input.guarded&&!input.parry&&!input.petting&&!input.greeting
     if(w?.canopy)branch=w.canopy
     out.run=free?damp(out.run,w.run||0,input.airborne?22:14,dt):0
     out.hang=free?damp(out.hang,w.canopy?1:0,w.canopy?29:18,dt):0
     out.sit=free?damp(out.sit,w.sit?1:0,w.sit?5:13,dt):0
     out.swim=free?w.swim||0:0
     out.stow=free&&!!(w.canopy||w.run>.12||w.sit||w.swim>.12)
     out.grip=max(out.run,.88*out.hang)
     quiet=free?damp(quiet,w.idle>1.4&&!w.sit?1:0,7,dt):0
     stroke+=dt*(2.3+min(6,input.speed||0)*.76)
     let bank=0,sink=0
     if(w&&input.floor&&!input.airborne&&!input.ride&&!input.parkour&&!input.dodge&&!input.technique&&!input.cast&&!out.swim){
       const c=cos(root.rotation.y),s=sin(root.rotation.y),{x,y,z}=root.position
       const left=input.floor(x+.19*c,z-.19*s)-y,right=input.floor(x-.19*c,z+.19*s)-y
       if(abs(left)<.34&&abs(right)<.34){
         bank=clamp((left-right)*1.15,-.205,.205)
         sink=clamp(-min(left,right),0,.15)*.75
       }
     }
     out.bank=damp(out.bank,bank,17,dt)
     out.sink=damp(out.sink,sink,19,dt)
   },
   hips(pelvis,stride,distance){
     length=distance
     cycle=stride
     const p=pelvis.position
     p.y-=out.sink
     p.y=lerp(p.y,.414+.036*sin(2*cycle-.35),out.run)
     p.z-=.13*out.run
     p.y=lerp(p.y,.23,out.sit);p.z-=.14*out.sit
     p.y=lerp(p.y,1+.058*sin(stroke*2),out.swim)
     p.y=lerp(p.y,branch?.kind==='tree'?.93:1,out.hang)
   },
   ankle(s,x,y,z,pitch){
     const {run,swim,sit,hang}=out
     if(run){
       const u=(cycle/(2*PI)+(s<0?.5:0)+.38)%1
       const contact=.72/length,flight=max(0,(u-contact)/(1-contact))
       y=lerp(y,.116+.29*sin(PI*flight)**2,run)
       z=lerp(z,-.39+(flight?.72*smoothstep(flight,.12,.89)-.36:.36-u*length),run)
       pitch=lerp(pitch,.65*wave(flight,0,.74),run)
     }
     x=lerp(x,s*.31,sit);y=lerp(y,.113,sit)
     z=lerp(z,.56+.05*s,sit);pitch=lerp(pitch,-.6,sit)
     const kick=s*sin(2*stroke)
     y=lerp(y,.95+.195*kick,swim)
     z=lerp(z,-.85+.08*abs(kick),swim)
     pitch=lerp(pitch,1.31+.19*kick,swim)
     if(hang>.001){
       const tree=branch.kind==='tree',beat=s*sin(branch.phase||0)
       x=lerp(x,s*(tree?.25:.16),hang)
       y=lerp(y,tree?.46-.21*beat:.24+.22*abs(branch.theta)+s*.064,hang)
       z=lerp(z,tree?.27-.09*beat:.58*sin(branch.theta)-.1+s*.13,hang)
       pitch=lerp(pitch,tree?-.52:.57,hang)
     }
     return {x,y,z,pitch}
   },
   upper(){
     if(!free)return
     const {run,swim,hang,sit}=out
     const idle=w.idle%18,stretch=quiet*wave(idle,5,8.9),gear=quiet*wave(idle,11,13.65)
     const rain=quiet*min(1,2*(w.rain||0))*wave(idle,1.75,5)
     const glance=quiet*wave(idle,2,7)
     const reach=w.reach||0,loot=w.action==='treasure',door=w.action==='archive'
     mix('head',glance,.07,clamp(w.look||sin(time)*.45,-.82,.82),.07)
     mix('head',gear,.49,-.24,.12)
     mix('head',rain,-.17,.24,-.15)
     mix('spine_03',stretch,-.18,.23,-.14)
     arm('l',1,stretch,-2.68,.51,-.44)
     arm('l',1,gear,-.67,.02,-1.35,-.46)
     arm('l',1,rain,-1.3,.24,-1.43,-.19)
     arm('l',1,reach,door?-1.5:loot?-.95:-1.18,.13,door?-.12:-.56)
     back(reach,loot?.85:door?.29:.38,-.25,.11,loot?.44:.03)
     back(sit,.16,sin(time*.8)*.13,.03,.03)
     back(run,1.58+.095*sin(2*cycle),.21*sin(cycle),.085*cos(cycle),-.1)
     back(swim,1.16+.43*smoothstep(w.depth||0,.05,.9)+.065*(w.dive||0),.14*sin(stroke),.22*cos(stroke),-.15)
     const tree=branch?.kind==='tree',beat=sin(branch?.phase||0)
     if(hang>.001)back(hang,tree?.19:-branch.theta,tree?.13*beat:0,tree?.095*beat:0,-.33)
     for(const s of [-1,1]){
       const side=s===1?'l':'r'
       arm(side,s,sit,-.47,.52,-.15)
       arm(side,s,run,-1.05+.29*s*sin(cycle),.23,-.25)
       // Flutter from the hip. Avoid pole flips as the ankle crosses above
       // the pelvis, where the upright ground solver becomes singular.
       const kick=s*sin(2*stroke)
       mix('thigh_'+side,swim,1.36+.21*kick,.075*s,0)
       mix('calf_'+side,swim,.45+.26*s*cos(2*stroke))
       mix('foot_'+side,swim,.69)
       arm(side,s,swim,-1.31-1.37*s*cos(stroke),.62+.5*s*sin(stroke),-.57+.39*s*cos(stroke))
       if(hang>.001)arm(side,s,hang,tree?-1.83-.35*s*beat:-2.79,.29,-.51)
     }
   },
   contacts(){
     if(!free||max(out.hang,out.run)<.015)return
     const a=root.rotation.y,fx=sin(a),fz=cos(a)
     for(const s of [-1,1]){
       const side=s===1?'l':'r'
       let weight
       if(out.hang>out.run){
         weight=out.hang
         if(branch.kind==='tree'){
           const beat=s*sin(branch.phase)
           target.set(s*.248,1.61+.32*beat,.38-.092*max(0,s*cos(branch.phase)))
           root.localToWorld(target)
         }else target.set(branch.ax+s*.265*branch.fz,branch.high-.125,branch.az-.04*branch.fz)
       }else{
         weight=out.run
         const u=(cycle/(2*PI)+(s<0?.5:0))%1,contact=.53/length
         const recovery=max(0,(u-contact)/(1-contact))
         target.set(s*.29,.18+.271*sin(PI*recovery)**2,recovery?.095+.53*smoothstep(recovery,.08,.91):.625-u*length)
         root.localToWorld(target)
         if(state.floor)target.y+=clamp(state.floor(target.x,target.z)-root.position.y,-.18,.19)
       }
       plant({fx,fz},{target,side,s,weight})
     }
   }
 })
}
