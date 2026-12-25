import * as T from 'three'
import {flightState,steer,plunge} from './flight.js'
import {flightFx} from './flight-fx.js'
import {flightHud} from './flight-hud.js'
import {sound,flightSound} from './foley.js'
import {cameraBlocked} from './parkour.js'
const {clamp,damp,smoothstep}=T.MathUtils
const {min,max,abs,sin,cos,hypot,PI}=Math
const v=()=>new T.Vector3()

export function createFlight({scene,camera,dragon,aim,p,hero,velocity,fx,hud,enemies,blocked,damage,handle,solids,floor,reduced}){
 const f=flightState(),low=new URLSearchParams(location.search).get('low')==='1'
 const effects=flightFx(scene,dragon,low),instruments=flightHud(handle,dragon.element.attack)
 const center=v(),probe=v(),mouth=v(),at=v(),direction=v(),screen=v(),baseFov=camera.fov
 let shot,active=false,nextFire=0,nextDive=0,time=0,kick=0,mark=null
 const airFloor=(x,z)=>max(-.28,floor(x,z))
 function setMounted(on,t){
   if(on===active)return
   active=on;time=t
   Object.assign(f,flightState())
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
     if(e.dead||e.dungeon)continue
     const x=e.pos.x-p.x,z=e.pos.z-p.z,d=hypot(x,z)
     if(d>40||d<.2||abs(e.pos.y-p.y)>42)continue
     const dot=(x*aim.x+z*aim.z)/d
     if(dot<.76&&d>4)continue
     const weight=37*(1-dot)+d*.47
     if(weight<score){best=e;score=weight}
   }
   return best
 }
 function fire(manual=true){
   if(f.plunge)return
   if(time<nextFire){if(manual)hud.toast(dragon.element.attack+' ready in '+Math.ceil(nextFire-time)+'s');return}
   const e=target()
   if(e&&blocked(e))return hud.toast(blocked(e))
   const to=e?e.pos.clone():p.clone().addScaledVector(aim,35)
   to.y=e?e.pos.y+e.h*.46:airFloor(to.x,to.z)+.1
   shot={e,to,age:0,launched:false}
   nextFire=time+2.6;f.fireCd=2.6
   sound('breath')
 }
 function strike(){
   if(f.alt<4)return hud.toast('Climb to 4 m for a dive strike')
   if(nextDive>time)return hud.toast('Dive strike ready in '+Math.ceil(nextDive-time)+'s')
   const e=target()
   if(e&&blocked(e))return hud.toast(blocked(e))
   if(plunge(f,p,aim,e?.pos)){
     nextDive=time+7;sound('roll')
   }
 }
 function blast(point,radius,amount,label){
   sound('impact');fx.emit(point,dragon.element.tint,radius*.71,low?18:29)
   for(const e of enemies){
     if(e.dead||e.dungeon||blocked(e))continue
     const d=hypot(e.pos.x-point.x,e.pos.z-point.z)
     if(d>radius||abs(e.pos.y-point.y)>radius+e.h)continue
     damage(e,8,1,{amount:Math.round(amount*(1-.47*d/radius)),label,color:dragon.element.core})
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
   let remaining=dt*62,impact=false
   while(remaining>0&&!impact){
     const step=min(.42,remaining,at.distanceTo(to))
     at.addScaledVector(direction,step);remaining-=step
     impact=at.distanceToSquared(to)<.001||at.y<=airFloor(at.x,at.z)||
       shot.walls.some(a=>cameraBlocked(a,at,floor))
   }
   if(impact||shot.age>1.8){
     blast(at,4.3,37,dragon.element.attack)
     effects.projectile(null);shot=null
   }else effects.projectile(at,direction,time)
 }
 function move(dt,t,input){
   time=t
   const result=steer(f,dt,p,velocity,input)
   if(f.launch){sound('roll');fx.emit(p,0xb7e3e6,2.1,10)}
   f.fire=shot?smoothstep(shot.age,0,.12)*(1-smoothstep(shot.age,.25,.59)):0
   f.aimDown=f.fire*smoothstep(f.alt,0,18)
   return result
 }
 function update(dt,travel,turn){
   f.speed=travel/dt
   if(f.contact){
     if(f.impact){
       blast(p,7.5,76,'Dive strike');fx.seal(p,0xffcc72,13)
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
   f.bank=clamp(-turn/dt*.275,-.69,.69)*smoothstep(f.speed,1,12)*smoothstep(f.alt,0,3)
 }
 function follow(dt){
   projectile(dt)
   effects.tick(dt,time,f,p,velocity,reduced())
   flightSound(f.speed,f.air,f.thump)
   kick*=Math.exp(-dt*5.2)
   const motion=reduced()?0:1
   const speed=smoothstep(f.speed,5,42)*f.air
   f.lens=motion*(speed*10+f.boost*2.7+kick*3)
   f.distance=4.35+f.air*.76+motion*(.9*f.climb-.55*speed)
   f.incline=.16+f.air*.07+motion*(.34*f.dive-.115*f.climb+.09*kick)
   f.focus=2.49+f.air*.61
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
 return {state:f,setMounted,move,update,follow,stats,cameraFx,fire,strike}
}
