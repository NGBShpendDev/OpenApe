import * as T from 'three'
import {shift,localLine,routine} from './island-life.js'
import {glow} from './scene.js'

const {sin,cos,PI}=Math
const ease=T.MathUtils.smoothstep
const skins=[0xe2dcff,0xa7edff,0x84f3ed,0xffda8a,0x97e65a,0xff8844,0xde85fe,0x7bffcb]
// Offsets in the local frame of the bone. Nothing follows the camera.
const anchors=[
 ['Core',0,1.58,1.34],['Core',0,3.28,-.34],['Core',0,2.1,-.47],['Neck',0,1.43,-.68],
 ['Core',0,3.24,-.28],['Core',0,2.06,-.78],['Core',0,1.03,.75],['Neck',0,1.22,-.59]
]
const cadence=[1.3,3.9,1.4,1.8,2.4,2.3,2,1.42]
const rest=[1,1,3,3,0,0,1,1]
const patrol=[4,2,3,2.7,2.5,3,4.2,3.6]
export function dressWarden({e,d,source,gear,save,hud,p,low}){
 const {i}=d,kind=e.form.toLowerCase()
 const near=source.getObjectByName(kind),far=source.getObjectByName('Simple'+kind)
 const body=near.geometry,bones=Object.fromEntries(near.skeleton.bones.map(b=>[b.name,b]))
 const material=near.material.clone()
 material.color.setHex(skins[i])
 material.emissiveMap=material.map
 material.emissive.setHex(skins[i])
 near.material=material
 near.castShadow=!low;near.receiveShadow=true
 near.frustumCulled=false
 far.removeFromParent()
 const o=e.o
 o.clear();o.name=e.name;o.scale.setScalar(1)
 const pivot=new T.Group()
 o.add(pivot);pivot.add(source)
 source.position.z=kind==='ray'?-1.38:0
 const [joint,x,y,z]=anchors[i],crown=gear('Regalia'+i)
 const size=[[1,.96,1],[.96,1,.93],[1.08,.93,1],[.95,1,1],[1.22,.87,.91],[1,1,.94],[.91,1.24,1.03],[1.09,.95,.96]][i]
 pivot.scale.set(...size)
 crown.scale.setScalar([1,1.25,1.29,1,1.44,1.27,1.25,1][i])
 bones[joint].add(crown);crown.position.set(x,y,z)
 const aura=glow(d.hue,i===3?5:3,.38);crown.add(aura)
 // Keep the encounter's original reach and centre. The extra height of a
 // headdress, wing or raised pincer is visual only.
 let t=i*.86,gait=0,move=0,charge=0,recoil=0,quiet=0,dead=0,greeted=false
 const startX=e.x,startZ=e.z
 const sides=[['L',1],['R',-1]]
 function watch(){
   if(e.dead)return
   const phase=shift(save.worldTime,i,3)
   const passive=!e.chasing&&!e.attack&&!e.rush&&e.hp===e.max
   e.activity=passive?routine(save.worldTime,i,3):'Defending '+d.relic
   // Patrol within the sealed room. Use the same home point for the leash
   // and AI so a change of watch cannot pull a fighting boss out of combat.
   if(passive){
     const a=save.worldTime*.096+i
     const radius=phase===rest[i]?.3:patrol[i]
     e.x=startX+radius*sin(a);e.z=startZ+radius*.58*cos(a*2)
   }
   if(e.chasing&&!greeted){
     greeted=true;hud.toast(d.warden.split(',')[0]+' · “'+localLine(save.worldTime,i,3)+'”',4200)
   }
   const range=Math.hypot(e.pos.x-p.x,e.pos.z-p.z)
   near.geometry=range<(low?12:25)?body:far.geometry
   crown.visible=range<(low?22:37)
 }
 o.animate=(anim,dt,speed=1)=>{
   const hit=anim==='hit',walking=anim==='walk',dying=anim==='death'
   t+=dt*(hit?speed:1)
   gait+=dt*(walking?speed*4.7:1.4)
   const wind=e.attack?1-e.wind/e.duration:0
   // Telegraph, release and recovery are timed from combat's actual windup.
   const prep=e.attack?ease(wind,0,.6)-ease(wind,.76,.99):0
   const strike=e.attack?ease(wind,.75,1):0
   move=T.MathUtils.damp(move,+walking,8,dt)
   charge=T.MathUtils.damp(charge,prep,17,dt)
   recoil=T.MathUtils.damp(recoil,hit?.46:strike,22,dt)
   quiet=T.MathUtils.damp(quiet,+(!e.chasing&&shift(save.worldTime,i,3)===rest[i]),3,dt)
   if(dying)dead+=dt
   const fall=ease(dead,0,1.23),rage=(e.phase-1)/2
   // A short gesture on each round. Blend away immediately when combat starts.
   const salute=quiet*.15+(!e.chasing&&!dying?(1-quiet)*ease(sin(t*.79),.52,1):0)
   const wave=sin(t*cadence[i]*(1+.17*rage)),pulse=sin(t*2.1)
   material.emissiveIntensity=(kind==='crab'||kind==='ray'?.81:.34)+.13*pulse+.75*charge+.33*rage
   aura.material.opacity=.34+.13*wave+.37*charge
   pivot.rotation.set(.06*charge-.16*recoil,0,fall*.94)
   pivot.position.set(0,-.94*fall,0)
   pivot.scale.set(...size).multiplyScalar(1-ease(dead,.75,1.39)*.95)
   if(kind==='ray'){
     pivot.position.y+=(1.78+.28*wave+.53*charge-.74*quiet)*(1-fall)
     pivot.rotation.x+=.16+.085*pulse+.17*charge-.16*recoil
     pivot.rotation.z+=sin(t*.85)*(i===6?.22:.095)
     for(const [k,s] of sides){
       bones['Fin'+k].rotation.z=s*(.31*wave+.49*charge-.34*recoil)
       bones['Tip'+k].rotation.z=s*(.32*sin(t*cadence[i]-1.06)+.21*charge)
     }
     bones.Tail.rotation.y=.29*sin(t*1.95)
     bones.Barb.rotation.y=.54*sin(t*1.95-1.05)
     bones.Barb.rotation.x=.43*charge
     if(!i){
       crown.rotation.z=t*.39
       pivot.rotation.x-=.25*salute
     }else{
       const echo=sin(t*6)*(.23*salute+.28*charge)
       bones.Barb.rotation.y+=echo
       pivot.rotation.z+=echo
     }
   }else if(kind==='moth'){
     pivot.position.y+=(.91+.21*pulse+.42*charge-.48*quiet)*(1-fall)
     pivot.rotation.z+=.088*wave
     for(const [k,s] of sides){
       bones['Fin'+k].rotation.y=s*(.11+.52*wave+.45*quiet-.87*charge+.61*recoil)
       bones['Tip'+k].rotation.y=s*.32*sin(t*cadence[i]-.54)
       bones['Fin'+k].rotation.z=s*.105*pulse
     }
     bones.Silk.rotation.x=.17*wave+.25*charge
     crown.rotation.z=(i===4?.45:.1)*wave
     if(i===4){
       pivot.rotation.y+=.49*salute+.36*charge*wave
       crown.rotation.x=.37*charge
     }else{
       bones.Silk.rotation.x+=.46*salute
       bones.FinL.rotation.y+=.24*salute
       bones.FinR.rotation.y-=.24*salute
     }
   }else{
     // Legs swing in diagonal pairs with flexion on the recovery stride.
     for(const [k,s] of sides){
       const crab=kind==='crab'
       for(let j=0;j<(crab?4:2);j++){
         const a=gait+(crab?j*1.65:j*PI)+(s<0?PI:0)
         const stride=move*sin(a),lift=move*Math.max(0,cos(a))
         const leg=bones['Leg'+k+j]
         leg.rotation.x=.29*stride
         if(crab)leg.rotation.z=s*.225*lift
         else{
           leg.rotation.x-=.14*lift
           bones['Knee'+k+j].rotation.x=.43*lift
         }
       }
       if(crab){
         bones['Arm'+k].rotation.z=s*(.084*wave-.31*charge+.13*recoil)
         bones['Claw'+k].rotation.x=.14*pulse+.61*recoil-.34*charge
         bones['Claw'+k].rotation.z=s*(.08*sin(t*3+s)-.18*charge)
         // Nix pumps alternating valves. Krag locks both pincers together.
         const pump=i===5?s*sin(t*5)*(.28*salute+.37*charge):.25*salute
         bones['Arm'+k].rotation.x=pump
         bones['Claw'+k].rotation.y=-s*(i===2?.33*charge:.14*pump)
       }
     }
     if(kind==='stag'){
       bones.Neck.rotation.set(.06*wave+.72*quiet-.22*charge+.51*recoil,.19*sin(.9*t),.078*pulse)
       if(i===3){
         crown.rotation.z=.27*t
         bones.Neck.rotation.x-=.26*salute
       }else{
         bones.Neck.rotation.y+=.55*salute*wave+.32*charge
         bones.Neck.rotation.x+=.22*charge
       }
     }else crown.rotation.y=.11*wave
   }
 }
 function dispose(){
   material.dispose();aura.material.dispose()
   near.skeleton.dispose()
   if(far.skeleton!==near.skeleton)far.skeleton.dispose()
 }
 return {watch,dispose}
}
