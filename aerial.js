// Positions are in world metres. E locks the formation on the press so
// banking through a strafing run doesn't drag the remaining hits off target.
export const sorties={
 fire:{name:'Cinder Run',cooldown:7,radius:3.7,power:61,description:'Sweep a line of five burning impacts along your heading.'},
 ice:{name:'Winter Fan',cooldown:8,radius:3.6,power:49,description:'Cast five freezing spears across the flight path.'},
 dark:{name:'Soul Harvest',cooldown:9,radius:0,power:56,description:'Drain up to three nearby foes through tracking tethers.'}
}
export const sortie=id=>sorties[id]??sorties.fire
export function formation(id,origin,forward,target,ground){
 const ice=id==='ice'
 const x=target?target.x:origin.x+forward.x*19,z=target?target.z:origin.z+forward.z*19
 return [-2,-1,0,1,2].map(lane=>{
   const dx=ice?-forward.z:forward.x,dz=ice?forward.x:forward.z
   const a=x+dx*lane*4.7,b=z+dz*lane*4.7
   return {x:a,y:ground(a,b)+.32,z:b,delay:ice?.19+.075*Math.abs(lane):.16+.136*(lane+2),lane}
 })
}
export function canHarvest(e,p,blocked){
 return !e.dead&&!e.dungeon&&Math.hypot(e.pos.x-p.x,e.pos.z-p.z)<=33&&Math.abs(e.pos.y-p.y)<=46&&!blocked(e)
}
export function harvest(enemies,p,priority,blocked){
 const dist=e=>e===priority?-1:(p.x-e.pos.x)**2+(p.z-e.pos.z)**2
 return enemies.filter(e=>canHarvest(e,p,blocked)).sort((a,b)=>dist(a)-dist(b)).slice(0,3)
}
