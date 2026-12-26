// Keep cosmetics separate from inventory slots, item stats and set counts.
import {vestments} from './art/armory/catalog.js'
import {orderByKey} from './tide.js'

export const accessories={helmet:'Wizard hat',gloves:'Gloves',boots:'Boots'}
export const styleSlots={robe:'Robe',...accessories}
export const styleSlot=slot=>slot==='chest'||slot==='outfit'?'robe':slot
export const cuts=Object.fromEntries([...vestments,...Object.values(orderByKey)].map(item=>[item.key||item.id,item]))
export const validDye=value=>typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value)
export function appearance(input){
  const look={}
  for(const slot of Object.keys(styleSlots)){
    const key=input?.[slot]
    if(typeof key==='string'&&((slot!=='robe'&&key==='match')||Object.hasOwn(cuts,key)))look[slot]=key
  }
  if(validDye(input?.color))look.color=input.color.toLowerCase()
  return look
}
export function accessoryKey(gear,slot,look){
  const robe=look?.robe||gear?.chest?.split('-')[0]||gear?.outfit||'wanderer'
  if(slot==='robe')return robe
  const pin=look?.[slot]
  const key=pin==='match'?robe:pin||gear?.[slot]?.split('-')[0]||robe
  return Object.hasOwn(cuts,key)?key:'wanderer'
}
export function unlocks(key,slot){
  if(slot==='robe')return [cuts[key]?.key?key+'-chest':key]
  return cuts[key]?.key?[key+'-'+slot,key+'-chest']:[key]
}
