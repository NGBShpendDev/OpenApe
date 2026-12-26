// Short dual motor pulses. A light tap never cuts off a heavy blow that is
// still playing, and nothing plays without a supported, active controller.
const effects={
 parry:[.45,.95,95],
 dodge:[0,.6,80],
 block:[.4,.5,90],
 fracture:[.95,.7,260]
}
export function createHaptics(actuator,enabled,clock=()=>performance.now()){
 let until=0,level=0
 function pulse(strong,weak,duration){
   if(!enabled())return false
   const now=clock(),force=Math.max(strong,weak*.7)
   if(now<until&&force<level)return false
   const motor=actuator()
   if(!motor?.playEffect)return false
   until=now+duration;level=force
   try{
     Promise.resolve(motor.playEffect('dual-rumble',{startDelay:0,duration,
       strongMagnitude:Math.min(1,Math.max(0,strong)),weakMagnitude:Math.min(1,Math.max(0,weak))})).catch(()=>{})
   }catch{return false}
   return true
 }
 return {pulse,
   play:name=>pulse(...effects[name]),
   hit:weight=>pulse(weight>.6?weight*.55:0,.16+weight*.42,45+weight*70),
   hurt:harm=>pulse(.35+Math.min(.65,harm/45),.35,170+Math.min(130,harm*4))}
}
