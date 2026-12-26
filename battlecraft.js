// Shared by the combat resolver and the target display. All clocks use simulation time.
export const major=e=>!!(e.boss||e.seal||e.sovereign)
export function forgetBattle(e){
 e.fracture=e.brokenUntil=e.braceUntil=e.linkUntil=e.linkRest=e.bondStep=e.lastWeight=0
 e.lastMove=null;e.rally=null;e.rallyUsed=false;e.intro=false
}
export function pressure(e,t,profile,counter=false){
 if(!major(e)||e.hp<=0||t<e.braceUntil||e.fracture>=100)return
 if(!counter&&e.lastWeight>t)return
 const varied=e.lastMove&&profile.form!==e.lastMove
 const points=counter?34:Math.round(5+14*profile.weight+(varied?8:0))
 e.fracture=Math.min(100,(e.fracture||0)+points)
 e.lastMove=profile.form;e.lastWeight=t+.22;e.lastCrack=t
}
export function breakGuard(e,t,dt){
 if(!e.fracture)return false
 if(e.fracture<100){
   if(t-e.lastCrack>4)e.fracture=Math.max(0,e.fracture-dt*8)
   return false
 }
 // Never erase an attack already painted on the ground or truncate a signature.
 if(e.attack||e.beat||e.rush||e.risingUntil>t)return false
 e.fracture=0;e.openUntil=e.brokenUntil=t+2.35;e.braceUntil=t+6.35
 e.cd=2.65
 return true
}
export function dragonLink(e,t,dragon,burn){
 if(burn||e.linkRest>t)return false
 if(!(e.linkUntil>t))e.bondStep=0
 if(!dragon&&e.bondStep===2){
   e.bondStep=0;e.linkUntil=0;e.linkRest=t+7
   return true
 }
 if(dragon&&e.bondStep===1){e.bondStep=2;e.linkUntil=t+2.6}
 else if(!dragon){e.bondStep=1;e.linkUntil=t+3.5}
 return false
}
export function canAmbush(e,p){
 if(!e.roam||e.chasing||e.angry>0||e.roam.chase||e.roam.safe)return false
 const dx=p.x-e.pos.x,dz=p.z-e.pos.z,d=Math.hypot(dx,dz)
 return d<14&&dx*Math.sin(e.o.rotation.y)+dz*Math.cos(e.o.rotation.y)<-d*.46
}
export function response(a){
 if(a.hint)return a.hint
 if(a.low)return 'Jump · Space'
 if(a.rush)return 'Roll sideways · F'
 const z=a.zones[0]
 if(z?.hole)return a.zones.length>1?'Find the inner gap':'Cross the inner rim'
 if(z?.box)return a.zones.length>1?'Slip between lanes':'Step out of line'
 return a.zones.length>1?'Find a clear gap':'Leave the circle'
}
// Each formation is a single union of immutable shapes. The same zones are
// used for painting, dodges, parries, collision and companion damage.
export function formation(e,p,{disc,lane,petals,yaw,d}){
 const type=e.boss||4+({1:1,2:2,4:3}[e.seal])
 const cross=(a,s,width)=>lane(a,width,26,{x:p.x-13*Math.sin(a)+s*Math.cos(a),z:p.z-13*Math.cos(a)-s*Math.sin(a)})
 const result=(name,hint,element,duration,low=false)=>({name,hint,element,duration,low,special:true,formation:true})
 switch(type){
  case 1:
   for(const s of [-6,0,6])cross(yaw,s,1.7)
   disc(e.pos,3.5)
   return result('Forge rails','Between rails · away from the hammer',1,1.65)
  case 2:
   disc(p,8.4,3.8);disc(p,1.55)
   return result('Frozen halo','Stand in the clear ring',2,1.72)
  case 3:
   disc(p,2.1);petals(p,5,1.68,4.85)
   return result('Briar cage','Escape between buds',3,1.55)
  case 4:
   cross(yaw,0,1.58);cross(yaw+Math.PI/2,0,1.58)
   disc(p,9,5.3)
   return result('Broken compass','Diagonal · stay inside',4,1.8)
  case 5:
   for(const s of [-4,0,4])cross(yaw+Math.PI/2,s,1.16)
   return result('Root lattice','Jump the roots · Space',3,1.38,true)
  case 6:
   disc(p,2.4);petals(p,3,2,5.5)
   return result('Bog lanterns','Move between lanterns',4,1.6)
  case 7:
   disc(e.pos,Math.max(12,d+3),4.75);lane(yaw,1.52,Math.max(10,d+4))
   return result('Crown breaker','Roll inside · avoid the fist',4,1.88)
 }
}
export function findPatient(e,t){
 if(!e.roam?.chase||e.roam.safe||e.rallyUsed||e.attack||e.rush||e.stunned>t||e.frozen>t||e.hp<e.max*.3)return
 return e.roam.pack.members.find(a=>a!==e&&!a.dead&&a.hp<a.max*.5&&a.roam.chase&&a.hp>0&&a.pos.distanceToSquared(e.pos)<13*13)
}
export function rally(e,dt,t,clear){
 if(e.rally){
  const a=e.rally.target
  if(!e.roam.chase||a.dead||e.stunned>t||e.frozen>t||a.pos.distanceToSquared(e.pos)>16*16||!clear(e.pos,a.pos)){
   e.rally=null;return 'lost'
  }
  e.rally.left-=dt
  if(e.rally.left<=0){
   e.rally=null
   a.hp=Math.min(a.max,a.hp+Math.round(a.max*.22))
   return 'healed'
  }
  return 'casting'
 }
 const a=findPatient(e,t)
 if(a&&clear(e.pos,a.pos)){
  e.rallyUsed=true;e.rally={target:a,left:1.75};e.cd=Math.max(e.cd,2)
  return 'start'
 }
}

// The frontier bosses finish the attack they have shown before changing phase.
// Heavy spikes lose some impact against an intact guard. A counter, exposure
// or guard break opens a window for full damage including crits and shatters.
export function guardedDamage(e,time,power){
 if(!e.boss||e.openUntil>time||e.brokenUntil>time||power<=90)return power
 return 90+(power-90)*.55
}

// Large enemies can be struck on the leading edge of their body. Keep point
// targets, player-centred movement, ranged AoEs and vertical limits unchanged.
export function meleeEdge(foe){
 return foe.boss?Math.max(0,Math.min(1.15,(foe.h-3)*.24)):0
}
