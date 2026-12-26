import {hour,day,readTime} from './calendar.js'
import {transact} from './wallet.js'
import {campaign,commissions,company,people,secrets,gates,cipher,byId,orders,personal,ledgers,variants,provisions} from './undertow-tales.js'

const clamp=n=>Math.max(-12,Math.min(24,n))
const validMap=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{}
const houses=Object.keys(orders)
export const rank=n=>n<0?'Opposed':n<2?'Stranger':n<5?'Known':n<9?'Ally':'Sworn'
export const timeOf=save=>readTime(save.worldTime)/hour%24
export function routine(save,region,index,rain=0){
 const h=timeOf(save),watch=index===2
 if(rain>.45)return watch?'Storm patrol':'Sheltering'
 if(save.undertow?.standards?.[region+1]==='Fleet'&&h>=14&&h<16&&!watch)return 'Market day'
 if(h>=22||h<6)return watch?'Night watch':'Sleeping'
 if(h<8)return 'Eating'
 if(h<10)return watch?'Sleeping':'Shopping'
 if(h<12)return watch?'Sleeping':'Working'
 if(h<13)return 'Eating'
 if(h<15)return 'Travelling'
 if(h<18)return 'Working'
 if(h<19)return 'Shopping'
 if(save.story?.ending||save.story?.complete&1<<region)return 'Celebrating'
 if(save.crowned&&region===3&&!(save.bosses&8))return 'Vigil'
 return 'Socialising'
}
export const periodOK=(period,h)=>period==='dawn'?h>=5&&h<9:h>=19||h<5
export const countLeaves=u=>cipher.filter(id=>u.books[id]).length
export const choices=(u,q)=>q.third&&u.done.cipher&&Object.values(company).some(c=>u.done[c.mission])?[...q.choices,q.third]:q.choices
export const payFor=q=>campaign.includes(q)?90:personal.includes(q)?65:40
export function bindUndertow(save,{award=()=>{},persist=()=>{},inventory}={}){
 const u=save.undertow=validMap(save.undertow)
 for(const k of ['active','done','books','bonds','rep','days','standards','promises'])u[k]=validMap(u[k])
 for(const k of houses)if(!Number.isFinite(u.rep[k]))u.rep[k]=0
 for(const name of Object.keys(people)){
   const b=u.bonds[name]=validMap(u.bonds[name])
   for(const k of ['friendship','trust','loyalty','reputation'])if(!Number.isFinite(b[k]))b[k]=0
 }
 if(!company[u.partner]||!u.done[company[u.partner]?.quest])u.partner=null
 for(const [id,s] of Object.entries(u.active)){
   if(!Object.hasOwn(byId,id)||u.done[id]||!Number.isInteger(s?.step)||s.step<0||s.step>(s.alternate&&variants[id]||byId[id]).steps.length)delete u.active[id]
 }
 const today=()=>Math.floor(readTime(save.worldTime)/day)
 const knows=(id,n)=>people[id]?u.bonds[id].trust>=n:u.rep[id]>=n
 const done=q=>!!u.done[q.id]
 const branch=q=>variants[q.id]&&(u.active[q.id]?u.active[q.id].alternate:variants[q.id].when(save,u))?variants[q.id]:q
 const perk=id=>u.pledge===id&&u.rep[id]>=5
 const rankOf=name=>u.bonds[name].reputation+u.rep[people[name][1]]
 const improve=(name,f,t,l,r)=>{
   const b=u.bonds[name]
   b.friendship=clamp(b.friendship+f);b.trust=clamp(b.trust+t)
   b.loyalty=clamp(b.loyalty+l);b.reputation=clamp(b.reputation+r)
 }
 function lock(q){
   if(done(q)||u.active[q.id])return ''
   const i=campaign.indexOf(q)
   if(i>=0){
     if(i&&!done(campaign[i-1]))return 'First finish '+campaign[i-1].title
     const ready=[true,!!save.seals,!!(save.seals&4)||save.crowned,save.crowned,(save.bosses&7)===7,save.story.ending]
     return ready[i]?'':gates[i]
   }
   if(personal.includes(q)){
     if(!u.done[company[q.by].quest])return 'Finish '+byId[company[q.by].quest].title
     if(u.partner!==q.by)return 'Invite '+q.by+' to travel'
     if(u.bonds[q.by].friendship<3)return 'Reach friendship 3 with '+q.by
   }
   if(q===secrets[0]&&countLeaves(u)<4)return 'Find the four watermarks'
   if(q===secrets[1]&&!done(secrets[0]))return 'Read the margins first'
   for(const [order,line] of Object.entries(commissions)){
     const n=line.indexOf(q)
     if(n>0&&!done(line[n-1]))return 'First finish '+line[n-1].title
     if(n>0&&u.rep[order]<n*2)return 'Reach standing '+n*2+' with '+orders[order].name
   }
   return ''
 }
 function current(q){
   const s=u.active[q.id]
   if(!s)return done(q)?null:{kind:'start',at:q.by,text:q.lead}
   return branch(q).steps[s.step]||{kind:'vote',at:q.by}
 }
 function advance(q,jump=1){
   const s=u.active[q.id]
   s.step+=jump;s.count=0
   while(current(q)?.kind==='read'&&u.books[current(q).id])s.step++
 }
 function start(q){
   if(u.active[q.id]||done(q)||lock(q))return false
   u.active[q.id]={step:0,count:0,alternate:branch(q)!==q}
   advance(q,0);persist();return true
 }
 // The expected step is captured when a choice is drawn. A stale button cannot
 // consume a second offering, skip a step or collect a finished reward again.
 function visit(q,expected,at,option=0){
   const s=u.active[q.id],a=current(q)
   if(!s||expected!==s.step||a?.at!==at)return false
   if(a.kind==='vote'){
     const choice=choices(u,q)[option]
     if(!choice)return false
     const fav=people[q.by][1],winner=choice.order
     const rival=q.choices.find(c=>c.order!==winner).order
     u.done[q.id]={option,day:today(),order:winner}
     delete u.active[q.id]
     if(save.chronicle.focus==='tide:'+q.id)save.chronicle.focus=null
     u.rep[winner]=clamp(u.rep[winner]+3)
     if(option!==2)u.rep[rival]=clamp(u.rep[rival]-1)
     else for(const k of houses)if(k!==winner)u.rep[k]=clamp(u.rep[k]+1)
     improve(q.by,2,winner===fav?2:1,personal.includes(q)?4:1,2)
     for(const [name,[,order]] of Object.entries(people)){
       if(name!==q.by&&order===winner)improve(name,0,0,0,1)
       else if(name!==q.by&&order===rival&&option!==2)improve(name,0,0,0,-1)
     }
     const district=regionOf(q.by)
     u.standards[district]=winner
     if(personal.includes(q))u.promises[q.by]=winner
     transact(save,payFor(q),q.title)
     award({Watch:'vitality',Choir:'magic',Fleet:'fishing'}[winner],payFor(q))
     persist();return true
   }
   if(a.kind==='give'){
     if(!(save[a.item]>=a.n))return false
     save[a.item]-=a.n
   }else if(a.kind==='fork'){
     if(option&&!knows(a.ally,a.trust))return false
     u.promises[q.id]=option?'peace':'battle'
   }else if(a.kind==='answer'){
     if(option!==a.correct)return false
   }else if(a.kind!=='meet')return false
   improve(at,1,1,0,0);advance(q,a.kind==='fork'&&option?2:1)
   persist();return true
 }
 function record(kind,id){
   const first=kind==='book'&&Object.hasOwn(ledgers,id)&&!u.books[id]
   if(first)u.books[id]=true
   const changed=[]
   for(const key of Object.keys(u.active)){
     const q=byId[key],s=u.active[key],a=current(q)
     if(a.id!==id)continue
     if(kind==='book'){
       if(a.kind!=='read'&&!(a.kind==='watch'&&periodOK(a.period,timeOf(save))))continue
     }else if(!['trade','hunt'].includes(kind)||kind!==a.kind)continue
     s.count++
     if(s.count>=(a.n||1))advance(q)
     changed.push(q.title)
   }
   if(first)award('foraging',20)
   if(first||changed.length)persist()
   return {first,changed}
 }
 function gift(name){
   const [,order,item]=people[name]
   if(u.days[name]===today()||!(save[item]>=1))return false
   save[item]--;u.days[name]=today()
   improve(name,2,1,0,1);u.rep[order]=clamp(u.rep[order]+1)
   persist();return true
 }
 function invite(name){
   if(name&&(!company[name]||!u.done[company[name].quest]))return false
   u.partner=name||null;persist();return true
 }
 function pledge(id){
   if(!orders[id]||u.rep[id]<5||!done(commissions[id][2]))return false
   u.pledge=id;persist();return true
 }
 function issue(key,item,n){
   if(u.days[key]===today())return false
   u.days[key]=today()
   const left=inventory?.add(item,n)
   if(!inventory)save[item]=(save[item]||0)+n
   if(left)transact(save,left*5,'Unused provisions')
   persist();return true
 }
 function collect(name,id){
   if(!Object.hasOwn(provisions,id)||byId[id].by!==name||!u.done[id])return false
   const [,item,n]=provisions[id][u.done[id].option]
   return issue('local:'+id,item,n)
 }
 function service(name){
   const [,order]=people[name],b=u.bonds[name]
   if(u.rep[order]<0||rankOf(name)<2||b.trust<1||u.days['aid'+name]===today())return false
   const item=order==='Watch'?'ward':order==='Fleet'?'meals':'herbs'
   return issue('aid'+name,item,b.loyalty>=4?3:1)
 }
 return {u,collect,lock,branch,current,visit,record,start,invite,gift,pledge,service,knows,today,rankOf,perk}
}

