// Construction progression shares the skill atlas XP curve. Workshop supplies
// belong to this estate, while raw materials go through the carried inventory.
import {levelForXP} from './experience.js'
import {plans,quote} from './homestead.js'
import {building,modules} from './architecture.js'
import {collection,maxLayoutRows} from './castle-layout.js'

export const level=save=>levelForXP(save.skills?.construction?.xp||0)
export const ranks=[
 [1,'Apprentice','Make planks and fill village orders'],
 [3,'Joiner','Drafting bench and brass fittings'],
 [5,'Journeyman','Choose a specialty and improve stations'],
 [7,'Bellfounder','Harvest bell and stained glass'],
 [10,'Millwright','Watermill and second station upgrades'],
 [15,'Architect','Celestial globe and conservatory orders'],
 [21,'Master builder','Double the supplies from village orders'],
 [25,'Guild artisan','Make one more part per batch'],
 [50,'Royal engineer','Make two extra parts per batch and unlock crown commissions'],
 [75,'Guildmaster','All three specialties work together'],
 [99,'Legendary architect','Triple order rewards and make three extra parts per batch']
]
export const rankFor=l=>ranks.findLast(([n])=>n<=l)
export const specialties={
 Joinery:'Cut two more planks with each batch.',
 Masonry:'Save one plank on each station upgrade.',
 Stewardship:'Garden, orchard, apiary and spring recharge 25% faster.'
}
export const specialized=(save,key)=>level(save)>=75||level(save)>=5&&save.construction.trade===key
export const fittings={
 Kitchen:['Copper kitchen','+1 meal per batch'],
 Library:['Field library','+25 Construction XP per study'],
 Garden:['Herb beds','+2 herbs per harvest'],
 Orchard:['Cider orchard','+1 meal per harvest'],
 Apiary:['Honey hives','+1 ward per harvest'],
 Fountain:['Wishing spring','+1 pearl per draw'],
 Roost:['Dragon den','+20 dragon XP per exercise'],
 Arcade:['Game lounge','+1 pearl per win']
}
export const crafts={
 planks:['Saw planks',1,{logs:2},4],
 fittings:['Cast fittings',3,{logs:1,herbs:2},3],
 panes:['Glaze panes',7,{pearls:1,herbs:2},3]
}
export const commissions=[
 ['Lantern Mire','Rebuild the fishing pier',1,{planks:4},{fish:3,pearls:1},65],
 ['Fellwater','Frame a ferry shelter',1,{planks:6},{meals:3,herbs:3},85],
 ['Owlwatch','Fit shutters for the rookery',3,{planks:3,fittings:2},{ward:2,pearls:2},110],
 ['Lantern Mire','Restore the shrine lamps',7,{fittings:1,panes:2},{pearls:3,logs:2},145],
 ['Emberfen','Rebuild the kiln gallery',10,{planks:6,fittings:3,panes:2},{ward:3,pearls:4},185],
 ['Crown court','Raise the royal conservatory',15,{planks:8,fittings:4,panes:5},{pearls:7,meals:6},245],
 ['Crown court','Rebuild the storm gate',50,{planks:14,fittings:10,panes:6},{ward:8,pearls:14},620],
 ['Owlwatch','Crown the sky bridge',50,{planks:20,fittings:6,panes:4},{meals:18,pearls:12},575]
]
const count=n=>Number.isSafeInteger(n)&&n>=0?n:0
const validDesign=id=>Object.hasOwn(modules,id)||Object.hasOwn(collection,id)
export function initConstruction(save){
 const prev=save.construction||{},data=save.homestead
 const ids=new Set(plans.filter(p=>!data.built.includes(p.id)).map(p=>p.id))
 const unique=(list,valid)=>[...new Set(Array.isArray(list)?list.filter(valid):[])]
 const parts=Object.fromEntries(Object.keys(crafts).map(k=>[k,count(prev.parts?.[k])]))
 const upgrades=Object.fromEntries(Object.keys(fittings).map(k=>[k,data.built.includes(k)?Math.min(2,count(prev.upgrades?.[k])):0]))
 const seen=prev.seen??(data.layout||[]).filter(o=>o?.key?.startsWith?.('copy')).map(o=>o.type)
 return save.construction={parts,upgrades,seen:unique(seen,validDesign),queue:unique(prev.queue,k=>ids.has(k)).slice(0,6),
   trade:Object.hasOwn(specialties,prev.trade)?prev.trade:'',orders:count(prev.orders),best:count(prev.best),streak:count(prev.streak),
   slots:Array.from({length:3},(_,i)=>prev.slots?.[i]?.rows?.length<=maxLayoutRows&&Array.isArray(prev.slots[i].rows)?prev.slots[i]:null)}
}
export function designXP(save,rows){
 const seen=save.construction.seen
 let xp=0
 for(const row of rows){
   const k=row.type
   if(!row.stored&&row.key.startsWith('copy')&&validDesign(k)&&!seen.includes(k)){
     seen.push(k)
     xp+=building(k)?65:modules[k]?30:15
   }
 }
 return xp
}
export function projectXP(save,p){
 if(!p)return [85,145,235,35][save.house]
 return ({Rooms:85,Yard:65,Decor:45,Legacy:110}[p.tab]||50)+5*Object.values(p.cost).reduce((a,b)=>a+b,0)
}
export function stock(save,k){return Object.hasOwn(crafts,k)?save.construction.parts[k]:save[k]||0}
export function missing(save,cost){
 return Object.fromEntries(Object.entries(cost).filter(([k,n])=>stock(save,k)<n).map(([k,n])=>[k,n-stock(save,k)]))
}
const singular={logs:'log',herbs:'herb',pearls:'pearl',meals:'meal',planks:'plank',panes:'pane',fittings:'fitting'}
export const describe=cost=>Object.entries(cost).map(([k,n])=>n+' '+(k==='ward'?(n===1?'ward':'wards'):n===1?singular[k]||k:k)).join(' · ')
export function orders(save){
 const list=commissions.filter(c=>level(save)>=c[2]),offset=save.construction.orders%list.length
 return [...list.slice(offset),...list.slice(0,offset)].slice(0,Math.min(3,list.length-1||1)).map(c=>commissions.indexOf(c))
}
export function jobFor(save,kind,key,batches=1){
 const c=save.construction,l=level(save)
 let job
 if(kind==='craft'&&Object.hasOwn(crafts,key)&&[1,3,5].includes(batches)){
   const [name,min,price,yieldN]=crafts[key]
   const cost=Object.fromEntries(Object.entries(price).map(([k,v])=>[k,v*batches]))
   job={name,min,cost,gains:{[key]:(yieldN+(specialized(save,'Joinery')&&key==='planks'?2:0)+(l>=99?3:l>=50?2:l>=25?1:0))*batches},xp:15*batches}
 }else if(kind==='upgrade'&&Object.hasOwn(fittings,key)){
   const n=c.upgrades[key]
   if(n>=2)return null
   const cost={planks:4+n*2-Number(specialized(save,'Masonry')),fittings:2+n}
   if(n)cost.panes=3
   job={name:fittings[key][0]+' '+(n?'III':'II'),min:n?10:5,cost,gains:{},xp:n?135:85,from:n,
     reason:!save.homestead.built.includes(key)?'Build first':''}
 }else if(kind==='order'&&orders(save).includes(key)){
   const [place,name,min,cost,reward,xp]=commissions[key]
   const gains=Object.fromEntries(Object.entries(reward).map(([k,n])=>[k,n*(l>=99?3:l>=21?2:1)]))
   job={name,place,min,cost,gains,xp,from:c.orders}
 }else return null
 const shortage=describe(missing(save,job.cost))
 return {...job,key,kind,batches,reason:job.reason||(l<job.min?'Level '+job.min:shortage?'Need '+shortage:'')}
}
export function finishJob(save,token){
 const job=jobFor(save,token.kind,token.key,token.batches)
 if(!job||job.reason||job.from!==token.from||JSON.stringify(job.cost)!==JSON.stringify(token.cost))return false
 const c=save.construction
 for(const [k,n] of Object.entries(job.cost)){
   if(Object.hasOwn(crafts,k))c.parts[k]-=n
   else save[k]-=n
 }
 for(const [k,n] of Object.entries(job.gains)){
   if(Object.hasOwn(crafts,k))c.parts[k]+=n
   else save[k]=(save[k]||0)+n
 }
 if(job.kind==='order')c.orders++
 if(job.kind==='upgrade')c.upgrades[job.key]++
 return true
}
// Quote dependencies against the projected build order, without reserving inventory.
export function queuePlan(save,discount){
 const ids=save.construction.queue,total={},rows=[]
 const future={...save,homestead:{...save.homestead,built:[...save.homestead.built]}}
 for(const id of ids){
   const item=plans.find(o=>o.id===id)
   if(!item||future.homestead.built.includes(id))continue
   const {price,reason}=quote(future,item,discount)
   rows.push({item,price,reason})
   for(const [k,n] of Object.entries(price)){total[k]=(total[k]||0)+n;future[k]=(future[k]||0)-n}
   future.homestead.built.push(id)
 }
 return {rows,total,shortage:missing(save,total)}
}
export function enqueue(save,id){
 const queue=save.construction.queue
 const item=plans.find(o=>o.id===id)
 if(!item||save.homestead.built.includes(id)||queue.includes(id))return false
 const dep=plans.find(o=>o.id===item.requirement&&!save.homestead.built.includes(o.id)&&!queue.includes(o.id))
 if(queue.length+(dep?2:1)>6)return false
 if(dep)queue.push(dep.id)
 queue.push(id);return true
}
export const beats=[.21,.54,.84]
export function strike(work){
 const u=work.age/work.duration,idx=u<.375?0:u<.69?1:2
 if(work.marks[idx]!=null)return false
 const hit=Math.abs(u-beats[idx])<=.094
 work.marks[idx]=hit
 if(hit)work.perfect=true
 return hit
}
export function quality(c,marks){
 const hits=marks.filter(Boolean).length
 c.streak=hits===3?c.streak+1:0
 c.best=Math.max(c.streak,c.best)
 return {hits,xp:hits<2?0:hits===2?15:35+5*Math.min(c.streak,5)}
}
export function buildHint(work){
 const i=work.age/work.duration
 const bands=beats.map((v,j)=>'<b style="left:'+((v-.094)*100)+'%" class="'+(work.marks[j]?'good':work.marks[j]===false||i>v+.094?'miss':'')+'"></b>').join('')
 const stage=i<.375?'Measure':i<.69?'Assemble':'Finish'
 return stage+' · Tap E in gold · '+work.marks.filter(Boolean).length+'/3<span class="trade-band buildBeats">'+bands+'</span>'
}
