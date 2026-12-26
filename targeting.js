// A right-stick flick moves the lock to the nearest foe on that side of the
// current one, measured around the player. Returns nothing when none is there.
const turn=a=>Math.atan2(Math.sin(a),Math.cos(a))
const bearing=(p,o)=>Math.atan2(o.x-p.x,p.z-o.z)
export function nextTarget(p,current,foes,side,range=30){
 const from=bearing(p,current.pos)
 let best=null,score=Infinity
 for(const e of foes){
   if(e===current||e.dead)continue
   const d=Math.hypot(e.pos.x-p.x,e.pos.z-p.z)
   if(d>range)continue
   const angle=turn(bearing(p,e.pos)-from)*side
   if(angle<.03||angle>2.5)continue
   const value=angle+d*.018
   if(value<score){score=value;best=e}
 }
 return best
}
// One switch for each push. The stick has to come back before the next one.
export function flick(){
 let ready=true
 return value=>{
   if(Math.abs(value)<.15){ready=true;return 0}
   if(!ready||Math.abs(value)<.42)return 0
   ready=false
   return Math.sign(value)
 }
}
