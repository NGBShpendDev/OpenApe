import {tracking,finished} from './frontier.js'

// Exploration only changes the guide. Preserve any pinned side objective.
export function toggleGuide(save){
 const story=save.story??={}
 story.roam=!story.roam
 if(story.roam)story.resume=tracking(save)
 else{
   if(story.resume!=null&&!finished(save,story.resume))story.track=story.resume
   delete story.resume
 }
}

// Lifetime tallies live on the journey, independent of the active guide.
export const goals={hunts:6,trades:4}
export const tradeXP=60

export function tally(save,key){
 const n=save.fieldwork?.[key]
 return Number.isSafeInteger(n)&&n>=0?n:0
}

export function completeTask(save,key){
 const n=tally(save,key)+1
 if(!save.fieldwork||typeof save.fieldwork!=='object'||Array.isArray(save.fieldwork))save.fieldwork={}
 save.fieldwork[key]=n
 return n%goals[key]===0
}

export function progress(save,key){
 return tally(save,key)%goals[key]+'/'+goals[key]
}
