// Cypress Rise keeps bulk produce in its own stores. The bag, workshop and purse
// remain authoritative for their existing items, including inventory overflow.
import {socket} from './items.js'
import {day,readTime} from './calendar.js'
import {transact} from './wallet.js'
import {weights} from './biomes.js'

export const regions=['Lantern Mire','Ashen Caldera','Frostveil','Lumenwild','Eclipse Reach']
export const seasons=['Spring','Summer','Autumn','Winter']
export const season=s=>Math.floor(readTime(s.worldTime)/day)%4
export const crops={
 grain:['Sun barley',1,60,2,'Grain'],flax:['River flax',1,85,0,'Flax'],
 berry:['Fireberry',2,110,1,'Berry'],lotusBud:['Moon lotus',4,145,3,'LotusBloom']
}
export const names={
 gold:'Mudmarks',ore:'Bog iron',crystal:'Star crystal',resin:'Amber resin',scale:'Silver scale',fiber:'Rush fibre',
 emberSalt:'Ember salt',ice:'Frost quartz',heartwood:'Heartwood',dust:'Eclipse dust',
 ingot:'Iron bar',steel:'Star steel',oil:'Reed oil',tonic:'Dew tonic',dye:'Lake dye',silkRoll:'Brocade',
 linen:'Linen',bread:'Barley loaf',pie:'Berry tart',feast:'Festival supper',fine:'Prize produce',
 sigil:'Sun sigil',rune:'Moon rune',thread:'Thread',boards:'Cured timber',haft:'Carved haft',
 pick:'Ore pick',axe:'Forester’s axe',sickle:'Herb sickle',rod:'Reel rod',hoe:'Seed drill',charm:'Harvest charm',
 provisions:'Rations',compost:'Compost',essence:'Astral essence',glass:'Lens glass',bannerSilk:'Royal silk',
 ...Object.fromEntries(Object.entries(crops).map(([k,c])=>[k,c[0]]))
}
export const label=k=>names[k]||k[0].toUpperCase()+k.slice(1)
export const describe=bag=>Object.entries(bag).map(([k,n])=>n+' '+label(k)).join(' · ')
export const craftsman={
 Woodworking:['Desk','Desk or joiner’s bench','Joiner'],
 Blacksmithing:['Smithhall','Foundry or garden smithy','Forge'],
 Tailoring:['Loom','Brocade loom'],Alchemy:['Alembic','Copper alembic','Elixirs'],
 Cooking:['Kitchen','Copper kitchen or fireplace','Inglenook'],
 Enchanting:['Runestone','Enchanting stone or astral tower','Moonspire']
}
// [output, quantity, materials, mastery required]. Tools are permanent unlocks.
export const recipes={
 Woodworking:[
  ['boards',2,{logs:2}],['haft',2,{boards:1}],['rod',1,{haft:1,thread:1}],['compost',3,{herbs:2,logs:1}],
  ['axe',1,{haft:1,ingot:1},2],['hoe',1,{haft:1,steel:1},3],['planks',6,{boards:2,resin:1},3]],
 Blacksmithing:[
  ['ingot',2,{ore:3}],['pick',1,{ingot:1,logs:1}],['sickle',1,{ingot:1,haft:1}],
  ['steel',2,{ingot:2,crystal:1},2],['fittings',4,{ingot:2,oil:1},2],['glass',2,{ice:1,emberSalt:1},3]],
 Tailoring:[
  ['thread',3,{fiber:2}],['thread',4,{flax:2}],['linen',2,{thread:4}],['silkRoll',1,{linen:1,dye:1},2],
  ['charm',1,{silkRoll:1,scale:2},3],['bannerSilk',1,{silkRoll:1,dust:1,essence:1},4]],
 Alchemy:[
  ['oil',2,{herbs:2}],['dye',2,{berry:1,herbs:1}],['tonic',2,{oil:1,herbs:2}],
  ['ward',2,{tonic:1,scale:1},2],['essence',1,{lotusBud:1,crystal:1},3],['essence',1,{fine:2,tonic:1},3]],
 Cooking:[
  ['bread',3,{grain:2}],['provisions',2,{bread:1}],['pie',1,{grain:1,berry:1}],
  ['meals',2,{fish:1,bread:1},2],['feast',1,{pie:1,fish:1,herbs:1},2],['feast',1,{fine:1,bread:2},3]],
 Enchanting:[
  ['sigil',1,{crystal:1,herbs:1}],['rune',1,{sigil:1,scale:1}],['panes',3,{glass:1,sigil:1},2],
  ['pearls',2,{rune:1,tonic:1},2],['rune',3,{essence:1,dust:1},3],['ward',5,{sigil:1,bannerSilk:1},4]]
}
const tools=['pick','axe','rod','sickle','hoe','charm']
const carried=['logs','fish','meals','pearls','herbs','ward','gold']
const parts=['planks','panes','fittings']
const container=(s,k)=>carried.includes(k)?s:parts.includes(k)?s.construction.parts:s.settlement.stock
const count=n=>Number.isSafeInteger(n)&&n>0?n:0
export const have=(s,k)=>count(container(s,k)[k])
export const shortage=(s,cost)=>Object.fromEntries(Object.entries(cost).filter(([k,n])=>have(s,k)<n).map(([k,n])=>[k,n-have(s,k)]))
export function exchange(s,cost,gains={},title='Cypress Rise'){
 if(Object.keys(shortage(s,cost)).length)return false
 if(cost.gold&&!transact(s,-cost.gold,title))return false
 for(const [k,n] of Object.entries(cost))if(k!=='gold')container(s,k)[k]-=n
 for(const [k,n] of Object.entries(gains)){
   if(k==='gold')transact(s,n,title)
   else container(s,k)[k]=have(s,k)+n
 }
 return true
}
export const people=['Iris','Tomas','Fenn','Oona','Will','Kit']
export const jobs={
 Grower:['Allotment','Garden','2 rations per shift + 1 barley every 4 shifts'],
 Sawyer:['Desk','Joiner','1 cured timber every 2 shifts'],
 Miner:['Smithhall','Forge','1 bog iron per shift'],
 Weaver:['Loom',null,'1 linen every 2 shifts'],
 Merchant:['Bazaar',null,'2 Mudmarks per shift + export proceeds'],
 Scholar:['Moonspire','Library','1 star crystal every 4 shifts']
}
export const shift=120
export const marketPeriod=240
// Keep the original timestamp epoch for pre-balance market entries and shifts.
// A rest advances seasons and planted crops without paying for unattended shifts.
export const workTime=s=>readTime(s.worldTime)-(s.settlement?.rested||0)
export function passTime(s,to){
 if(!Number.isFinite(to)||to<=s.worldTime)return
 if(s.settlement)s.settlement.rested=to-workTime(s)
 s.worldTime=to
}
const watch=s=>Math.floor(workTime(s)/shift)
const tick=s=>Math.floor(workTime(s)/marketPeriod)
export function initSettlement(s){
 const old=s.settlement||{}
 const dict=o=>o&&typeof o==='object'&&!Array.isArray(o)?o:{}
 const counts=o=>Object.fromEntries(Object.entries(dict(o)).filter(([k,n])=>/^[a-z][a-zA-Z]+$/i.test(k)&&count(n)))
 const rested=Number.isFinite(old.rested)?Math.min(readTime(s.worldTime),Math.max(0,old.rested)):0
 const now=Math.floor((readTime(s.worldTime)-rested)/shift)
 const rows=Array.isArray(old.fields)?old.fields.slice(0,8):[]
 const fields=rows.map(f=>f?.dug&&(!f.crop||Object.hasOwn(crops,f.crop))?f:{})
 const workers=(Array.isArray(old.workers)?old.workers:[]).slice(0,people.length).map(j=>Object.hasOwn(jobs,j)?j:'Idle')
 return s.settlement={rested,paid:workers.map((_,i)=>counts(old.paid?.[i])),craftProgress:counts(old.craftProgress),stock:counts(old.stock),xp:counts(old.xp),workers,fields,
   treasury:count(old.treasury),repute:count(old.repute),clock:Math.min(now,count(old.clock??now)),
   mood:count(old.mood),routes:regions.map((_,i)=>!i||!!old.routes?.[i]),markets:dict(old.markets),
   plans:counts(old.plans),lamps:old.lamps!==false,vault:counts(old.vault),exhibit:old.exhibit==='bannerSilk'?'bannerSilk':old.exhibit==='crystal'?'crystal':'',
   exportOrder:old.exportOrder&&regions[old.exportOrder.region]&&Object.hasOwn(cargo,old.exportOrder.good)?old.exportOrder:null,
   shipments:count(old.shipments),mined:dict(old.mined)}
}
export function facilities(rows){
 const all={}
 for(const o of rows)if(!o.stored)all[o.type]=(all[o.type]||0)+1
 return all
}
export const capacity=f=>Math.min(6,(f.Croft||0)*2+(f.Manor||0)*3+(f.FourPoster||0))
export const beds=f=>Math.min(8,(f.Allotment||0)+(f.Garden?2:0))
export const mastery=(s,k)=>Math.min(10,1+Math.floor(Math.sqrt(count(s.settlement.xp[k])/30)))
function train(s,k,xp){s.settlement.xp[k]=count(s.settlement.xp[k])+xp}
export function recipe(s,f,profession,i){
 const spec=recipes[profession]?.[i]
 if(!spec)return
 const [key,n,cost,need=1]=spec,[station,hint,alternate]=craftsman[profession]
 const rank=mastery(s,profession),missing=describe(shortage(s,cost))
 const tool=tools.includes(key)
 const quality=rank>=6?2:rank>=3?1:0
 // Save fractional progress by product. A cheap craft cannot charge up
 // a different recipe, and several processing stages no longer double output.
 const step=n>1&&!tool?[0,2,3][quality]:0
 const progress=(s.settlement.craftProgress[key]||0)+step
 const gains={[key]:n+Number(progress>=12)}
 const reason=tool&&have(s,key)?'Owned':!f[station]&&!f[alternate]?hint:rank<need?'Rank '+need:missing?'Need '+missing:''
 return {key,quality,cost,gains,reason,progress,step}
}
export function craft(s,f,profession,i){
 const j=recipe(s,f,profession,i)
 if(!j||j.reason||!exchange(s,j.cost,j.gains))return false
 if(j.step)s.settlement.craftProgress[j.key]=j.progress%12
 train(s,profession,20)
 return describe(j.gains)
}
export function fieldStatus(s,f){
 if(!f?.dug)return {stage:'Untilled',growth:0}
 if(!f.crop)return {stage:'Prepared',growth:0}
 if(f.water==null)return {stage:'Dry seed',growth:0}
 const elapsed=Math.max(0,s.worldTime-f.water),growth=Math.min(1,elapsed/f.duration)
 return {growth,seconds:Math.ceil(Math.max(0,f.duration-elapsed)),stage:growth===1?'Ripe':growth>=.65?'Flowering':growth>=.25?'Growing':'Sprouting'}
}
export function growTime(s,crop){
 const [,,duration,best]=crops[crop]
 const experience=1-.025*Math.max(0,mastery(s,'Farming')-4)
 return Math.round(duration*(best===season(s)?.72:1)*(have(s,'hoe')?.75:1)*experience)
}
export function harvest(s,field){
 const rank=mastery(s,'Farming')
 const grade=Number(!!field.suited)+Number(!!field.fed)
 const staple=field.crop==='grain'||field.crop==='flax'
 // The prize portion is separate from the edible crop. Mastery and the
 // charm extend the staple harvest without multiplying rare ingredients.
 const base=field.crop==='lotusBud'?1:2
 const bonus=(staple&&rank>=5)||(have(s,'charm')>0&&field.crop!=='lotusBud')
 const gains={[field.crop]:base+Number(grade>0)+Number(!!bonus),...(grade===2?{fine:1}:{})}
 return {gains,grade:['Standard','Fine','Prized'][grade],xp:40+5*grade}
}
export function farm(s,f,index,action){
 const a=s.settlement
 if(!Number.isInteger(index)||index<0||index>=beds(f))return false
 const field=a.fields[index]??={}
 const {growth}=fieldStatus(s,field)
 if(action==='till'&&!field.dug){field.dug=true;return 'Soil prepared'}
 if(!field.dug)return false
 if(!field.crop&&Object.hasOwn(crops,action)){
   const [name,need,,best]=crops[action]
   if(mastery(s,'Farming')<need||!exchange(s,{herbs:1}))return false
   const suited=best===season(s)
   Object.assign(field,{crop:action,suited,duration:growTime(s,action)})
   return name+' planted'
 }
 if(action==='feed'&&!field.fed&&growth<1&&exchange(s,{compost:1})){field.fed=true;return 'Compost worked in'}
 if(!field.crop)return false
 if(action==='water'&&field.water==null){field.water=s.worldTime;return 'Soil watered'}
 if(action==='harvest'&&growth===1){
   const {gains,grade,xp}=harvest(s,field)
   exchange(s,{},gains);train(s,'Farming',xp);a.fields[index]={}
   return grade+' harvest · '+describe(gains)+' · +'+xp+' XP'
 }
 return false
}
export const regional=['resin','emberSalt','ice','heartwood','dust']
export function district(x,z){
 const w=weights(x,z),peak=Math.max(...w)
 return peak>.3?w.indexOf(peak)+1:0
}
export const trades={mining:['pick','ore'],woodcutting:['axe','resin'],foraging:['sickle','fiber'],fishing:['rod','scale']}
export function gather(s,kind,site,perfect,level){
 const [tool,k]=trades[kind],rank=mastery(s,kind),bonus=!!have(s,tool)
 const gains={[k]:1+Number(bonus)+Number(level>=8||rank>=3)}
 const region=district(site.x,site.z)
 if(region)gains[regional[region]]=1+Number(perfect)
 if(site.rare||perfect||bonus&&rank>=3)gains.crystal=site.rare?3:1
 exchange(s,{},gains);train(s,kind,15)
 return describe(gains)
}
export function jobSlots(f,j){
 const [a,b]=jobs[j]
 return (f[a]||0)+(f[b]||0)
}
export function working(s,f,i){
 const a=s.settlement,j=a.workers[i]
 return i<capacity(f)&&jobs[j]&&a.workers.slice(0,i).filter(v=>v===j).length<jobSlots(f,j)
}
export function granary(s,f){
 const workers=s.settlement.workers.filter((_,i)=>working(s,f,i))
 const rationCost=workers.length
 const net=workers.filter(j=>j==='Grower').length*2-rationCost
 const stock=have(s,'provisions')
 const remaining=stock<rationCost?0:net>=0?Infinity:1+Math.floor((stock-rationCost)/-net)
 return {rationCost,net,remaining}
}
export function settle(s,f){
 const a=s.settlement,to=watch(s)
 if(to<=a.clock)return
 const active=a.workers.map((_,i)=>i).filter(i=>working(s,f,i))
 // Bound catch-up even if a save has a damaged clock.
 for(let t=Math.max(to-48,a.clock)+1;t<=to&&active.length;t++){
   if(!exchange(s,{provisions:active.length}))continue
   const happy=a.mood>=t
   for(const i of active){
     const j=a.workers[i],paid=a.paid[i]??={}
     // Only completed, provisioned shifts count. Keep partial job progress
     // when a resident moves posts, even over a save or a missed meal.
     const done=paid[j]=count(paid[j])+1
     paid.total=count(paid.total)+1
     if(j==='Merchant'){
       a.treasury+=2
       // At most one consignment per merchant. Quote at this shift, including
       // earlier shipments, so batched updates match individual ticks.
       const order=a.exportOrder
       if(order&&a.routes[order.region]&&have(s,order.good)){
         const {region,good}=order,when=Math.floor(t*shift/marketPeriod)
         const q=quote(s,region,good,when)
         if(q.stock<15&&q.sell>=exportMinimum(region,good)&&exchange(s,{[good]:1})){
           a.treasury+=q.sell;a.shipments++
           setStock(s,region,good,q.stock+1,when)
         }
       }
     }
     else exchange(s,{},({
       Grower:done%4?{provisions:2}:{provisions:2,grain:1},
       Sawyer:done%2?{}:{boards:1},Miner:{ore:1},
       Weaver:done%2?{}:{linen:1},Scholar:done%4?{}:{crystal:1}
     })[j])
     a.treasury+=Number(paid.total%2===0)+Number(happy)
   }
 }
 a.clock=to
}
export function invite(s,f){
 const a=s.settlement,i=a.workers.length
 if(i>=capacity(f)||a.repute<i||!exchange(s,{meals:2,gold:10+10*i},{provisions:4},'New household'))return false
 a.workers.push('Idle');a.paid.push({});a.clock=watch(s)
 return true
}
export function assign(s,f,i,j){
 const a=s.settlement
 if(!Number.isInteger(i)||!a.workers[i]||!(j==='Idle'||Object.hasOwn(jobs,j)))return false
 if(j!=='Idle'&&a.workers.filter((v,index)=>index!==i&&v===j).length>=jobSlots(f,j))return false
 a.workers[i]=j
 return true
}
export const happy=s=>s.settlement.mood>watch(s)
export function socialize(s,f){
 const a=s.settlement
 if(!(f.Tea||f.Trestle||f.Banquet)||happy(s)||!exchange(s,have(s,'feast')?{feast:1}:{meals:3}))return false
 a.mood=watch(s)+3;a.repute+=1+Number(!!f.Showcase&&!!a.exhibit)
 return true
}
export function collect(s){
 const a=s.settlement
 if(!a.treasury||!transact(s,a.treasury,'Settlement income'))return false
 a.treasury=0;return true
}
export const cargo={grain:5,flax:6,berry:8,lotusBud:13,ore:6,resin:6,scale:7,fiber:5,crystal:22,
 emberSalt:14,ice:14,heartwood:14,dust:14,bread:5,pie:15,feast:28,fine:11,boards:5,ingot:11,steel:27,linen:9,silkRoll:19,essence:40,bannerSilk:84}
