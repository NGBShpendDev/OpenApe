const {min,max,exp,sin,PI}=Math
const damp=(a,b,k,dt)=>a+(b-a)*(1-exp(-k*dt))
const smooth=u=>(u=min(1,max(0,u)),u*u*(3-2*u))

// Integral of the speed envelope across this tick. Keep the original
// 12 m/s mean and 460 ms duration even when a slow frame crosses the end.
export function rollRate(remaining,dt,duration=.46){
  if(!dt||remaining>=1||remaining<=-dt/duration)return 0
  const start=min(1,remaining+dt/duration),end=max(0,remaining)
  const path=u=>u-.43*sin(2*PI*u)/(2*PI)
  return 12*duration*(path(start)-path(end))/dt
}

export function steeringRate(vx,vz,x,z){
  if(!x&&!z)return 16
  if(vx*x+vz*z<0)return 20
  return 10+4*smooth(Math.hypot(vx,vz)/5)
}

export function chase(){
  const f={}
  function reset(){Object.assign(f,{aim:0,run:0,roll:0,x:0,z:0,y:0,lastY:null,land:0,air:false,fall:0,fov:54})}
  reset()
  function tick(dt,{dx,dz,y,vertical,air,active,aim,range,sprint,roll,reduced}){
    const speed=Math.hypot(dx,dz)/max(.001,dt)
    const dynamic=active&&!reduced
    // At claw range widen continuously so both combatants and ground
    // warnings stay in view. Avoid zooming in for a single tapped cast.
    const close=active&&aim&&!roll&&!sprint?smooth((range-3)/5):0
    f.aim=damp(f.aim,close,roll?22:close>f.aim?10:13,dt)
    f.run=damp(f.run,dynamic&&sprint?smooth((speed-4)/4):0,6,dt)
    f.roll=damp(f.roll,dynamic&&roll?sin(PI*roll):0,14,dt)
    const lag=dynamic?(1-f.aim)*min(.052,.47/max(.01,speed))/max(.001,dt):0
    f.x=damp(f.x,-dx*lag,9,dt)
    f.z=damp(f.z,-dz*lag,9,dt)
    if(dynamic&&f.air&&!air)f.land=min(.15,f.fall*.012)
    f.fall=air?max(f.fall,-vertical):0
    f.land=damp(f.land,0,11,dt)
    f.air=air
    f.y=dynamic?min(.33,max(-.44,damp(f.y+(f.lastY??y)-y,0,air?12:18,dt)))-f.land*dt*6:0
    f.lastY=y
    f.fov=54+5*f.run+4*f.roll-(reduced?0:8*f.aim)
    return f
  }
  return {tick,reset}
}

// Treat a giant's torso as a soft obstacle on the boom, even when the
// player has broken lock and the giant is no longer the selected target.
export function giantClearance(from,to,actor,height){
 const dx=to.x-from.x,dz=to.z-from.z,length=Math.hypot(dx,dz)
 if(length<.01)return 1
 const x=actor.x-from.x,z=actor.z-from.z
 const along=(x*dx+z*dz)/length
 const width=height*.34,side=Math.abs(x*dz-z*dx)/length
 if(along<=0||side>=width||along>length+width)return 1
 const y=from.y+(to.y-from.y)*min(1,along/length)-actor.y
 if(y>height+.4||y<-.2)return 1
 const weight=(1-smooth((side/width-.57)/.43))*smooth(along/.9)
 const stop=max(.9,along-Math.sqrt(width*width-side*side))
 return 1-weight*max(0,1-stop/length)
}
