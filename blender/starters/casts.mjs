// Pipe to JSON, then pass the file and an output folder to review.py.
import {dragonMotion} from '../../dragon-motion.js'
import {windup,breathFrame} from '../../dragon-cast.js'
function frames(kind){
 const sample=dragonMotion(kind)
 return Array.from({length:135},(_,i)=>{
   const t=i/30,variant=i<65?18:19,contact=windup(kind,variant)
   const start=(variant===18?25:100)/30-contact*.8
   const h=breathFrame(Math.max(0,t-start),contact)
   const fire=Math.min(1,h/.19,Math.max(0,(.89-h)/.31))
   const cast=t>=start&&t<start+contact+.6?{variant,contact,start}:null
   return structuredClone(sample(1/30,t,0,0,0,0,fire,0,null,false,0,cast))
 })
}
console.log(JSON.stringify(Object.fromEntries(['fire','ice','dark'].map(k=>[k,frames(k)]))))