export const routeCost=i=>30+15*i
export function charter(s,f,i){
 if(!regions[i]||!Number.isInteger(i)||!f.Bazaar||s.settlement.routes[i]||!exchange(s,{gold:routeCost(i),boards:2},{},'Caravan · '+regions[i]))return false
 return s.settlement.routes[i]=true
}
export function exportOrder(s,f,region,good){
 if(!f.Bazaar||!s.settlement.routes[region]||!Object.hasOwn(cargo,good))return false
 const old=s.settlement.exportOrder
 s.settlement.exportOrder=old?.region===region&&old.good===good?null:{region,good}
 return true
}
function setStock(s,i,k,stock,time){
 const market=s.settlement.markets[i]??={}
 market[k]={stock,time}
}
const goods=Object.keys(cargo)
const localGood=(i,k)=>k===regional[i]||goods.indexOf(k)%regions.length===i&&!regional.includes(k)
export const exportMinimum=(i,k)=>Math.max(1,Math.floor(cargo[k]*(localGood(i,k)?.80:.95)))
export function quote(s,i,k,t=tick(s)){
 if(!regions[i]||!Object.hasOwn(cargo,k))return
 const index=goods.indexOf(k)
 const local=localGood(i,k)
 const fair=(index+3*i+t)%9===0
 const base=cargo[k]>=20?(local?3:1):local?7:4
 const row=s.settlement.markets[i]?.[k]
 const recovery=Math.max(0,t-count(row?.time))
 const stock=Number.isInteger(row?.stock)?Math.max(0,Math.min(15,row.stock+Math.sign(base-row.stock)*Math.min(recovery,Math.abs(base-row.stock)))):base
 const price=cargo[k]*(local?.84:1.04)*(fair?1.38:1)*Math.pow(1.10,base-stock)
 return {stock,buy:Math.ceil(price*1.10),sell:Math.max(1,Math.floor(price*.78)),fair,local}
}
export function deal(s,i,k,buy,atStall=false){
 const a=s.settlement,q=quote(s,i,k)
 if(!q||(!a.routes[i]&&!atStall)||(buy?!q.stock:q.stock>=15))return false
 if(!exchange(s,buy?{gold:q.buy}:{[k]:1},buy?{[k]:1}:{gold:q.sell},regions[i]+' · '+label(k)))return false
 setStock(s,i,k,q.stock+(buy?-1:1),tick(s))
 return true
}

