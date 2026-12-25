import {radius,vaultCenter} from './biomes.js'
import {coasts,bearing} from './shoals.js'
import {checkpoints} from './frontier.js'
import {transact} from './wallet.js'

export const marches=[
 ['Moonwake','The sky turns in a brass bowl. One star stays fixed above Nell’s tower.','Gull Gate','First Light'],
 ['Hoarfrost Vale','A length of blue silk hangs in the wind. Each frozen knot marks one safe crossing.','Spinner’s Arch','Silkfire'],
 ['Pearl Banks','Three little shells rattle in the wind. The divers left them for the boats returning on a spring tide.','Whale Gate','The Last Buoy'],
 ['Ochre Downs','At sunset a shaft of light passes through the old kiln glass and draws a road on the sand.','Amber Arch','Sunset Wick'],
 ['Briar Basin','Someone wound a shoot around the hand of the dial. Every spring it points a little farther west.','Root Gate','Glowpetal'],
 ['Cinder Steps','An iron nail keeps the needle steady. Bram’s mother stamped her mark on the head.','Rivet Arch','Forge Light'],
 ['Hushwater','The fog swallows every sound except the small knock of a boat against its mooring.','Echo Gate','Silent Watch'],
 ['Hartwood','Twin tracks circle the dial. At the edge of the clearing a smaller pair joins them.','Antler Pass','Twin Flames']
].map(([name,tale,pass,lamp],i)=>{
 const {at,side}=coasts[i]
 const points=[at(1090),at(1260,side*163),at(1390,-side*87)].map(([x,z],j)=>({
   id:3*i+j,i,j,x,z,name:[name+' Orrery',pass,lamp][j],kind:['Orrery','Pass','Lantern'][j]
 }))
 return {i,name,tale,points,landing:at(1084)}
})
export const stones=marches.flatMap(m=>m.points)
export const surveyed=(save,a)=>!!(save.surveyed&1<<a.id)
export const discoveries=(save,list=stones)=>list.reduce((n,a)=>n+Number(surveyed(save,a)),0)
export const marchAt=(x,z)=>x*x+z*z>=794**2&&x*x+z*z<=(radius+1)**2?marches[bearing(x,z)]:null
export function survey(save,a){
 if(surveyed(save,a))return
 save.surveyed=(save.surveyed||0)|1<<a.id
 const complete=discoveries(save,marches[a.i].points)===3
 if(complete)save.ward+=2
 transact(save,25,a.name)
 return '25 Mudmarks'+(complete?' · Region charted · +2 wards':'')
}
export function passages(save){
 const ways=checkpoints.flatMap(([name,x,z],i)=>!i||save.story?.met&1<<(i-1)?[{name,x,z,landing:i?[x-x/45,z-z/45]:[x,z]}]:[])
 for(const d of coasts){
   if(save.coast?.camps&1<<d.i)ways.push({name:d.name,x:d.camp[0],z:d.camp[1],landing:d.at(460)})
   const m=marches[d.i],a=m.points[0]
   if(surveyed(save,a))ways.push({name:m.name,x:a.x,z:a.z,landing:m.landing})
 }
 return ways
}
// Old vaults started at x=1000. A version flag prevents moving a surface
// drop in the newly accessible east a second time on subsequent loads.
export function migrateMap(save){
 if(save.mapVersion>=2)return
 const loot=save.inventory?.loot
 for(const point of [save.chronicle?.loss,...Array.isArray(loot)?loot:[]]){
   if(!Number.isFinite(point?.x)||!Number.isFinite(point.z))continue
   const index=Math.round((point.x-1000)/240),dx=point.x-(1000+index*240)
   if(index>=0&&index<12&&Math.abs(dx)<60&&Math.abs(point.z)<120)point.x=vaultCenter(index)+dx
 }
 save.mapVersion=2
}
export const validPin=a=>Array.isArray(a)&&a.length===2&&a.every(Number.isFinite)&&Math.hypot(...a)<=radius
export function readRoute(save){return Array.isArray(save.waypoints)?save.waypoints.filter(validPin).slice(0,5):[]}
export function lengthLabel(n){return n>=1000?(n/1000).toFixed(2)+' km':Math.round(n)+' m'}
export function heading(dx,dz){
 return ['N','NE','E','SE','S','SW','W','NW'][(8+Math.round(Math.atan2(dx,-dz)*4/Math.PI))%8]
}
