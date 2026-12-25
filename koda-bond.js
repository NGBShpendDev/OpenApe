// Cumulative XP. Keep level derived so old story saves and later balance
// changes have a single source of truth.
export const thresholds=[0,45,115,205,320,465,640,850,1100,1400]
export function bond(k){
 const xp=Math.max(0,Math.min(thresholds.at(-1),Number(k.xp)||0))
 const level=thresholds.filter(n=>xp>=n).length
 const next=thresholds[level],start=thresholds[level-1]
 return {level,xp,next,progress:next?(xp-start)/(next-start):1,
   power:6+2*level,interval:k.mode==='guard'?5.4:3.4,ward:k.mode==='guard'||level>=7?19:29,
   heal:12+level*2,storm:30+level*5}
}
export function earn(k,n){
 if(!k.read||k.stay||!(n>0))return 0
 const before=bond(k)
 k.xp=Math.min(thresholds.at(-1),before.xp+n)
 return k.xp-before.xp
}
export const memories=[
 ['Ivo','Lantern Mire','The quiet passenger','Ivo gives Koda a brass ticket. “You rode for free. I’ve saved you a seat all the same.”','meals',2],
 ['Rook','Ashen Caldera','A spare bell','Koda taps a little bell against Rook’s anvil. He listens, files down one edge, and hands it back in tune.','ward',1],
 ['Siv','Frostveil','Names under glass','Siv writes the passengers’ names on the ice. Koda cups a hand over each one until the letters float free.','herbs',4],
 ['Pip','Lumenwild','A light for the last boat','Koda plants a lantern seed in Pip’s palm. It glows whenever a boat comes near the bank.','meals',3],
 ['Sir Fen','Eclipse Reach','Last watch','Sir Fen raises his shield. Koda traces five boats in the soot. For the first time the knight salutes the smallest one.','ward',2]
]
export function landmark(sites,i){
 return sites.find(s=>i===0?s.kind==='guide':s.kind==='keeper'&&s.number===i-1)
}
export function discover(save,i){
 const k=save.koda
 if(!k.read||k.stay||!memories[i]||(k.places&1<<i))return false
 const [,,,,item,n]=memories[i]
 k.places|=1<<i
 save[item]=(save[item]||0)+n
 return true
}
export function canAssist(e,origin,player,blocked,sight){
 if(!e||e.dead||e.hp<=0||e.trial||!(e.angry>0||e.chasing)||e.returning||e.leashing)return false
 if(Math.hypot(player.x-e.pos.x,player.z-e.pos.z)>16||Math.abs(e.pos.y-player.y)>5||
    Math.hypot(origin.x-e.pos.x,origin.z-e.pos.z)>18)return false
 return !blocked(e)&&sight(origin,e.pos)
}
