import * as T from 'three'
import {flightState,steer,plunge,evade,thermalAt} from './flight.js'
import {aerialCombat} from './aerial-combat.js'
import {flightFx} from './flight-fx.js'
import {flightHud} from './flight-hud.js'
import {sound,flightSound} from './foley.js'
import {cameraBlocked} from './parkour.js'
const {clamp,damp,smoothstep}=T.MathUtils
const {min,max,abs,hypot}=Math
const v=()=>new T.Vector3()

export function createFlight({scene,camera,dragon,aim,p,hero,velocity,fx,hud,enemies,blocked,damage,handle,solids,floor,reduced}){
 const f=flightState(),low=new URLSearchParams(location.search).get('low')==='1'
 const effects=flightFx(scene,dragon,low),instruments=flightHud(handle,dragon.element)
 const airAttack=aerialCombat({chain,scene,camera,dragon,aim,p,fx,hud,enemies,blocked,damage,solids,floor,reduced,low})
 const center=v(),mouth=v(),at=v(),direction=v(),screen=v(),baseFov=camera.fov
 let shot,active=false,nextFire=0,nextDive=0,time=0,kick=0,mark=null
 let nextDodge=0,nextGrab=0,carry=null,lastMove='',expiry=0,nextMote=0
 function chain(move){
   if(time>expiry)f.chain=0
   if(move!==lastMove||!f.chain)f.chain=min(2,f.chain+1)
   lastMove=move;expiry=time+6
 }
 function dodge(side,stamina){
   if(!active||carry||dragon.life.resting||dragon.casting||time<nextDodge||stamina<22||!evade(f,side,reduced()))return false
   nextDodge=time+1.65;sound('roll')
   return true
 }
 function drop(hit=false){
   if(!carry)return
   const {e,base}=carry
   carry=null;f.grip=0
   e.pos.copy(base)
   if(e.dead)return
   if(hit&&!blocked(e)){
     e.stunned=time+1.1
     dragon.impact(base,2.2);sound('impact')
     if(damage(e,8,1,{amount:46,label:'Talon drop',color:dragon.element.core})){
       dragon.train(12);chain('talons')
     }
   }
 }
 function grab(){
   if(time<nextGrab)return hud.toast("Talon grab ready in "+Math.ceil(nextGrab-time)+"s")
   if(carry||dragon.casting||dragon.life.resting||f.plunge||f.dodge||airAttack.active)return
   if(dragon.sanctuary.d.trust<20)return hud.toast('Talon grab · Reach 20 trust in the dragon den')
   if(f.alt<2||f.alt>7)return hud.toast('Fly at 2–7 m to grab')
   const e=target()
   if(!e||e.shared||e.boss||e.seal||e.guard||e.ferry||e.trial||e.h>3.1||e.rush||e.attack||blocked(e)||hypot(e.pos.x-p.x,e.pos.z-p.z)>5)
     return hud.toast('Approach a small, unguarded enemy within 5 m')
   const top=p.clone().addScaledVector(aim,1.2)
   top.y-=.55
   const base=e.pos.clone()
   const walls=solids.filter(o=>!o.person&&hypot(o.x-p.x,o.z-p.z)<o.r+9)
   for(let i=0;i<=20;i++){
     center.lerpVectors(base,top,i/20);center.y+=e.h*.5
     if(center.y<floor(center.x,center.z)||walls.some(a=>cameraBlocked(a,center,floor)))return hud.toast('Clear a path for the grab')
   }
   carry={e,base,top,start:time}
   e.stunned=time+1.2;nextGrab=time+7
   velocity.x=velocity.z=f.vertical=0
   sound('roll')
 }
 function lift(){
   if(!carry)return
   const {e,base,top,start}=carry,u=(time-start)/.94
   if(e.dead||blocked(e)||dragon.life.resting||f.alt<1.5)return drop()
   if(u>=1)return drop(true)
   f.grip=smoothstep(u,0,.31)*(1-smoothstep(u,.64,1))
   e.pos.lerpVectors(base,top,f.grip)
 }
 const airFloor=(x,z)=>max(-.28,floor(x,z))
 function setMounted(on,t){
   if(on===active)return
   drop();lastMove="";expiry=0;active=on;time=t
   Object.assign(f,flightState())
   airAttack.reset();f.volleyCd=airAttack.cooldown(t)
   f.fireCd=max(0,nextFire-t);f.strikeCd=max(0,nextDive-t)
   instruments.visible(on)
   kick=0;shot=null;mark=null
   hero.rotation.set(0,hero.rotation.y,0,on?'YXZ':'XYZ')
   if(!on){
     effects.hide();flightSound(0,0,false)
     camera.fov=baseFov;camera.updateProjectionMatrix()
   }
 }
 function target(){
   let best=null,score=Infinity
   for(const e of enemies){
     if(e.dead||e.dungeon||f.alt>44||blocked(e))continue
     const x=e.pos.x-p.x,z=e.pos.z-p.z,d=hypot(x,z)
     if(d>39||d<.2||abs(e.pos.y-p.y)>42)continue
     const dot=(x*aim.x+z*aim.z)/d
     if(dot<(e===mark?.73:.82)&&d>4)continue
     const weight=37*(1-dot)+d*.47-(e===mark?3:0)
     if(weight<score){best=e;score=weight}
   }
   return best
 }
 function fire(manual=true){
   if(dragon.life.resting){if(manual)hud.toast(dragon.element.name+' is resting · '+dragon.life.wait+'s');return}
   if(carry||f.plunge||dragon.casting||airAttack.active)return
   if(f.alt>44){if(manual)hud.toast('Descend below 44 m to attack');return}
   if(time<nextFire){if(manual)hud.toast(dragon.element.attack+' ready in '+Math.ceil(nextFire-time)+'s');return}
   const e=target()
   if(e&&blocked(e))return hud.toast(blocked(e))
   const to=e?e.pos.clone():p.clone().addScaledVector(aim,35)
   to.y=e?e.pos.y+e.h*.46:airFloor(to.x,to.z)+.1
   shot={e,to,age:0,launched:false,air:f.alt>=2}
   nextFire=time+2.6;f.fireCd=2.6
   sound('breath')
 }
 function volley(){
   if(!active||carry||f.plunge||shot||dragon.casting||airAttack.active)return
   if(dragon.life.resting)return hud.toast(dragon.element.name+' is resting · '+dragon.life.wait+'s')
   if(f.alt<2||f.alt>44)return hud.toast('Fly between 2 and 44 m to use your aerial attack')
   if(airAttack.start(time,target()))f.volleyCd=airAttack.cooldown(time)
 }
 function strike(){
   if(carry||f.dodge||dragon.casting||airAttack.active)return
   if(dragon.life.resting)return hud.toast(dragon.element.name+' is resting · '+dragon.life.wait+'s')
   if(f.alt<4)return hud.toast('Climb to 4 m for a dive strike')
   if(nextDive>time)return hud.toast('Dive strike ready in '+Math.ceil(nextDive-time)+'s')
   const e=target()
   if(e&&blocked(e))return hud.toast(blocked(e))
   if(plunge(f,p,aim,e?.pos)){
     nextDive=time+7;sound('roll')
   }
 }
 function blast(point,radius,amount,label){
   sound('impact');dragon.impact(point,radius);fx.flash(point,dragon.element.tint,radius*.55)
   let landed=false
   for(const e of enemies){
     if(e.dead||e.dungeon||blocked(e))continue
     const d=hypot(e.pos.x-point.x,e.pos.z-point.z)
     if(d>radius||abs(e.pos.y-point.y)>radius+e.h)continue
     if(damage(e,8,1,{amount:Math.round(amount*(1-.47*d/radius)),label,color:dragon.element.core}))landed=true
   }
   if(landed){
     dragon.train(12)
     if(f.impact){f.chain=0;expiry=0;lastMove=''}
     else if(shot?.air)chain('breath')
   }
 }
 function projectile(dt){
   if(!shot)return
   const {to,e}=shot
   shot.age+=dt
   if(shot.age<.15)return
   if(!shot.launched){
     dragon.mouth(mouth)
     if(e&&!e.dead){to.copy(e.pos);to.y+=e.h*.46}
     at.copy(mouth);direction.subVectors(to,at).normalize()
     // Only test nearby structures on the projectile's path.
     shot.walls=solids.filter(a=>!a.person&&hypot(a.x-at.x,a.z-at.z)<a.r+80)
     shot.launched=true;fx.flash(mouth,dragon.element.core,2)
   }
   // Airborne frost lances fly fast, while a night spiral tracks a
   // moving victim. Emberstorm trades projectile speed for a wider blast.
   const id=dragon.element.id
   if(shot.air&&id==='dark'&&e&&!e.dead&&!blocked(e)){
     to.copy(e.pos);to.y+=e.h*.46;direction.subVectors(to,at).normalize()
   }
   let remaining=dt*(shot.air&&id==='ice'?98:62),impact=false,wall=false
   while(remaining>0&&!impact){
     const step=min(.42,remaining,at.distanceTo(to))
     at.addScaledVector(direction,step);remaining-=step
     wall=shot.walls.some(a=>cameraBlocked(a,at,floor))
     impact=wall||at.distanceToSquared(to)<.001||at.y<=airFloor(at.x,at.z)
   }
   if(impact||shot.age>1.8){
     const wide=shot.air&&(id==='fire'||id==='cinder')
     if(wall)fx.flash(at,dragon.element.tint,2)
     else blast(at,wide?5.8:4.3,shot.air&&id==='ice'?42:37,dragon.element.attack)
     effects.projectile(null);shot=null
   }else effects.projectile(at,direction,time)
 }
 function move(dt,t,input){
   time=t
   if(time>expiry)f.chain=0
   if(carry)input={...input,turn:0,rise:0,forward:-1,sprint:false,strafe:false}
   const result=steer(f,dt,p,velocity,{...input,weather:scene.userData,time})
   f.strafing=!!input.strafe&&f.alt>=2
   if(f.alt>3&&time>=nextMote&&!reduced()){
     nextMote=time+.24
     const up=thermalAt(p.x,p.z)
     if(up.r<32){
       center.set(up.x+4*Math.sin(time),p.y-2,up.z+4*Math.cos(time))
       fx.emit(center,0xffdf96,3,low?2:5)
     }
   }
   if(f.launch){sound('roll');fx.emit(p,0xb7e3e6,2.1,10)}
   f.volleyCd=airAttack.cooldown(t)
   f.channeling=airAttack.active;f.shooting=!!shot
   f.volley=damp(f.volley,airAttack.windup,airAttack.active?22:13,dt)
   f.fire=shot?smoothstep(shot.age,0,.12)*(1-smoothstep(shot.age,.25,.59)):f.volley
   f.aimDown=f.fire*smoothstep(f.alt,0,18)
   return result
 }
 // Ease over a parapet if we're already within a wingspan of clearing it.
 // The normal collision path still handles walls, dives and low passes.
 function skim(dt,near,descending){
   if(descending||f.plunge||f.alt<4||f.speed<6)return f.alt
   let top=f.alt
   for(const a of near){
     if(a.person)continue
     const edge=(a.top??(floor(a.x,a.z)+(a.h??2)))-airFloor(p.x,p.z)
     if(edge+2<f.alt||edge>f.alt+7)continue
     const x=a.x-p.x,z=a.z-p.z
     const along=(x*velocity.x+z*velocity.z)/f.speed
     if(along<0||along>a.r+min(16,3+f.speed*.65))continue
     if(abs(x*velocity.z-z*velocity.x)/f.speed<a.r+1.3)top=max(top,edge+2)
   }
   f.alt=min(64,damp(f.alt,top,6,dt))
   return f.alt
 }
 function update(dt,travel,turn){
   f.speed=travel/max(.001,dt)
   if(f.contact){
     if(f.impact){
       const finisher=f.chain===2
       blast(p,7.5,finisher?108:76,finisher?'Skyfall finisher':'Dive strike');fx.seal(p,dragon.element.core,13)
       if(finisher){
         hud.toast(dragon.element.name+' · Skyfall finisher')
         fx.seal(p,dragon.element.tint,18)
         if(!reduced())fx.emit(p,dragon.element.core,5,22)
         f.chain=0;expiry=0
       }
       kick=1
     }else{
       fx.emit(p,p.y<0?0xa2e3ff:0xffcf95,2.5,13);sound(p.y<0?'splash':'step')
       kick=.32
     }
   }
   if(p.y<.86&&f.speed>12&&time>(f.spray||0)){
     f.spray=time+.11;center.copy(p);center.y=.06
     fx.emit(center,0xb6efff,1.32,4)
   }
   f.turnRate=clamp(turn/max(dt,.001),-3,3)
   const slip=f.strafing?(velocity.x*aim.z-velocity.z*aim.x)*.035:0
   const lean=clamp(slip-f.turnRate*.31,-.69,.69)*smoothstep(f.speed,1,12)*smoothstep(f.alt,0,3)
   f.bank=damp(f.bank,lean,10-4*smoothstep(f.speed,5,35),dt)
 }
 function follow(dt){
   lift();projectile(dt)
   dragon.root.updateMatrixWorld(true)
   airAttack.tick(dt,time)
   effects.tick(dt,time,f,p,velocity,reduced())
   flightSound(f.speed,f.air,f.thump)
   kick*=Math.exp(-dt*5.2)
   const motion=reduced()?0:1
   const speed=smoothstep(f.speed,5,42)*f.air
   f.lens=motion*(speed*10+f.boost*2.7+kick*3)
   const extra=max(0,dragon.root.scale.x-1)
   f.distance=(dragon.element.id==='cinder'?4.35:3.47)+f.air*.76+motion*(.9*f.climb-.55*speed)+extra*6.6
   const engaging=mark&&f.alt<=44&&f.speed<22||airAttack.active
   f.attackView=damp(f.attackView||0,engaging?1:0,4,dt)
   f.incline=.14-f.air*.074+motion*(.34*f.dive-.094*f.climb+.09*kick)+f.attackView*.185
   f.focus=2.36+f.air*.46-f.attackView*.3+extra*2.16
   // A wide wing used to sit on the reticle even at a hover. Open the
   // camera arm and look past the shoulder while the attack is active.
   f.distance+=1.95*f.attackView*f.air
   f.offset=(1.13*f.air+(1.85+2.28*f.air)*f.attackView)*(1+extra*.65)
   f.turnLead=motion*f.roll*1.65
 }
 function cameraFx(dt){
   camera.fov=damp(camera.fov,baseFov+f.lens,4.6,dt)
   camera.updateProjectionMatrix()
   if(!reduced())camera.rotateZ(-f.roll*.122)
   camera.updateMatrixWorld()
   if(mark&&!mark.dead){
     screen.copy(mark.pos);screen.y+=mark.h*.46
     instruments.aim(screen.project(camera))
   }else instruments.aim(null)
 }
 function stats(health,stamina){
   instruments.update(f,health,stamina);mark=target()
   return mark
 }
 return {dodge,grab,target,state:f,setMounted,move,skim,update,follow,stats,cameraFx,fire,strike,volley,get channeling(){return !!carry||airAttack.active}}
}
