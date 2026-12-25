// Feed these simulation samples to blender/starters/review.py.
// Include both ultimate variants of all five links, with neutral frames
// between casts to check for lingering rotation and scale changes.
import {dragonMotion} from '../../dragon-motion.js'
import {windup,breathFrame} from '../../dragon-cast.js'
import {concords} from '../../concord.js'
function sequence(kind){
 const pose=dragonMotion(kind),frames=[]
 for(const row of Object.values(concords)){
   for(const variant of [18,19]){
     const contact=windup(kind,variant),start=(frames.length+6)/30
     for(let j=0;j<65;j++){
       const t=frames.length/30,h=breathFrame(Math.max(0,t-start),contact)
       const fire=Math.min(1,h/.19,Math.max(0,(.89-h)/.31))
       const cast=t>=start&&t<start+contact+.64?{variant,contact,start,combo:row[kind]}:null
       frames.push(structuredClone(pose(1/30,t,0,0,0,0,fire,0,null,false,0,cast)))
     }
   }
 }
 return frames
}
console.log(JSON.stringify(Object.fromEntries(['fire','ice','dark'].map(k=>[k,sequence(k)]))))
