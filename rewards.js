import {income} from './wallet.js'
import {freeze,validate} from './items.js'

export const tables=freeze({
 field:{pool:[{id:'regional',weight:49},{id:'mage',weight:22},{id:'veteran',weight:5},{id:'fine',weight:13},{id:'lotus',weight:11}]},
 corpse:{pool:[{id:'scale',weight:7,min:1,max:3},{id:'tonic',weight:2},{id:'buckler',weight:1,when:{min_level:2}}]},
 boss:{guaranteed:[{id:'token'}],pool:[{id:'tonic',weight:3},{id:'pearls',weight:1,min:1,max:3}]},
 chest:{guaranteed:[{id:'mudmarks',min:25,max:50},{id:'pearls',min:2,max:4}],pool:[{id:'rucksack',weight:1},{id:'crate',weight:2}]},
 trail:{guaranteed:[{id:'herbs',min:2,max:4}]},
 guild:{guaranteed:[{id:'satchel'}]},
 botanist:{guaranteed:[{id:'sack'}]},
 builder:{guaranteed:[{id:'crate'}]},
 crown:{guaranteed:[{id:'rucksack'},{id:'token'}]},
 scout:{guaranteed:[{id:'buckler'}]}
})
export const rewards=freeze({
 level:{2:'guild',4:'botanist',8:'builder'},
 quest:{crown:'crown',ash:'builder',ice:'scout',wild:'botanist',night:'chest'},
 region:{ash:'trail',ice:'trail',wild:'trail',night:'trail'}
})
// One weighted choice per roll. Ineligible rows have zero weight. A null id
// represents an explicit chance of no item. Fixed quantities consume no RNG.
export function rollTable(table,player,random=Math.random){
 const rows=[],allowed=row=>!row.when||validate({requirements:{
   min_level:1,required_skill_levels:{},required_quest_ids:[],discovered_region_ids:[],...row.when
 }},player).ok
 const push=({id,min=1,max=min})=>{
   if(!Number.isSafeInteger(min)||!Number.isSafeInteger(max)||min<1||min>max)throw RangeError('Invalid loot quantity')
   if(id)rows.push({id,quantity:min===max?min:min+Math.floor(random()*(max-min+1))})
 }
 for(const row of table.guaranteed||[])if(allowed(row))push(row)
 const pool=(table.pool||[]).filter(allowed)
 const total=pool.reduce((n,row)=>{
   if(!Number.isFinite(row.weight)||row.weight<=0)throw RangeError('Invalid loot weight')
   return n+row.weight
 },0)
 for(let i=0;total&&i<(table.rolls??1);i++){
   let r=random()*total
   for(const row of pool)if((r-=row.weight)<0){push(row);break}
 }
 return rows
}
export const regions=['ash','ice','wild','night']
export function quests(save){
 return [...(save.crowned?['crown']:[]),...regions.filter((id,i)=>save.story?.complete&(1<<i))]
}
export function createRewards(inventory,player,random=Math.random,clock=Date.now){
 const {state}=inventory
 function spawn(kind,rows,pos,owner='hero',{priority=15000,ttl=120000}={}){
   const now=clock()
   const pile={id:state.next++,kind,rows,x:pos.x,z:pos.z,owner,priority:now+priority,
     expires:kind==='ground'?now+ttl:null}
   state.loot.push(pile)
   return pile
 }
 function cleanup(){
   const now=clock()
   for(let i=state.loot.length-1;i>=0;i--){
     const x=state.loot[i]
     if(x.expires!==null&&now>=x.expires)state.loot.splice(i,1)
   }
 }
 function nearby(pos,actor='hero',radius=12){
   cleanup()
   return state.loot.filter(x=>(x.owner===actor||clock()>=x.priority)&&Math.hypot(x.x-pos.x,x.z-pos.z)<=radius)
 }
 function take(pos,pileId,index,actor='hero'){
   let n=0
   for(const pile of nearby(pos,actor)){
     if(pileId!==undefined&&pile.id!==pileId)continue
     for(const [i,row] of pile.rows.entries()){
       if(index!==undefined&&i!==index)continue
       const left=grant(row,pile.kind==='chest'?'Vault chest':'Monster loot')
       n+=row.quantity-left
       row.quantity=left
     }
     pile.rows=pile.rows.filter(r=>r.quantity>0)
     if(!pile.rows.length)state.loot.splice(state.loot.indexOf(pile),1)
   }
   return n
 }
 function grant(row,source){
   if(row.id==='mudmarks')return inventory.pay(row.quantity,source)?0:row.quantity
   return inventory.add(row.id,row.quantity)
 }
 function once(key,table,pos){
   if(state.claims.includes(key))return false
   const rows=rollTable(tables[table],player(),random)
   if(pos)spawn('chest',rows,pos)
   else for(const row of rows)inventory.reserve(row.id,grant(row,'Quest reward'))
   state.claims.push(key)
   return true
 }
 function progress(){
   const p=player()
   for(const [n,table] of Object.entries(rewards.level))if(p.level>=Number(n))once('level:'+n,table)
   for(const id of p.quests){
     if(!rewards.quest[id])continue
     once('quest:'+id,rewards.quest[id])
     const key='payout:'+id
     if(!state.claims.includes(key)&&income[id]){
       const title={crown:'The Mudwater Crown',ash:'The Bellfounder',ice:'A Choir Under Ice',wild:'The Last Lantern',night:'The Hollow Sun'}
       if(inventory.pay(income[id],title[id]))state.claims.push(key)
     }
   }
 }
 function discover(id){
   if(!rewards.region[id]||state.regions.includes(id))return false
   state.regions.push(id)
   return once('region:'+id,rewards.region[id])
 }
 function kill(e,boss){
   const rows=rollTable(boss?tables.boss:tables.corpse,player(),random)
   if(boss)rows.push({id:'mudmarks',quantity:10+Math.floor(random()*11)})
   return spawn(boss?'corpse':'ground',rows,e.pos)
 }
 return {spawn,nearby,cleanup,take,kill,discover,progress,once}
}
