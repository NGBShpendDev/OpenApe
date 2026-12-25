// The first six steps retain the old skill and weapon thresholds. The
// shared curve never costs more XP than the old level on either track.
export const cap=99
export const talentLimit=20
const makeCurve=start=>Object.freeze(Array.from({length:cap},(_,i)=>{
 if(i<start.length)return start[i]
 const n=i-6
 return Math.round(675+164*n+4*n*n+.058*n*n*n)
}))
export const skillsXP=makeCurve([0,50,125,225,350,500,675])
export const styleXP=makeCurve([0,45,110,200,320,470,660])
export const threshold=level=>skillsXP[level-1]
export function levelForXP(xp,curve=skillsXP){
 let lo=0,hi=cap
 while(hi-lo>1){
   const mid=(lo+hi)>>1
   if(xp>=curve[mid])lo=mid
   else hi=mid
 }
 return lo+1
}
export const earned=level=>Math.min(talentLimit,level-1)
export function progressAt(xp,curve=skillsXP){
 const i=levelForXP(xp,curve)-1
 return i===cap-1?[0,0]:[xp-curve[i],curve[i+1]-curve[i]]
}
// Training picks up speed with familiarity. Combat stats grow more slowly
// once every talent is affordable to keep the story encounters relevant.
export const practiceRate=level=>1+Math.max(0,level-7)*.025
export const mastery=level=>Math.max(0,level-21)*.005
export const honours=[25,50,75,99]
export const honourCount=level=>honours.filter(n=>level>=n).length
export function rewardXP(current,amount,curve,bonus=1){
 if(!Number.isFinite(amount)||amount<=0)return 0
 const rate=practiceRate(levelForXP(current,curve))
 return Math.max(0,Math.min(curve.at(-1)-current,Math.round(amount*bonus*rate)))
}
