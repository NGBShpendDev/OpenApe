// Speeds are in metres per second. Altitude is measured above local terrain.
// Glide carries momentum after release, S brakes to hover, diving stores speed.
const {max,min,abs,exp,sin,cos,hypot,atan2}=Math
const clamp=(x,a,b)=>min(b,max(a,x))
const damp=(a,b,k,dt)=>k===Infinity?b:b+(a-b)*exp(-k*dt)
export const ceiling=64
export function flightState(){
 return {alt:0,vertical:0,speed:0,bank:0,climb:0,dive:0,boost:0,touch:0,air:0,
   overhead:0,attackView:0,volley:0,volleyCd:0,channeling:false,shooting:false,turnRate:0,roll:0,spray:0,exhausted:false,plunge:null,strikeCd:0,fireCd:0,contact:false,launch:false,impact:false,aimDown:0,
   wingBrake:0,evasion:0,barrel:0,dodge:null,thermal:0,chain:0,grip:0,strafing:false,launchAge:1,landAge:1,flare:0,landingForce:0}
}

export function plunge(f,p,aim,target){
 if(f.strikeCd>0||f.alt<4)return false
 const d=clamp(f.alt*.75+f.speed*.26,7,28)
 const x=target?.x??p.x+aim.x*d,z=target?.z??p.z+aim.z*d
 f.plunge={x,z,duration:clamp(hypot(f.alt,hypot(x-p.x,z-p.z))/43,.52,1.65),age:0,height:f.alt}
 f.strikeCd=7
 return true
}