export const districts=['Lantern Mire','Cinderbridge','Snowbell','Glowcap Hollow','Vesper Watch']
export const regionOf=name=>[['Ivo'],['Rook','Tarn','Olla','Bram'],['Siv','Ansa','Venn','Kel'],['Pip','Miri','Noll','Idra'],['Sir Fen','Hett','Rune','Mael']].findIndex(group=>group.includes(name))


// Smooth the boundary of each restored district. Never mutate the global
// forecast used by the calendar or the weather of another village.
const centres=[[0,12],[-180,0],[180,0],[0,180],[0,-180]]
export function wardWeather(u,p,front){
 if(front.underground)return front
 for(let i=0;i<centres.length;i++){
   const order=u.standards[i]
   if(!order||order==='Fleet')continue
   const [x,z]=centres[i],radius=Math.hypot(p.x-x,p.z-z)
   if(radius>=42)continue
   const w=Math.min(1,(42-radius)/18)
   if(order==='Watch'){
     front.mist*=1-.9*w
     front.beacon=w
     if(radius<24)front.label='Beacon watch'
   }else if(order==='Choir'){
     for(const k of ['rain','ash','snow','storm','flash','wetness'])front[k]*=1-w
     front.cloudCover*=1-.65*w
     if(radius<24)front.label='Song shelter'
   }
   break
 }
 return front
}
