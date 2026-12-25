import {dragonMotion} from '../../dragon-motion.js'
function run(key){
const pose=dragonMotion(key),frames=[]
for(let i=0;i<144;i++){
 const air=i>=10&&i<124
 const speed=i<30?6:i<120?24:0
 const bank=i>=55&&i<84?.49:0
 const f={climb:i>=10&&i<40?1:0,dive:i>=86&&i<111?1:0,boost:i>=44&&i<55?1:0,touch:i>=124&&i<129?1:0}
 frames.push(structuredClone(pose(1/24,i/24,speed,Number(air),bank,0,0,0,f)))
}
return frames
}
console.log(JSON.stringify(process.argv[2]==='starters'?Object.fromEntries(['fire','ice','dark'].map(k=>[k,run(k)])):run()))
