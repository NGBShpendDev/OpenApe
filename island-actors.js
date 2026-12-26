import {Person} from './art/story/person.js'
import {K} from './art/story/anim.js'
import {fittings} from './island-fittings.js'
import {routine,shift,station} from './island-life.js'
import {height} from './world.js'
import {coasts} from './shoals.js'

const {sin,cos,PI}=Math
const surface={ground:height}
const crafts=['sight','wind','test','sight','tend','strike','signal','salute']
const welcome=['salute','bow','wave','wave','bow','salute','bow','salute']

// Pose offsets use the same rest-space convention and blend window as Person.
function actions(anim,i){
 const original=anim.actionPose
 anim.actionPose=function(c,name,u,a){
   if(['throw','point','cheer','sulk'].includes(name))return original.call(this,c,name,u,a)
   const w=sin(PI*u),pulse=sin(4*PI*u)
   const arm=(s,forward,bend,spread=0)=>{
     this.armDown(c,s,1.33-spread)
     this.armFwd(c,s,forward);this.elbow(c,s,bend)
   }
   arm('l',.06,.34);arm('r',.1,.39)
   c.rot('head',.04,.13*pulse,0)
   if(name==='teach'){
     // Keep one hand on the trade tool while the free hand traces a local sign.
     const circle=2*PI*u,arc=w*sin(circle),stamp=w*cos(circle)
     const [reach,spread,bend,lean]=[
       [.84+.45*stamp,.72*arc,.36,-.15],[.56,.35*arc,.68+.29*pulse,.12],
       [.88+.39*arc,.55,.3*stamp,.03],[1.11,.63*stamp,.36*arc,-.22],
       [.48,.38+.3*arc,.39+.44*stamp,.34],[1.13-.44*pulse,.16,.45*arc,.18],
       [.95+.37*stamp,.27,.12,.12],[.79,.9*stamp,.46,-.05]
     ][i]
     this.armFwd(c,'l',reach*w);this.elbow(c,'l',bend*w)
     c.rot('upperarm_l',0,0,this.L*w*spread)
     this.armFwd(c,'r',.38*w);this.elbow(c,'r',.27*w)
     c.rot('spine_03',lean*w,.21*arc,0);c.rot('head',.16*stamp,-.18*arc,.08*w)
   }else if(name==='trade'){
     const offer=K(u,[[0,0],[.31,1],[.68,1],[1,0]])
     this.armFwd(c,'l',1.24*offer);this.elbow(c,'l',.26*w)
     c.rot('hand_l',0,0,1.16*offer);c.rot('spine_03',.21*w,0,0);c.rot('head',.22*w*pulse,0,0)
   }else if(name==='wave'||name==='salute'){
     c.rot('upperarm_l',0,0,this.L*w*(name==='wave'?1.88:1.34))
     this.armFwd(c,'l',.4*w);this.elbow(c,'l',.81*w)
     c.rot('lowerarm_l',0,0,this.L*w*(name==='wave'?1.9+.53*pulse:1.65))
     c.rot('head',.16*w,-.1,.08*w)
   }else if(name==='rest'||name==='bow'){
     c.rot('spine_03',w*(name==='bow'?.53:.21),0,0);c.rot('head',.41*w,0,.09*w)
   }else if(name==='strike'){
     const hit=K(u,[[0,0],[.28,1],[.39,.02],[.67,1],[.78,.03],[1,0]])
     this.armFwd(c,'r',.42+.85*hit);this.elbow(c,'r',.11+.61*hit)
     c.rot('hand_r',.82-1.07*hit,0,0);c.rot('spine_03',.26*(1-hit),.27*hit,0)
     c.rot('head',.24,0,0)
   }else if(name==='sight'||name==='signal'){
     this.armFwd(c,'r',1.12*w);this.elbow(c,'r',.71*w)
     c.rot('hand_r',1.55*w,0,0)
     c.rot('spine_03',-.12*w,.42*cos(PI*u)*w,0);c.rot('head',-.27*w,0,.08)
   }else{
     const down=name==='tend'||name==='test',turn=name==='wind'?.53*pulse:.16*pulse
     for(const side of ['l','r']){
       this.armFwd(c,side,(down?.44:.7)*w)
       this.elbow(c,side,(.52+(side==='l'?turn:-turn)*.53)*w)
     }
     c.rot('hand_r',.96*w,turn,0);c.rot('head',.25*w,.1*turn,0)
     c.rot('spine_03',(down?.43:.08)*w,turn*.24,0)
   }
 }
}

