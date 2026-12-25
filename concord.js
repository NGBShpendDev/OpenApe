// Local coordinates are in metres relative to the dragon's locked impact.
// Depth follows the line from the hero to that point. Each entry drives
// both a hit test and a visible strike with the same centre and beat.
const pulse=(delay,power,width,depth=width,x=0,z=0,angle=0)=>({delay,power,width,depth,x,z,angle})
const move=(name,description,...beats)=>({name,description,beats})
export const concords={
 magic:{
   fire:move('Triple Sun','Three small suns detonate from left to right.',
     pulse(.10,.28,2.6,2.6,-1.9),pulse(.27,.36,2.6),pulse(.44,.28,2.6,2.6,1.9)),
   ice:move('Crystal Lens','A frost lens converges on the centre. Its final pulse marks foes for Fireburst.',
     pulse(.15,.24,5),pulse(.42,.64,2.8)),
   dark:move('Night Choir','Three souls seek different foes within 9 m. Each hit restores 6 mana.',
     pulse(.12,.48,2),pulse(.26,.48,2),pulse(.40,.48,2))
 },
 staff:{
   fire:move('Cinder Cross','Two burning sweeps cut diagonally through the target.',
     pulse(.12,.45,5,1.35,0,0,.76),pulse(.34,.45,5,1.35,0,0,-.76)),
   ice:move('Rime Pike','A piercing thrust splits a 14 m lane. Frozen targets take a heavier hit.',
     pulse(.22,.75,1.45,7)),
   dark:move('Reaping Hook','A short hook and a wide return sweep restore 12 stamina per landed sweep.',
     pulse(.13,.38,2.6),pulse(.38,.44,5))
 },
 elements:{
   fire:move('Magma Steps','A chain of eruptions races forward through the blast.',
     pulse(.09,.32,3.35,3.35,0,-2.8),pulse(.25,.34,3.35),pulse(.41,.32,3.35,3.35,0,2.8)),
   ice:move('Flood Tide','Two broad breakers soak foes for 6s. Follow up with lightning.',
     pulse(.13,.38,6,2.6,0,-1.55),pulse(.38,.38,6,2.6,0,1.55)),
   dark:move('Black Current','A maelstrom contracts in three pulses. The last strikes hardest.',
     pulse(.11,.18,6),pulse(.26,.26,4),pulse(.43,.60,2.1))
 },
 warden:{
   fire:move('Forge Guard','A shield bash ignites a second blast around you.',
     pulse(.14,.65,3.8),pulse(.39,.44,4.6)),
   ice:move('Pale Rampart','A wall of shields strikes across the field. Gain 30% protection for 4s.',
     pulse(.28,.68,6,2.2)),
   dark:move('Hollow Oath','Two shield jaws close together. Each hit heals your dragon by 5 HP.',
     pulse(.17,.35,2.65,4,-1.62),pulse(.32,.35,2.65,4,1.62))
 },
 sky:{
   fire:move('Starfall Dive','A meteor dives into the centre and sends a shockwave outward.',
     pulse(.2,.74,2.55),pulse(.39,.29,5.5)),
   ice:move('Hailwing','A fan of three ice lances cuts through the field.',
     pulse(.16,.3,1.45,5.6,0,0,-.62),pulse(.24,.36,1.45,6),pulse(.32,.3,1.45,5.6,0,0,.62)),
   dark:move('Dusk Passage','A shadow dives through the target and returns along the path to you.',
     pulse(.11,.46,2,5),pulse(.41,.47,2.35,5,0,-2.2))
 }
}
for(const [style,row] of Object.entries(concords)){
 for(const [kind,c] of Object.entries(row))Object.assign(c,{style,kind,id:style+'-'+kind})
}

// Projection into a rotated ellipse preserves the distinction between
// crossing cuts, circles and narrow lanes. Use an independent height limit.
export function insideBeat(beat,pos){
 const dx=pos.x-beat.at.x,dz=pos.z-beat.at.z
 const c=Math.cos(beat.yaw),s=Math.sin(beat.yaw)
 return Math.abs(pos.y-beat.at.y)<=3.5&&
   ((dx*c-dz*s)/beat.width)**2+((dx*s+dz*c)/beat.depth)**2<=1
}

export function planBeats(combo,at,player,enemies,blocked){
 const yaw=Math.atan2(at.x-player.x,at.z-player.z),c=Math.cos(yaw),s=Math.sin(yaw)
 const choir=combo.id==='magic-dark'?enemies.filter(e=>!e.dead&&!blocked(e)&&e.pos.distanceTo(at)<=9)
   .sort((a,b)=>a.pos.distanceTo(at)-b.pos.distanceTo(at)):null
 return combo.beats.slice(0,choir?choir.length:combo.beats.length).map((beat,i)=>{
   const spot=at.clone()
   if(choir)spot.copy(choir[i].pos)
   else if(combo.id==='warden-fire'&&i===1)spot.copy(player)
   else{
     spot.x+=beat.x*c+beat.z*s
     spot.z+=beat.z*c-beat.x*s
   }
   return {...beat,at:spot,yaw:yaw+beat.angle,index:i,target:choir?.[i]}
 })
}

export function resolveBeat(combo,beat,enemies,blocked,time,base,deal,reward){
 let hits=0
 for(const e of beat.target?[beat.target]:enemies){
   if(e.dead||blocked(e)||!insideBeat(beat,e.pos))continue
   const frozen=combo.id==='staff-ice'&&e.frozen>time
   deal(e,Math.round(base*beat.power*(frozen?1.5:1)))
   hits++
   if(e.dead)continue
   if(combo.id==='magic-ice'&&beat.index===1)e.charged=Math.max(e.charged||0,time+5)
   if(combo.id==='elements-ice')e.soaked=Math.max(e.soaked||0,time+6)
 }
 if(combo.id==='warden-ice')reward('guard',4)
 if(!hits)return
 if(combo.id==='magic-dark')reward('mana',6)
 if(combo.id==='staff-dark')reward('stamina',12)
 if(combo.id==='warden-dark')reward('dragon',5*hits)
}