export const materials={
 steel:['Star steel',{steel:2},'damage',3],heartwood:['Heartwood',{heartwood:2,boards:2},'stamina',3],
 silkRoll:['Brocade',{silkRoll:2},'health',12],ice:['Frost quartz',{ice:2,ingot:1},'guard',3]
}
export const runes={sigil:['Solar', 'damage',4],rune:['Lunar','mana',3]}
export const patterns={
 weapon:['Dawnbreaker',{gold:120,glass:1,essence:1},{steel:3,haft:1,sigil:1,emberSalt:2},'damage',9],
 outfit:['Mantle of dusk',{gold:120,rune:1,essence:1},{bannerSilk:1,linen:3,ice:2},'guard',6]
}
export const qualities=['Tempered','Fine','Masterwork']
export function bonuses(work,slot){
 const result={}
 function add(stat,n){result[stat]=(result[stat]||0)+n}
 if(!work)return result
 const mat=materials[work.material],spell=runes[work.rune],pattern=patterns[slot]
 if(mat)add(mat[2],mat[3]+Math.min(2,count(work.quality)))
 if(spell)add(spell[1],spell[2])
 if(work.legendary&&pattern)add(pattern[3],pattern[4])
 return result
}
export function treatment(s,f,slot,key,apply=false){
 const item=s.inventory.worn[socket[slot]]
 const plan=patterns[slot]
 if(!item||!plan)return
 const work=item.artisan||{},a=s.settlement
 let cost,reason='',next={...work},title
 const smith=f.Smithhall||f.Forge,ench=f.Runestone||f.Moonspire
 if(Object.hasOwn(materials,key)){
   const [name,price,stat,n]=materials[key],cloth=key==='silkRoll'
   const rank=mastery(s,cloth?'Tailoring':'Blacksmithing')
   next.material=key;next.quality=rank>=5?2:rank>=2?1:0
   title=qualities[next.quality]+' '+name+' · +'+(n+next.quality)+' '+stat
   cost={...price,gold:work.material?18:8}
   if(cloth?!f.Loom:!smith)reason=cloth?'Place loom':'Build smithy'
   else if(work.material===key&&work.quality>=next.quality)reason='Applied'
 }else if(Object.hasOwn(runes,key)){
   const [name,stat,n]=runes[key]
   title=name+' · +'+n+' '+stat
   cost={[key]:1,oil:1};next.rune=key
   if(!ench)reason='Place enchanting stone'
   else if(work.rune===key)reason='Applied'
 }else if(key==='plan'){
   title='Learn '+plan[0];cost=plan[1]
   if(a.plans[slot])reason='Known'
   else if(!f.Library&&!f.Archives)reason='Place bookcase'
 }else if(key==='legend'){
   title=plan[0]+' · +'+plan[4]+' '+plan[3];cost=plan[2];next.legendary=true
   reason=work.legendary?'Forged':!a.plans[slot]?'Learn blueprint':!smith?'Build smithy':item.rank!==3?'Upgrade to +3':!work.rune||!work.material?'Reforge and enchant':''
 }else return
 const missing=describe(shortage(s,cost))
 reason||=missing?'Need '+missing:''
 if(!apply)return {cost,title,reason}
 if(reason||!exchange(s,cost,{},title))return false
 if(key==='plan')a.plans[slot]=1
 else {item.artisan=next;item.is_bound=true}
 return title
}
export function storage(s,f,key,withdraw){
 if(!carried.includes(key)||key==='gold'||(!f.Strongbox&&!f.Chest))return false
 const vault=s.settlement.vault
 if(withdraw){
   if(!vault[key])return false
   vault[key]--;exchange(s,{},{[key]:1})
 }else{
   if(!exchange(s,{[key]:1}))return false
   vault[key]=count(vault[key])+1
 }
 return true
}

// Every placed station, including copies upstairs, enters the same estate ledger.
export const activities={
 Allotment:'Farm',Bazaar:'Trade',Smithhall:'Blacksmithing',Croft:'Residents',Manor:'Residents',
 Strongbox:'Stores',Chest:'Stores',Alembic:'Alchemy',Elixirs:'Alchemy',Runestone:'Enchanting',
 Loom:'Tailoring',Inglenook:'Cooking',Desk:'Woodworking',Tea:'Gathering',Trestle:'Gathering',
 Showcase:'Gallery',Armour:'Gallery',Sunset:'Gallery',Firefly:'Lights',Lantern:'Lights',
 Archives:'Equipment',FourPoster:'Rest',Eyrie:'Roost'
}
export function roostSockets(rows){
 return rows.filter(o=>o.type==='Eyrie'&&!o.stored).map(o=>({
   key:o.key,x:o.x,z:o.z,y:1.38,yaw:o.a,clearance:2,approach:{x:o.x-3*Math.sin(o.a),z:o.z-3*Math.cos(o.a)}
 }))
}
