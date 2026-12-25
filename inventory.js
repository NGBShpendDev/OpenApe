import {transact} from './wallet.js'
import {supplies,tradeable,validate} from './items.js'

const empty=n=>Array(n).fill(null)
const accepts=(bag,item)=>!bag.accepts||bag.accepts.some(x=>x===item.tag||x===item.category)
const bound=item=>['bind_on_pickup','quest_locked'].includes(item.bind_rule)
const matching=(a,b)=>a.template_id===b.template_id&&a.is_bound===b.is_bound
export function createInventory(save,items,player){
 let onGearChange=()=>{}
 const fresh=!save.inventory
 const state=save.inventory??={version:1,next:1,pack:empty(28),bags:empty(2),bank:empty(112),worn:{},unclaimed:[],regions:[],claims:[],loot:[]}
 const {pack,bags,bank,worn,unclaimed}=state
 function instance(id,quantity=1,is_bound=false){
   return {instance_id:state.next++,template_id:id,quantity,is_bound:bound(items[id])||is_bound}
 }
 const carried=()=>[pack,...bags.filter(Boolean).map(b=>b.slots)]
 const find=(id,lists=carried())=>lists.flat().find(x=>x?.template_id===id)
 const count=id=>carried().reduce((total,list)=>total+list.reduce((n,x)=>n+(x?.template_id===id?x.quantity:0),0),0)
 function destinations(item,skip){
   const allowed=bags.filter(b=>b&&b.slots!==skip&&accepts(items[b.item.template_id],item))
   const specialty=allowed.filter(b=>items[b.item.template_id].accepts)
   // Prefer a narrow filter over a general material bag.
   specialty.sort((a,b)=>Number(items[b.item.template_id].accepts.includes(item.tag))-Number(items[a.item.template_id].accepts.includes(item.tag)))
   return [...specialty.map(b=>b.slots),pack,...allowed.filter(b=>!items[b.item.template_id].accepts).map(b=>b.slots)]
 }
 // A full transfer keeps the instance id. A split allocates a new id for each
 // transferred fragment, leaving the original id on the source remainder.
 function place(stack,lists){
   const item=items[stack.template_id]
   let left=stack.quantity
   if(item.stackable)for(const list of lists)for(const x of list){
     if(!x||!matching(x,stack))continue
     const n=Math.min(item.max_stack-x.quantity,left)
     x.quantity+=n;left-=n
     if(!left)return 0
   }
   for(const list of lists)for(let i=0;i<list.length;i++){
     if(list[i])continue
     const n=Math.min(left,item.max_stack)
     list[i]={...stack,quantity:n,instance_id:n===left?stack.instance_id:state.next++}
     left-=n
     if(!left)return 0
   }
   return left
 }
 function add(id,n=1,is_bound=false){
   if(!Object.hasOwn(items,id)||!Number.isSafeInteger(n)||n<1)throw RangeError('Invalid grant '+id)
   const t=items[id]
   // Armory ranks are unique per design. Direct table grants retain extras
   // in their source. The equipment drop path handles duplicate reinforcement.
   if(t.gear&&find(id,[Object.values(worn),bank,...carried()]))return n
   const amount=t.gear?1:n
   const left=place(instance(id,amount,is_bound),destinations(t))
   if(t.gear&&!left)onGearChange()
   return n-amount+left
 }
 function reserve(id,n){
   if(!n)return
   const row=unclaimed.find(x=>x.id===id)
   if(row)row.quantity+=n
   else unclaimed.push({id,quantity:n})
 }
 function take(id,n=1,selling=false,selected=null){
   if(!Number.isSafeInteger(n)||n<=0)return false
   const rows=[]
   let needed=n
   for(const list of carried())for(const [i,x] of list.entries()){
     if(selected&&x!==selected||x?.template_id!==id||selling&&!tradeable(items[id],x))continue
     const part=Math.min(needed,x.quantity)
     rows.push([list,i,part]);needed-=part
     if(!needed){
       for(const [a,j,k] of rows)if(!(a[j].quantity-=k))a[j]=null
       if(items[id].gear)onGearChange()
       return true
     }
   }
   return false
 }
 function move(from,i,to,n=from?.[i]?.quantity){
   const x=from?.[i]
   if(!x||from===to||!Number.isSafeInteger(n)||n<1||n>x.quantity)return 0
   const item=items[x.template_id]
   const bag=bags.find(b=>b&&b.slots===to)
   if(to&&to!==bank&&(!bag||!accepts(items[bag.item.template_id],item)))return 0
   const part=n===x.quantity?x:{...x,quantity:n,instance_id:state.next++}
   const left=place(part,to?[to]:destinations(item,from))
   const moved=n-left
   if(x.quantity>moved)x.quantity-=moved
   else from[i]=null
   if(moved&&item.gear)onGearChange()
   return moved
 }
 function depositMaterials(){
   let n=0
   for(const list of carried())for(const [i,x] of list.entries())if(x&&items[x.template_id].category==='material')n+=move(list,i,bank)
   return n
 }
 function bagSwap(index,from=null,i=null){
   if(!Number.isInteger(index)||index<0||index>=bags.length)return false
   const old=bags[index],next=from?.[i],t=items[next?.template_id]
   if(from&&(!carried().includes(from)||t?.category!=='container'||!validate(t,player()).ok))return false
   if(!next&&!old)return false
   const contents=old?.slots.filter(x=>x&&x!==next)||[]
   if(contents.length>(t?.capacity||0)||contents.some(x=>!accepts(t,items[x.template_id])))return false
   if(old&&(!from||from===old.slots)){
     const outside=destinations(items[old.item.template_id],old.slots)
     if(place(old.item,outside))return false
   }
   if(next){
     from[i]=from===old?.slots?null:old?.item??null
     if(t.bind_rule==='bind_on_equip')next.is_bound=true
     bags[index]={item:next,slots:[...contents,...empty(t.capacity-contents.length)]}
   }else bags[index]=null
   return true
 }
 // Stage the entire swap, including both hands, before binding any piece.
 function wear(target,check,selection={}){
   const ids=Object.values(target)
   if(new Set(ids).size!==ids.length)return false
   const next={},lists=destinations({category:'armor'}),copies=lists.map(a=>a.slice())
   if(items[target.main_hand]?.two_handed&&target.off_hand)return false
   for(const [slot,id] of Object.entries(target)){
     if(!check(id,slot).ok)return false
     const chosen=selection[slot]
     let x=Object.values(worn).find(v=>v.template_id===id&&(!chosen||v===chosen))
     if(!x){
       x=chosen??find(id,copies)
       if(x&&(x.template_id!==id||!copies.some(list=>list.includes(x))))return false
       if(!x)return false
       const list=copies.find(a=>a.includes(x))
       list[list.indexOf(x)]=null
     }
     next[slot]=x
   }
   for(const x of Object.values(worn))if(!Object.values(next).includes(x)&&place(x,copies))return false
   lists.forEach((a,i)=>a.splice(0,a.length,...copies[i]))
   for(const k of Object.keys(worn))delete worn[k]
   for(const [slot,x] of Object.entries(next)){
     if(items[x.template_id].bind_rule==='bind_on_equip')x.is_bound=true
     worn[slot]=x
   }
   return true
 }
 // Existing recipes, HUD and companion code read/write these fields. Serialized
 // counters remain readable by the slot picker, but the slots own the quantities.
 for(const id of supplies){
   if(fresh&&Number.isSafeInteger(save[id])&&save[id]>0)reserve(id,add(id,save[id]))
   Object.defineProperty(save,id,{enumerable:true,configurable:true,get:()=>count(id),set(n){
     if(!Number.isSafeInteger(n)||n<0)throw RangeError('Invalid '+id+' balance')
     const change=n-count(id)
     if(change>0)reserve(id,add(id,change))
     if(change<0)take(id,-change)
   }})
 }
 function sort(list){
   if(list!==bank&&!carried().includes(list))return false
   const rank=['weapon','armor','container','consumable','material','quest_item','junk']
   const compare=(a,b)=>rank.indexOf(a.category)-rank.indexOf(b.category)||a.name.localeCompare(b.name)
   const rows=list.filter(Boolean).sort((a,b)=>compare(items[a.template_id],items[b.template_id])||Number(a.is_bound)-Number(b.is_bound))
   list.fill(null)
   for(const row of rows)place(row,[list])
   return true
 }
 return {sort,pay:(n,source)=>transact(save,n,source),setGearListener:fn=>onGearChange=fn,fresh,state,items,instance,add,find,count,take,reserve,carried,wear,bagSwap,depositMaterials,
   deposit:(list,i,n)=>carried().includes(list)?move(list,i,bank,n):0,
   withdraw:(i,n)=>move(bank,i,null,n),
   store:(list,i,b,n)=>bags[b]&&carried().includes(list)?move(list,i,bags[b].slots,n):0,
   retrieve:(b,i,n)=>move(bags[b]?.slots,i,null,n)}
}