export function resident({source,i,j,event,gear,low,local}){
 const name=local?.name??fittings.cast[i][j],h=local?.height??fittings.heights[j],{at,side}=coasts[i]
 const person=new Person(source,h),o=person.root,bones=person.rig.bones
 const detail=local?.fitLOD?.()
 actions(person.anim,i)
 const [z,y,k,width]=local?.fit??fittings.fits[name]
 const cap=gear('Cap'+i),cape=gear('Mantle'+j),tool=gear('Tool'+(local?.tool??(j?7+j:i)))
 cap.position.set(0,h*y,h*z);cap.scale.setScalar(h*k/1.83)
 if(local?.fit)cap.rotation.x=-.15
 bones.head.attach(cap)
 bones.spine_05.getWorldPosition(cape.position)
 cape.position.y+=local?.fit?h*.078:-.035
 cape.scale.setScalar(width*h/1.83)
 bones.spine_05.attach(cape)
 // Bind to the palm in a relaxed pose so the handle stays upright on a walk.
 person.update(.01)
 bones.hand_r.getWorldPosition(tool.position)
 tool.position.y-=.061;tool.position.z+=.039
 tool.scale.setScalar(j===1?.76:.86)
 bones.hand_r.attach(tool)
 o.name=event.label
 o.rotation.y=-i*PI/4+(j===1?side:-side)*1.35
 const collider={x:event.x,z:event.z,r:.29,h,person:true,islander:true}
 let first=true,near=false,delay=.8+j*1.38,clock=0,phase=-1
 const label=event.baseLabel??=event.label
 function update(t,dt,time,p,helped){
   const m=shift(time,i,j)
   if(phase!==m){
     phase=m;event.activity=local?.work[m]??routine(time,i,j)
     event.label=label+' · '+event.activity
     delay=.34
   }
   const [r,u]=local?.posts[m]??station(time,i,j),[x,z]=at(r,side*u)
   if(first){event.x=x;event.z=z;first=false}
   const dist=Math.hypot(p.x-event.x,p.z-event.z)
   const close=dist<(near?4.7:3.85)
   if(close&&!near){
     person.play(helped&&j===0?'cheer':j===1?'bow':j===2?'point':welcome[i],1.42)
     delay=4
   }
   if(local&&event.emote){
     person.play(event.emote,event.emote==='trade'?1.56:2.54)
     event.emote=null;delay=4
   }
   near=close
   const gap=Math.hypot(x-event.x,z-event.z)
   const walk=!close&&gap>.056
   person.speed=walk?(j===2?1.58:1.17):0
   if(walk){
     const step=Math.min(1,dt*person.speed/gap)
     event.x+=(x-event.x)*step;event.z+=(z-event.z)*step
     person.face(x,z,Math.min(1,dt*6))
     delay=.34
   }else if(close)person.face(p.x,p.z,Math.min(1,dt*6))
   else{
     const [a,b]=at(r+(j===2?(r>457?-8:8):2),j===1&&m===1?-8.3*side:0)
     person.face(a,b,Math.min(1,dt*4))
   }
   if(!walk){
     delay-=dt
     if(delay<0&&!person.anim.action){
       const keeper=event.activity.startsWith('Resting')?'rest':m===0?'wave':m===2?'signal':crafts[i]
       const action=j===0?keeper:j===1?(m===0?'test':'count'):m>1?'signal':'salute'
       person.play(action,action==='rest'?5:2.67+.16*i)
       delay=4.6+((i*7+j*3)%5)*.41
     }
   }
   collider.x=event.x;collider.z=event.z
   o.position.set(event.x,height(event.x,event.z),event.z)
   detail?.(dist)
   cap.visible=dist<(low?20:36)
   cape.visible=tool.visible=dist<(low?14:26)
   clock+=dt
   if(close||dist<12||clock>1/(low?12:20)||!dt){
     person.update(clock,surface);clock=0
   }
 }
 return {person,event,collider,update}
}
