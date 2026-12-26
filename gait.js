// Pace a walk clip by the ground it covers, so feet hold the floor.
// Values are metres per second for each metre of body height at normal clip
// speed, measured from the planted foot of each model.
const natural={colossus:.72,witch:.8,razz:.41,pyreking:.67,eclipse:.41,ashknight:.99,iceshard:1.1,frostclaw:1.01,thorncaller:.83,dreadling:.86,shadeguard:1.25}
const {abs,min,max,hypot,sin,cos,exp}=Math

// Signed clip rate for a body of kind `id` and height `h` at `speed` m/s.
export function walkRate(id,h,speed){
  const rate=speed/max(.6,(natural[id]??.8)*h)
  return (rate<0?-1:1)*min(1.9,max(.35,abs(rate)))
}

// Follow one body between steps. Returns the rate for the distance it moved,
// negative when it backs away from the direction it faces.
export function footfall(e,x,z,dt){
  if(!(dt>0))return e.gait??1
  const dx=e.pos.x-x,dz=e.pos.z-z,yaw=e.o.rotation.y
  const ahead=dx*sin(yaw)+dz*cos(yaw),moved=hypot(dx,dz)
  const speed=(ahead<-.35*moved?-1:1)*moved/dt
  // Ease over crowding nudges. Take the first step at its own pace.
  e.stepSpeed=e.stepSpeed==null?speed:e.stepSpeed+(speed-e.stepSpeed)*(1-exp(-9*dt))
  return e.gait=walkRate(e.id||e.kind,e.h,e.stepSpeed)
}
