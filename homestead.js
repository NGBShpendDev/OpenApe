import {finishState} from './architecture.js'
import {maxLayoutRows} from './castle-layout.js'
// Cypress Rise shares the old 0–3 construction milestones with both directors.
export const tiers=['Open plot','Timber cottage','Stone hall','Crown keep']
export const shells=['Cabin','Hall','Keep']
export const homeCost=(level,discount)=>Math.max(1,[3,5,8,2][level]-Number(discount))
const plan=(id,name,tab,tier,cost,description,requirement='')=>({id,name,tab,tier,cost,description,requirement})
export const plans=[
 plan('Roost','Dragon den','Rooms',2,{logs:5,fish:2},'Nest, feeding jars and three targets. Play fetch or run a breath drill.'),
 plan('Arcade','Game lounge','Rooms',2,{logs:4,herbs:3},'Four cabinets and a pool table. Match the lights to win river pearls.'),
 plan('Kitchen','Copper kitchen','Rooms',1,{logs:2},'Turn two fish into four meals at the stove.'),
 plan('Library','Field library','Rooms',1,{logs:2,herbs:1},'Study a field guide for Construction XP.'),
 plan('Banquet','Supper table','Rooms',1,{logs:2,meals:1},'Share supper with your dragon to grow your bond.'),
 plan('Garden','Herb beds','Yard',1,{logs:2,herbs:1},'Plant three rows and harvest four herbs per crop.'),
 plan('Orchard','Cider orchard','Yard',1,{logs:3,herbs:2},'Pick fruit for two meals.'),
 plan('Apiary','Honey hives','Yard',1,{logs:2,herbs:2},'Collect honey to make a ward.','Garden'),
 plan('Forge','Garden smithy','Yard',1,{logs:4},'Work on weapons and outfits in your own armory.'),
 plan('Fountain','Wishing spring','Yard',2,{logs:3,pearls:1},'Draw a river pearl from the spring.'),
 plan('Beacon','Landing beacon','Yard',2,{logs:3,herbs:3},'Light the courtyard. Call your dragon to ride.'),
 plan('GardenGate','Vine pergola','Yard',1,{logs:2,herbs:1},'Frame the approach with climbing vines and lanterns.'),
 plan('Fence','Lantern fence','Yard',1,{logs:3},'Enclose the courtyard with cypress rails.'),
 plan('Rugs','Woven runners','Decor',1,{herbs:2},'Bring color to the timber floors.'),
 plan('Plants','Clay planters','Decor',1,{herbs:2},'Potted greens for the hall.'),
 plan('Lights','Festival lights','Decor',1,{logs:1,herbs:1},'String fifteen lanterns across the eaves.'),
 plan('Canopy','Canopy bed','Decor',1,{logs:2,herbs:1},'Carved posts and a crimson valance above your bed.'),
 plan('Chimes','Brass chimes','Decor',1,{logs:1},'Hang two sets of chimes at the door.'),
 plan('Study','Reading lamps','Decor',2,{logs:2},'A pair of illuminated reading stands.','Library'),
 plan('Banner','Rootbound standards','Legacy',2,{},'Hang the guardians’ colors on the far wall.','Rootbound'),
 plan('Treasury','Seal gallery','Legacy',2,{logs:2},'Display three jewel reliquaries behind the hearth.','Seals'),
 plan('Sanctum','Watch spires','Legacy',3,{logs:5},'Two stone watchtowers overlooking the marsh.','Guardians'),
 plan('Crown','Royal regalia','Legacy',3,{},'Dress the keep in purple silk and gold.','Crowned')
]
const byId=new Map(plans.map(o=>[o.id,o]))
export function initHome(save){
 save.house=Number.isInteger(save.house)?Math.max(0,Math.min(3,save.house)):0
 const data=save.homestead||{}
 const built=[...new Set(Array.isArray(data.built)?data.built:[])].filter(id=>byId.get(id)?.tier<=save.house)
 const hidden=built.filter(id=>Array.isArray(data.hidden)&&data.hidden.includes(id))
 const ready={}
 for(const [k,v] of Object.entries(data.ready||{}))if(Number.isFinite(v)&&v>save.worldTime&&v<=save.worldTime+300)ready[k]=v
 const style=data.style?{style:finishState(data.style)}:{}
 const layout=Array.isArray(data.layout)?{layout:data.layout.slice(0,maxLayoutRows)}:{}
 return save.homestead={built,hidden,ready,...style,...layout,best:Number.isInteger(data.best)?Math.max(0,Math.min(12,data.best)):0}
}
export function quote(save,item,discount=false){
 const {tier,cost,requirement:r,id}=item
 const price={...cost}
 if(price.logs&&discount)price.logs=Math.max(1,price.logs-1)
 let reason=''
 if(save.homestead.built.includes(id))reason='Built'
 else if(save.house<tier)reason='Needs '+tiers[tier].toLowerCase()
 else if(r==='Rootbound'&&!(save.seals&1))reason='Defeat the Rootbound'
 else if(r==='Guardians'&&(save.seals&3)!==3)reason='Defeat both guardians'
 else if(r==='Seals'&&save.seals!==7)reason='Collect all three seals'
 else if(r==='Crowned'&&!save.crowned)reason='Claim the Mudwater Crown'
 else if(byId.has(r)&&!save.homestead.built.includes(r))reason='Build '+byId.get(r).name.toLowerCase()
 else if(Object.entries(price).some(([k,n])=>!(save[k]>=n)))reason='Gather supplies'
 return {price,reason}
}
export function complete(save,item,discount){
 const {price,reason}=quote(save,item,discount)
 if(reason)return false
 for(const [k,v] of Object.entries(price))save[k]-=v
 save.homestead.built.push(item.id)
 return true
}
export function toggle(save,id){
 const {built,hidden}=save.homestead
 if(!built.includes(id))return
 if(hidden.includes(id))hidden.splice(hidden.indexOf(id),1)
 else hidden.push(id)
}
export function sections(tier,data,project){
 const parts=new Set(['Board'])
 if(!tier)return parts
 const key=tier===1?'Cabin':'Hall'
 for(const suffix of ['Floor','Front','Rear','West','East'])parts.add(key+suffix)
 parts.add(tier===3?'KeepRoof':key+'Roof')
 if(tier===3)parts.add('Pennant')
 for(const name of ['Bed','Hearth','Path'])parts.add(name)
 for(const id of [...data.built,project]){
   if(!id||data.hidden.includes(id))continue
   if(id==='Roost'||id==='Arcade'){
     for(const suffix of ['Floor','Front','Back','Roof','Gear','Dome'])parts.add(id+suffix)
   }else parts.add(id)
 }
 return parts
}
