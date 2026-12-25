import {additions,baseSlot,sockets,setsFor,regionFor,parts} from './tide.js'
import {allWeapons,vestments,loadout} from './art/armory/catalog.js'
import {skillNames,levelForXP} from './talents.js'

export const tiers=[
  {name:'Common',color:'#d9d6c9'},
  {name:'Uncommon',color:'#8ce891'},
  {name:'Rare',color:'#6ccaff'},
  {name:'Epic',color:'#ce95ff'},
  {name:'Legendary',color:'#ffbc52'}
]
export const slots={...additions,weapon:allWeapons,outfit:vestments}
export const supplyPrices={logs:3,herbs:2,fish:5,meals:8}
const prices={lotus:32,moth:135,silk:112,snow:155,ash:210}
export const maxForge=3
export const recipes={
  tideglass:{logs:3,herbs:2,fish:1},
  stormbell:{logs:6,herbs:4,ward:1},
  dusk:{logs:2,herbs:6,meals:2}
}
export function synergy({weapon,outfit}={}){
  if(outfit!=='dusk')return null
  if(weapon==='tideglass')return {name:'Moonrise',stats:{mana:2,stamina:2}}
  if(weapon==='stormbell')return {name:'Thunderhead',stats:{damage:5,guard:3}}
  return null
}
// Damage and guard are percentages. Recovery is per second, health is flat.
const spec={
  tideglass:[2,2,{damage:11,mana:2},'Craft in the travel pack'],
  stormbell:[3,5,{damage:22,guard:6,stamina:-2},'Craft in the travel pack'],
  dusk:     [3,4,{health:21,guard:7,stamina:5},'Craft in the travel pack'],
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
    if(item.set)return [item.id,{...item,rarity:tiers[item.tier]}]
    const [tier,level,stats,source]=spec[item.id]
    return [item.id,{...item,slot,tier,level,stats,source,price:prices[item.id]||0,value:[0,10,33,59,102][tier],rarity:tiers[tier]}]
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
export const ids=data=>{
  const {weapon,outfit}=loadout(data)
  const result={weapon:weapon.id,outfit:outfit.id}
  for(const k of sockets){
    const id=data?.[k]
    if(valid(id)&&gearCatalog[id].slot===baseSlot(k)&&!(k==='ring2'&&result.ring===id))result[k]=id
  }
  return result
}
export function createEquipment(save,skills,persist=()=>true){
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
  if(!Number.isSafeInteger(save.gold)||save.gold<0)save.gold=65
  const buyback=Array.isArray(previous?.buyback)?previous.buyback.filter(o=>valid(o?.id)&&Number.isInteger(o.rank)&&o.rank>=0&&o.rank<=maxForge).slice(0,8):[]
  const firstDrop=!!previous?.firstDrop||Object.hasOwn(owned,'lotus')||pending.includes('lotus')
  const state=save.equipment={owned,inherited,pending,buyback,firstDrop,misses:Math.min(4,Math.max(0,previous?.misses|0))}
  // Switching companions must never lock equipment earned with another dragon.
  const stableLevels=Object.values(save.dragonStable??{}).reduce((n,d)=>n+levelForXP(d.xp)-1,0)
  const level=()=>1+stableLevels+skillNames.reduce((n,key)=>n+skills.level(key)-1,0)
  const required=id=>inherited.includes(id)?1:gearCatalog[id].level
  const canWear=id=>valid(id)&&Object.hasOwn(owned,id)&&level()>=required(id)
  for(const key of ['weapon','outfit'])if(!canWear(equipped[key]))equipped[key]=slots[key][0].id
  for(const key of sockets)if(!canWear(equipped[key]))delete equipped[key]
  save.gear=equipped
  const usable=pair=>pair?.weapon&&pair.outfit&&!(pair.ring&&pair.ring===pair.ring2)&&
    Object.entries(pair).every(([k,id])=>canWear(id)&&gearCatalog[id].slot===baseSlot(k))
  const presets=state.presets=[0,1].map(i=>{
    const pair=previous?.presets?.[i]
    return usable(pair)?ids(pair):null
  })
  function remember(index){
    if(index!==0&&index!==1)return false
    presets[index]=ids(save.gear)
    persist()
    return true
  }

  function itemStats(id,rank=owned[id]){
    const item=gearCatalog[id],bonus={...item.stats}
    if(rank){
      if(item.slot==='weapon')bonus.damage=(bonus.damage||0)+rank*2
      else bonus.health=(bonus.health||0)+rank*4
    }
    return bonus
  }
  function totals(gear,previewId,previewRank){
    const result={damage:0,health:0,guard:0,mana:0,stamina:0}
    const checked=ids(gear)
    for(const id of Object.values(checked)){
      for(const [key,n] of Object.entries(itemStats(id,id===previewId?previewRank:owned[id])))result[key]+=n
    }
    for(const [key,n] of Object.entries(synergy(gear)?.stats||{}))result[key]+=n
    for(const s of setsFor(checked)){
      for(const bonus of [s.count>=2&&s.pair,s.count>=6&&s.full]){
        if(bonus)for(const [k,n] of Object.entries(bonus))result[k]+=n
      }
    }
    return result
  }
  let stats,active
  function refresh(){
    stats=totals(save.gear)
    active=setsFor(save.gear).filter(s=>s.count>=4)
  }
  refresh()
  function wearPair(pair){
    if(!usable(pair))return false
    save.gear=ids(pair)
    refresh()
    return true
  }
  function plan(id){
    if(!valid(id))return null
    const rank=owned[id]??-1
    if(rank>=maxForge)return null
    const cost=rank<0?recipes[id]:{logs:2+rank*2,herbs:1+rank,...(rank===2?{ward:1}:{})}
    if(!cost)return null
    const ready=Object.entries(cost).every(([k,n])=>Number.isFinite(save[k])&&save[k]>=n)
    return {cost,ready,rank:rank+1}
  }
  function forge(id,expectedRank){
    const job=plan(id)
    if(!job?.ready||job.rank!==expectedRank)return false
    for(const [key,n] of Object.entries(job.cost))save[key]-=n
    owned[id]=job.rank
    refresh()
    persist()
    return true
  }
  function equip(slot,id){
    if(id==null&&sockets.includes(slot)){
      const next={...save.gear}
      delete next[slot]
      return wearPair(next)
    }
    if(!canWear(id)||gearCatalog[id].slot!==baseSlot(slot))return false
    return wearPair({...save.gear,[slot]:id})
  }
  const held=id=>Object.hasOwn(owned,id)
  const value=(id,rank)=>gearCatalog[id].value+rank*7
  function sellBlock(id){
    if(!valid(id)||!held(id)||!gearCatalog[id].value||inherited.includes(id))return 'Bound'
    if(Object.values(save.gear).includes(id))return 'Equipped'
    if(presets.some(p=>p&&Object.values(p).includes(id)))return 'Saved loadout'
    return ''
  }
  function price(id,region){
    const item=gearCatalog[id]
    const discount=region>0&&item?.set===regionFor({boss:region}).key
    return Math.ceil((item?.price||0)*(discount ? .85 : 1))
  }
  function trade(mode,id,region){
    if(mode==='supplies'){
      if(!Object.hasOwn(supplyPrices,id)||!(save[id]>=1))return false
      save[id]--;save.gold+=supplyPrices[id]
    }else if(mode==='sell'){
      if(sellBlock(id))return false
      save.gold+=value(id,owned[id])
      buyback.unshift({id,rank:owned[id]})
      buyback.length=Math.min(8,buyback.length)
      delete owned[id]
    }else{
      if(!valid(id)||held(id)||!['buy','recover'].includes(mode))return false
      const index=buyback.findIndex(row=>row.id===id)
      const row=buyback[index]
      if(mode==='recover'&&!row)return false
      const amount=mode==='recover'?value(id,row.rank):price(id,region)
      if(!amount||save.gold<amount)return false
      save.gold-=amount
      owned[id]=mode==='recover'?row.rank:0
      if(id==='lotus')state.firstDrop=true
      if(mode==='recover')buyback.splice(index,1)
    }
    persist()
    return true
  }
  function regional(e,random){
    const pool=[...parts,'weapon'].map(k=>regionFor(e).key+'-'+k)
    const missing=pool.filter(k=>!held(k)&&!pending.includes(k))
    const choices=missing.length?missing:pool
    return choices[Math.floor(random()*choices.length)]
  }
  function spoils(e,random=Math.random){
    const boss=!!signature(e),elite=e.max>=180||e.dungeon
    const coins=boss?60:elite?14:6
    save.gold+=coins
    const drops=[]
    const id=roll(e,random)
    if(id)drops.push(id)
    if(boss){
      const reward=regional(e,random)
      pending.push(reward);drops.push(reward)
    }
    return {coins,drops}
  }
  function roll(e,random=Math.random){
    let id=signature(e)
    if(!id){
      const elite=e.max>=180||e.dungeon
      if(!state.firstDrop&&!held('lotus'))id='lotus'
      else if(state.misses<4&&random()>=(elite ? .55 : .25)){state.misses++;return null}
      else{
        const r=random()
        id=r<.71?regional(e,random):r<.76?['ember','frost','ash'][Math.floor(random()*3)]:
          r<.89?['silk','snow','moth'][Math.floor(random()*3)]:'lotus'
      }
      state.firstDrop=true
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
    refresh()
    return {item:gearCatalog[id],rank:owned[id],overflow}
  }
  return {price,trade,sellBlock,value,buyback,spoils,get gold(){return save.gold},get active(){return active},level,owned,required,canWear,totals,itemStats,equip,roll,collect,pending,plan,forge,presets,remember,wearPair,get stats(){return stats}}
}
