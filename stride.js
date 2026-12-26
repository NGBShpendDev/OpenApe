import {steeringRate} from './follow.js'
const {hypot,exp,min,max,cos,sin,atan2}=Math
// Keep cornering speed by turning the velocity vector. A true reversal
// still plants and brakes. Releasing the controls in air preserves a jump.
export function steer(v,x,z,target,air,dt){
  const speed=hypot(v.x,v.z)
  if(!x&&!z){
    const friction=exp(-dt*(air?1.65:19))
    v.x*=friction;v.z*=friction
    return
  }
  const dot=x*v.x+z*v.z
  if(speed>.6&&dot>-.45*speed){
    const turn=atan2(v.z*x-v.x*z,dot)*(1-exp(-dt*(air?6.8:16)))
    const pace=speed+(target-speed)*(1-exp(-dt*(air?3.4:12)))
    const vx=v.x
    v.x=(vx*cos(turn)+v.z*sin(turn))*pace/speed
    v.z=(v.z*cos(turn)-vx*sin(turn))*pace/speed
  }else{
    const response=air?5.2:steeringRate(v.x,v.z,x,z)
    const gain=1-exp(-dt*response)
    v.x+=(target*x-v.x)*gain;v.z+=(target*z-v.z)*gain
  }
}

export function stride(){
 let tired=false,slide=0,start=0,braking=false,pace=1
 const neutral={grade:0,wade:0,care:0,edge:0,brake:0,dive:0,bound:0,spring:0,quick:false}
 const state={...neutral,cut:false,chain:0,weight:0,
   // Sample grade in the actual travel direction, ignoring cliffs. Ramps
   // change the target speed smoothly, never the fixed vault trajectory.
   approach(dt,p,v,dir,floor,{active,wet,care,air,plunge}){
     const move=dir.x||dir.z
     let rise=0
     if(move&&active&&!air){
       const d=floor(p.x+.5*dir.x,p.z+.5*dir.z)-floor(p.x-.5*dir.x,p.z-.5*dir.z)
       if(Math.abs(d)<.65)rise=max(-.4,min(.4,d))
     }
     const follow=1-exp(-dt*12)
     state.grade+=(rise-state.grade)*follow
     state.wade+=((active&&wet&&!air?1:0)-state.wade)*follow
     state.care+=((active&&care&&!air?1:0)-state.care)*follow
     state.dive+=((plunge?1:0)-state.dive)*follow
     const stop=active&&!air&&!slide&&!move&&hypot(v.x,v.z)>4.2
     if(stop&&!braking)state.brake=1
     braking=stop
     state.brake=move||air||!active?0:max(0,state.brake-dt/.32)
     state.spring=air?max(0,state.spring-dt/.52):0
     state.bound=air?max(0,state.bound-dt/.44):0
     // Wind into the low gait over one plant. Take shorter, quicker steps
     // across a reversal and push off in the new direction immediately.
     const speed=hypot(v.x,v.z)
     const facing=speed>.5?(dir.x*v.x+dir.z*v.z)/speed:1
     const brakingTurn=max(0,-facing)*min(1,speed/6)
     const target=care?.39:1-.27*brakingTurn
     pace=active&&!air?pace+(target-pace)*(1-exp(-dt*(care?19:14))):1
     return active&&!air?pace*(1-state.grade*.42):1
   },
   carve(v,dir,dt,jump){
     if(!slide)return
     const dot=v.x*dir.x+v.z*dir.z,cross=v.z*dir.x-v.x*dir.z
     const angle=max(-2.8,min(2.8,atan2(cross,dot)*4))
     state.edge+=(angle/2.8-state.edge)*(1-exp(-dt*16))
     const yaw=angle*dt,x=v.x
     v.x=x*cos(yaw)+v.z*sin(yaw);v.z=v.z*cos(yaw)-x*sin(yaw)
     if(jump&&slide>.14){
       const gain=10.25/max(.01,hypot(v.x,v.z))
       v.x*=gain;v.z*=gain;state.spring=1
     }
   },
   reset(){
     Object.assign(state,neutral);pace=1;braking=tired=false;slide=state.chain=state.weight=0;state.cut=false
   },
   sprint(held,energy){
     if(!held||energy>=19)tired=false
     else if(energy<=1)tired=true
     return held&&!tired&&energy>1&&!slide
   },
   glide(speed){
     if(speed<6.25||slide)return false
     start=min(11,speed+2.2);slide=.59
     return true
   },
   update(v,dt,cancel){
     if(cancel)slide=0
     if(!slide)state.edge*=exp(-dt*16)
     const speed=hypot(v.x,v.z)
     if(!speed)slide=0
     if(slide){
       const pace=3+(start-3)*((slide-dt*.5)/.59)**2
       v.x*=pace/speed;v.z*=pace/speed
       slide=max(0,slide-dt)
     }
     state.weight+=((slide>.095?1:0)-state.weight)*(1-exp(-dt*20))
     return !!slide
   },
   get sliding(){return slide>0}
 }
 return state
}