// Thermals form a staggered lattice of rising columns. Their fixed
// centres let riders learn a route and circle back for another pass.
export function thermalAt(x,z){
 const row=Math.round((z-19)/68)
 const cz=row*68+19,offset=23+34*(row&1),cx=Math.round((x-offset)/68)*68+offset
 const r=hypot(cx-x,cz-z)
 return {x:cx,z:cz,r,strength:max(0,1-(r/15)**2)**2}
}
export function evade(f,side,reduced){
 if(f.alt<2||f.plunge||f.dodge)return false
 f.dodge={side:side||1,roll:f.alt>=6&&!reduced,age:0}
 return true
}
export function steer(f,dt,p,velocity,input){
 const {forward,rise,sprint,stamina,rate}=input
 const strafe=input.strafe&&f.alt>=2&&!f.plunge
 const turn=strafe?0:input.turn
 const weather=input.weather
 const wind=weather?.wind||0,t=input.time||0
 const soar=weather&&f.alt>3&&!rise&&forward>=0&&!sprint&&!f.plunge&&f.speed>4
 f.thermal=soar?thermalAt(p.x,p.z).strength*(1-.65*(weather.rain||0)):0
 const gust=wind&&wind*sin(t*2.3+p.x*.07)*cos(t*.83+p.z*.17)*min(1,f.alt/12,f.speed/10)
 f.wingBrake=damp(f.wingBrake,forward<0&&f.alt>0?min(1,.26+f.speed/12):0,6,dt)
 f.evasion=f.barrel=0
 if(f.dodge){
   const d=f.dodge,u=min(1,(d.age+=dt)/.68)
   f.evasion=sin(Math.PI*u)
   f.barrel=d.side*(d.roll?2*Math.PI*u*u*(3-2*u):.29*f.evasion)
   if(u>=1)f.dodge=null
 }
 const air=f.alt>0||rise>0
 const brake=forward<0&&air
 const previous=f.alt
 f.fireCd=max(0,f.fireCd-dt)
 f.strikeCd=max(0,f.strikeCd-dt)
 f.exhausted=stamina<1||f.exhausted&&stamina<26
 const driving=forward>0||abs(turn)>0||sprint
 const boost=sprint&&air&&!brake&&!f.exhausted&&!f.plunge
 f.boost=damp(f.boost,boost?1:0,boost?5:3.7,dt)
 let yaw=input.yaw
 if(air&&!f.plunge)yaw+=turn*dt*(1.95-.69*min(f.speed/34,1))
 let vx,vz,drag
 if(f.plunge){
   const a=f.plunge
   // A blocked approach must never turn into a teleport in the final frames.
   const remain=max(.0001,dt,a.duration-a.age,hypot(a.x-p.x,a.z-p.z)/52)
   vx=(a.x-p.x)/remain;vz=(a.z-p.z)/remain
   a.age+=dt
   f.alt=a.height*(1-Math.pow(min(1,a.age/a.duration),1.24))
   f.vertical=dt>0?(f.alt-previous)/dt:0
   drag=Infinity
 }else if(air){
   const down=rise<0
   // Begin the push with bent legs, then accelerate on the downstroke.
   const thrustAge=previous===0?0:f.launchAge+dt
   const push=.08+.92*Math.sin(Math.PI*.5*min(1,thrustAge/.19))**2
   const goal=down?-(brake?8:12+min(11,f.speed*.46)):rise?rise*12.6*push:f.thermal*6.3+gust*.72
   f.vertical=damp(f.vertical,goal,rise?6:8.2,dt)
   // A deliberate strike bypasses the landing flare. In normal flight
   // reserve enough altitude for the wings to brake before foot contact.
   if(f.vertical<0)f.vertical=max(f.vertical,-Math.sqrt(2.25+48*max(0,f.alt-.12)))
   f.alt=clamp(f.alt+f.vertical*dt,0,ceiling)
   if(f.alt===ceiling)f.vertical=min(0,f.vertical)
   const speed=hypot(velocity.x,velocity.z)
   const cruise=rate*1.35
   const throttle=sprint?1:min(1,hypot(turn,forward))
   let target=brake?0:driving?cruise*throttle*(1+.87*f.boost):0
   // Convert height to forward motion, then bleed it off gently on pull-up.
   if(!brake&&down&&(speed>4||driving))target=max(target,min(48,cruise+abs(f.vertical)*1.21))
   const headwind=wind*(.5+.5*cos(yaw-t*.07))
   target*=1-.12*headwind*min(1,speed/26)
   const thrust=brake?5.2:!driving&&!down?.66:speed>target?.97:boost?3.2:2.45
   const magnitude=damp(speed,target,thrust,dt)
   const heading=speed<.5?yaw:atan2(velocity.x,-velocity.z)
   const diff=atan2(sin(yaw-heading),cos(yaw-heading))
   const direction=heading+gust*.18*dt+clamp(diff*(1-exp(-dt*6.7)),-dt*3.4,dt*3.4)
   vx=sin(direction)*magnitude;vz=-cos(direction)*magnitude
   // Lateral thrust uses its own velocity target so it cannot compound
   // with forward speed. A short dodge also preserves the entry heading.
   if(strafe||f.dodge){
     const lateral=(strafe?input.turn*11:0)+(f.dodge?f.dodge.side*17*f.evasion:0)
     const along=strafe?(forward>0?cruise*.72*forward:0):velocity.x*sin(yaw)-velocity.z*cos(yaw)
     const across=damp(velocity.x*cos(yaw)+velocity.z*sin(yaw),lateral,14,dt)
     vx=sin(yaw)*along+cos(yaw)*across
     vz=-cos(yaw)*along+sin(yaw)*across
   }
   drag=Infinity
 }else{
   const pace=rate*(sprint&&!f.exhausted?1.12:.68)/max(1,hypot(turn,forward))
   vx=(sin(yaw)*forward+cos(yaw)*turn)*pace
   vz=(-cos(yaw)*forward+sin(yaw)*turn)*pace
   drag=9
 }
 velocity.x=damp(velocity.x,vx,drag,dt);velocity.z=damp(velocity.z,vz,drag,dt)
 f.speed=hypot(velocity.x,velocity.z)
 f.contact=previous>0&&f.alt===0
 f.impact=f.contact&&!!f.plunge
 f.launch=previous===0&&f.alt>0
 f.touch=f.contact?min(1,abs(f.vertical)*.09):f.touch*exp(-dt*7)
 f.launchAge=f.launch?0:min(1,f.launchAge+dt)
 f.landAge=f.contact?0:min(1,f.landAge+dt)
 const approach=clamp((8-f.alt)/6,0,1)*clamp(-f.vertical/4,0,1)
 f.flare=damp(f.flare,f.plunge?approach*.29:approach,approach>f.flare?13:6,dt)
 if(f.contact){
   f.dodge=null;f.evasion=f.barrel=0
   f.landingForce=f.impact?1:min(1,.19+f.touch*.7+.24*f.flare)
   f.vertical=0;f.plunge=null
   if(f.impact){velocity.x*=.17;velocity.z*=.17}
 }
 f.air=damp(f.air,f.alt>0?1:0,5,dt)
 f.dive=damp(f.dive,clamp(-f.vertical/20,0,1),6.8,dt)
 f.climb=damp(f.climb,clamp(f.vertical/11,0,1),6.4,dt)
 f.mode=f.impact?'Impact':f.plunge?'Plunge':!f.alt?'Grounded':f.launchAge<.36?'Takeoff':f.flare>.42&&f.vertical<0?'Landing':f.dive>.36?'Diving':f.boost>.45?'Surging':f.climb>.35?'Climbing':f.speed<3?'Hovering':f.speed<10?'Cruising':'Gliding'
 if(f.dodge)f.mode=f.dodge.roll?'Rolling':'Evading'
 else if(strafe&&input.turn)f.mode='Strafing'
 else if(f.thermal>.18)f.mode='Soaring'
 else if(f.wingBrake>.45&&f.alt>0&&!rise)f.mode='Braking'
 return {yaw,stamina:clamp(stamina+dt*(boost?-22:!air&&sprint&&driving&&!f.exhausted?-13:air?12:18),0,100)}
}
