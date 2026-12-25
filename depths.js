import {firstVault,vaultCenter} from './biomes.js'
import {chamber} from './pilgrimage.js'
import {ports,hallGoal} from './ports.js'
import {districts,trialGoal} from './marches.js'
export const interior=i=>i>=12?districts[i-12]:i>=4?ports[i-4]:vaults[i]
// The four vaults sit on isolated patches of level ground outside the exterior
// circle. Only the active interior is rendered. Coordinates are in metres.
export const vaults=[
 {name:'The Brass Ossuary',village:'Cinderbridge',gate:[-215,63],hue:0xff8239,shade:0x4a2424,
  clue:'Walk southwest of the bridge. The old bell moulds still glow red in the cliff, even when the forges are cold.',
  memory:'The bellfounders melted their own crowns to cast the evacuation bell. One tooth of the old die still holds the heat.',
  relic:'Ember tooth',gift:'+8% spell power',wing:['Tongs','Anvil'],guards:['hellhound','ashknight','ashknight'],warden:'Kett, Keeper of Ash',branches:[2,2]},
 {name:'The Drowned Choir',village:'Snowbell',gate:[214,-70],hue:0x64dfff,shade:0x193856,
  clue:'Northeast across the drift, look for a blue flame. The singers went down there to get out of the wind. I still hear them under the ice.',
  memory:'Each singer wore a pearl against the throat. Hold this one close and a second pulse answers yours.',
  relic:'Choir pearl',gift:'+10% maximum health',wing:['Breath','Echo'],guards:['iceshard','frostclaw','iceshard'],warden:'Eira, the Last Alto',branches:[1,3]},
 {name:'The Root Archive',village:'Glowcap Hollow',gate:[64,205],hue:0x54ffba,shade:0x103d39,
  clue:'Go southeast past the luminous caps. Where the roots braid into a doorway, our oldest gardeners kept a record of every seed.',
  memory:'These pages are leaves. The ink moves under your hand and unfurls into a map of every forgotten garden.',
  relic:'Verdant codex',gift:'+25% herb yields',wing:['Spore','Seed'],guards:['bogfiend','thorncaller','thorncaller'],warden:'Var, the Wild Scribe',branches:[3,1]},
 {name:'Gloam Observatory',village:'Vesper Watch',gate:[-60,-216],hue:0xc493ff,shade:0x28163f,
  clue:'Follow the crags northwest. Long before the eclipse, our astronomers made a second sky beneath the rock.',
  memory:'The last lens of the royal observatory turns the smallest scrap of starlight into a road you can ride.',
  relic:'Nightglass',gift:'+12% mount speed',wing:['Dusk','Dawn'],guards:['shadeguard','dreadling','shadeguard'],warden:'Nyx, the Unblinking',branches:[3,3]}
]
export function depthIndex(x){
 const i=Math.round((x-firstVault)/240)
 return i>=0&&i<4+ports.length+districts.length&&Math.abs(x-vaultCenter(i))<60?i:-1
}
export function layout(i){
 if(i>=4){
   // A port's wing holds the two seal names, not a mainland side chamber.
   const {cx,cells,shrines}=interior(i)
   return {cx,cells,shrines}
 }
 const d=vaults[i],cx=vaultCenter(i)
 const cells=[]
 for(let j=0;j<=6;j++)cells.push([0,-j*12])
 for(const side of [-1,1]){
   const k=side===-1?0:1
   for(const n of [1,2])cells.push([side*12*n,-12*d.branches[k]])
   for(const j of [4,5,6])cells.push([12*side,-12*j])
 }
 const shrines=d.branches.map((n,k)=>[cx+(k?27:-27),-12*n])
 const wing=chamber(i,{shrines})
 cells.push([wing.x-cx,wing.z])
 return {cx,cells,shrines,wing}
}
export const dungeonFoes=vaults.flatMap((d,i)=>{
 const {cx,shrines}=layout(i)
 return d.guards.map((id,j)=>{
    const last=j===2
    const [x,z]=last?[cx,-63]:shrines[j]
    return [id,last?d.warden:d.wing[j]+' sentinel',last?x:x+(j?-5:5),z,last?4.5:2.75,last?385:135,0,0,i,j]
 })
})
export function discovery(save,i){return save.depths?.[i]||{}}
export function vaultGoal(save,i){
 if(i>=12)return trialGoal(save,interior(i))
 if(i>=4)return hallGoal(save,i-4)
 const d=vaults[i],{cx,shrines}=layout(i),s=discovery(save,i)
 if(s.taken)return ['Return to '+d.village,cx,3.7]
 for(const j of [0,1])if(!(s.lit&(1<<j))){
   const guard=dungeonFoes[i*3+j]
   if(!(s.fallen&(1<<j)))return ['Defeat the '+d.wing[j]+' sentinel',guard[2],guard[3]]
   return ['Awaken '+d.wing[j],...shrines[j]]
 }
 if(!(s.fallen&4))return ['Defeat '+d.warden.split(',')[0],cx,-63]
 return ['Recover the '+d.relic,cx,-74]
}
export function chosenVault(save){
 const n=save.story?.vault
 if(vaults[n]&&!discovery(save,n).taken)return n
 for(const known of [true,false])for(let i=0;i<4;i++){
   const s=discovery(save,i)
   if(!s.taken&&(!known||s.known))return i
 }
 return 0
}
export const allRelics=save=>vaults.every((_,i)=>discovery(save,i).taken)
export const villageAt=(x,z)=>vaults.findIndex((_,i)=>Math.hypot(x-[-180,180,0,0][i],z-[0,0,180,-180][i])<24)

// A guard and a player in different aisles can see each other only if
// the segment between them clears both corners of the opening.
export function visibleInVault(e,p){
 const cx=vaultCenter(e.vault)
 if(Math.abs(p.x-cx)>(e.vault>=12?43:33))return false
 const limit=e.guard===2?-42:0
 const x=p.x-cx,u=e.pos.x-cx
 if(e.guard===2){
    if(p.z<=limit)return true
    if(Math.abs(x)>5.45)return false
    const f=(limit-p.z)/(e.pos.z-p.z)
    return Math.abs(x+(u-x)*f)<5.45
 }
 if(p.z<-41.6)return false
 const side=e.guard===0?-1:1
 if(x*side>=5.45)return Math.abs(p.z-e.z)<5.45
 const f=(5.45-x*side)/((u-x)*side)
 return Math.abs(p.z+(e.pos.z-p.z)*f-e.z)<5.45
}
