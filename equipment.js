import {weapons,vestments,loadout} from './art/armory/catalog.js'
import {skillNames,levelForXP} from './talents.js'

export const tiers=[
  {name:'Common',color:'#d9d6c9'},
  {name:'Uncommon',color:'#8ce891'},
  {name:'Rare',color:'#6ccaff'},
  {name:'Epic',color:'#ce95ff'},
  {name:'Legendary',color:'#ffbc52'}
]
export const slots={weapon:weapons,outfit:vestments}
export const maxForge=3
// Damage and guard are percentages. Recovery is per second, health is flat.
const spec={
  mire:     [0,1,{},'Starting staff'],
  lotus:    [1,1,{damage:7,mana:1},'Marsh creatures'],
  moth:     [2,3,{damage:12,mana:3,stamina:-2},'Mother Silt or Orrus'],
  ember:    [3,6,{damage:26,mana:-2,stamina:4},'Vulkran or Kett'],
  frost:    [3,7,{damage:19,mana:4,guard:4},'Veyra'],
  orrery:   [4,10,{damage:32,mana:3,stamina:-3},'Mordane'],
  wanderer: [0,1,{},'Starting outfit'],
  silk:     [2,3,{health:12,guard:5,stamina:4},'The Rootbound or Var'],
  snow:     [2,4,{health:18,guard:8,mana:2},'Eira or elite enemies'],
  ash:      [3,5,{health:30,guard:14,stamina:-3},'Gravemaw or Nyx']
}
export const gearCatalog=Object.fromEntries(Object.entries(slots).flatMap(([slot,items])=>
  items.map(item=>{
    const [tier,level,stats,source]=spec[item.id]
    return [item.id,{...item,slot,tier,level,stats,source,rarity:tiers[tier]}]
  })
))
const guardians={1:'silk',2:'moth',4:'ash'}
const bosses=['ember','frost','moth','orrery']
const wardens=['ember','snow','silk','ash']
export function signature(e){
  return guardians[e.seal]||bosses[e.boss-1]||(e.dungeon&&e.guard===2?wardens[e.vault]:null)
}
const valid=id=>Object.hasOwn(gearCatalog,id)
const records=()=>({mire:0,wanderer:0})
const ids=data=>{
  const {weapon,outfit}=loadout(data)
  return {weapon:weapon.id,outfit:outfit.id}
}
export function createEquipment(save,skills){
  const previous=save.equipment,owned=records(),inherited=[]
  const equipped=ids(save.gear)
  if(previous){
    for(const [id,n] of Object.entries(previous.owned||{})){
      if(valid(id)&&Number.isInteger(n)&&n>=0)owned[id]=Math.min(n,maxForge)
    }
    for(const id of Object.keys(owned))if(previous.inherited?.includes?.(id))inherited.push(id)
  }else{
    // Old saves had no collection. Preserve worn items and one-time victories.
    for(const id of Object.values(equipped)){
      if(!(id in owned))inherited.push(id)
      owned[id]=0
    }
    for(const [bit,id] of Object.entries(guardians))if(save.seals&bit)owned[id]=0
    bosses.forEach((id,i)=>{if(save.bosses&(1<<i))owned[id]=0})
    wardens.forEach((id,i)=>{if(save.depths?.[i]?.fallen&4)owned[id]=0})
  }
  const pending=Array.isArray(previous?.pending)?previous.pending.filter(valid):[]
  const state=save.equipment={owned,inherited,pending,misses:Math.min(4,Math.max(0,previous?.misses|0))}
  // Switching companions must never lock equipment earned with another dragon.
  const stableLevels=Object.values(save.dragonStable??{}).reduce((n,d)=>n+levelForXP(d.xp)-1,0)
  const level=()=>1+stableLevels+skillNames.reduce((n,key)=>n+skills.level(key)-1,0)
  const required=id=>inherited.includes(id)?1:gearCatalog[id].level
  const canWear=id=>valid(id)&&Object.hasOwn(owned,id)&&level()>=required(id)
  for(const key of Object.keys(slots))if(!canWear(equipped[key]))equipped[key]=slots[key][0].id
  save.gear=equipped

  function totals(gear){
    const result={damage:0,health:0,guard:0,mana:0,stamina:0}
    for(const id of Object.values(ids(gear))){
      const item=gearCatalog[id]
      for(const [key,n] of Object.entries(item.stats))result[key]+=n
      if(item.slot==='weapon')result.damage+=(owned[id]||0)*2
      else result.health+=(owned[id]||0)*4
    }
    return result
  }
  let stats=totals(save.gear)
  function equip(slot,id){
    if(!canWear(id)||gearCatalog[id].slot!==slot)return false
    save.gear={...save.gear,[slot]:id}
    stats=totals(save.gear)
    return true
  }
  function roll(e,random=Math.random){
    let id=signature(e)
    if(!id){
      const elite=e.max>=180||e.dungeon
      if(!('lotus' in owned)&&!pending.includes('lotus'))id='lotus'
      else if(state.misses<4&&random()>=(elite ? .55 : .25)){state.misses++;return null}
      else{
        const r=random()
        id=r<.01?'orrery':r<.08?['ember','frost','ash'][Math.floor(random()*3)]:
          r<(elite ? .64 : .32)?['silk','snow','moth'][Math.floor(random()*3)]:'lotus'
      }
      state.misses=0
    }
    pending.push(id)
    return id
  }
  function collect(id){
    const index=pending.indexOf(id)
    if(index<0)return null
    pending.splice(index,1)
    const before=owned[id]??-1
    const overflow=before===maxForge
    if(overflow)save.ward=(save.ward||0)+1
    else owned[id]=before+1
    stats=totals(save.gear)
    return {item:gearCatalog[id],rank:owned[id],overflow}
  }
  return {level,owned,required,canWear,totals,equip,roll,collect,pending,get stats(){return stats}}
}
