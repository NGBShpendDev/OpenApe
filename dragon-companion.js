// Companion motion is in world metres. Only the rig's gait needs scaled speed.
// The time derivative is carried through a turn, a dodge or a brief stop.
const {min,max,exp,sin,cos,hypot,atan2}=Math
const limit=(x,r=1)=>max(-r,min(x,r))
function ease(x,a,b){
 const u=max(0,min(1,(x-a)/(b-a)))
 return u*u*(3-2*u)
}
function blocked(x,z,r,solids){
 for(const o of solids)if((o.x-x)**2+(o.z-z)**2<(o.r+r)**2)return true
 return false
}

export function companionFlight(){
 let vx=0,vz=0,vy=0,px,pz,leadX=0,leadZ=0,side=1,hold=0
 let airborne=false,settle=0,air=0,cruise=0,theta=0,bank=0,lastSpeed=0,lane=1
 const state={companion:true}
 return function follow(dt,t,p,aim,position,size,floor,solids,reset,vault,home,nuzzle,resting,reduced){
   const blend=k=>1-exp(-dt*k)
   // Keep the hatchling at its shell on the first frame after hatching.
   if(px===undefined){px=p.x;pz=p.z}
   const start=reset||hypot(p.x-px,p.z-pz)>12
   const dx=start?0:(p.x-px)/max(.001,dt),dz=start?0:(p.z-pz)/max(.001,dt)
   px=p.x;pz=p.z
   if(start){
     vx=vz=vy=leadX=leadZ=air=hold=settle=cruise=bank=lastSpeed=0
     airborne=false;side=lane=1
   }
   const free=!vault&&!home&&!resting
   const activity=free&&!reduced?1:0
   const step=blend(10)
   leadX+=(dx-leadX)*step;leadZ+=(dz-leadZ)*step
   const pace=hypot(leadX,leadZ)
   const extra=max(0,size-.65)
   const width=1.31+1.29*size+extra*.9
   const sway=activity*air*(1-nuzzle)
   const offset=width+(.36+size*2.42-width)*nuzzle+sway*(.15+.21*sin(1.81*t)+.12*sin(.93*t))
   const ahead=.63+extra*3.45*(1-.65*nuzzle)+sway*(.39*sin(1.46*t+.7)+.21*cos(2.06*t))
   const x=p.x+aim.x*ahead,z=p.z+aim.z*ahead
   const sx=-aim.z*offset,sz=aim.x*offset
   // Keep the new side once the route clears. Switch along an arc in
   // front of the player, so a passing tree doesn't slice through the ape.
   hold=max(0,hold-dt)
   const r=size*.74
   const obstacle=blocked(x+sx*side,z+sz*side,r,solids)
   if(obstacle&&hold===0&&!blocked(x-sx*side,z-sz*side,r+.36,solids)){
     side=-side;hold=1.25
   }
   lane=start?side:lane+limit(side-lane,dt*3.6)
   const arc=(1-lane*lane)*offset*.87
   let gx=x+sx*lane+aim.x*arc,gz=z+sz*lane+aim.z*arc
   if(obstacle&&lane===side){
     gx+=aim.x*size*1.65;gz+=aim.z*size*1.65
     if(vault&&blocked(gx,gz,r,solids)){gx=p.x-aim.x*1.25;gz=p.z-aim.z*1.25}
   }
   // Leave the space between a guild resident and the player open when
   // they stop to talk. The companion waits just behind the free shoulder.
   if(free&&nuzzle<.08&&pace<1.6&&solids.some(a=>a.islander&&hypot(a.x-p.x,a.z-p.z)<4.25)){
     gx=p.x-sx*.83-aim.x*.52;gz=p.z-sz*.83-aim.z*.52
     if(blocked(gx,gz,r,solids)){gx=p.x-aim.x*(1.12+size);gz=p.z-aim.z*(1.12+size)}
   }
   if(home){gx=home.x;gz=home.z}
   if(start){position.x=gx;position.z=gz;position.y=floor(gx,gz)}
   const gap=hypot(gx-position.x,gz-position.z)
   const raised=p.y-floor(p.x,p.z)>.48
   if(free&&nuzzle<.08&&(pace>1.4||gap>1.85&&hold===0||raised)){
     airborne=true;settle=.72
   }else{
     settle=max(0,settle-dt)
     if(!free||nuzzle>.08||!settle&&pace<.82&&gap<.68)airborne=false
   }
   // Critically damped pursuit with a short velocity lead. At a steady
   // pace the lead exactly cancels spring lag without snapping to the slot.
   const w=home||nuzzle>.05?12:airborne?8:7
   const lead=home?0:2/w-dt*.5
   const ex=position.x-gx-lead*leadX,ez=position.z-gz-lead*leadZ
   const decay=exp(-w*dt),ax=vx+w*ex,az=vz+w*ez
   position.x+=(ex+ax*dt)*decay-ex
   position.z+=(ez+az*dt)*decay-ez
   vx=(vx-w*dt*ax)*decay;vz=(vz-w*dt*az)*decay
   const speed=hypot(vx,vz)
   const heading=atan2(vx,vz)
   const turn=limit(atan2(sin(heading-theta),cos(heading-theta))/max(dt,.001),3)
   theta=heading
   const before=air
   air+=((airborne?1:0)-air)*blend(airborne?6:4.3)
   cruise+=dt*(1.92+.29*sin(t*.81)+.33*ease(pace,5,10))
   const rush=ease(speed-pace,.5,4)
   const brake=limit(max(0,lastSpeed-speed)/max(.001,dt)/24)
   lastSpeed=speed
   bank+=(-.155*turn*ease(speed,1,4)-bank)*blend(6)
   const ground=floor(position.x,position.z)
   const wave=activity*(.13*sin(cruise-.8)+.066*sin(3.04*t))
   const target=home?ground+.18:max(ground,p.y-.15)+nuzzle*max(0,1.05-2.09*size)+air*(.91+wave+.15*brake)
   const rate=airborne?9:11,y=position.y-target,q=vy+rate*y
   position.y=max(ground,target+(y+q*dt)*exp(-rate*dt))
   vy=(vy-q*rate*dt)*exp(-rate*dt)
   if(position.y<=ground)vy=max(0,vy)
   state.speed=speed;state.air=air;state.heading=heading;state.side=side
   state.steering=speed>1.1&&(pace>.84||gap>1.1||!airborne)
   state.bank=bank*(reduced?.45:1)
   state.climb=limit(max(0,vy)*.46)
   state.sink=limit(max(0,-vy)*.64)
   state.brake=brake
   state.glide=ease(speed,1.5,4)*(1-rush)*(1-brake)*ease(air,.58,.97)*ease(sin(cruise),-.65,.18)
   state.glance=activity*side*ease(cos(.98*t+.45*sin(t*.41)),.68,.97)
   state.touch=before>.13&&air<=.13?1:0
   state.launch=before<.27&&air>=.27
   state.reset=start
   return state
 }
}
