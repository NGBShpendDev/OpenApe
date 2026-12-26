// One field technique per village. The keeper teaches it on quest completion.
// Apply only to the local species so other areas keep their original tuning.
export const teachings=[
 ['Borrowed second','Clockwork attacks take 0.35 s longer to land.','When the dial splits, step between the hands. Watch for a third hand on the last chime.'],
 ['Snowshoe stitch','Frost attacks no longer slow you.','Keep a foot in the clear strip between the frost lines. Jump the low sweep.'],
 ['Deep breath','Recover 12 mana when a spell misses you within 10 m.','Go inside the breaking wave and slip between the tentacles.'],
 ['Glass edge','Deal 18% more damage during a windup.','The scarab opens its shell before a flare. Strike through the gaps between rays.'],
 ['Bitter spores','Stop roots from stealing health.','The second bloom lands in the middle of the first. Step outside its shadow.'],
 ['Heat sink','Take 25% less damage from furnace attacks.','Stand between the furnace vents, then jump the grate as it flares.'],
 ['Quiet step','Recover 18 stamina when a spell misses you within 10 m.','The bell tolls in expanding rings. Stay close to the eye until it flashes.'],
 ['Trail snare','Keep a guardian vulnerable for 1 extra second after its combo.','Cross the clearing after the low thorns. The great owl exposes its heart after the last dive.']
]
export const knows=(save,e)=>e.district!=null&&!!save.marches?.[e.district]?.helped
const moves=[
 ['Minute hand','Star pins','Thirteenth hour','Midnight','Pendulum'],
 ['Snowdrift','Ice quills','White crossing','Sleet claws','Shattering sky'],
 ['Shell tide','Salt lash','Black current','Breaker','Undertow'],
 ['Molten glass','Prism fan','Sun furnace','Refraction','Glass rain'],
 ['Spore print','Sapping roots','Witch circle','Root siphon','Fruitfall'],
 ['Stoking fire','Furnace grate','Bellows blast','Rail sparks','Slagfall'],
 ['Sounding bell','Drowned voice','First knell','Second knell','Stillness'],
 ['Thorn cage','Briar rake','Closing branches','Low thorns','Heartwood dive']
]
const {PI,sin,cos}=Math
// Only take a new bearing between strikes. These shapes are both the warning
// and the hit test. A counter interrupts the chain through encounters.interrupt.
export function highRoadCast(e,p,{disc,lane,petals,yaw,d}){
 const i=e.district,tier=e.phase||1,turn=e.turn||0
 const chain=e.captain&&(e.beat||turn%4===2)
 const beat=chain?e.beat||1:0,total=chain?(tier>=3?3:2):0
 const step=beat?beat+1:turn%2
 const a=yaw+(turn%2?0:PI/2)
 const cut=(angle,offset=0,w=1.04)=>lane(angle,w,22,{
   x:p.x-11*sin(angle)+offset*cos(angle),z:p.z-11*cos(angle)-offset*sin(angle)})
 const row=(angle,offsets)=>offsets.forEach(offset=>cut(angle,offset))
 const fan=(n,arc,w)=>{for(let j=-n;j<=n;j++)lane(yaw+arc*j,w,Math.max(14,d+4))}
 let low=false
 switch(i){
   case 0:
     if(step===1){disc(p,1.9);petals(p,4,1.25,4.2)}
     else if(step===3){disc(p,6.8,3.2);cut(yaw)}
     else{cut(a+step*.42);cut(a+step*.42+PI/3);if(step===4)cut(a+step*.42+2*PI/3)}
     break
   case 1:
     if(step===1||step===4)fan(step===1?1:2,.48,.88)
     else if(step===3){cut(yaw+PI/2,0,2.2);low=true}
     else{row(a,[-4.8,4.8]);disc(p,2.06);if(step===2)cut(a)}
     break
   case 2:
     if(step===0||step===2){disc(p,7,4.5);cut(a)}
     if(step===1||step===3){cut(a+.62);cut(a-.62);low=step===3}
     if(step===4){disc(p,2.3);petals(p,6,1.6,5.7)}
     break
   case 3:
     if(step===1||step===3)fan(step===3?2:1,.42,.85)
     else{disc(p,2.15);petals(p,step===4?7:3,1.67,5.1);if(step===2)disc(p,9.5,7.8)}
     break
   case 4:
     if(step===1||step===3){disc(p,2.68);if(step===3)row(yaw,[-5,5])}
     else if(step===4){disc(p,7.6,3.6);cut(yaw+.67)}
     else{petals(p,6,1.53,3.86);if(!step)disc(p,1.14)}
     break
   case 5:
     if(step===1||step===3){row(a,[-4.5,0,4.5]);low=true}
     else if(step===4){disc(p,2.4);petals(p,4,1.9,4.75)}
     else{cut(a);row(a+PI/2,[-4,4]);if(step===2)cut(a+PI/2)}
     break
   case 6:
     if(step===0||step===2){disc(p,4.9,2.6);disc(p,9,7.6)}
     else if(step===3){disc(p,6.5,4.1);cut(a)}
     else{disc(p,2.3);if(step===4)disc(p,9,5.5);else row(a,[-4,4])}
     break
   case 7:
     if(step===1||step===3){row(a,[-5,0,5]);low=true}
     else if(step===4){disc(p,2.7);cut(a);cut(a+PI/2)}
     else{cut(a+.43);cut(a-.43);disc(p,8,6.4)}
 }
 const duration=(beat>1?1.15:beat?1.68:e.captain?1.49:1.32)+(i===0&&e.trained?.35:0)
 return {name:moves[i][step],gesture:step,siphon:i===4&&(step===1||step===3),element:e.element,special:true,beat,total,low,duration}
}
