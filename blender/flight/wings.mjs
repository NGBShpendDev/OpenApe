// Sample powered cruise, turn, dive and pull-up for blender/starters/review.py.
import {dragonMotion} from '../../dragon-motion.js'
const samples={}
for(const kind of ['fire','ice','dark']){
 const pose=dragonMotion(kind)
 const frames=samples[kind]=[]
 for(let i=0;i<420;i++){
   const t=i/30,roll=t>4&&t<8?.54*Math.sin((t-4)*Math.PI/2):0
   const dive=t>=8&&t<10?1:0,climb=t>=10&&t<11.5?1:0
   const frame=pose(1/30,t,dive?38:22,1,roll,0,0,0,{dive,climb})
   if(i>=30)frames.push(structuredClone(frame))
 }
}
console.log(JSON.stringify(samples))
