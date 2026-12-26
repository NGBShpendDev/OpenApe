import {schools,magePiece} from './mages.js'
// Stable keys are shared by saves, Blender meshes, drop pools and item portraits.
export const slotNames={weapon:'Weapons',outfit:'Robes',helmet:'Wizard hats',chest:'Overrobes',gloves:'Gloves',boots:'Boots',ring:'Ring I',ring2:'Ring II',amulet:'Amulets'}
export const parts=['helmet','chest','gloves','boots','ring','amulet']
export const sockets=[...parts,'ring2']
export const baseSlot=k=>k==='ring2'?'ring':k
export const targetSlot=(gear,item)=>item.slot==='ring'&&(gear.ring2===item.id||gear.ring&&gear.ring!==item.id&&!gear.ring2)?'ring2':item.slot
export const orders=[
 {key:'reed',name:'Hartguard',land:'Lantern Mire',foes:'Mire Widows & Fen Vipers',weapon:'Stagthorn',kind:'Antler spear',
  level:1,tier:1,price:22,cloth:0x25785f,metal:0xe8ac5d,color:0x70ffbc,pair:{health:8},full:{guard:3},power:'Second wind',effect:'Restore 9 health on hit'},
 {key:'pyre',name:'Emberhorn',land:'Ashen Caldera',foes:'Coaljaw & Cinder Knights',weapon:'Kilnsplitter',kind:'Double axe',
  level:5,tier:3,price:86,cloth:0xa62919,metal:0xff9c3a,color:0xff6227,pair:{damage:4},full:{damage:5},power:'Flare',effect:'Deal 24 extra damage on hit'},
 {key:'rime',name:'Icebound',land:'Frostveil',foes:'Frostclaws & Rime Golems',weapon:'Winterspire',kind:'Crystal lance',
  level:5,tier:3,price:86,cloth:0x236cbe,metal:0xd9f1ff,color:0x58eeff,pair:{guard:3},full:{health:18},power:'Ice shell',effect:'Gain 30% damage reduction for 3s on hit'},
 {key:'bloom',name:'Petalwing',land:'Lumenwild',foes:'Mirecaps & Blight Oracles',weapon:'Willowkiss',kind:'Petal glaive',
  level:3,tier:2,price:54,cloth:0x682361,metal:0xf9c074,color:0xff96db,pair:{mana:2},full:{stamina:3},power:'Nectar',effect:'Restore 16 mana and stamina on hit'},
 {key:'eclipse',name:'Nightfall',land:'Eclipse Reach',foes:'Shade Imps & Eclipse Wardens',weapon:'Void crescent',kind:'Lunar halberd',
  level:9,tier:4,price:148,cloth:0x392877,metal:0xffdc87,color:0xc186ff,pair:{damage:5},full:{mana:3},power:'Soul harvest',effect:'Drain 15 health from the target on hit'}
]
export const orderByKey=Object.fromEntries([...orders,...schools].map(s=>[s.key,s]))
const styles={ashknight:1,hellhound:1,iceshard:2,frostclaw:2,bogfiend:3,thorncaller:3,dreadling:4,shadeguard:4}
export function regionFor(e){
 return orders[e.boss||(e.coast!=null?e.element:e.dungeon?e.vault+1:styles[e.id])||0]||orders[0]
}
const cost={helmet:1,chest:1.5,boots:.8,gloves:.85,ring:1.1,amulet:1.3,weapon:2}
const nouns=['Wizard Hat','War Robe','Gloves','Boots','Signet','Pendant']
export const additions=Object.fromEntries([...parts,'weapon'].map((slot,j)=>[slot,orders.map((s,index)=>{
 const t=s.tier,attack=[6,20,15,11,27][index]
 const stats=[
   {health:3+t,guard:t},{health:5+3*t,guard:t+1},{damage:t+1},{stamina:1+Math.floor(t/2),health:t+1},
   [{health:6},{damage:4},{guard:3},{mana:2},{damage:5,health:-3}][index],
   [{mana:1},{damage:5,mana:-1},{health:14},{stamina:2,mana:1},{damage:4,mana:2}][index],
   {damage:attack,...[{stamina:2},{stamina:3},{guard:5},{mana:3},{health:8}][index]}
 ][j]
 const price=Math.round(s.price*cost[slot])
 const exclusive=t===4&&['weapon','amulet','chest'].includes(slot)
 return {id:s.key+'-'+slot,slot,set:s.key,land:s.land,kind:j===6?s.kind:nouns[j],name:j===6?s.weapon:s.name+' '+nouns[j],
   tier:t,stats,level:s.level,price:exclusive?0:price,value:Math.ceil(price*.38),color:s.color,focus:1.012,
   source:s.foes,lore:exclusive?'Hunt in '+s.land+' for this treasure.':'Traded by the river guild and found in '+s.land+'.'}
})]))
for(const school of schools){
 for(const [slot,items] of Object.entries(additions)){
   items.push(magePiece(school,orderByKey[school.region],slot,cost[slot]))
 }
}
export const formatStats=stats=>Object.entries(stats).map(([key,n])=>(n>0?'+':'')+n+({damage:'% damage',health:' HP',guard:'% resist',mana:' mana/s',stamina:' stamina/s'})[key]).join(' · ')
export function setsFor(data){
 const counts={}
 for(const slot of [...sockets,'weapon']){
   const s=data[slot]?.split('-')[0]
   if(orderByKey[s])counts[s]=(counts[s]||0)+1
 }
 return Object.entries(counts).map(([s,count])=>({...orderByKey[s],count})).sort((a,b)=>b.count-a.count)
}
export function trigger(set,hit,hp,maxHp){
 if(!set||hit<=0)return
 if(set.proc)return {restore:0,bonus:0,shield:0,...set.proc,heal:Math.min(Math.max(0,maxHp-hp),set.proc.heal||0)}
 const heal=Math.min(Math.max(0,maxHp-hp),set.key==='reed'?9:set.key==='eclipse'?15:0)
 return {heal,bonus:set.key==='pyre'?24:set.key==='eclipse'?15:0,restore:set.key==='bloom'?16:0,shield:set.key==='rime'?3:0}
}
