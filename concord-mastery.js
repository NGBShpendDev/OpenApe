// Width and depth are the radii of the dragon's return strike.
// Rank II sends a perpendicular hero strike. Rank III tests the SAME
// enemy at impact time so running an empty ritual never earns progress.
const returns={
 'magic-fire':['Solar Flare',3,3,'marked'],
 'magic-ice':['Prism Ray',1.6,7,'marked'],
 'magic-dark':['Evensong',4,3,'wounded'],
 'staff-fire':['Searing Reed',1.3,6,'crossed'],
 'staff-ice':['Split Glacier',5,1.9,'frozen'],
 'staff-dark':['Harvest Moon',4.4,4.4,'wounded'],
 'elements-fire':['Vent',2.7,5.5,'crossed'],
 'elements-ice':['Spring Tide',2,6,'wet'],
 'elements-dark':['Sunken Eye',2.8,2.8,'crossed'],
 'warden-fire':['Crucible',4,2.7,'wounded'],
 'warden-ice':['Shield Line',6,1.5,'frozen'],
 'warden-dark':['Grim Vow',2.5,4.5,'crossed'],
 'sky-fire':['Firebird',3.3,3.3,'wounded'],
 'sky-ice':['Polar Wing',5,2.4,'frozen'],
 'sky-dark':['Dusk Needle',1.5,7,'crossed']
}
const conditions={marked:'marked',wounded:'below half HP',wet:'soaked',frozen:'frozen',crossed:'hit by both partners'}
export function accord(save,combo){
 const [name,width,depth,condition]=returns[combo.id]
 const count=save.concordXP?.[combo.id]||0,rank=count>=6?3:count>=2?2:1
 return {name,width,depth,condition,count,rank,label:name+' · '+['','I · '+count+'/2 to cross strike','II · '+count+'/6 to finisher','III · mastered'][rank]+' · Execute when '+conditions[condition]}
}
export function duet(save,cast,player){
 const score=cast.score=accord(save,cast.combo),{at,beats}=cast
 cast.partners=new Set()
 const yaw=Math.atan2(at.x-player.x,at.z-player.z)
 for(let i=0;i<score.rank;i++){
   const end=i===2
   beats.push({index:beats.length,partner:i+1,at:at.clone(),yaw:yaw+i*Math.PI/2,
     width:end?3.8:score.width,depth:end?3.8:score.depth,delay:.54+.16*i,power:end?.38:i?.16:.19})
 }
}
export function qualifies(cast,e,time){
 switch(cast.score.condition){
   case 'marked':return e.charged>time
   case 'wounded':return e.hp<e.max*.5
   case 'wet':return e.soaked>time
   case 'frozen':return e.frozen>time
   case 'crossed':return cast.crossed?.has(e)
 }
}
export function register(save,cast,beat,enemy){
 if(beat.partner===1)cast.partners.add(enemy)
 if(beat.partner===2&&cast.partners.has(enemy))(cast.crossed??=new Set()).add(enemy)
 if(cast.registered||cast.score.rank===3)return false
 cast.registered=true
 const xp=save.concordXP??={}
 xp[cast.combo.id]=cast.score.count+1
 return true
}
