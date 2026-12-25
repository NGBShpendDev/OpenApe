// Numeric joint samples for the read-only Blender inspection.
import {dragonMotion} from '../../dragon-motion.js'
import {companionFlight} from '../../dragon-companion.js'
const poses={}
for(const kind of ['fire','ice','dark']){
 const sample=dragonMotion(kind),follow=companionFlight()
 const p={x:0,y:0,z:0},q={...p},aim={x:0,z:-1},frames=poses[kind]=[]
 for(let i=0;i<460;i++){
   const t=i/60,angle=Math.min(1.6,Math.max(0,t-2)*1.8)
   aim.x=Math.sin(angle);aim.z=-Math.cos(angle)
   if(i>10&&i<325){p.x+=aim.x*5.5/60;p.z+=aim.z*5.5/60}
   const f=follow(1/60,t,p,aim,q,.34,()=>0,[],!i,false,null,0,false,false)
   const pose=sample(1/60,t,f.speed/.34,f.air,f.bank,0,0,1,f,false,i===210?1:0)
   if(i%10===0)frames.push(structuredClone(pose))
 }
}
console.log(JSON.stringify(poses))
