// Generate representative unmodified simulation samples for the Blender strain test.
import {dragonMotion} from '../../../dragon-motion.js'
import {flightState,steer} from '../../../flight.js'
const scenes={}
for(const id of ['fire','ice','dark']){
 const sample=dragonMotion(id),f=flightState(),pos={x:0,z:0},velocity={x:0,z:0}
 const inputs={yaw:0,rate:14,stamina:100}
 const frames=scenes[id]=[]
 for(let i=0;i<990;i++){
   const t=i/60
   Object.assign(inputs,steer(f,1/60,pos,velocity,{...inputs,forward:t<1||t>13?0:1,turn:t>6&&t<8?1:t>8&&t<10?-1:0,
     rise:t>2&&t<5?1:t>10&&t<13?-1:t>=13&&t<14?1:t>14?-1:0,sprint:t>8&&t<10.5}))
   f.volley=Math.max(0,Math.min(1,(t-5.1)*6,(6-t)*4))
   f.wind=.45
   const pose=sample(1/60,t,f.speed,Math.min(1,f.alt/1.15),t>6&&t<8?.68:t>8&&t<10?-.68:0,0,f.volley,0,f)
   if(i%5===0)frames.push({...structuredClone(pose),height:f.alt})
 }
}
console.log(JSON.stringify(scenes))
