// Shared by breath, assists, mounted projectiles and dive strikes. All times
// are simulation seconds so pause, slow motion and respawn respect effects.
const interval=.75
export function dragonImpact(id,e,time,dealt){
 if(dealt<=0)return 0
 if(id==='dark')return Math.round(dealt*.35)
 if(e.hp<=0)return 0
 if(id==='ice'){
   const until=time+(e.boss||e.seal?1.2:2)
   if(!(e.frozen>=until))e.frozen=until
 }else if(id==='fire'||id==='cinder'){
   // Refresh without stacking overlapping fires or delaying a due tick.
   const next=e.burn?.next??time+interval
   e.burn={next,until:time+3,amount:Math.max(1,Math.round(dealt*.1))}
 }
 return 0
}

export function burnTick(e,time){
 const burn=e.burn
 if(!burn||burn.next>time)return 0
 let damage=0
 while(burn.next<=time&&burn.next<=burn.until+1e-8){
   damage+=burn.amount
   burn.next+=interval
 }
 if(burn.next>burn.until+1e-8)e.burn=null
 return damage
}
