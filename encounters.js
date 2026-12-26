// Each beat takes a new snapshot. Nothing tracks the player once a rim appears.
const {sin,cos,PI,min,max,hypot}=Math
export function signature(e,p,{disc,lane,petals,yaw,d}){
 const beat=e.beat||1,total=e.boss?e.phase:2
 const cross=(angle,width)=>{
   lane(angle,width,24,{x:p.x-12*sin(angle),z:p.z-12*cos(angle)})
 }
 let name,element=e.boss,low=false,duration=beat===1?1.36:1
 if(e.boss===1){
   // Hammer the centre, then shatter the outer crust. A final fault splits the refuge.
   name=['','Anvil fall','Molten tide','Fault line'][beat]
   if(beat===1)disc(p,3.65)
   if(beat===2){disc(e.pos,max(d+2,11),4.6);low=true;duration=1.28}
   if(beat===3){cross(yaw,1.65);cross(yaw+PI/2,1.65)}
 }else if(e.boss===2){
   name=['','North wind','Whiteout','Shatterglass'][beat]
   if(beat<3){
     const a=yaw+(beat===2?PI/2:0)
     for(const s of [-5,0,5])lane(a,1.18,26,{x:p.x-13*sin(a)+s*cos(a),z:p.z-13*cos(a)-s*sin(a)})
   }else{disc(p,2.55);petals(p,6,1.45,5.6)}
 }else if(e.boss===3){
   name=['','Seed burst','Thorn spiral','Heartwood'][beat]
   if(beat===1){disc(p,2.45);petals(p,4,1.78,5)}
   if(beat===2){cross(yaw+PI/4,1.42);cross(yaw-PI/4,1.42);low=true}
   if(beat===3){disc(e.pos,5);disc(p,2.8);duration=1.18}
 }else if(e.boss===4){
   name=['','Star prison','Lightless sky','Last eclipse'][beat]
   if(beat===1){cross(yaw,1.6);cross(yaw+PI/2,1.6)}
   if(beat===2){disc(p,7.7,3.3);disc(p,1.5);duration=1.19}
   if(beat===3)for(let i=0;i<3;i++)cross(yaw+PI*(i+.5)/3,1.25)
 }else if(e.seal===1){
   name=beat===1?'Root splitter':'Falling timber';element=3
   if(beat===1)lane(yaw,2.15)
   else{low=true;cross(yaw+PI/2,1.75)}
 }else if(e.seal===2){
   name=beat===1?'Witch’s circle':'Drowning pool';element=4
   if(beat===1)disc(p,6,2)
   else disc(p,2.65)
 }else{
   name=beat===1?'Shockwave':'Double downbeat';element=4
   if(beat===1){disc(e.pos,max(8,d+1.5),4);low=true}
   else{cross(yaw,1.38);cross(yaw+PI/2,1.38)}
 }
 return {name,beat,total,element,duration,low,special:true}
}

export function changePhase(e,phase,t){
 e.phase=phase;e.turn=0;e.beat=1;e.rush=null;e.openUntil=0
 e.risingUntil=t+.62;e.cd=.62
}
export function recover(e,a,t){
 if(!a.beat)return
 if(a.beat<a.total){
   e.beat=a.beat+1;e.cd=.16
 }else{
   e.beat=0;e.cd=1.6;e.openUntil=t+1.6
 }
}
export function interrupt(e,t){
 if(!e.beat)return
 e.beat=0;e.rush=null;e.openUntil=t+1.65;e.cd=1.05
}
export function resetEncounter(e){
 e.beat=e.risingUntil=e.openUntil=0;e.rush=null
}

// Share a pair of attack slots even when independent patrols meet. Stagger
// *impacts*, too, so long caster windups don't coincide with a short swipe.
export function createCrowd(){
 let next=0,major=false
 const winds=[]
 function update(enemies,t){
   winds.length=0;major=false
   for(const e of enemies){
     if(e.dead)continue
     if(e.attack)winds.push(e.wind/(e.frozen>t?.46:1))
     if((e.boss||e.seal||e.sovereign)&&(e.attack||e.beat||e.openUntil>t)&&e.chasing)major=true
   }
 }
 function allow(e,t,plan,permit){
   const leader=e.boss||e.seal||e.sovereign
   if(winds.length>=2||!leader&&(major||t<next))return false
   const a=plan()
   if(winds.some(w=>Math.abs(w-a.duration)<.52)||!permit())return false
   next=t+.54;winds.push(a.duration)
   if(leader)major=true
   return a
 }
 return {update,allow,reset(){next=0;major=false;winds.length=0},
   get busy(){return major||winds.length>=2}}
}

// Lead only moving targets, with a hard cap even during a dash or flight.
export function lead(p,velocity,seconds){
 const k=min(seconds,1.65/max(.01,hypot(velocity.x,velocity.z)))
 return {x:p.x+velocity.x*k,z:p.z+velocity.z*k}
}
